import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { NativeAudioBridge } from '../nativeAudioService.ts';
import type { NativeAlarmPayload, NativeBackgroundReadiness } from './types.ts';
import { ANDROID_CHANNELS } from './channels.ts';

function isNativeAndroid(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return NativeAudioBridge.isAndroidNative();
  }
}

export function getPlatform(): 'android' | 'ios' | 'web' {
  try {
    if (Capacitor.isNativePlatform()) {
      return Capacitor.getPlatform() === 'ios' ? 'ios' : 'android';
    }
  } catch {
    // ignore
  }
  return NativeAudioBridge.isAndroidNative() ? 'android' : 'web';
}

export function ensureNativeChannels(): void {
  if (!isNativeAndroid()) return;
  NativeAudioBridge.ensureNotificationChannels();
}

export function recordActivity(): void {
  if (!isNativeAndroid()) return;
  NativeAudioBridge.recordAppActivity();
}

export function setNativeUserSignedIn(signedIn: boolean): void {
  if (!isNativeAndroid()) return;
  NativeAudioBridge.setUserSignedIn(signedIn);
}

export function setNativeActiveChatRoom(roomId: string, peerUid: string): void {
  if (!isNativeAndroid()) return;
  NativeAudioBridge.setActiveChatRoom(roomId, peerUid);
}

export function clearNativeChatNotificationsForRoom(roomId: string): void {
  if (!isNativeAndroid()) return;
  NativeAudioBridge.clearChatNotificationsForRoom(roomId);
}

export async function postActiveChatToSw(roomId: string, peerUid: string, visible: boolean): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = await getActiveSwRegistration();
    reg?.active?.postMessage({ type: 'SET_ACTIVE_CHAT', roomId, peerUid, visible });
  } catch {}
}

export async function clearChatGroupInSw(roomId: string): Promise<void> {
  try {
    const raw = localStorage.getItem('sanctuary_chat_group_unread_v1');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const remaining = roomId ? parsed.filter((m: any) => m.roomId !== roomId && m.roomKey !== roomId) : [];
        localStorage.setItem('sanctuary_chat_group_unread_v1', JSON.stringify(remaining));
      }
    }
  } catch {}
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = await getActiveSwRegistration();
    reg?.active?.postMessage({ type: 'CLEAR_CHAT_NOTIFS', roomId });
  } catch {}
}

export function setNativeCategoryEnabled(category: string, enabled: boolean): void {
  if (!isNativeAndroid()) return;
  NativeAudioBridge.setNotificationCategoryEnabled(category, enabled);
}

export function ensureOfflinePack(): number {
  if (!isNativeAndroid()) return 0;
  return NativeAudioBridge.ensureOfflineNotificationPack();
}

export function saveNativePrayerTimings(
  timings: Record<string, string>,
  adhanUrl: string,
  enabledFlags: Record<string, boolean>
): number {
  if (!isNativeAndroid()) return 0;
  return NativeAudioBridge.saveNativePrayerTimings(timings, adhanUrl, enabledFlags);
}

export function cancelAlarmsByPrefix(prefix: string): boolean {
  if (!isNativeAndroid()) return false;
  return NativeAudioBridge.cancelNativeAlarmsByPrefix(prefix);
}

export async function cancelSwPrayerAlarms(): Promise<void> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const reg = await getActiveSwRegistration();
    reg?.active?.postMessage({ type: 'CANCEL_PRAYER_NOTIFICATIONS' });
  } catch {
    // ignore
  }
}

export async function cleanupLegacyNativeSystem(): Promise<{
  success: boolean;
  servicesStopped: number;
  receiversDisabled: number;
  alarmsCancelled: number;
  prefsCleared: number;
  channelsDeleted: number;
  localPendingCancelled: number;
}> {
  let localPendingCancelled = 0;
  try {
    if (Capacitor.isNativePlatform()) {
      const pending = await LocalNotifications.getPending();
      if (pending?.notifications?.length) {
        localPendingCancelled = pending.notifications.length;
        await LocalNotifications.cancel({
          notifications: pending.notifications.map((n) => ({ id: n.id })),
        });
      }
      await LocalNotifications.removeAllDeliveredNotifications().catch(() => {});
    }
  } catch {
    // ignore if plugin unavailable
  }

  if (!isNativeAndroid()) {
    return {
      success: true,
      servicesStopped: 0,
      receiversDisabled: 0,
      alarmsCancelled: 0,
      prefsCleared: 0,
      channelsDeleted: 0,
      localPendingCancelled,
    };
  }

  const report = NativeAudioBridge.cleanupLegacyNotificationSystem();
  return {
    success: Boolean(report?.success ?? true),
    servicesStopped: Number(report?.servicesStopped || 0),
    receiversDisabled: Number(report?.receiversDisabled || 0),
    alarmsCancelled: Number(report?.alarmsCancelled || 0),
    prefsCleared: Number(report?.prefsCleared || 0),
    channelsDeleted: Number(report?.channelsDeleted || 0),
    localPendingCancelled,
  };
}

