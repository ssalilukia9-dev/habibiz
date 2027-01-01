import type { NotificationType } from './types.ts';

/**
 * Mirrors SanctuaryNotificationChannels.java — 9 production Android channels,
 * including dedicated alarm streams for Adhan & Tahajjud and dedicated channels
 * for Chat, NoorTalk, and Habibi Shop (Market / Seller Hub).
 */
export const ANDROID_CHANNELS = {
  ADHAN: 'habibi_adhan',
  TAHAJJUD: 'habibi_tahajjud',
  PRAYERS: 'habibi_prayers',
  MESSAGES: 'habibi_messages',
  NOORTALK: 'habibi_noortalk',
  KHATAM: 'habibi_khatam',
  SELLER_HUB: 'habibi_seller',
  ENGAGEMENT: 'habibi_engagement',
  ANNOUNCEMENTS: 'habibi_announcements',
} as const;

export type AndroidChannelId = typeof ANDROID_CHANNELS[keyof typeof ANDROID_CHANNELS];

export const CHANNEL_LABELS: Record<AndroidChannelId, { label: string; desc: string }> = {
  habibi_adhan: { label: 'Prayer Adhan Alarms', desc: 'Exact offline call-to-prayer alarms with lock-screen wake' },
  habibi_tahajjud: { label: 'Tahajjud Alarms', desc: 'Exact last-third-of-the-night Qiyam alarms with snooze & DND bypass' },
  habibi_prayers: { label: 'Worship Reminders', desc: '15-min prayer alerts, Ramadan, Adhkar & Islamic days' },
  habibi_messages: { label: 'Messages & Chat', desc: 'Grouped direct messages and chat requests' },
  habibi_noortalk: { label: 'NoorTalk Community', desc: 'Posts, stories, replies, likes, and followers' },
  habibi_khatam: { label: 'Kids Section Videos', desc: 'Twice-daily family reminders and new Islamic videos for children' },
  habibi_seller: { label: 'Habibi Shop & Orders', desc: 'Orders, payments, deliveries, cancellations, reviews & stock alerts' },
  habibi_engagement: { label: 'Daily Return Reminders', desc: 'Gentle offline reminders when away for a few days' },
  habibi_announcements: { label: 'Announcements & Pass', desc: 'Sanctuary updates and Pass reminders' },
};

export function resolveChannelForType(
  type: NotificationType | string,
  options?: { isExactAdhan?: boolean; isMessage?: boolean; isInactivity?: boolean }
): AndroidChannelId {
  if (options?.isExactAdhan) return ANDROID_CHANNELS.ADHAN;
  if (options?.isMessage) return ANDROID_CHANNELS.MESSAGES;
  if (options?.isInactivity) return ANDROID_CHANNELS.ENGAGEMENT;

  const t = String(type || '').toLowerCase();
  if (t.includes('tahajjud') || t.includes('qiyam')) return ANDROID_CHANNELS.TAHAJJUD;
  if (t.includes('adhan') || t.includes('athan')) return ANDROID_CHANNELS.ADHAN;
  if (
    t === 'prayer' ||
    t === 'prayers' ||
    t === 'ramadan' ||
    t === 'adhkar' ||
    t === 'hadith' ||
    t === 'whitedays' ||
    t === 'islamicdays'
  ) {
    return ANDROID_CHANNELS.PRAYERS;
  }
  if (
    t.includes('market') ||
    t.includes('seller') ||
    t.includes('order') ||
    t.includes('stock') ||
    t.includes('payout') ||
    t.includes('suq')
  ) {
    return ANDROID_CHANNELS.SELLER_HUB;
  }
  if (t === 'khatam' || t === 'video' || t.includes('kids') || t.includes('children')) return ANDROID_CHANNELS.KHATAM;
  if (t === 'community' || t === 'feed' || t.includes('noortalk') || t.includes('story') || t.includes('comment') || t.includes('follow')) {
    return ANDROID_CHANNELS.NOORTALK;
  }
  if (t.includes('message') || t.includes('chat')) return ANDROID_CHANNELS.MESSAGES;
  if (t.includes('inactiv') || t === 'engagement' || t === 'streak' || t === 'reward') {
    return ANDROID_CHANNELS.ENGAGEMENT;
  }
  return ANDROID_CHANNELS.ANNOUNCEMENTS;
}

export function resolveChannelFromActionUrl(actionUrl?: string): AndroidChannelId | null {
  if (!actionUrl) return null;
  const u = actionUrl.toLowerCase();
  if (u.includes('tahajjud=')) return ANDROID_CHANNELS.TAHAJJUD;
  if (u.includes('athan=') || u.includes('/adhan')) return ANDROID_CHANNELS.ADHAN;
  if (u.includes('/chat') || u.includes('room=')) return ANDROID_CHANNELS.MESSAGES;
  if (u.includes('/seller-hub') || u.includes('/market') || u.includes('tab=orders')) return ANDROID_CHANNELS.SELLER_HUB;
  if (u.includes('/kids') || u.includes('/khatam') || u.includes('khatam=')) return ANDROID_CHANNELS.KHATAM;
  if (u.includes('/feed') || u.includes('/community') || u.includes('postid=') || u.includes('post=')) return ANDROID_CHANNELS.NOORTALK;
  if (u.includes('/prayers') || u.includes('ramadan')) return ANDROID_CHANNELS.PRAYERS;
  return null;
}
