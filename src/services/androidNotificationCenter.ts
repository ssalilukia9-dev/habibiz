/**
 * Unified TypeScript facade over the native Android Notification Center
 * (SanctuaryNotificationCenter.java) for the 5 core notification domains:
 *   - chat     (habibi_messages)
 *   - adhan    (habibi_adhan)
 *   - tahajjud (habibi_tahajjud)
 *   - noortalk (habibi_noortalk)
 *   - market   (habibi_seller)
 *
 * Works seamlessly inside the app, outside the app, and when the app is closed
 * on Android APK/AAB, with a clean deduplicated browser fallback on web previews.
 */

export type NotificationCenterCategory = 'chat' | 'adhan' | 'tahajjud' | 'noortalk' | 'market';

export interface NotificationCenterItem {
  id: string;
  category: NotificationCenterCategory | 'general';
  channelId: string;
  title: string;
  body: string;
  actionUrl: string;
  createdAtMs: number;
  read: boolean;
  eventKey?: string;
}

export interface NotificationCenterPreferences {
  chat: boolean;
  adhan: boolean;
  tahajjud: boolean;
  noortalk: boolean;
  market: boolean;
}

export interface NotificationCenterDiagnostics {
  notificationsEnabled: boolean;
  exactAlarmsAllowed: boolean;
  signedIn: boolean;
  unreadCount: number;
  scheduledCount: number;
  inboxCount: number;
  pushConfigured: boolean;
  sdkInt: number;
  isNativeAndroid: boolean;
  preferences: NotificationCenterPreferences;
  channels?: Record<string, { importance: number; hasSound: boolean; blocked: boolean }>;
}

export interface NotificationCenterEventPayload {
  id?: string;
  category: NotificationCenterCategory;
  title: string;
  body: string;
  actionUrl?: string;
  eventKey?: string;
  senderId?: string;
  prayerName?: string;
  prayerTime?: string;
  adhanUrl?: string;
  createdAtMs?: number;
  showTray?: boolean;
  recordInbox?: boolean;
  triggerAlarmService?: boolean;
  isTest?: boolean;
}

interface NativeBridgeNC {
  ncGetInboxJson?: () => string;
  ncGetUnreadCount?: () => number;
  ncMarkRead?: (id: string) => boolean;
  ncMarkAllRead?: () => boolean;
  ncDelete?: (id: string) => boolean;
  ncClearAll?: () => void;
  ncSetCategoryEnabled?: (category: string, enabled: boolean) => void;
  ncGetPreferencesJson?: () => string;
  ncPostEvent?: (jsonPayload: string) => boolean;
  ncSaveTahajjudConfig?: (timingsJson: string, offsetMinutes: number, adhanUrl: string) => number;
  ncTriggerTest?: (category: string, delaySeconds: number) => boolean;
  ncGetDiagnosticsJson?: () => string;
}

const STORAGE_INBOX = 'habibi_nc_inbox_v1';
const STORAGE_PREFS = 'habibi_nc_prefs_v1';
const STORAGE_SEEN = 'habibi_nc_seen_v1';
const MAX_LOCAL_INBOX = 120;
const MAX_LOCAL_SEEN = 200;

const DEFAULT_PREFS: NotificationCenterPreferences = {
  chat: true,
  adhan: true,
  tahajjud: true,
  noortalk: true,
  market: true,
};

type CenterListener = (items: NotificationCenterItem[]) => void;

function getBridge(): NativeBridgeNC | null {
  if (typeof window === 'undefined') return null;
  const b = (window as unknown as { AndroidAudioBridge?: NativeBridgeNC }).AndroidAudioBridge;
  if (b && typeof b.ncPostEvent === 'function') return b;
  return null;
}

function channelForCategory(cat: NotificationCenterCategory): string {
  switch (cat) {
    case 'adhan': return 'habibi_adhan';
    case 'tahajjud': return 'habibi_tahajjud';
    case 'chat': return 'habibi_messages';
    case 'noortalk': return 'habibi_noortalk';
    case 'market': return 'habibi_seller';
  }
}

function loadLocalInbox(): NotificationCenterItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_INBOX);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalInbox(items: NotificationCenterItem[]): void {
  try {
    localStorage.setItem(STORAGE_INBOX, JSON.stringify(items.slice(0, MAX_LOCAL_INBOX)));
  } catch {
    // ignore storage quota errors
  }
}

function loadLocalSeen(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_SEEN);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function markLocalSeen(key: string): boolean {
  if (!key) return true;
  const seen = loadLocalSeen();
  if (seen.includes(key)) return false;
  try {
    localStorage.setItem(STORAGE_SEEN, JSON.stringify([key, ...seen].slice(0, MAX_LOCAL_SEEN)));
  } catch {
    // ignore
  }
  return true;
}

class AndroidNotificationCenterService {
  private listeners = new Set<CenterListener>();

  public isNativeAndroid(): boolean {
    return getBridge() !== null;
  }

