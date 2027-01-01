import {
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  addDoc,
  doc,
  setDoc,
  updateDoc,
  getDocs,
  serverTimestamp,
  db,
} from '../lib/sanctuaryStore.ts';
import { auth, onAuthStateChanged } from '../lib/sanctuaryAuth.ts';
import type { RamadanStatus } from './islamicScheduleService.ts';
import {
  getUserScopedItem,
  resolveStorageUid,
  setUserScopedItem,
} from '../lib/userStorage.ts';
import {
  ANDROID_CHANNELS,
  resolveChannelForType,
  resolveChannelFromActionUrl,
} from './notifications/channels.ts';
import {
  androidNotificationCenter,
  type NotificationCenterCategory,
} from './androidNotificationCenter.ts';
import { apiFetch, getProductionApiBaseUrl } from '../lib/api.ts';
import { NativeAudioBridge } from './nativeAudioService.ts';
import {
  cancelAlarmsByPrefix,
  cancelSwPrayerAlarms,
  clearChatGroupInSw,
  clearNativeChatNotificationsForRoom,
  setNativeActiveChatRoom,
  setNativeUserSignedIn,
  cleanupLegacyNativeSystem,
  ensureNativeChannels,
  ensureOfflinePack,
  getPlatform,
  getReadiness,
  openExactAlarmSettings as nativeOpenExactAlarmSettings,
  openFullScreenIntentSettings as nativeOpenFullScreenIntentSettings,
  openNotificationSettings as nativeOpenNotificationSettings,
  postActiveChatToSw,
  recordActivity,
  requestBatteryOptimizationExemption as nativeRequestBatteryExemption,
  requestSystemPermission,
  saveNativePrayerTimings,
  scheduleAlarms,
  scheduleTestAlarm,
  setNativeCategoryEnabled,
  showSystemAlert,
  showSystemAlertAsync,
  subscribeWebPush,
} from './notifications/nativeBridge.ts';
import {
  buildDailyAdhkarAlarms,
  buildDailyFirdausReminderAlarms,
  buildDailyKhatamAlarms,
  buildDailyKidsVideoReminderAlarms,
  buildDailyNoorTalkAlarms,
  buildDailyQuranAndStreakAlarms,
  buildDailyRewardsAlarms,
  buildInactivityAlarms,
  buildJumuahAlarms,
  buildOfflineHadithAndDhikrAlarms,
  buildPrayerAlarms,
  buildPremiumAlarms,
  buildRamadanAlarms,
  buildSpecialIslamicDaysAlarms,
  buildSunnahFastingAlarms,
  buildTahajjudAlarms,
  buildWhiteDaysAlarms,
  getSelectedAdhanUrl,
} from './notifications/scheduler.ts';
import {
  DEFAULT_CATEGORY_SETTINGS,
  type AppNotification,
  type CategoryReminderSettings,
  type NativeBackgroundReadiness,
  type NotificationType,
  type PremiumReminderStatus,
  type ReminderCategory,
} from './notifications/types.ts';

export type {
  AppNotification,
  CategoryReminderSettings,
  NativeBackgroundReadiness,
  NotificationType,
  PremiumReminderStatus,
  ReminderCategory,
};

const STORAGE_NOTIFS_KEY = 'sanctuary_notifications_v2';
const STORAGE_CATEGORIES_KEY = 'sanctuary_notif_categories_v2';
const STORAGE_CATEGORIES_DEVICE_KEY = 'sanctuary_notif_categories_device_v2';
const STORAGE_SEEN_KEYS = 'sanctuary_notif_seen_keys_v2';
const STORAGE_DEVICE_ID = 'sanctuary_device_id_v2';
const STORAGE_PRAYER_TIMINGS = 'sanctuary_last_prayer_timings_v2';
const STORAGE_RAMADAN_WELCOME = 'sanctuary_ramadan_welcome_year_v2';
const STORAGE_MIGRATION_DONE = 'sanctuary_notif_migration_v2_done';
const MAX_LOCAL_NOTIFS = 120;
const MAX_SEEN_KEYS = 250;

class NotificationService {
  private static instance: NotificationService;
  private notifications: AppNotification[] = [];
  private activeUid = '';
  private seenKeys = new Set<string>();
  private lastPrayerTimings: Record<string, string> = {};
  private lastRamadanActive = false;
  private lastPremiumStatus: PremiumReminderStatus | null = null;
  private lastResyncMs = 0;
  private scheduleQueue: Promise<void> = Promise.resolve();

  private announcementUnsub: (() => void) | null = null;
  private khatamUnsub: (() => void) | null = null;
  private userNotifUnsub: (() => void) | null = null;
  private authUnsub: (() => void) | null = null;
  private watchedUid: string | null = null;
  private announcementSeeded = false;
  private khatamSeeded = false;
  private userNotifSeeded = false;
  private activeChatRoomId = '';
  private activeChatPeerUid = '';
  private registeredAndroidPushUid = '';

