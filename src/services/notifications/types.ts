export type NotificationType =
  | 'prayer'
  | 'ramadan'
  | 'hadith'
  | 'adhkar'
  | 'system'
  | 'community'
  | 'tahajjud'
  | 'whitedays'
  | 'islamicdays'
  | 'feed'
  | 'market'
  | 'khatam'
  | 'prayers'
  | 'video'
  | 'premium'
  | 'engagement'
  | 'streak'
  | 'reward'
  | 'chat';

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  type: NotificationType;
  timestamp: Date;
  read: boolean;
  actionUrl?: string;
  firestoreDocId?: string;
  senderId?: string;
  roomId?: string;
  postId?: string;
  videoId?: string;
  productId?: string;
  resId?: string;
  prayerName?: string;
  prayerTime?: string;
  imageUrl?: string;
}

export type ReminderCategory =
  | 'prayers'
  | 'tahajjud'
  | 'adhkar'
  | 'hadith'
  | 'sunnahfast'
  | 'whitedays'
  | 'islamicdays'
  | 'ramadan'
  | 'jumuah'
  | 'quran'
  | 'rewards'
  | 'khatam'
  | 'noortalk'
  | 'premium'
  | 'inactivity';

export type CategoryReminderSettings = Record<ReminderCategory, boolean>;

export const DEFAULT_CATEGORY_SETTINGS: CategoryReminderSettings = {
  prayers: true,
  tahajjud: true,
  adhkar: true,
  hadith: true,
  sunnahfast: true,
  whitedays: true,
  islamicdays: true,
  ramadan: true,
  jumuah: true,
  quran: true,
  rewards: true,
  khatam: true,
  noortalk: true,
  premium: true,
  inactivity: true,
};

export interface NativeAlarmPayload {
  key: string;
  requestCode?: number;
  triggerAtMs: number;
  title: string;
  body: string;
  channelId: string;
  actionUrl?: string;
  prayerName?: string;
  prayerTime?: string;
  isExactPrayerAdhan?: boolean;
  useAlarmClock?: boolean;
  adhanUrl?: string;
}

export interface NativeBackgroundReadiness {
  platform: 'android' | 'ios' | 'web';
  sdkInt: number;
  notificationsEnabled: boolean;
  postNotifGranted: boolean;
  exactAlarmsGranted: boolean;
  fullScreenIntentGranted: boolean;
  batteryUnrestricted: boolean;
  savedAlarmsCount: number;
  fcmConfigured: boolean;
  fcmTokenPresent: boolean;
  channels: Record<string, { importance: number; hasSound: boolean; soundUri: string; blocked?: boolean }>;
  bridgeVersion?: number;
  lastAlarmStatus?: string;
  lastAlarmError?: string;
  swRegistered?: boolean;
  webPushSubscribed?: boolean;
  // Backward-compatibility fields consumed by existing views
  livePushRunning: boolean;
  pushConfigured: boolean;
  pushLastStatus?: string;
  pushLastError?: string;
}

export interface PremiumReminderStatus {
  isPremium: boolean;
  trialExpired?: boolean;
  trialDaysLeft?: number;
  expiresAt?: string | number | Date | null;
  isLifetime?: boolean;
}