  public subscribe(listener: CenterListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(): void {
    const items = this.getInbox();
    this.listeners.forEach((fn) => {
      try {
        fn(items);
      } catch {
        // ignore listener error
      }
    });
  }

  public getPreferences(): NotificationCenterPreferences {
    const bridge = getBridge();
    if (bridge?.ncGetPreferencesJson) {
      try {
        const parsed = JSON.parse(bridge.ncGetPreferencesJson() || '{}');
        return {
          chat: parsed.chat !== false,
          adhan: parsed.adhan !== false,
          tahajjud: parsed.tahajjud !== false,
          noortalk: parsed.noortalk !== false,
          market: parsed.market !== false,
        };
      } catch {
        // fall through
      }
    }
    try {
      const raw = localStorage.getItem(STORAGE_PREFS);
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...DEFAULT_PREFS, ...parsed };
      }
    } catch {
      // ignore
    }
    return { ...DEFAULT_PREFS };
  }

  public setCategoryEnabled(category: NotificationCenterCategory, enabled: boolean): void {
    const bridge = getBridge();
    if (bridge?.ncSetCategoryEnabled) {
      try {
        bridge.ncSetCategoryEnabled(category, enabled);
      } catch {
        // ignore
      }
    }
    try {
      const current = this.getPreferences();
      localStorage.setItem(STORAGE_PREFS, JSON.stringify({ ...current, [category]: enabled }));
    } catch {
      // ignore
    }
    this.emit();
  }

  public getInbox(): NotificationCenterItem[] {
    const bridge = getBridge();
    if (bridge?.ncGetInboxJson) {
      try {
        const parsed = JSON.parse(bridge.ncGetInboxJson() || '[]');
        if (Array.isArray(parsed)) {
          return parsed.map((item) => ({
            id: String(item.id || ''),
            category: item.category || 'general',
            channelId: String(item.channelId || ''),
            title: String(item.title || 'Habibi Sanctuary'),
            body: String(item.body || ''),
            actionUrl: String(item.actionUrl || '/#/notifications'),
            createdAtMs: Number(item.createdAtMs) || Date.now(),
            read: Boolean(item.read),
            eventKey: item.eventKey ? String(item.eventKey) : undefined,
          }));
        }
      } catch {
        // fall through
      }
    }
    return loadLocalInbox();
  }

  public getUnreadCount(): number {
    const bridge = getBridge();
    if (bridge?.ncGetUnreadCount) {
      try {
        return Number(bridge.ncGetUnreadCount()) || 0;
      } catch {
        // fall through
      }
    }
    return loadLocalInbox().filter((i) => !i.read).length;
  }

  public postEvent(payload: NotificationCenterEventPayload): boolean {
    const eventKey = payload.eventKey || '';
    const bridge = getBridge();

    if (bridge?.ncPostEvent) {
      try {
        const ok = Boolean(
          bridge.ncPostEvent(
            JSON.stringify({
              id: payload.id || '',
              category: payload.category,
              channelId: channelForCategory(payload.category),
              title: payload.title,
              body: payload.body,
              actionUrl: payload.actionUrl || '/#/notifications',
              eventKey,
              senderId: payload.senderId || '',
              prayerName: payload.prayerName || '',
              prayerTime: payload.prayerTime || '',
              adhanUrl: payload.adhanUrl || '',
              createdAtMs: payload.createdAtMs || Date.now(),
              showTray: payload.showTray !== false,
              recordInbox: payload.recordInbox !== false,
              triggerAlarmService: Boolean(payload.triggerAlarmService),
              isTest: Boolean(payload.isTest),
            })
          )
        );
        this.emit();
        return ok;
      } catch {
        // fall through to browser fallback
      }
    }

    // Browser / PWA fallback
    if (!payload.isTest && eventKey && !markLocalSeen(eventKey)) {
      return false;
    }

    const prefs = this.getPreferences();
    if (payload.recordInbox !== false) {
      const existing = loadLocalInbox();
      const id = payload.id || `nc_${payload.category}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      if (!existing.some((i) => i.id === id || (eventKey && i.eventKey === eventKey))) {
        const next: NotificationCenterItem[] = [
          {
            id,
            category: payload.category,
            channelId: channelForCategory(payload.category),
            title: payload.title,
            body: payload.body,
            actionUrl: payload.actionUrl || '/#/notifications',
            createdAtMs: payload.createdAtMs || Date.now(),
            read: false,
            eventKey: eventKey || undefined,
          },
          ...existing,
        ].slice(0, MAX_LOCAL_INBOX);
        saveLocalInbox(next);
        this.emit();
      }
    }

    if (payload.showTray === false) return true;
    if (!payload.isTest && !prefs[payload.category]) return false;

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        const n = new Notification(payload.title, {
          body: payload.body,
          tag: eventKey || `habibi-${payload.category}`,
          icon: '/favicon.ico',
        });
        n.onclick = () => {
          window.focus();
          if (payload.actionUrl) {
            const hashPart = payload.actionUrl.includes('#') ? payload.actionUrl.slice(payload.actionUrl.indexOf('#')) : `#${payload.actionUrl}`;
            window.location.hash = hashPart;
          }
          n.close();
        };
        return true;
      } catch {
        return false;
      }
    }
    return true;
  }

  public markRead(id: string): void {
    const bridge = getBridge();
    if (bridge?.ncMarkRead) {
      try {
        bridge.ncMarkRead(id);
      } catch {
        // ignore
      }
    } else {
      const next = loadLocalInbox().map((item) => (item.id === id ? { ...item, read: true } : item));
      saveLocalInbox(next);
    }
    this.emit();
  }

  public markAllRead(): void {
    const bridge = getBridge();
    if (bridge?.ncMarkAllRead) {
      try {
        bridge.ncMarkAllRead();
      } catch {
        // ignore
      }
    } else {
      const next = loadLocalInbox().map((item) => ({ ...item, read: true }));
      saveLocalInbox(next);
    }
    this.emit();
  }

  public deleteItem(id: string): void {
    const bridge = getBridge();
    if (bridge?.ncDelete) {
      try {
        bridge.ncDelete(id);
      } catch {
        // ignore
      }
    } else {
      saveLocalInbox(loadLocalInbox().filter((item) => item.id !== id));
    }
    this.emit();
  }

  public clearAll(): void {
    const bridge = getBridge();
    if (bridge?.ncClearAll) {
      try {
        bridge.ncClearAll();
      } catch {
        // ignore
      }
    } else {
      saveLocalInbox([]);
    }
    this.emit();
  }

  public saveTahajjudConfig(timings: Record<string, string>, offsetMinutes = 0, adhanUrl = ''): number {
    const bridge = getBridge();
    if (!bridge?.ncSaveTahajjudConfig) return 0;
    try {
      return Number(bridge.ncSaveTahajjudConfig(JSON.stringify(timings || {}), offsetMinutes, adhanUrl || '')) || 0;
    } catch {
      return 0;
    }
  }

  public triggerTest(category: NotificationCenterCategory, delaySeconds = 0): boolean {
    const bridge = getBridge();
    if (bridge?.ncTriggerTest) {
      try {
        return Boolean(bridge.ncTriggerTest(category, delaySeconds));
      } catch {
        // fall through
      }
    }

    const sampleMap: Record<NotificationCenterCategory, { title: string; body: string; actionUrl: string }> = {
      chat: {
        title: 'New Message · Test',
        body: 'Assalamu Alaikum! Chat alerts are connected to Notification Center.',
        actionUrl: '/#/chat',
      },
      adhan: {
        title: 'Adhan Alarm Test',
        body: 'Offline Adhan alarm check — swipe, wait 10s, or tap Stop.',
        actionUrl: '/?athan=Test&time=Now#/adhan',
      },
      tahajjud: {
        title: 'Tahajjud Alarm Test',
        body: 'Qiyam Al-Layl wake-up check — tap Snooze 10m or Stop Alarm.',
        actionUrl: '/?tahajjud=ringing&time=Now#/resources?resId=adhkar&category=sleep',
      },
      noortalk: {
        title: 'NoorTalk Community Test',
        body: 'A new reflection was posted on NoorTalk. Tap to view.',
        actionUrl: '/#/feed',
      },
      market: {
        title: 'Habibi Shop · Order Test',
        body: 'New order #TEST received in Seller Hub. Tap to review.',
        actionUrl: '/#/seller-hub?section=orders',
      },
    };

    const sample = sampleMap[category];
    const fire = () =>
      this.postEvent({
        category,
        title: sample.title,
        body: sample.body,
        actionUrl: sample.actionUrl,
        isTest: true,
        showTray: true,
        recordInbox: true,
        eventKey: `test:${category}:${Date.now()}`,
      });

    if (delaySeconds > 0) {
      window.setTimeout(fire, delaySeconds * 1000);
      return true;
    }
    return fire();
  }

  public getDiagnostics(): NotificationCenterDiagnostics {
    const bridge = getBridge();
    if (bridge?.ncGetDiagnosticsJson) {
      try {
        const parsed = JSON.parse(bridge.ncGetDiagnosticsJson() || '{}');
        return {
          notificationsEnabled: Boolean(parsed.notificationsEnabled),
          exactAlarmsAllowed: Boolean(parsed.exactAlarmsAllowed),
          signedIn: Boolean(parsed.signedIn),
          unreadCount: Number(parsed.unreadCount) || 0,
          scheduledCount: Number(parsed.scheduledCount) || 0,
          inboxCount: Number(parsed.inboxCount) || 0,
          pushConfigured: Boolean(parsed.pushConfigured),
          sdkInt: Number(parsed.sdkInt) || 0,
          isNativeAndroid: true,
          preferences: { ...DEFAULT_PREFS, ...(parsed.preferences || {}) },
          channels: parsed.channels,
        };
      } catch {
        // fall through
      }
    }

    const browserAllowed = typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted';
    const inbox = loadLocalInbox();
    return {
      notificationsEnabled: browserAllowed,
      exactAlarmsAllowed: false,
      signedIn: true,
      unreadCount: inbox.filter((i) => !i.read).length,
      scheduledCount: 0,
      inboxCount: inbox.length,
      pushConfigured: false,
      sdkInt: 0,
      isNativeAndroid: false,
      preferences: this.getPreferences(),
    };
  }
}

export const androidNotificationCenter = new AndroidNotificationCenterService();