  private constructor() {
    this.loadLocalState();

    if (typeof window !== 'undefined') {
      // Defer native bridge channel checks & legacy cleanup until after initial render frame
      window.setTimeout(() => {
        ensureNativeChannels();
        if (auth.currentUser?.uid) {
          recordActivity();
        }
        void this.runLegacyWebCleanupIfNeeded();
      }, 250);

      try {
        window.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            this.syncFromAndroidNotificationCenter();
          }
        });
        window.setTimeout(() => this.syncFromAndroidNotificationCenter(), 500);
      } catch {
        // ignore
      }

      try {
        this.authUnsub = onAuthStateChanged(auth, (fbUser: any) => {
          const nextUid = fbUser?.uid || '';
          if (nextUid && nextUid !== this.activeUid) {
            this.activeUid = nextUid;
            setNativeUserSignedIn(true);
            this.loadLocalState();
            window.setTimeout(() => {
              this.initUserNotificationsWatcher(nextUid);
              void this.syncDeviceProfileToFirestore(nextUid);
              void this.registerAndroidPushChannel(nextUid);
              // Re-affirm device-level Prayer Adhans & Tahajjud only after user signs in
              this.persistPrayerConfigNatively(this.getSavedPrayerTimings());
              this.syncFromAndroidNotificationCenter();
            }, 800);
          } else if (!nextUid) {
            const hadSignedInSession = Boolean(this.activeUid);
            this.activeUid = '';
            this.registeredAndroidPushUid = '';
            this.setActiveChatContext(null);
            this.stopUserNotificationsWatcher();
            if (hadSignedInSession) {
              setNativeUserSignedIn(false);
              NativeAudioBridge.clearBackgroundPushSync();
              void cancelSwPrayerAlarms();
            }
          }
        });
      } catch {
        // ignore if auth not ready yet
      }
    }
  }

  public syncFromAndroidNotificationCenter(): void {
    try {
      const ncItems = androidNotificationCenter.getInbox();
      if (!Array.isArray(ncItems) || ncItems.length === 0) return;
      let changed = false;
      const merged = [...this.notifications];
      for (const item of ncItems) {
        const mappedId = `nc_${item.id}`;
        if (merged.some((n) => n.id === mappedId || (item.eventKey && n.firestoreDocId === item.eventKey))) {
          continue;
        }
        const mappedType: NotificationType =
          item.category === 'chat'
            ? 'chat'
            : item.category === 'adhan'
              ? 'prayer'
              : item.category === 'tahajjud'
                ? 'tahajjud'
                : item.category === 'market'
                  ? 'market'
                  : item.category === 'noortalk'
                    ? 'feed'
                    : 'system';
        merged.push({
          id: mappedId,
          title: item.title,
          body: item.body,
          type: mappedType,
          timestamp: new Date(item.createdAtMs || Date.now()),
          read: Boolean(item.read),
          actionUrl: item.actionUrl || '/#/notifications',
          firestoreDocId: item.eventKey,
        });
        changed = true;
      }
      if (changed) {
        merged.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        this.notifications = merged.slice(0, MAX_LOCAL_NOTIFS);
        this.saveLocalState();
        this.emitUpdated();
      }
    } catch {
      // ignore
    }
  }

  private resolveCoreCenterCategory(
    type: NotificationType | string,
    actionUrl?: string,
    prayerName?: string
  ): NotificationCenterCategory | null {
    const t = String(type || '').toLowerCase();
    const u = String(actionUrl || '').toLowerCase();
    const p = String(prayerName || '').toLowerCase();

    if (t === 'tahajjud' || t.includes('tahajjud') || p === 'tahajjud' || u.includes('tahajjud=')) {
      return 'tahajjud';
    }
    if (t.includes('adhan') || t.includes('athan') || u.includes('athan=') || (t === 'prayer' && Boolean(prayerName))) {
      return 'adhan';
    }
    if (t === 'chat' || t.includes('message') || (u.includes('/chat') && !u.includes('tab=requests'))) {
      return 'chat';
    }
    if (
      t === 'market' ||
      t.includes('market') ||
      t.includes('seller') ||
      t.includes('order') ||
      u.includes('/seller-hub') ||
      u.includes('/market')
    ) {
      return 'market';
    }
    if (
      t === 'feed' ||
      t === 'community' ||
      t.includes('noortalk') ||
      t.includes('comment') ||
      t.includes('story') ||
      u.includes('/feed') ||
      u.includes('/community')
    ) {
      return 'noortalk';
    }
    return null;
  }

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  private getScopeUid(): string {
    return this.activeUid || auth.currentUser?.uid || resolveStorageUid() || 'guest';
  }

  private getDeviceId(): string {
    try {
      const existing = localStorage.getItem(STORAGE_DEVICE_ID);
      if (existing && existing.length >= 8) return existing;
      const generated = `dev_${getPlatform()}_${Math.random().toString(36).slice(2, 12)}_${Date.now().toString(36)}`;
      localStorage.setItem(STORAGE_DEVICE_ID, generated);
      return generated;
    } catch {
      return `dev_${getPlatform()}_default`;
    }
  }

  private loadLocalState(): void {
    try {
      const raw = getUserScopedItem(STORAGE_NOTIFS_KEY, this.getScopeUid());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          this.notifications = parsed.map((n: any) => ({
            ...n,
            timestamp: n.timestamp ? new Date(n.timestamp) : new Date(),
          }));
        }
      }
    } catch {
      this.notifications = [];
    }
    try {
      const seenRaw = localStorage.getItem(STORAGE_SEEN_KEYS);
      if (seenRaw) {
        const arr = JSON.parse(seenRaw);
        if (Array.isArray(arr)) this.seenKeys = new Set(arr.slice(-MAX_SEEN_KEYS));
      }
    } catch {
      this.seenKeys = new Set();
    }
    try {
      const timingsRaw =
        localStorage.getItem(STORAGE_PRAYER_TIMINGS) ||
        localStorage.getItem('sanctuary_last_prayer_times');
      if (timingsRaw) this.lastPrayerTimings = JSON.parse(timingsRaw) || {};
    } catch {
      this.lastPrayerTimings = {};
    }
  }

  private saveLocalState(): void {
    try {
      const trimmed = this.notifications.slice(0, MAX_LOCAL_NOTIFS);
      setUserScopedItem(
        STORAGE_NOTIFS_KEY,
        JSON.stringify(trimmed.map((n) => ({ ...n, timestamp: n.timestamp.toISOString() }))),
        this.getScopeUid()
      );
    } catch {
      // ignore storage quota errors
    }
  }

  private markKeySeen(key: string): boolean {
    if (!key) return true;
    if (this.seenKeys.has(key)) return false;
    this.seenKeys.add(key);
    try {
      const arr = Array.from(this.seenKeys).slice(-MAX_SEEN_KEYS);
      this.seenKeys = new Set(arr);
      localStorage.setItem(STORAGE_SEEN_KEYS, JSON.stringify(arr));
    } catch {
      // ignore
    }
    return true;
  }

  private emitUpdated(): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('notifications_updated', { detail: this.getNotifications() }));
    }
  }

  // ---------------------------------------------------------------------------
  // Inbox CRUD
  // ---------------------------------------------------------------------------

  public getNotifications(): AppNotification[] {
    return [...this.notifications].sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  public markAsRead(id: string): void {
    let changed = false;
    let fsDocId: string | undefined;
    this.notifications = this.notifications.map((n) => {
      if (n.id === id && !n.read) {
        changed = true;
        fsDocId = n.firestoreDocId;
        return { ...n, read: true };
      }
      return n;
    });
    if (changed) {
      this.saveLocalState();
      this.emitUpdated();
      if (fsDocId && auth.currentUser) {
        updateDoc(doc(db, 'notifications', fsDocId), { read: true }).catch(() => {});
      }
    }
  }

  public markAllAsRead(): void {
    const unreadDocs: string[] = [];
    this.notifications = this.notifications.map((n) => {
      if (!n.read) {
        if (n.firestoreDocId) unreadDocs.push(n.firestoreDocId);
        return { ...n, read: true };
      }
      return n;
    });
    this.saveLocalState();
    this.emitUpdated();
    if (auth.currentUser) {
      unreadDocs.slice(0, 25).forEach((fsId) => {
        updateDoc(doc(db, 'notifications', fsId), { read: true }).catch(() => {});
      });
    }
  }

  public toggleRead(id: string): void {
    let targetRead = false;
    let fsDocId: string | undefined;
    this.notifications = this.notifications.map((n) => {
      if (n.id === id) {
        targetRead = !n.read;
        fsDocId = n.firestoreDocId;
        return { ...n, read: targetRead };
      }
      return n;
    });
    this.saveLocalState();
    this.emitUpdated();
    if (fsDocId && auth.currentUser) {
      updateDoc(doc(db, 'notifications', fsDocId), { read: targetRead }).catch(() => {});
    }
  }

  public deleteNotification(id: string): void {
    this.notifications = this.notifications.filter((n) => n.id !== id);
    this.saveLocalState();
    this.emitUpdated();
  }

  public clearAll(): void {
    this.notifications = [];
    this.saveLocalState();
    this.emitUpdated();
  }

  // ---------------------------------------------------------------------------
  // Category Reminder Preferences
  // ---------------------------------------------------------------------------

  public getCategoryReminderSettings(): CategoryReminderSettings {
    try {
      const scopedRaw = getUserScopedItem(STORAGE_CATEGORIES_KEY, this.getScopeUid());
      if (scopedRaw) {
        return { ...DEFAULT_CATEGORY_SETTINGS, ...JSON.parse(scopedRaw) };
      }
      // Always fall back to device-level preferences so Prayer Adhans never split between guest & signed-in UID
      const deviceRaw = localStorage.getItem(STORAGE_CATEGORIES_DEVICE_KEY);
      if (deviceRaw) {
        return { ...DEFAULT_CATEGORY_SETTINGS, ...JSON.parse(deviceRaw) };
      }
    } catch {
      // ignore
    }
    return { ...DEFAULT_CATEGORY_SETTINGS };
  }

  public async setCategoryReminderEnabled(category: ReminderCategory, enabled: boolean): Promise<void> {
    const next = { ...this.getCategoryReminderSettings(), [category]: enabled };
    const serialized = JSON.stringify(next);
    try {
      localStorage.setItem(STORAGE_CATEGORIES_DEVICE_KEY, serialized);
      setUserScopedItem(STORAGE_CATEGORIES_KEY, serialized, this.getScopeUid());
    } catch {
      // ignore
    }
    setNativeCategoryEnabled(category, enabled);
    if (!enabled) {
      const prefixMap: Record<ReminderCategory, string> = {
        prayers: 'prayer-',
        tahajjud: 'tahajjud-',
        adhkar: 'adhkar-',
        hadith: 'hadith-',
        sunnahfast: 'sunnahfast-',
        whitedays: 'whitedays-',
        islamicdays: 'islamicday-',
        ramadan: 'ramadan-',
        jumuah: 'jumuah-',
        quran: 'quran-',
        rewards: 'rewards-',
        khatam: 'khatam-',
        noortalk: 'noortalk-',
        premium: 'premium-',
        inactivity: 'inactivity-',
      };
      cancelAlarmsByPrefix(prefixMap[category]);
      if (category === 'prayers') {
        void cancelSwPrayerAlarms();
        this.persistPrayerConfigNatively(this.lastPrayerTimings);
      }
      if (category === 'hadith') {
        cancelAlarmsByPrefix('dhikr-');
        cancelAlarmsByPrefix('gratitude-');
      }
    } else {
      await this.resyncNativeSchedules(true);
    }
    if (auth.currentUser?.uid) {
      void this.syncDeviceProfileToFirestore(auth.currentUser.uid);
    }
  }

  // ---------------------------------------------------------------------------
  // Permissions, Diagnostics & Device Sync
  // ---------------------------------------------------------------------------

  public async requestPermission(): Promise<boolean> {
    const granted = await requestSystemPermission();
    if (granted) {
      ensureNativeChannels();
      recordActivity();
      await this.resyncNativeSchedules(true);
      if (auth.currentUser?.uid) {
        void this.syncDeviceProfileToFirestore(auth.currentUser.uid);
      }
    }
    return granted;
  }

  public async getNativeBackgroundReadiness(): Promise<NativeBackgroundReadiness> {
    return getReadiness();
  }

  public openNotificationSettings(): void {
    nativeOpenNotificationSettings();
  }

  public openExactAlarmSettings(): void {
    nativeOpenExactAlarmSettings();
  }

  public openFullScreenIntentSettings(): void {
    nativeOpenFullScreenIntentSettings();
  }

  public requestBatteryOptimizationExemption(): void {
    nativeRequestBatteryExemption();
  }

  private clearLegacyWebArtifacts(): number {
    let removedKeys = 0;
    if (typeof window === 'undefined') return removedKeys;

    const exactLegacyKeys = [
      'sanctuary_notifications_v1',
      'sanctuary_notifications',
      'sanctuary_push_token',
      'sanctuary_push_subscription',
      'sanctuary_notif_categories',
      'sanctuary_notif_seen_keys',
      'sanctuary_scheduled_alarms',
      'sanctuary_scheduled_alarms_v1',
      'sanctuary_live_push_enabled',
      'sanctuary_live_push_token',
      'sanctuary_live_push_seq',
      'habibi_notif_alarms',
      'habibi_push_token',
      'onesignal_player_id',
      'onesignal_user_id',
    ];
    const legacyPrefixes = [
      'sanctuary_live_push_',
      'sanctuary_scheduled_alarms',
      'onesignal_',
      'OneSignal_',
      'os_',
      'habibi_legacy_notif_',
    ];

    try {
      for (const key of exactLegacyKeys) {
        if (localStorage.getItem(key) !== null) {
          localStorage.removeItem(key);
          removedKeys++;
        }
      }
      const allKeys: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) allKeys.push(k);
      }
      for (const k of allKeys) {
        if (legacyPrefixes.some((p) => k.startsWith(p))) {
          localStorage.removeItem(k);
          removedKeys++;
        }
      }
    } catch {
      // ignore storage errors
    }

    // Safely unregister any legacy OneSignal or old notification service workers
    try {
      if ('serviceWorker' in navigator && typeof navigator.serviceWorker.getRegistrations === 'function') {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => {
            regs.forEach((reg) => {
              const url =
                reg.active?.scriptURL ||
                reg.installing?.scriptURL ||
                reg.waiting?.scriptURL ||
                '';
              if (/onesignal|push-sw|legacy-notif/i.test(url)) {
                reg.unregister().catch(() => {});
              }
            });
          })
          .catch(() => {});
      }
    } catch {
      // ignore
    }

    return removedKeys;
  }

  private async runLegacyWebCleanupIfNeeded(): Promise<void> {
    if (typeof window === 'undefined') return;
    try {
      if (localStorage.getItem(STORAGE_MIGRATION_DONE) === '2') return;
      localStorage.setItem(STORAGE_MIGRATION_DONE, '2');
    } catch {
      return;
    }
    try {
      this.clearLegacyWebArtifacts();
      await cleanupLegacyNativeSystem();
      ensureNativeChannels();
    } catch {
      // Non-fatal
    }
  }

  public async resetAndCleanLegacyNotifications(): Promise<{ success: boolean; message: string }> {
    try {
      const removedKeys = this.clearLegacyWebArtifacts();
      const native = await cleanupLegacyNativeSystem();
      try {
        localStorage.setItem(STORAGE_MIGRATION_DONE, '2');
      } catch {
        // ignore
      }
      ensureNativeChannels();
      recordActivity();
      await this.resyncNativeSchedules(true);

      const parts: string[] = [];
      if (native.channelsDeleted > 0) parts.push(`${native.channelsDeleted} old channels removed`);
      if (native.alarmsCancelled + native.localPendingCancelled > 0) {
        parts.push(`${native.alarmsCancelled + native.localPendingCancelled} old alarms cancelled`);
      }
      if (native.servicesStopped + native.receiversDisabled > 0) {
        parts.push(`${native.servicesStopped + native.receiversDisabled} legacy services disabled`);
      }
      if (removedKeys > 0) parts.push(`${removedKeys} old cache entries cleared`);

      const summary =
        parts.length > 0
          ? `Cleaned old alerts (${parts.join(', ')}) and re-armed the new notification system.`
          : 'Old notification artifacts cleared and all new schedules re-armed cleanly.';
      return { success: native.success, message: summary };
    } catch {
      return {
        success: false,
        message: 'Could not complete full cleanup. Please reopen the app and try again.',
      };
    }
  }

  public async syncDeviceProfileToFirestore(uid?: string): Promise<void> {
    const targetUid = uid || auth.currentUser?.uid;
    if (!targetUid || !auth.currentUser) return;
    try {
      const readiness = getReadiness();
      const categories = this.getCategoryReminderSettings();
      const deviceId = this.getDeviceId();
      const payload: Record<string, any> = {
        deviceId,
        platform: getPlatform(),
        fcmConfigured: readiness.fcmConfigured,
        timezoneOffsetMin: -new Date().getTimezoneOffset(),
        prayersEnabled: Boolean(categories.prayers),
        notificationsEnabled: readiness.notificationsEnabled,
        exactAlarmsGranted: readiness.exactAlarmsGranted,
        fullScreenIntentGranted: readiness.fullScreenIntentGranted,
        batteryIgnored: readiness.batteryUnrestricted,
        savedAlarmsCount: readiness.savedAlarmsCount,
        appVersion: '1.0.0',
        updatedAt: serverTimestamp(),
      };
      try {
        const city = localStorage.getItem('user_city') || localStorage.getItem('prayer_city');
        if (city) payload.city = city.slice(0, 120);
        const method = localStorage.getItem('prayer_method');
        if (method) payload.prayerMethod = method.slice(0, 64);
      } catch {
        // ignore
      }
      await setDoc(doc(db, 'users', targetUid, 'devices', deviceId), payload, { merge: true });
    } catch {
      // Non-fatal: device alarms still operate 100% offline.
    }
  }

  // Compatibility helpers called by App.tsx / SettingsView.tsx
  public async ensurePushSubscription(uid?: string): Promise<boolean> {
    const granted = await this.requestPermission();
    if (!granted) return false;
    if (getPlatform() === 'web') {
      try {
        const lat = Number(localStorage.getItem('prayer-lat'));
        const lng = Number(localStorage.getItem('prayer-lng'));
        const method = localStorage.getItem('prayer-method') || 'MuslimWorldLeague';
        const hasCoords = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0);
        await subscribeWebPush('', uid || auth.currentUser?.uid, {
          timezoneOffsetMin: -new Date().getTimezoneOffset(),
          ...(hasCoords ? { lat, lng } : {}),
          prayerMethod: method,
          prayersEnabled: Boolean(this.getCategoryReminderSettings().prayers),
        });
      } catch {
        // Non-fatal: SW alarms still run locally
      }
    }
    return true;
  }

  public async syncPrayerProfileToServer(timingsOrUid?: Record<string, string> | string): Promise<void> {
    if (timingsOrUid && typeof timingsOrUid === 'object' && Object.keys(timingsOrUid).length > 0) {
      this.lastPrayerTimings = { ...this.lastPrayerTimings, ...timingsOrUid };
      try {
        localStorage.setItem(STORAGE_PRAYER_TIMINGS, JSON.stringify(this.lastPrayerTimings));
      } catch {
        // ignore
      }
    }
    const targetUid = typeof timingsOrUid === 'string' && timingsOrUid ? timingsOrUid : auth.currentUser?.uid;
    if (targetUid) {
      await this.syncDeviceProfileToFirestore(targetUid);
    }
  }

  public setActiveChatContext(ctx: { roomId?: string | null; peerUid?: string | null } | null): void {
    const roomId = ctx?.roomId ? String(ctx.roomId).trim() : '';
    const peerUid = ctx?.peerUid ? String(ctx.peerUid).trim() : '';
    if (this.activeChatRoomId === roomId && this.activeChatPeerUid === peerUid) {
      return;
    }
    this.activeChatRoomId = roomId;
    this.activeChatPeerUid = peerUid;
    setNativeActiveChatRoom(roomId, peerUid);
    const visible = typeof document !== 'undefined' && document.visibilityState === 'visible';
    void postActiveChatToSw(roomId, peerUid, visible);
  }

  public clearChatUnreadForRoom(roomId: string): void {
    const clean = String(roomId || '').trim();
    clearNativeChatNotificationsForRoom(clean);
    void clearChatGroupInSw(clean);
  }

  public isViewingChatFor(roomId?: string, senderId?: string, actionUrl?: string): boolean {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    if (document.visibilityState !== 'visible') return false;
    if (!this.activeChatRoomId && !this.activeChatPeerUid) return false;
    const hash = window.location.hash || '';
    const path = window.location.pathname || '';
    if (!hash.includes('/chat') && !path.includes('/chat')) return false;

    let targetRoomId = String(roomId || '').trim();
    if (!targetRoomId && actionUrl) {
      const m = String(actionUrl).match(/[?&]room=([^&#]+)/);
      if (m) {
        try {
          targetRoomId = decodeURIComponent(m[1]);
        } catch {
          targetRoomId = m[1];
        }
      }
    }

    if (this.activeChatRoomId && targetRoomId && this.activeChatRoomId === targetRoomId) {
      return true;
    }
    if (this.activeChatPeerUid) {
      if (senderId && senderId === this.activeChatPeerUid) return true;
      if (
        targetRoomId.startsWith('direct_') &&
        targetRoomId.includes(this.activeChatPeerUid) &&
        this.activeChatRoomId.startsWith('direct_') &&
        this.activeChatRoomId.includes(this.activeChatPeerUid)
      ) {
        return true;
      }
    }
    return false;
  }

  private async registerAndroidPushChannel(uid: string, force = false): Promise<boolean> {
    if (getPlatform() !== 'android') return false;
    if (!uid || !auth.currentUser) return false;
    if (!force && this.registeredAndroidPushUid === uid) return true;
    try {
      const idToken = await auth.currentUser.getIdToken();
      if (!idToken) return false;
      const categories = this.getCategoryReminderSettings();
      const res = await apiFetch('/api/push/register-android-device', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          deviceId: this.getDeviceId(),
          timezoneOffsetMin: -new Date().getTimezoneOffset(),
          prayersEnabled: Boolean(categories.prayers),
        }),
      });
      if (!res.ok) return false;
      const data = await res.json().catch(() => null);
      if (!data?.deviceToken) return false;
      const backendUrl = getProductionApiBaseUrl() || (typeof window !== 'undefined' ? window.location.origin : '');
      const ok = NativeAudioBridge.registerBackgroundPushSync(
        backendUrl,
        String(data.deviceToken),
        Number(data.latestSeq || 0)
      );
      if (ok) {
        this.registeredAndroidPushUid = uid;
      }
      return ok;
    } catch {
      return false;
    }
  }

  private async triggerServerPushToUsers(params: {
    recipientIds: string[];
    title: string;
    body: string;
    type: string;
    actionUrl: string;
    tag?: string;
    postId?: string;
    videoId?: string;
  }): Promise<void> {
    if (!auth.currentUser || !params.recipientIds.length) return;
    try {
      const idToken = await auth.currentUser.getIdToken();
      if (!idToken) return;
      await apiFetch('/api/push/notify-users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          recipientIds: params.recipientIds.slice(0, 100),
          title: params.title.slice(0, 160),
          body: params.body.slice(0, 400),
          type: params.type,
          actionUrl: params.actionUrl.slice(0, 300),
          ...(params.tag ? { tag: params.tag.slice(0, 128) } : {}),
          ...(params.postId ? { postId: params.postId } : {}),
          ...(params.videoId ? { videoId: params.videoId } : {}),
        }),
      });
    } catch {
      // Non-fatal: Firestore inbox notification already delivered
    }
  }

  public async syncAndroidBackgroundPush(fbUser?: any, force = false): Promise<boolean> {
    const uid = fbUser?.uid || auth.currentUser?.uid;
    ensureNativeChannels();
    recordActivity();
    if (force) {
      await this.resyncNativeSchedules(true);
    }
    if (uid) {
      await this.syncDeviceProfileToFirestore(uid);
      void this.registerAndroidPushChannel(uid, force);
    }
    return getReadiness().notificationsEnabled;
  }

  public setOneSignalUser(_userId?: string, _email?: string): void {
    // Legacy OneSignal replaced by native Android AlarmManager + conditional FCM.
  }

  public clearOneSignalUser(): void {
    // Legacy OneSignal replaced by native Android AlarmManager + conditional FCM.
  }

  // ---------------------------------------------------------------------------
  // Core Local + System Alert Dispatch
  // ---------------------------------------------------------------------------

  public notify(
    title: string,
    body: string,
    type: NotificationType = 'system',
    actionUrl?: string,
    extra?: Partial<AppNotification> & { dedupeKey?: string; silent?: boolean },
    _opts?: { immediate?: boolean }
  ): AppNotification {
    const dedupeKey = extra?.dedupeKey;
    const isDuplicate = dedupeKey ? !this.markKeySeen(dedupeKey) : false;

    const notif: AppNotification = {
      id: extra?.id || `notif_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      title: String(title || 'Habibi Sanctuary').trim(),
      body: String(body || '').trim(),
      type,
      timestamp: extra?.timestamp ? new Date(extra.timestamp) : new Date(),
      read: Boolean(extra?.read),
      actionUrl,
      firestoreDocId: extra?.firestoreDocId,
      senderId: extra?.senderId,
      roomId: extra?.roomId,
      postId: extra?.postId,
      videoId: extra?.videoId,
      productId: extra?.productId,
      resId: extra?.resId,
      prayerName: extra?.prayerName,
      prayerTime: extra?.prayerTime,
      imageUrl: extra?.imageUrl,
    };

    const isChatNotif =
      type === 'chat' ||
      (typeof actionUrl === 'string' && actionUrl.includes('/chat') && !actionUrl.includes('tab=requests'));
    const suppressForActiveChat =
      isChatNotif && this.isViewingChatFor(notif.roomId, notif.senderId, notif.actionUrl);

    if (!isDuplicate) {
      if (suppressForActiveChat) {
        notif.read = true;
      }
      this.notifications = [notif, ...this.notifications.filter((n) => n.id !== notif.id)].slice(0, MAX_LOCAL_NOTIFS);
      this.saveLocalState();
      this.emitUpdated();

      if (!extra?.silent && !suppressForActiveChat && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('notification_received', { detail: notif }));
        const coreCat = this.resolveCoreCenterCategory(type, actionUrl, extra?.prayerName);
        if (coreCat) {
          androidNotificationCenter.postEvent({
            id: notif.id,
            category: coreCat,
            title: notif.title,
            body: notif.body,
            actionUrl: actionUrl || '/#/notifications',
            eventKey: dedupeKey || (extra?.firestoreDocId ? `fs:${extra.firestoreDocId}` : undefined),
            senderId: extra?.senderId,
            prayerName: extra?.prayerName,
            prayerTime: extra?.prayerTime,
            createdAtMs: notif.timestamp.getTime(),
            showTray: true,
            recordInbox: true,
          });
        } else {
          const channelId =
            resolveChannelFromActionUrl(actionUrl) ||
            resolveChannelForType(type, { isExactAdhan: Boolean(extra?.prayerName && type === 'prayer') });
          showSystemAlert(notif.title, notif.body, channelId, actionUrl || '/#/notifications');
        }
      }
    }
    return notif;
  }

  // ---------------------------------------------------------------------------
  // Firestore Real-Time Watchers (Direct — zero 302 cookie-wall)
  // ---------------------------------------------------------------------------

  public initAnnouncementWatcher(): void {
    if (this.announcementUnsub) return;

    try {
      const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'), limit(15));
      this.announcementUnsub = onSnapshot(
        q,
        (snap) => {
          snap.docChanges().forEach((change) => {
            if (change.type !== 'added') return;
            const d = change.doc.data() as any;
            const id = change.doc.id;
            if (!this.announcementSeeded) {
              this.markKeySeen(`ann:${id}`);
              return;
            }
            const title = d.title || 'Sanctuary Announcement';
            const body = d.message || d.body || 'Tap to view the latest update from Habibi Sanctuary.';
            this.notify(title, body, 'system', d.actionUrl || '/#/notifications', {
              dedupeKey: `ann:${id}`,
              firestoreDocId: id,
            });
          });
          this.announcementSeeded = true;
        },
        () => {
          // Ignore transient listener error
        }
      );
    } catch {
      // ignore
    }

    if (!this.khatamUnsub) {
      try {
        const kq = query(collection(db, 'khatam_videos'), orderBy('createdAt', 'desc'), limit(15));
        this.khatamUnsub = onSnapshot(
          kq,
          (snap) => {
            snap.docChanges().forEach((change) => {
              if (change.type !== 'added' && change.type !== 'modified') return;
              const d = change.doc.data() as any;
              const id = change.doc.id;
              const version = String(d.updatedAt?.seconds || d.createdAt?.seconds || d.createdAt || id);
              const key = `khatam:${id}:${change.type}:${version}`;
              if (!this.khatamSeeded) {
                this.markKeySeen(key);
                return;
              }
              const isEdit = change.type === 'modified';
              this.notify(
                isEdit ? `Khatam Updated: ${d.title || 'Video'}` : `New Khatam Video: ${d.title || 'Watch Now'}`,
                d.speaker ? `By ${d.speaker}. Tap to watch in Khatam Journey.` : 'Tap to watch in Khatam Journey.',
                'khatam',
                `/#/khatam?video=${encodeURIComponent(id)}`,
                { dedupeKey: key, videoId: id, imageUrl: d.thumbnailUrl }
              );
            });
            this.khatamSeeded = true;
          },
          () => {
            // ignore
          }
        );
      } catch {
        // ignore
      }
    }
  }

  public initUserNotificationsWatcher(uid?: string): void {
    const targetUid = uid || auth.currentUser?.uid;
    if (!targetUid) return;
    if (this.watchedUid === targetUid && this.userNotifUnsub) return;

    this.stopUserNotificationsWatcher();
    this.watchedUid = targetUid;
    this.userNotifSeeded = false;

    const handleSnap = (snap: any) => {
      const incoming = snap.docChanges().filter((c: any) => c.type === 'added');
      incoming.sort((a: any, b: any) => {
        const ta = a.doc.data()?.createdAt?.toMillis?.() || 0;
        const tb = b.doc.data()?.createdAt?.toMillis?.() || 0;
        return ta - tb;
      });
      incoming.forEach((change: any) => {
        const d = change.doc.data() as any;
        const docId = change.doc.id;
        const ts = d.createdAt?.toDate ? d.createdAt.toDate() : new Date();
        const isAlreadyLocal = this.notifications.some((n) => n.firestoreDocId === docId);

        if (isAlreadyLocal) return;

        this.notify(
          d.title || 'Habibi Sanctuary',
          d.body || d.message || 'You have a new update.',
          (d.type as NotificationType) || 'community',
          d.actionUrl || '/#/notifications',
          {
            id: `fs_${docId}`,
            firestoreDocId: docId,
            senderId: d.senderId,
            roomId: d.roomId,
            timestamp: ts,
            read: Boolean(d.read),
            postId: d.postId,
            videoId: d.videoId,
            productId: d.productId,
            dedupeKey: `fs:${docId}`,
            // Initial load populates inbox silently — never spam pop-ups just because user opened the app
            silent: !this.userNotifSeeded,
          }
        );
      });
      this.userNotifSeeded = true;
    };

    try {
      const q = query(
        collection(db, 'notifications'),
        where('recipientId', '==', targetUid),
        orderBy('createdAt', 'desc'),
        limit(40)
      );
      this.userNotifUnsub = onSnapshot(q, handleSnap, () => {
        // Fallback when composite index (recipientId + createdAt) is missing
        if (this.watchedUid !== targetUid) return;
        try {
          const fallbackQ = query(
            collection(db, 'notifications'),
            where('recipientId', '==', targetUid),
            limit(60)
          );
          this.userNotifUnsub = onSnapshot(fallbackQ, handleSnap, () => {
            // ignore
          });
        } catch {
          // ignore
        }
      });
    } catch {
      try {
        const fallbackQ = query(
          collection(db, 'notifications'),
          where('recipientId', '==', targetUid),
          limit(60)
        );
        this.userNotifUnsub = onSnapshot(fallbackQ, handleSnap, () => {
          // ignore
        });
      } catch {
        // ignore
      }
    }
  }

  public stopUserNotificationsWatcher(): void {
    if (this.userNotifUnsub) {
      try {
        this.userNotifUnsub();
      } catch {
        // ignore
      }
      this.userNotifUnsub = null;
    }
    this.watchedUid = null;
  }

  // ---------------------------------------------------------------------------
  // Scheduling (100% offline-reliable via Android AlarmManager)
  // ---------------------------------------------------------------------------

  public async resyncAllSchedules(timings?: Record<string, string>, isRamadanActive?: boolean): Promise<void> {
    if (timings && Object.keys(timings).length > 0) {
      this.lastPrayerTimings = { ...this.lastPrayerTimings, ...timings };
      try {
        localStorage.setItem(STORAGE_PRAYER_TIMINGS, JSON.stringify(this.lastPrayerTimings));
      } catch {
        // ignore
      }
    }
    if (typeof isRamadanActive === 'boolean') {
      this.lastRamadanActive = isRamadanActive;
    }
    await this.resyncNativeSchedules(true);
  }

  public async resyncNativeSchedules(force = false): Promise<void> {
    if (!this.activeUid && !auth.currentUser?.uid) return;
    const now = Date.now();
    if (!force && now - this.lastResyncMs < 60_000) return;
    this.lastResyncMs = now;

    this.scheduleQueue = this.scheduleQueue
      .then(async () => {
        // Yield a frame so active button taps and route transitions never stall behind AlarmManager JNI calls
        await new Promise((resolve) => setTimeout(resolve, 0));
        ensureNativeChannels();
        recordActivity();

        if (Object.keys(this.lastPrayerTimings).length === 0) {
          try {
            const cached =
              localStorage.getItem(STORAGE_PRAYER_TIMINGS) ||
              localStorage.getItem('sanctuary_last_prayer_times');
            if (cached) this.lastPrayerTimings = JSON.parse(cached) || {};
          } catch {
            // ignore
          }
        }

        const prefs = this.getCategoryReminderSettings();
        const batch: ReturnType<typeof buildDailyAdhkarAlarms> = [];

        if (Object.keys(this.lastPrayerTimings).length > 0) {
          this.persistPrayerConfigNatively(this.lastPrayerTimings);
          if (prefs.prayers) {
            cancelAlarmsByPrefix('prayer-');
            batch.push(...buildPrayerAlarms(this.lastPrayerTimings));
          } else {
            cancelAlarmsByPrefix('prayer-');
            void cancelSwPrayerAlarms();
          }
          if (prefs.tahajjud) {
            cancelAlarmsByPrefix('tahajjud-exact-');
            batch.push(...buildTahajjudAlarms(this.lastPrayerTimings));
          }
          if (prefs.ramadan && this.lastRamadanActive) {
            cancelAlarmsByPrefix('ramadan-');
            batch.push(...buildRamadanAlarms(this.lastPrayerTimings, this.lastRamadanActive));
          } else {
            cancelAlarmsByPrefix('ramadan-');
          }
        }
        if (prefs.adhkar) {
          cancelAlarmsByPrefix('adhkar-');
          batch.push(...buildDailyAdhkarAlarms());
        }
        if (prefs.hadith) {
          cancelAlarmsByPrefix('hadith-');
          cancelAlarmsByPrefix('dhikr-');
          cancelAlarmsByPrefix('gratitude-');
          batch.push(...buildOfflineHadithAndDhikrAlarms());
        } else {
          cancelAlarmsByPrefix('hadith-');
          cancelAlarmsByPrefix('dhikr-');
          cancelAlarmsByPrefix('gratitude-');
        }
        if (prefs.sunnahfast) {
          cancelAlarmsByPrefix('sunnahfast-');
          batch.push(...buildSunnahFastingAlarms());
        } else {
          cancelAlarmsByPrefix('sunnahfast-');
        }
        if (prefs.whitedays) {
          cancelAlarmsByPrefix('whitedays-');
          batch.push(...buildWhiteDaysAlarms());
        }
        if (prefs.islamicdays) {
          cancelAlarmsByPrefix('islamicday-');
          batch.push(...buildSpecialIslamicDaysAlarms());
        }
        if (prefs.jumuah) {
          cancelAlarmsByPrefix('jumuah-');
          batch.push(...buildJumuahAlarms());
        } else {
          cancelAlarmsByPrefix('jumuah-');
        }
        if (prefs.quran) {
          cancelAlarmsByPrefix('quran-');
          batch.push(...buildDailyQuranAndStreakAlarms());
        } else {
          cancelAlarmsByPrefix('quran-');
        }
        if (prefs.rewards) {
          cancelAlarmsByPrefix('rewards-');
          batch.push(...buildDailyRewardsAlarms());
        } else {
          cancelAlarmsByPrefix('rewards-');
        }
        if (prefs.khatam) {
          cancelAlarmsByPrefix('khatam-daily-');
          batch.push(...buildDailyKhatamAlarms());
        }
        if (prefs.noortalk) {
          cancelAlarmsByPrefix('noortalk-daily-');
          batch.push(...buildDailyNoorTalkAlarms());
        }
        if (prefs.premium) {
          cancelAlarmsByPrefix('premium-');
          batch.push(...buildPremiumAlarms(this.lastPremiumStatus));
        }
        if (prefs.inactivity) {
          batch.push(...buildInactivityAlarms(Date.now()));
        } else {
          cancelAlarmsByPrefix('inactivity-');
        }
        try {
          const firdausDailyEnabled = localStorage.getItem('habibi_firdaus_daily_reminder') !== 'false';
          cancelAlarmsByPrefix('firdaus-daily-');
          if (firdausDailyEnabled) {
            batch.push(...buildDailyFirdausReminderAlarms());
          }
        } catch {
          batch.push(...buildDailyFirdausReminderAlarms());
        }
        try {
          const kidsDailyEnabled = localStorage.getItem('habibi_kids_daily_reminders') !== 'false';
          cancelAlarmsByPrefix('kids-daily-');
          if (kidsDailyEnabled) {
            batch.push(...buildDailyKidsVideoReminderAlarms());
          }
        } catch {
          batch.push(...buildDailyKidsVideoReminderAlarms());
        }

        if (batch.length > 0) {
          await scheduleAlarms(batch);
        } else {
          ensureOfflinePack();
        }
      })
      .catch(() => {
        // Keep queue alive for subsequent calls
      });

    await this.scheduleQueue;
  }

  public async checkMissedOrDueNotifications(): Promise<void> {
    recordActivity();
    await this.resyncNativeSchedules(false);
  }

  public persistPrayerConfigNatively(timings?: Record<string, string>): void {
    if (!this.activeUid && !auth.currentUser?.uid) return;
    const target = timings && Object.keys(timings).length > 0 ? timings : this.lastPrayerTimings;
    if (!target || Object.keys(target).length === 0) return;
    const prayersAllowed = this.getCategoryReminderSettings().prayers !== false;
    let enabledFlags: Record<string, boolean> = {
      Global: prayersAllowed,
      Fajr: true,
      Dhuhr: true,
      Asr: true,
      Maghrib: true,
      Isha: true,
      Adhan: prayersAllowed,
    };
    try {
      const raw = localStorage.getItem('prayer-reminders');
      if (raw) {
        const parsed = JSON.parse(raw);
        enabledFlags = {
          ...enabledFlags,
          ...parsed,
          Global: prayersAllowed && parsed.Global !== false,
          Adhan: prayersAllowed && parsed.Adhan !== false,
        };
      }
    } catch {
      // ignore
    }
    saveNativePrayerTimings(target, getSelectedAdhanUrl(), enabledFlags);
    let tahajjudOffset = 0;
    let tahajjudOffsetMode = 'last_third';
    let tahajjudCustomTime = '';
    try {
      const rawOffset = localStorage.getItem('tahajjud_offset_minutes');
      if (rawOffset) tahajjudOffset = Number(rawOffset) || 0;
      const rawSettings = localStorage.getItem('tahajjud-reminder-settings');
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings);
        if (parsed?.offset) tahajjudOffsetMode = String(parsed.offset);
        if (typeof parsed?.customTime === 'string') tahajjudCustomTime = parsed.customTime.trim();
      }
    } catch {
      // ignore
    }
    androidNotificationCenter.saveTahajjudConfig(
      { ...target, _tahajjudOffsetMode: tahajjudOffsetMode, _tahajjudCustomTime: tahajjudCustomTime },
      tahajjudOffset,
      getSelectedAdhanUrl()
    );
  }

  public getSavedPrayerTimings(): Record<string, string> {
    if (Object.keys(this.lastPrayerTimings).length > 0) return { ...this.lastPrayerTimings };
    try {
      const raw =
        localStorage.getItem(STORAGE_PRAYER_TIMINGS) ||
        localStorage.getItem('sanctuary_last_prayer_times');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore
    }
    return {};
  }

  public async schedulePrayerNotifications(timings: Record<string, string>): Promise<void> {
    if (timings && Object.keys(timings).length > 0) {
      this.lastPrayerTimings = { ...this.lastPrayerTimings, ...timings };
      try {
        localStorage.setItem(STORAGE_PRAYER_TIMINGS, JSON.stringify(this.lastPrayerTimings));
      } catch {
        // ignore
      }
    }
    if (!this.activeUid && !auth.currentUser?.uid) return;
    this.persistPrayerConfigNatively(this.lastPrayerTimings);
    if (!this.getCategoryReminderSettings().prayers) {
      cancelAlarmsByPrefix('prayer-');
      void cancelSwPrayerAlarms();
      return;
    }
    cancelAlarmsByPrefix('prayer-');
    await scheduleAlarms(buildPrayerAlarms(this.lastPrayerTimings));
  }

  public async scheduleTahajjudNotifications(timings: Record<string, string> = {}): Promise<void> {
    if (!this.activeUid && !auth.currentUser?.uid) return;
    if (!this.getCategoryReminderSettings().tahajjud) return;
    const merged = { ...this.lastPrayerTimings, ...(timings || {}) };
    let tahajjudOffset = 0;
    let tahajjudOffsetMode = 'last_third';
    let tahajjudCustomTime = '';
    try {
      const rawOffset = localStorage.getItem('tahajjud_offset_minutes');
      if (rawOffset) tahajjudOffset = Number(rawOffset) || 0;
      const rawSettings = localStorage.getItem('tahajjud-reminder-settings');
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings);
        if (parsed?.offset) tahajjudOffsetMode = String(parsed.offset);
        if (typeof parsed?.customTime === 'string') tahajjudCustomTime = parsed.customTime.trim();
      }
    } catch {
      // ignore
    }
    androidNotificationCenter.saveTahajjudConfig(
      { ...merged, _tahajjudOffsetMode: tahajjudOffsetMode, _tahajjudCustomTime: tahajjudCustomTime },
      tahajjudOffset,
      getSelectedAdhanUrl()
    );
    cancelAlarmsByPrefix('tahajjud-exact-');
    await scheduleAlarms(buildTahajjudAlarms(merged));
  }

  public async scheduleTahajjudSnooze(minutes = 10): Promise<void> {
    const mins = Math.max(1, Math.min(60, Number(minutes) || 10));
    const triggerAtMs = Date.now() + mins * 60_000;
    const timeLabel = new Date(triggerAtMs).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    cancelAlarmsByPrefix('tahajjud-snooze-');
    await scheduleAlarms([
      {
        key: 'tahajjud-snooze-active',
        triggerAtMs,
        title: `Tahajjud Snooze (${timeLabel})`,
        body: `Your ${mins}-minute snooze is complete. Rise for Qiyam Al-Layl.`,
        channelId: ANDROID_CHANNELS.TAHAJJUD,
        actionUrl: `/?tahajjud=ringing&time=${encodeURIComponent(timeLabel)}#/resources?resId=adhkar&category=sleep`,
        prayerName: 'Tahajjud',
        prayerTime: timeLabel,
        useAlarmClock: true,
      },
    ]);
  }

  public async schedulePrayerCheckSnooze(prayerName: string, minutes = 10): Promise<void> {
    const mins = Math.max(1, Math.min(60, Number(minutes) || 10));
    const triggerAtMs = Date.now() + mins * 60_000;
    const timeLabel = new Date(triggerAtMs).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    cancelAlarmsByPrefix(`prayer-check-snooze-${prayerName.toLowerCase()}`);
    await scheduleAlarms([
      {
        key: `prayer-check-snooze-${prayerName.toLowerCase()}`,
        triggerAtMs,
        title: `Have you prayed ${prayerName}?`,
        body: `Your ${mins}-minute reminder is up! Take a calm pause and complete ${prayerName} (${timeLabel}).`,
        channelId: ANDROID_CHANNELS.PRAYERS,
        actionUrl: `/?prayerCheck=${encodeURIComponent(prayerName)}&time=${encodeURIComponent(timeLabel)}#/prayers`,
        prayerName,
        prayerTime: timeLabel,
        useAlarmClock: false,
      },
    ]);
  }

  public cancelPrayerCheckSnooze(prayerName: string): void {
    cancelAlarmsByPrefix(`prayer-check-snooze-${prayerName.toLowerCase()}`);
  }

  public async scheduleWhiteDaysNotifications(): Promise<void> {
    if (!this.getCategoryReminderSettings().whitedays) return;
    cancelAlarmsByPrefix('whitedays-');
    await scheduleAlarms(buildWhiteDaysAlarms());
  }

  public async scheduleSpecialIslamicDaysNotifications(): Promise<void> {
    if (!this.getCategoryReminderSettings().islamicdays) return;
    cancelAlarmsByPrefix('islamicday-');
    await scheduleAlarms(buildSpecialIslamicDaysAlarms());
  }

  public async scheduleRamadanNotifications(timings: Record<string, string> = {}, isRamadanActive = false): Promise<void> {
    this.lastRamadanActive = Boolean(isRamadanActive);
    if (!this.getCategoryReminderSettings().ramadan || !isRamadanActive) {
      cancelAlarmsByPrefix('ramadan-');
      return;
    }
    cancelAlarmsByPrefix('ramadan-');
    await scheduleAlarms(buildRamadanAlarms({ ...this.lastPrayerTimings, ...(timings || {}) }, isRamadanActive));
  }

  public async scheduleDailyAdhkarAndDuaReminders(): Promise<void> {
    if (!this.getCategoryReminderSettings().adhkar) return;
    cancelAlarmsByPrefix('adhkar-');
    await scheduleAlarms(buildDailyAdhkarAlarms());
  }

  public async scheduleDailyKhatamNotifications(): Promise<void> {
    if (!this.getCategoryReminderSettings().khatam) return;
    cancelAlarmsByPrefix('khatam-daily-');
    await scheduleAlarms(buildDailyKhatamAlarms());
  }

  public async scheduleDailyNoorTalkNotifications(): Promise<void> {
    if (!this.getCategoryReminderSettings().noortalk) return;
    cancelAlarmsByPrefix('noortalk-daily-');
    await scheduleAlarms(buildDailyNoorTalkAlarms());
  }

  public async scheduleJumuahNotifications(): Promise<void> {
    if (!this.getCategoryReminderSettings().jumuah) {
      cancelAlarmsByPrefix('jumuah-');
      return;
    }
    cancelAlarmsByPrefix('jumuah-');
    await scheduleAlarms(buildJumuahAlarms());
  }

  public async scheduleDailyQuranAndStreakNotifications(): Promise<void> {
    if (!this.getCategoryReminderSettings().quran) {
      cancelAlarmsByPrefix('quran-');
      return;
    }
    cancelAlarmsByPrefix('quran-');
    await scheduleAlarms(buildDailyQuranAndStreakAlarms());
  }

  public async scheduleDailyRewardsNotifications(): Promise<void> {
    if (!this.getCategoryReminderSettings().rewards) {
      cancelAlarmsByPrefix('rewards-');
      return;
    }
    cancelAlarmsByPrefix('rewards-');
    await scheduleAlarms(buildDailyRewardsAlarms());
  }

  public async schedulePremiumPaymentNotifications(): Promise<void> {
    if (!this.getCategoryReminderSettings().premium) return;
    cancelAlarmsByPrefix('premium-');
    await scheduleAlarms(buildPremiumAlarms(this.lastPremiumStatus));
  }

  public async scheduleDailyFirdausReminders(enabled: boolean): Promise<void> {
    cancelAlarmsByPrefix('firdaus-daily-');
    if (!enabled) return;
    await scheduleAlarms(buildDailyFirdausReminderAlarms());
  }

  public async scheduleDailyKidsReminders(enabled: boolean): Promise<void> {
    cancelAlarmsByPrefix('kids-daily-');
    if (!enabled) return;
    await scheduleAlarms(buildDailyKidsVideoReminderAlarms());
  }

  public async scheduleInactivityReminders(): Promise<void> {
    if (!this.getCategoryReminderSettings().inactivity) {
      cancelAlarmsByPrefix('inactivity-');
      return;
    }
    recordActivity();
    await scheduleAlarms(buildInactivityAlarms(Date.now()));
  }

  // ---------------------------------------------------------------------------
  // Engagement Milestone Celebrations (instant local + Android alert)
  // ---------------------------------------------------------------------------

  public notifyStreakMilestone(streakDays: number): void {
    const milestones = [3, 7, 14, 21, 30, 60, 100, 365];
    if (!milestones.includes(streakDays)) return;
    this.notify(
      `${streakDays}-Day Spiritual Streak!`,
      `Masha'Allah! You stayed consistent for ${streakDays} days in a row. Keep your momentum glowing.`,
      'streak',
      '/#/progress',
      { dedupeKey: `streak-milestone-${streakDays}` }
    );
  }

  public notifySurahCompleted(surahName: string, surahNumber?: number): void {
    this.notify(
      `Completed Surah ${surahName}`,
      'May every letter be light and reward for you. Tap to continue your Quran journey.',
      'khatam',
      surahNumber ? `/#/quran?surah=${surahNumber}` : '/#/quran',
      { dedupeKey: `surah-done-${surahNumber || surahName}-${new Date().toISOString().slice(0, 10)}` }
    );
  }

  public notifyAchievementUnlocked(title: string, rewardLabel?: string): void {
    this.notify(
      `Achievement Unlocked: ${title}`,
      rewardLabel ? `Reward earned: ${rewardLabel}. Tap to inspect your progress.` : 'Tap to view your Sanctuary progress.',
      'reward',
      '/#/progress'
    );
  }

  public async triggerTestEngagementNotification(delaySeconds = 0): Promise<boolean> {
    const granted = await this.requestPermission();
    const title = "Jumu'ah Mubarak · Surah Al-Kahf";
    const body = 'Illuminate your week between two Fridays — tap "Read Surah Kahf" to open directly.';
    const actionUrl = '/#/quran?surah=18';
    if (!granted) {
      this.notify(title, body, 'engagement', actionUrl, { silent: true });
      return false;
    }
    if (delaySeconds > 0) {
      return scheduleTestAlarm(title, body, ANDROID_CHANNELS.ENGAGEMENT, delaySeconds);
    }
    const res = await showSystemAlertAsync(title, body, ANDROID_CHANNELS.ENGAGEMENT, actionUrl);
    this.notify(title, body, 'engagement', actionUrl, { silent: true });
    return res.ok;
  }

  public async updatePremiumReminderStatus(status: PremiumReminderStatus): Promise<void> {
    this.lastPremiumStatus = status;
    await this.schedulePremiumPaymentNotifications();
  }

  public async triggerRamadanWelcomeIfDue(status: RamadanStatus, force = false): Promise<void> {
    if (!status?.isRamadanActive) return;
    const yearKey = String(status.currentHijriYear || new Date().getFullYear());
    try {
      if (!force && localStorage.getItem(STORAGE_RAMADAN_WELCOME) === yearKey) return;
      localStorage.setItem(STORAGE_RAMADAN_WELCOME, yearKey);
    } catch {
      // ignore
    }
    this.notify(
      'Ramadan Mubarak!',
      'May this blessed month bring mercy, barakah, and peace to your home.',
      'ramadan',
      '/#/ramadan',
      { dedupeKey: `ramadan-welcome-${yearKey}` }
    );
  }

  // ---------------------------------------------------------------------------
  // Event Dispatchers (Local + Firestore Recipient Queue)
  // ---------------------------------------------------------------------------

  private async createRemoteNotification(payload: {
    recipientId: string;
    senderId?: string;
    roomId?: string;
    title: string;
    body: string;
    type: NotificationType;
    actionUrl: string;
    postId?: string;
    videoId?: string;
    productId?: string;
  }): Promise<void> {
    if (!payload.recipientId || !auth.currentUser) return;
    if (payload.senderId && payload.senderId === payload.recipientId) return;
    try {
      await addDoc(collection(db, 'notifications'), {
        recipientId: payload.recipientId,
        senderId: payload.senderId || auth.currentUser.uid,
        title: payload.title.slice(0, 140),
        body: payload.body.slice(0, 500),
        type: payload.type,
        actionUrl: payload.actionUrl.slice(0, 300),
        ...(payload.roomId ? { roomId: payload.roomId } : {}),
        ...(payload.postId ? { postId: payload.postId } : {}),
        ...(payload.videoId ? { videoId: payload.videoId } : {}),
        ...(payload.productId ? { productId: payload.productId } : {}),
        read: false,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Non-fatal
    }
  }

  public async sendDirectPushNotification(payload: {
    recipientId: string;
    title: string;
    body: string;
    type?: NotificationType;
    actionUrl?: string;
  }): Promise<void> {
    await this.createRemoteNotification({
      recipientId: payload.recipientId,
      title: payload.title,
      body: payload.body,
      type: payload.type || 'system',
      actionUrl: payload.actionUrl || '/#/notifications',
    });
  }

  public async notifyNewKhatamVideo(
    title: string,
    speaker?: string,
    videoId?: string,
    options?: { thumbnailUrl?: string; broadcastKey?: string; isUpdate?: boolean }
  ): Promise<void> {
    this.notify(
      options?.isUpdate ? `Khatam Updated: ${title}` : `New Khatam Video: ${title}`,
      speaker ? `By ${speaker}. Tap to watch in Khatam Journey.` : 'Tap to watch now in Khatam Journey.',
      'khatam',
      videoId ? `/#/khatam?video=${encodeURIComponent(videoId)}` : '/#/khatam',
      {
        videoId,
        imageUrl: options?.thumbnailUrl,
        dedupeKey: options?.broadcastKey || (videoId ? `khatam-local-${videoId}` : undefined),
      }
    );
  }

  public notifyNewMarketProduct(title: string, priceLabel: string, sellerName: string, productId?: string): void {
    this.notify(
      `New on Halal Suq: ${title}`,
      `${priceLabel} • ${sellerName}`,
      'market',
      productId ? `/#/market?product=${encodeURIComponent(productId)}` : '/#/market',
      { productId }
    );
  }

  public async dispatchMarketOrderNotification(params: {
    sellerIds: string[];
    buyerId?: string;
    orderId: string;
    title: string;
    body: string;
    eventType?:
      | 'market_order'
      | 'seller_order_new'
      | 'seller_payment_sent'
      | 'seller_order_received'
      | 'seller_order_cancelled'
      | 'seller_new_review'
      | 'seller_low_stock'
      | 'seller_out_of_stock'
      | 'seller_payout_update'
      | 'seller_verification';
    actionUrl?: string;
    tag?: string;
  }): Promise<void> {
    const uniqueSellers = Array.from(
      new Set((params.sellerIds || []).filter((id) => Boolean(id) && id !== params.buyerId))
    );
    if (uniqueSellers.length === 0) return;

    const pushType = params.eventType || 'seller_order_new';
    const actionUrl = params.actionUrl || '/#/seller-hub?section=orders';
    const tag = params.tag || `seller-${pushType}-${params.orderId}`;

    void this.triggerServerPushToUsers({
      recipientIds: uniqueSellers,
      title: params.title,
      body: params.body,
      type: pushType,
      actionUrl,
      tag,
    });

    await Promise.all(
      uniqueSellers.map((recipientId) =>
        this.createRemoteNotification({
          recipientId,
          senderId: params.buyerId || 'system',
          title: params.title,
          body: params.body,
          type: 'market',
          actionUrl,
        }).catch(() => {})
      )
    );
  }

  public async dispatchBuyerOrderUpdateNotification(params: {
    buyerId?: string;
    sellerId?: string;
    orderId: string;
    title: string;
    body: string;
    eventType?: 'order_status_update' | 'order_cancelled';
    actionUrl?: string;
  }): Promise<void> {
    if (!params.buyerId || params.buyerId === params.sellerId) return;
    if (params.buyerId.startsWith('guest_') || params.buyerId.startsWith('local_')) return;

    const actionUrl = params.actionUrl || '/#/market?tab=orders';
    const pushType = params.eventType || 'order_status_update';
    void this.triggerServerPushToUsers({
      recipientIds: [params.buyerId],
      title: params.title,
      body: params.body,
      type: pushType,
      actionUrl,
      tag: `order-${pushType}-${params.orderId}`,
    });

    await this.createRemoteNotification({
      recipientId: params.buyerId,
      senderId: params.sellerId || 'system',
      title: params.title,
      body: params.body,
      type: 'market',
      actionUrl,
    }).catch(() => {});
  }

  public sendTestSellerHubAlert(storeName?: string): void {
    const label = storeName?.trim() || 'your Habibi Shop';
    this.notify(
      'Seller Hub Alerts Active',
      `Orders, payments, reviews, cancellations, and low-stock updates for ${label} will arrive on this channel.`,
      'market',
      '/#/seller-hub?section=orders',
      { dedupeKey: `seller-hub-test-alert-${Date.now()}` }
    );
  }

  public notifyNewFeedPost(authorName: string, snippet: string, postId?: string): void {
    this.notify(
      `New NoorTalk from ${authorName}`,
      snippet.slice(0, 140),
      'feed',
      postId ? `/#/feed?postId=${encodeURIComponent(postId)}` : '/#/feed',
      { postId }
    );
  }

  public notifyCommentReply(commenterName: string, replyText: string, postId?: string): void {
    this.notify(
      `${commenterName} replied`,
      replyText.slice(0, 140),
      'community',
      postId ? `/#/feed?postId=${encodeURIComponent(postId)}` : '/#/feed',
      { postId }
    );
  }

  public notifyPrayerReminder(prayerName: string, timeLabel: string, exact = true): void {
    this.notify(
      exact ? `Time for ${prayerName} Prayer` : `${prayerName} in 15 minutes`,
      exact ? `Hayya 'ala as-Salah (${timeLabel}).` : `Prepare for ${prayerName} at ${timeLabel}.`,
      'prayer',
      exact ? `/?athan=${encodeURIComponent(prayerName)}&time=${encodeURIComponent(timeLabel)}#/adhan` : '/#/prayers',
      { prayerName, prayerTime: timeLabel }
    );
  }

  public async dispatchChatMessageNotification(params: {
    recipientIds: string[];
    senderId: string;
    senderName: string;
    text: string;
    roomId: string;
    roomName?: string;
    isGroup?: boolean;
    tag?: string;
  }): Promise<void> {
    const title = params.isGroup && params.roomName ? `${params.senderName} in ${params.roomName}` : params.senderName;
    const body = (params.text || 'Sent a message').slice(0, 160);
    const targets = params.recipientIds.filter((id) => id && id !== params.senderId).slice(0, 50);
    const actionUrl = `/#/chat?room=${encodeURIComponent(params.roomId)}`;
    void this.triggerServerPushToUsers({
      recipientIds: targets,
      title,
      body,
      type: 'chat_message',
      actionUrl,
      tag: params.tag || 'habibi-chat-group',
    });
    await Promise.all(
      targets.map((recipientId) =>
        this.createRemoteNotification({
          recipientId,
          senderId: params.senderId,
          roomId: params.roomId,
          title,
          body,
          type: 'chat',
          actionUrl,
        })
      )
    );
  }

  public async dispatchFirdausGroupNotification(params: {
    senderId: string;
    senderName: string;
    text: string;
    tag?: string;
  }): Promise<void> {
    const title = 'Firdaus Charity Group';
    const snippet = (params.text || 'New message in Firdaus Charity Organisation').slice(0, 160);
    const body = `${params.senderName}: ${snippet}`;
    const tag = params.tag || `firdaus-group-${Date.now()}`;

    if (auth.currentUser) {
      try {
        const idToken = await auth.currentUser.getIdToken();
        if (idToken) {
          await apiFetch('/api/push/notify-users', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              broadcastAll: true,
              roomId: 'group_firdaws_charity',
              title,
              body,
              type: 'chat_message',
              actionUrl: '/#/chat?room=group_firdaws_charity',
              tag,
            }),
          });
        }
      } catch {
        // non-fatal network fallback
      }
    }
  }

  public async dispatchChatRequestNotification(params: {
    recipientId: string;
    senderId: string;
    senderName: string;
    requestId?: string;
  }): Promise<void> {
    const title = 'New Chat Request';
    const body = `${params.senderName} wants to connect with you.`;
    const actionUrl = '/#/chat?tab=requests';
    void this.triggerServerPushToUsers({
      recipientIds: [params.recipientId],
      title,
      body,
      type: 'chat_request',
      actionUrl,
    });
    await this.createRemoteNotification({
      recipientId: params.recipientId,
      senderId: params.senderId,
      title,
      body,
      type: 'community',
      actionUrl,
    });
  }

  public async dispatchChatRequestAcceptedNotification(params: {
    recipientId: string;
    accepterId: string;
    accepterName: string;
    roomId?: string;
  }): Promise<void> {
    const title = 'Chat Request Accepted';
    const body = `${params.accepterName} accepted your connection request.`;
    const actionUrl = params.roomId ? `/#/chat?room=${encodeURIComponent(params.roomId)}` : '/#/chat';
    void this.triggerServerPushToUsers({
      recipientIds: [params.recipientId],
      title,
      body,
      type: 'chat_request_accepted',
      actionUrl,
    });
    await this.createRemoteNotification({
      recipientId: params.recipientId,
      senderId: params.accepterId,
      roomId: params.roomId,
      title,
      body,
      type: 'chat',
      actionUrl,
    });
  }

  public async dispatchFollowNotification(params: {
    recipientId: string;
    followerId: string;
    followerName: string;
    isMutual?: boolean;
  }): Promise<void> {
    if (!params.recipientId || params.recipientId === params.followerId) return;
    const title = params.isMutual ? 'You are now mutual followers' : 'New Follower';
    const body = `${params.followerName} started following you on NoorTalk.`;
    const actionUrl = '/#/feed';
    void this.triggerServerPushToUsers({
      recipientIds: [params.recipientId],
      title,
      body,
      type: params.isMutual ? 'feed_follow_back' : 'feed_follow',
      actionUrl,
      tag: `follow-${params.followerId}-${params.recipientId}`,
    });
    await this.createRemoteNotification({
      recipientId: params.recipientId,
      senderId: params.followerId,
      title,
      body,
      type: 'community',
      actionUrl,
    });
  }

  public async dispatchPostLikeNotification(params: {
    postCreatorId: string;
    likerId: string;
    likerName: string;
    postId: string;
    snippet?: string;
  }): Promise<void> {
    if (!params.postCreatorId || params.postCreatorId === params.likerId) return;
    const title = `${params.likerName} supported your reflection`;
    const body = (params.snippet || 'Tap to view your NoorTalk post.').slice(0, 140);
    const encodedPostId = encodeURIComponent(params.postId);
    const actionUrl = `/#/feed?post=${encodedPostId}&expand=true#post-${encodedPostId}`;
    void this.triggerServerPushToUsers({
      recipientIds: [params.postCreatorId],
      title,
      body,
      type: 'post_like',
      actionUrl,
      postId: params.postId,
      tag: `post-like-${params.postId}-${params.likerId}`,
    });
    await this.createRemoteNotification({
      recipientId: params.postCreatorId,
      senderId: params.likerId,
      title,
      body,
      type: 'feed',
      actionUrl,
      postId: params.postId,
    });
  }

  public async dispatchCommentReactionNotification(params: {
    recipientId: string;
    reactorId: string;
    reactorName: string;
    postId: string;
    reactionLabel: string;
  }): Promise<void> {
    if (!params.recipientId || params.recipientId === params.reactorId) return;
    const title = 'Reaction on your comment';
    const body = `${params.reactorName} reacted with ${params.reactionLabel} to your comment.`;
    const encodedPostId = encodeURIComponent(params.postId);
    const actionUrl = `/#/feed?post=${encodedPostId}&expand=true#post-${encodedPostId}`;
    void this.triggerServerPushToUsers({
      recipientIds: [params.recipientId],
      title,
      body,
      type: 'post_like',
      actionUrl,
      postId: params.postId,
      tag: `comment-react-${params.postId}-${params.reactorId}`,
    });
    await this.createRemoteNotification({
      recipientId: params.recipientId,
      senderId: params.reactorId,
      title,
      body,
      type: 'feed',
      actionUrl,
      postId: params.postId,
    });
  }

  public async dispatchStoryLikeNotification(params: {
    recipientId: string;
    likerId: string;
    likerName: string;
    storyId: string;
    storyCaption?: string;
  }): Promise<void> {
    if (!params.recipientId || params.recipientId === params.likerId) return;
    const title = `${params.likerName} liked your story`;
    const body = (params.storyCaption || 'Tap to view your story on NoorTalk.').slice(0, 140);
    const actionUrl = '/#/feed';
    void this.triggerServerPushToUsers({
      recipientIds: [params.recipientId],
      title,
      body,
      type: 'story_like',
      actionUrl,
      tag: `story-like-${params.storyId}-${params.likerId}`,
    });
    await this.createRemoteNotification({
      recipientId: params.recipientId,
      senderId: params.likerId,
      title,
      body,
      type: 'feed',
      actionUrl,
    });
  }

  public async dispatchStoryCommentNotification(params: {
    recipientId: string;
    commenterId: string;
    commenterName: string;
    storyId: string;
    commentText: string;
  }): Promise<void> {
    if (!params.recipientId || params.recipientId === params.commenterId) return;
    const title = `${params.commenterName} replied to your story`;
    const body = params.commentText.slice(0, 140);
    const actionUrl = '/#/feed';
    void this.triggerServerPushToUsers({
      recipientIds: [params.recipientId],
      title,
      body,
      type: 'story_comment',
      actionUrl,
      tag: `story-comment-${params.storyId}-${params.commenterId}`,
    });
    await this.createRemoteNotification({
      recipientId: params.recipientId,
      senderId: params.commenterId,
      title,
      body,
      type: 'feed',
      actionUrl,
    });
  }

  public async dispatchMarketInquiryNotification(params: {
    sellerId: string;
    buyerId: string;
    buyerName: string;
    listingTitle: string;
    listingId: string;
  }): Promise<void> {
    if (!params.sellerId || params.sellerId === params.buyerId) return;
    const title = `Halal Suq Inquiry: ${params.listingTitle}`;
    const body = `${params.buyerName} sent a message about your listing.`;
    const actionUrl = '/#/chat';
    void this.triggerServerPushToUsers({
      recipientIds: [params.sellerId],
      title,
      body,
      type: 'market_inquiry',
      actionUrl,
      tag: `market-inq-${params.listingId}-${params.buyerId}`,
    });
    await this.createRemoteNotification({
      recipientId: params.sellerId,
      senderId: params.buyerId,
      title,
      body,
      type: 'market',
      actionUrl,
      productId: params.listingId,
    });
  }

  public async sendCommentNotificationToPostCreator(params: {
    postCreatorId: string;
    commenterId: string;
    commenterName: string;
    commentText: string;
    postId: string;
    parentCommentId?: string | null;
    parentCommentAuthorId?: string | null;
  }): Promise<void> {
    const encodedPostId = encodeURIComponent(params.postId);
    const actionUrl = `/#/feed?post=${encodedPostId}&expand=true#post-${encodedPostId}`;
    const body = params.commentText.slice(0, 160);
    const recipients = Array.from(
      new Set(
        [params.postCreatorId, params.parentCommentAuthorId || ''].filter(
          (uid) => Boolean(uid && uid !== params.commenterId)
        )
      )
    );
    if (recipients.length === 0) return;

    await Promise.all(
      recipients.map(async (recipientId) => {
        const isReplyTarget =
          Boolean(params.parentCommentAuthorId) && recipientId === params.parentCommentAuthorId;
        const title = isReplyTarget
          ? `${params.commenterName} replied to your comment`
          : params.parentCommentId
            ? `${params.commenterName} replied on your post`
            : `${params.commenterName} commented on your post`;
        void this.triggerServerPushToUsers({
          recipientIds: [recipientId],
          title,
          body,
          type: isReplyTarget || params.parentCommentId ? 'feed_reply' : 'feed_comment',
          actionUrl,
          postId: params.postId,
          tag: `comment-${params.postId}-${params.commenterId}-${recipientId}`,
        });
        await this.createRemoteNotification({
          recipientId,
          senderId: params.commenterId,
          title,
          body,
          type: 'feed',
          actionUrl,
          postId: params.postId,
        });
      })
    );
  }

  private async getFollowerIds(authorId: string): Promise<string[]> {
    if (!authorId || !auth.currentUser) return [];
    const ids = new Set<string>();
    const [followsRes, userFollowsRes] = await Promise.allSettled([
      getDocs(query(collection(db, 'follows'), where('followingId', '==', authorId), limit(100))),
      getDocs(query(collection(db, 'user_follows'), where('followingId', '==', authorId), limit(100))),
    ]);
    const collect = (res: PromiseSettledResult<any>) => {
      if (res.status !== 'fulfilled' || !res.value?.docs) return;
      res.value.docs.forEach((d: any) => {
        const uid = String(d.data()?.followerId || '').trim();
        if (uid && uid !== authorId) ids.add(uid);
      });
    };
    collect(followsRes);
    collect(userFollowsRes);
    return Array.from(ids).slice(0, 100);
  }

  public async notifyFollowersOfNewPost(params: {
    authorId: string;
    authorName: string;
    postId: string;
    content?: string;
    category?: string;
  }): Promise<void> {
    const followers = await this.getFollowerIds(params.authorId);
    if (followers.length === 0) return;
    const title = `${params.authorName} posted on NoorTalk`;
    const body = (params.content || 'Tap to read this new community reflection.').slice(0, 140);
    const encodedPostId = encodeURIComponent(params.postId);
    const actionUrl = `/#/feed?post=${encodedPostId}&expand=true#post-${encodedPostId}`;
    void this.triggerServerPushToUsers({
      recipientIds: followers,
      title,
      body,
      type: 'feed_new_post',
      actionUrl,
      postId: params.postId,
      tag: `new-post-${params.postId}`,
    });
    await Promise.all(
      followers.map((recipientId) =>
        this.createRemoteNotification({
          recipientId,
          senderId: params.authorId,
          title,
          body,
          type: 'feed',
          actionUrl,
          postId: params.postId,
        })
      )
    );
  }

  public async notifyFollowersOfNewStory(params: {
    authorId: string;
    authorName: string;
    storyId: string;
    caption?: string;
  }): Promise<void> {
    const followers = await this.getFollowerIds(params.authorId);
    if (followers.length === 0) return;
    const title = `${params.authorName} shared a new story`;
    const body = (params.caption || 'Tap to view before it expires.').slice(0, 140);
    const actionUrl = '/#/feed';
    void this.triggerServerPushToUsers({
      recipientIds: followers,
      title,
      body,
      type: 'feed_new_story',
      actionUrl,
      tag: `new-story-${params.storyId}`,
    });
    await Promise.all(
      followers.map((recipientId) =>
        this.createRemoteNotification({
          recipientId,
          senderId: params.authorId,
          title,
          body,
          type: 'feed',
          actionUrl,
        })
      )
    );
  }

  public async dispatchAdminPush(params: {
    recipientIds?: string[] | 'ALL';
    title: string;
    body: string;
    type?: string;
    actionUrl?: string;
    tag?: string;
  }): Promise<{ success: boolean; targeted?: string | number }> {
    if (!auth.currentUser) return { success: false };
    try {
      const idToken = await auth.currentUser.getIdToken();
      if (!idToken) return { success: false };
      const res = await apiFetch('/api/push/admin-broadcast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          recipientIds: params.recipientIds || 'ALL',
          title: params.title.slice(0, 160),
          body: params.body.slice(0, 400),
          type: params.type || 'announcement',
          actionUrl: params.actionUrl || '/#/notifications',
          ...(params.tag ? { tag: params.tag.slice(0, 128) } : {}),
        }),
      });
      if (!res.ok) return { success: false };
      const data = await res.json().catch(() => ({}));
      return { success: true, targeted: data?.targeted };
    } catch {
      return { success: false };
    }
  }

  // ---------------------------------------------------------------------------
  // Built-in Production Test Triggers
  // ---------------------------------------------------------------------------

  public async triggerTestLockScreenDetailed(): Promise<{ ok: boolean; reason?: string; method?: string }> {
    const granted = await this.requestPermission();
    if (!granted) {
      return {
        ok: false,
        reason: 'Notifications permission was not granted. Enable alerts for Habibi Sanctuary in browser/Android Settings.',
      };
    }
    const result = await showSystemAlertAsync(
      'Habibi Sanctuary Alert Test',
      'Your notifications, sound, and lock-screen banner are active.',
      ANDROID_CHANNELS.ANNOUNCEMENTS,
      '/#/notifications'
    );
    this.notify(
      'Habibi Sanctuary Alert Test',
      'Your notifications, sound, and lock-screen banner are active.',
      'system',
      '/#/notifications',
      { silent: true }
    );
    return result;
  }

  public async triggerTestLockScreenNotification(): Promise<boolean> {
    const res = await this.triggerTestLockScreenDetailed();
    return res.ok;
  }

  public async triggerTestClosedAppLoudNotification(delaySeconds = 5): Promise<boolean> {
    const granted = await this.requestPermission();
    if (!granted) return false;
    return scheduleTestAlarm(
      'Closed-App Alarm Test',
      'Habibi Sanctuary woke your device reliably.',
      ANDROID_CHANNELS.ANNOUNCEMENTS,
      delaySeconds
    );
  }

  public async triggerTestClosedAppAthan(delaySeconds = 5, prayerName = 'Fajr'): Promise<boolean> {
    await this.requestPermission();
    const triggerAtMs = Date.now() + Math.max(1, Math.min(60, delaySeconds)) * 1000;
    const count = await scheduleAlarms([
      {
        key: `test-closed-app-adhan-${triggerAtMs}`,
        triggerAtMs,
        title: `Test ${prayerName} Adhan Alarm`,
        body: 'Hayya ‘ala as-Salah — Tap Stop Adhan to silence this test alarm.',
        channelId: ANDROID_CHANNELS.ADHAN,
        actionUrl: `/?athan=${encodeURIComponent(prayerName)}&time=Now#/adhan`,
        prayerName,
        prayerTime: 'Test',
        isExactPrayerAdhan: true,
        useAlarmClock: true,
      },
    ]);
    return count > 0;
  }

  public async triggerTestAdhkarAlarm(delaySeconds = 0, category = 'morning'): Promise<boolean> {
    await this.requestPermission();
    if (delaySeconds > 0) {
      return scheduleTestAlarm(
        `${category.charAt(0).toUpperCase() + category.slice(1)} Adhkar Test`,
        'SubhanAllah wa bihamdihi — your Adhkar reminder channel is ready.',
        ANDROID_CHANNELS.PRAYERS,
        delaySeconds
      );
    }
    return showSystemAlert(
      `${category.charAt(0).toUpperCase() + category.slice(1)} Adhkar Test`,
      'SubhanAllah wa bihamdihi — your Adhkar reminder channel is ready.',
      ANDROID_CHANNELS.PRAYERS,
      `/#/resources?resId=adhkar&category=${encodeURIComponent(category)}`
    );
  }

  public async triggerTestRamadanAlarm(delaySeconds = 0): Promise<boolean> {
    await this.requestPermission();
    if (delaySeconds > 0) {
      return scheduleTestAlarm(
        'Ramadan Suhoor/Iftar Test',
        'Your Ramadan alarm channel is working with sound and lock-screen wake.',
        ANDROID_CHANNELS.PRAYERS,
        delaySeconds
      );
    }
    return showSystemAlert(
      'Ramadan Suhoor/Iftar Test',
      'Your Ramadan alarm channel is working with sound and lock-screen wake.',
      ANDROID_CHANNELS.PRAYERS,
      '/#/ramadan'
    );
  }

  public async triggerTestTahajjudAlarm(delaySeconds = 5): Promise<boolean> {
    await this.requestPermission();
    const triggerAtMs = Date.now() + Math.max(1, Math.min(60, delaySeconds)) * 1000;
    const count = await scheduleAlarms([
      {
        key: `tahajjud-test-${triggerAtMs}`,
        triggerAtMs,
        title: 'Tahajjud Alarm Test',
        body: `Your Tahajjud Qiyam alarm is firing cleanly on Android.`,
        channelId: ANDROID_CHANNELS.PRAYERS,
        actionUrl: '/?tahajjud=ringing&time=Test#/resources?resId=adhkar&category=sleep',
        prayerName: 'Tahajjud',
        prayerTime: 'Test',
        useAlarmClock: true,
      },
    ]);
    return count > 0;
  }

  public async triggerTestWhiteDaysAlarm(delaySeconds = 0): Promise<boolean> {
    await this.requestPermission();
    if (delaySeconds > 0) {
      return scheduleTestAlarm(
        'White Days Fast Test',
        'Reminder: Ayyam al-Beed fasting alert channel is active.',
        ANDROID_CHANNELS.PRAYERS,
        delaySeconds
      );
    }
    return showSystemAlert(
      'White Days Fast Test',
      'Reminder: Ayyam al-Beed fasting alert channel is active.',
      ANDROID_CHANNELS.PRAYERS,
      '/#/prayers'
    );
  }
}

export const notificationService = NotificationService.getInstance();