async function getActiveSwRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    const existing = await navigator.serviceWorker.getRegistration();
    if (existing?.active) return existing;
    const ready = await Promise.race<ServiceWorkerRegistration | null>([
      navigator.serviceWorker.ready,
      new Promise((resolve) => setTimeout(() => resolve(null), 1500)),
    ]);
    return ready?.active ? ready : null;
  } catch {
    return null;
  }
}

export async function subscribeWebPush(
  apiBaseUrl: string,
  userId?: string,
  profile?: {
    timezoneOffsetMin?: number;
    lat?: number;
    lng?: number;
    prayerMethod?: string;
    prayersEnabled?: boolean;
  }
): Promise<boolean> {
  if (isNativeAndroid() || typeof window === 'undefined' || !('PushManager' in window)) {
    return false;
  }
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
    return false;
  }
  try {
    const reg = await getActiveSwRegistration();
    if (!reg) return false;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      const keyRes = await fetch(`${apiBaseUrl}/api/push/vapid-public-key`);
      if (!keyRes.ok) return false;
      const keyData = await keyRes.json();
      const publicKey = String(keyData?.publicKey || '').trim();
      if (!publicKey) return false;
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }
    if (!sub) return false;
    const saveRes = await fetch(`${apiBaseUrl}/api/push/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subscription: sub.toJSON(),
        userId: userId || undefined,
        ...(profile || {}),
      }),
    });
    return saveRes.ok;
  } catch {
    return false;
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function scheduleAlarms(alarms: NativeAlarmPayload[]): Promise<number> {
  if (!Array.isArray(alarms) || alarms.length === 0) return 0;
  const now = Date.now();
  const future = alarms.filter((a) => Number.isFinite(a.triggerAtMs) && a.triggerAtMs > now + 500);
  if (future.length === 0) return 0;

  if (isNativeAndroid()) {
    const ok = NativeAudioBridge.scheduleNativeAlarms(future);
    if (ok) return future.length;
  }

  if (Capacitor.isNativePlatform()) {
    try {
      await LocalNotifications.schedule({
        notifications: future.slice(0, 64).map((a, idx) => ({
          id: a.requestCode && a.requestCode > 0 ? a.requestCode : 50000 + Math.floor(Math.abs(hashKey(a.key)) % 800000) + idx,
          title: a.title,
          body: a.body,
          schedule: { at: new Date(a.triggerAtMs), allowWhileIdle: true },
          channelId: a.channelId || ANDROID_CHANNELS.ANNOUNCEMENTS,
          extra: { actionUrl: a.actionUrl || '/#/notifications' },
        })),
      });
      return Math.min(future.length, 64);
    } catch {
      return 0;
    }
  }

  // Web / Mobile Browser / PWA: sync scheduled alarms to the active Service Worker
  const reg = await getActiveSwRegistration();
  if (reg?.active) {
    try {
      reg.active.postMessage({
        type: 'SCHEDULE_GENERIC_ALARMS',
        alarms: future,
      });
      return future.length;
    } catch {
      return 0;
    }
  }
  return 0;
}

export function scheduleTestAlarm(
  title: string,
  body: string,
  channelId: string = ANDROID_CHANNELS.ANNOUNCEMENTS,
  delaySeconds: number = 5
): boolean {
  const safeDelay = Math.max(2, Math.min(60, delaySeconds));
  if (isNativeAndroid()) {
    return NativeAudioBridge.scheduleTestAlarm(title, body, channelId, safeDelay);
  }
  if (typeof window !== 'undefined') {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
      return false;
    }
    void getActiveSwRegistration().then((reg) => {
      if (reg?.active) {
        reg.active.postMessage({
          type: 'TEST_CUSTOM_ALARM',
          title,
          body,
          delayMs: safeDelay * 1000,
          actionUrl: '/#/notifications',
          tag: `test-alarm-${Date.now()}`,
        });
      } else {
        window.setTimeout(() => {
          void showSystemAlertAsync(title, body, channelId, '/#/notifications');
        }, safeDelay * 1000);
      }
    });
    return true;
  }
  return false;
}

export async function showSystemAlertAsync(
  title: string,
  body: string,
  channelId: string = ANDROID_CHANNELS.ANNOUNCEMENTS,
  actionUrl: string = '/#/notifications',
  notifId?: number
): Promise<{ ok: boolean; reason?: string; method?: string }> {
  if (isNativeAndroid()) {
    const ok = NativeAudioBridge.showImmediateNotificationNative(title, body, channelId, actionUrl, notifId);
    if (ok) return { ok: true, method: 'android_native' };
    const diag = NativeAudioBridge.getNotificationDiagnostics();
    return {
      ok: false,
      method: 'android_native',
      reason:
        diag?.lastAlarmError ||
        (!diag?.areNotificationsEnabled
          ? 'Notifications are turned off for Habibi Sanctuary in Android Settings.'
          : 'Could not display Android system notification. Check channel sound settings.'),
    };
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return { ok: false, reason: 'This browser does not support system notifications.' };
  }
  if (Notification.permission === 'denied') {
    return { ok: false, reason: 'Notifications are blocked in your browser settings. Allow notifications for this site and retry.' };
  }
  if (Notification.permission !== 'granted') {
    return { ok: false, reason: 'Notification permission has not been granted yet. Tap "Allow Alerts" first.' };
  }

  const isChatGroup = channelId === ANDROID_CHANNELS.MESSAGES;
  let displayTitle = title;
  let displayBody = body;
  let displayActionUrl = actionUrl;
  let tag = `habibi-${channelId}-${notifId || Date.now()}`;

  if (isChatGroup) {
    tag = 'habibi-chat-group';
    try {
      const roomMatch = String(actionUrl || '').match(/[?&]room=([^&#]+)/);
      const roomId = roomMatch ? decodeURIComponent(roomMatch[1]) : '';
      const sender = String(title || 'Habibi Chat').replace(/[💬🤝]/g, '').trim() || 'Habibi Chat';
      const roomKey = roomId || sender.toLowerCase();
      const raw = localStorage.getItem('sanctuary_chat_group_unread_v1');
      const list = raw ? (JSON.parse(raw) || []) : [];
      list.push({ roomKey, roomId, sender, text: String(body || '').slice(0, 160), actionUrl: actionUrl || '/#/chat', ts: Date.now() });
      const trimmed = list.slice(-30);
      localStorage.setItem('sanctuary_chat_group_unread_v1', JSON.stringify(trimmed));
      const chats = new Set(trimmed.map((m: any) => m.roomKey));
      const last = trimmed[trimmed.length - 1];
      const lines = trimmed.slice(-5).map((m: any) => (chats.size === 1 ? m.text : `${m.sender}: ${m.text}`));
      if (chats.size === 1) {
        displayTitle = trimmed.length === 1 ? last.sender : `${last.sender} (${trimmed.length} messages)`;
        displayActionUrl = last.actionUrl || '/#/chat';
      } else {
        displayTitle = `${trimmed.length} new messages from ${chats.size} chats`;
        displayActionUrl = '/#/chat';
      }
      displayBody = lines.join('\n');
    } catch {
      // keep single alert fallback
    }
  }

  const icon = '/habibi-logo.png';

  const reg = await getActiveSwRegistration();
  if (reg && typeof reg.showNotification === 'function') {
    try {
      await reg.showNotification(displayTitle, {
        body: displayBody,
        icon,
        badge: icon,
        tag,
        requireInteraction: false,
        data: { actionUrl: displayActionUrl, type: isChatGroup ? 'chat_group' : undefined },
      });
      return { ok: true, method: 'service_worker' };
    } catch (swErr: any) {
      console.warn('SW showNotification failed, falling back to Notification API:', swErr?.message || swErr);
    }
  }

  try {
    const n = new Notification(displayTitle, {
      body: displayBody,
      icon,
      badge: icon,
      tag,
    });
    n.onclick = () => {
      try {
        window.focus();
        if (actionUrl) {
          window.dispatchEvent(
            new CustomEvent('sanctuary_notification_click', {
              detail: { actionUrl, title, body },
            })
          );
        }
      } catch {
        // ignore
      }
    };
    return { ok: true, method: 'web_notification' };
  } catch (err: any) {
    return {
      ok: false,
      method: 'web_notification',
      reason: err?.message || 'Browser blocked the notification banner.',
    };
  }
}

export function showSystemAlert(
  title: string,
  body: string,
  channelId: string = ANDROID_CHANNELS.ANNOUNCEMENTS,
  actionUrl: string = '/#/notifications',
  notifId?: number
): boolean {
  if (isNativeAndroid()) {
    return NativeAudioBridge.showImmediateNotificationNative(title, body, channelId, actionUrl, notifId);
  }
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
    return false;
  }
  void showSystemAlertAsync(title, body, channelId, actionUrl, notifId);
  return true;
}

export async function requestSystemPermission(): Promise<boolean> {
  if (isNativeAndroid()) {
    NativeAudioBridge.ensureNotificationChannels();
    return NativeAudioBridge.requestNotificationPermissionAsync();
  }
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await LocalNotifications.requestPermissions();
      return res.display === 'granted';
    } catch {
      return false;
    }
  }
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    try {
      const res = await Notification.requestPermission();
      return res === 'granted';
    } catch {
      return false;
    }
  }
  return false;
}

export function getReadiness(): NativeBackgroundReadiness {
  const platform = getPlatform();
  if (platform === 'android') {
    const diag = NativeAudioBridge.getNotificationDiagnostics();
    const fcmConfigured = Boolean(diag?.fcmConfigured);
    return {
      platform: 'android',
      sdkInt: diag?.sdkInt || 0,
      notificationsEnabled: Boolean(diag?.areNotificationsEnabled),
      postNotifGranted: Boolean(diag?.postNotifGranted),
      exactAlarmsGranted: Boolean(diag?.exactAlarmsGranted),
      fullScreenIntentGranted: diag?.fullScreenIntentGranted !== false,
      batteryUnrestricted: Boolean(diag?.batteryIgnored),
      savedAlarmsCount: Number(diag?.savedAlarmsCount || 0),
      fcmConfigured,
      fcmTokenPresent: Boolean(diag?.fcmTokenPresent),
      bridgeVersion: Number(diag?.bridgeVersion || 1),
      lastAlarmStatus: diag?.lastAlarmStatus || '',
      lastAlarmError: diag?.lastAlarmError || '',
      channels: diag?.channels || {},
      livePushRunning: fcmConfigured,
      pushConfigured: fcmConfigured,
      pushLastStatus: fcmConfigured ? 'fcm_ready' : 'local_alarms_active',
      pushLastError: diag?.lastAlarmError || '',
    };
  }

  const supported = typeof window !== 'undefined' && 'Notification' in window;
  const webGranted = supported && Notification.permission === 'granted';
  const webDenied = supported && Notification.permission === 'denied';
  const swRegistered = typeof navigator !== 'undefined' && 'serviceWorker' in navigator && Boolean(navigator.serviceWorker.controller);
  return {
    platform,
    sdkInt: 0,
    notificationsEnabled: webGranted,
    postNotifGranted: webGranted,
    exactAlarmsGranted: true,
    fullScreenIntentGranted: true,
    batteryUnrestricted: true,
    savedAlarmsCount: 0,
    fcmConfigured: false,
    fcmTokenPresent: false,
    swRegistered,
    channels: {},
    livePushRunning: swRegistered,
    pushConfigured: false,
    pushLastStatus: !supported ? 'unsupported' : webDenied ? 'denied' : webGranted ? 'web_ready' : 'prompt',
    pushLastError: !supported
      ? 'This browser does not support notifications.'
      : webDenied
      ? 'Notifications are blocked in your browser site settings.'
      : '',
  };
}

export function openNotificationSettings(): void {
  if (!isNativeAndroid()) return;
  NativeAudioBridge.openAppNotificationSettings();
}

export function openExactAlarmSettings(): void {
  if (!isNativeAndroid()) return;
  NativeAudioBridge.openExactAlarmSettings();
}

export function openFullScreenIntentSettings(): void {
  if (!isNativeAndroid()) return;
  NativeAudioBridge.openFullScreenIntentSettings();
}

export function requestBatteryOptimizationExemption(): void {
  if (!isNativeAndroid()) return;
  NativeAudioBridge.requestIgnoreBatteryOptimizations();
}

function hashKey(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) {
    h = (h * 31 + key.charCodeAt(i)) | 0;
  }
  return h;
}
