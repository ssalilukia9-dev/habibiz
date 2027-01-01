package com.habibisanctuary.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Context;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.util.Log;

import org.json.JSONObject;

import java.util.List;
import java.util.Locale;

/**
 * Single source of truth for Habibi Sanctuary Android Notification Channels (API 26+).
 * Uses 7 clean, production-ready channels and automatically removes legacy channels
 * left over from earlier builds so Android System Settings stays uncluttered.
 */
public final class SanctuaryNotificationChannels {

    private static final String TAG = "SanctuaryChannels";

    public static final String ADHAN = "habibi_adhan";
    public static final String TAHAJJUD = "habibi_tahajjud";
    public static final String PRAYERS = "habibi_prayers";
    public static final String MESSAGES = "habibi_messages";
    public static final String NOORTALK = "habibi_noortalk";
    public static final String KHATAM = "habibi_khatam";
    public static final String ENGAGEMENT = "habibi_engagement";
    public static final String SELLER_HUB = "habibi_seller";
    public static final String ANNOUNCEMENTS = "habibi_announcements";
    public static final String SYNC = "habibi_instant_sync";

    public static final String[] ALL_CHANNELS = new String[]{
        ADHAN,
        TAHAJJUD,
        PRAYERS,
        MESSAGES,
        NOORTALK,
        KHATAM,
        ENGAGEMENT,
        SELLER_HUB,
        ANNOUNCEMENTS
    };

    private static final String[] LEGACY_CHANNELS = new String[]{
        "sanctuary_live_sync_silent",
        "prayer_adhan_v5", "prayer_adhan_v4", "prayer_adhan_v3", "prayer_adhan_v2",
        "prayer_v4", "prayer_v3", "prayer_v2",
        "tahajjud_v4", "tahajjud_v3", "tahajjud_v2",
        "adhkar_v4", "adhkar_v3", "adhkar_v2",
        "whitedays_v4", "whitedays_v3", "whitedays_v2",
        "islamicdays_v4", "islamicdays_v3", "islamicdays_v2",
        "ramadan_v4", "ramadan_v3", "ramadan_v2",
        "khatam_v4", "khatam_v3", "khatam_v2",
        "premium_v4", "premium_v3", "premium_v2",
        "noortalk_v4", "noortalk_v3", "noortalk_v2",
        "community_v4", "community_v3", "community_v2",
        "market_v4", "market_v3", "market_v2",
        "system_v4", "system_v3", "system_v2",
        "inactivity_v4", "inactivity_v3", "inactivity_v2",
        "messages_v4", "messages_v3", "messages_v2",
        "sanctuary_alerts", "default"
    };

    private SanctuaryNotificationChannels() {}

    /**
     * Maps any legacy or semantic channel ID onto one of the 7 production channels.
     */
    public static String normalize(String rawId) {
        if (rawId == null || rawId.trim().isEmpty()) {
            return ANNOUNCEMENTS;
        }
        String id = rawId.trim().toLowerCase(Locale.US);

        if (TAHAJJUD.equals(id) || id.contains("tahajjud") || id.contains("qiyam")) {
            return TAHAJJUD;
        }
        if (ADHAN.equals(id) || id.contains("adhan") || id.contains("athan")) {
            return ADHAN;
        }
        if (PRAYERS.equals(id)
            || id.contains("prayer")
            || id.contains("adhkar")
            || id.contains("dua")
            || id.contains("whiteday")
            || id.contains("white_day")
            || id.contains("islamicday")
            || id.contains("islamic_day")
            || id.contains("ramadan")
            || id.contains("suhoor")
            || id.contains("iftar")) {
            return PRAYERS;
        }
        if (MESSAGES.equals(id)
            || id.contains("message")
            || id.contains("chat")
            || id.contains("dm")
            || id.contains("inbox")) {
            return MESSAGES;
        }
        if (KHATAM.equals(id)
            || id.contains("kids")
            || id.contains("children")
            || id.contains("khatam")
            || id.contains("video")
            || id.contains("youtube")
            || id.contains("quran")) {
            return KHATAM;
        }
        if (NOORTALK.equals(id)
            || id.contains("noortalk")
            || id.contains("community")
            || id.contains("post")
            || id.contains("story")
            || id.contains("comment")
            || id.contains("follow")
            || id.contains("like")) {
            return NOORTALK;
        }
        if (SELLER_HUB.equals(id)
            || id.contains("seller")
            || id.contains("market_order")
            || id.contains("order_status")
            || id.contains("low_stock")
            || id.contains("out_of_stock")
            || id.contains("payout")
            || id.contains("market")
            || id.contains("suq")) {
            return SELLER_HUB;
        }
        if (ENGAGEMENT.equals(id)
            || id.contains("inactiv")
            || id.contains("reengag")
            || id.contains("miss")
            || id.contains("return")
            || id.contains("streak")) {
            return ENGAGEMENT;
        }
        return ANNOUNCEMENTS;
    }

    public static void ensureAll(Context context) {
        if (context == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        deleteLegacyChannels(context);
        for (String channelId : ALL_CHANNELS) {
            ensure(context, channelId);
        }
    }

    public static void deleteLegacyChannels(Context context) {
        deleteLegacyChannelsAndReturnCount(context);
    }

    public static int deleteLegacyChannelsAndReturnCount(Context context) {
        if (context == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return 0;
        int deleted = 0;
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return 0;

            for (String legacyId : LEGACY_CHANNELS) {
                try {
                    if (nm.getNotificationChannel(legacyId) != null) {
                        nm.deleteNotificationChannel(legacyId);
                        deleted++;
                    }
                } catch (Exception ignored) {}
            }

            // Dynamic sweep: remove any leftover legacy versioned/sync/onesignal channels
            // from an older existing Android project without touching the 7 active channels.
            List<NotificationChannel> existing = nm.getNotificationChannels();
            for (NotificationChannel ch : existing) {
                if (ch == null || ch.getId() == null) continue;
                String id = ch.getId();
                if (isActiveChannel(id)) continue;
                String lower = id.toLowerCase(Locale.US);
                boolean looksLegacy =
                    lower.matches(".*_v[0-9]+$")
                        || lower.contains("live_sync")
                        || lower.contains("watchdog")
                        || lower.contains("onesignal")
                        || lower.contains("legacy")
                        || lower.startsWith("prayer_")
                        || lower.startsWith("tahajjud_")
                        || lower.startsWith("adhkar_")
                        || lower.startsWith("ramadan_")
                        || lower.startsWith("khatam_")
                        || lower.startsWith("noortalk_")
                        || lower.startsWith("community_")
                        || lower.startsWith("market_")
                        || lower.startsWith("inactivity_")
                        || lower.startsWith("whitedays_")
                        || lower.startsWith("islamicdays_")
                        || lower.startsWith("messages_")
                        || lower.startsWith("premium_")
                        || lower.startsWith("sanctuary_")
                        || lower.equals("default");
                if (looksLegacy) {
                    try {
                        nm.deleteNotificationChannel(id);
                        deleted++;
                    } catch (Exception ignored) {}
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "Legacy channel cleanup skipped", e);
        }
        return deleted;
    }

    private static boolean isActiveChannel(String channelId) {
        if (SYNC.equals(channelId)) return true;
        for (String active : ALL_CHANNELS) {
            if (active.equals(channelId)) return true;
        }
        return false;
    }

    public static void ensure(Context context, String rawChannelId) {
        if (context == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        String id = normalize(rawChannelId);
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;

            NotificationChannel existing = nm.getNotificationChannel(id);
            if (existing != null) {
                // Respect user adjustments if already created and still high/audible.
                return;
            }

            String name;
            String description;
            int importance = NotificationManager.IMPORTANCE_HIGH;
            int lightColor = resolveAccentColor(id);
            long[] vibration = resolveVibration(id);
            boolean bypassDnd = false;

            switch (id) {
                case ADHAN:
                    name = "Prayer Adhan Alarms";
                    description = "Exact Adhan call-to-prayer alarms with sound and lock-screen wake.";
                    bypassDnd = true;
                    break;
                case TAHAJJUD:
                    name = "Tahajjud Alarms";
                    description = "Exact last-third-of-the-night Qiyam Al-Layl wake-up alarms with snooze and DND bypass.";
                    bypassDnd = true;
                    break;
                case PRAYERS:
                    name = "Prayer & Worship Reminders";
                    description = "15-minute prayer alerts, Ramadan, Adhkar, Jumu'ah, White Days, and Islamic days.";
                    break;
                case MESSAGES:
                    name = "Messages & Chat";
                    description = "Instant alerts for new direct messages and chat requests.";
                    break;
                case NOORTALK:
                    name = "NoorTalk Community";
                    description = "New posts, stories, comments, likes, and follower updates.";
                    break;
                case KHATAM:
                    name = "Kids Section Videos";
                    description = "Twice-daily reminders for parents and new Islamic videos for children.";
                    break;
                case SELLER_HUB:
                    name = "Habibi Shop Seller Hub";
                    description = "New orders, buyer payments, delivery confirmations, cancellations, reviews, low stock alerts, and store updates.";
                    break;
                case ENGAGEMENT:
                    name = "Daily Sanctuary Reminders";
                    description = "Daily Quran verses, streak savers, daily gift nudges, and return reminders.";
                    break;
                case ANNOUNCEMENTS:
                default:
                    name = "Announcements & Updates";
                    description = "Sanctuary announcements, Pass updates, and system alerts.";
                    break;
            }

            NotificationChannel channel = new NotificationChannel(id, name, importance);
            channel.setDescription(description);
            channel.enableLights(true);
            channel.setLightColor(lightColor);
            channel.enableVibration(true);
            channel.setVibrationPattern(vibration);
            channel.setShowBadge(true);
            channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
            if (bypassDnd && Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                channel.setBypassDnd(true);
            }

            Uri soundUri = resolveSoundUri(context, id);
            if (soundUri != null) {
                int usage = isAlarmStream(id)
                    ? AudioAttributes.USAGE_ALARM
                    : (MESSAGES.equals(id)
                        ? AudioAttributes.USAGE_NOTIFICATION_COMMUNICATION_INSTANT
                        : AudioAttributes.USAGE_NOTIFICATION);
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(usage)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
                channel.setSound(soundUri, attrs);
            }

            nm.createNotificationChannel(channel);
        } catch (Exception e) {
            Log.w(TAG, "Failed creating channel " + id, e);
        }
    }

    public static boolean isAlarmStream(String rawChannelId) {
        String id = normalize(rawChannelId);
        return ADHAN.equals(id) || TAHAJJUD.equals(id);
    }

    public static Uri resolveSoundUri(Context context, String rawChannelId) {
        String id = normalize(rawChannelId);
        if ((ADHAN.equals(id) || TAHAJJUD.equals(id)) && context != null) {
            try {
                int rawRes = context.getResources().getIdentifier("adhan_sanctuary", "raw", context.getPackageName());
                if (rawRes != 0) {
                    return Uri.parse("android.resource://" + context.getPackageName() + "/" + rawRes);
                }
            } catch (Exception ignored) {}
            Uri alarm = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
            if (alarm != null) return alarm;
        }
        Uri defNotif = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        if (defNotif != null) return defNotif;
        return RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
    }

    public static int resolveAccentColor(String rawChannelId) {
        String id = normalize(rawChannelId);
        switch (id) {
            case ADHAN:
                return Color.parseColor("#10B981"); // Emerald
            case TAHAJJUD:
                return Color.parseColor("#9333EA"); // Deep Violet
            case PRAYERS:
                return Color.parseColor("#0D9488"); // Deep Teal
            case MESSAGES:
                return Color.parseColor("#0EA5E9"); // Sky
            case NOORTALK:
                return Color.parseColor("#8B5CF6"); // Violet
            case KHATAM:
                return Color.parseColor("#F59E0B"); // Amber Gold
            case SELLER_HUB:
                return Color.parseColor("#F59E0B"); // Amber Gold
            case ENGAGEMENT:
                return Color.parseColor("#EC4899"); // Rose
            case ANNOUNCEMENTS:
            default:
                return Color.parseColor("#10B981"); // Emerald
        }
    }

    public static String resolveSubText(String rawChannelId) {
        String id = normalize(rawChannelId);
        switch (id) {
            case ADHAN:
                return "Prayer Adhan";
            case TAHAJJUD:
                return "Tahajjud Alarm";
            case PRAYERS:
                return "Worship Reminder";
            case MESSAGES:
                return "Message";
            case NOORTALK:
                return "NoorTalk";
            case KHATAM:
                return "Kids Section";
            case SELLER_HUB:
                return "Habibi Shop";
            case ENGAGEMENT:
                return "Habibi Sanctuary";
            case ANNOUNCEMENTS:
            default:
                return "Sanctuary";
        }
    }

    public static long[] resolveVibration(String rawChannelId) {
        String id = normalize(rawChannelId);
        switch (id) {
            case ADHAN:
            case TAHAJJUD:
                return new long[]{0L, 450L, 350L, 450L, 350L, 700L};
            case PRAYERS:
                return new long[]{0L, 300L, 200L, 300L};
            case MESSAGES:
                return new long[]{0L, 120L, 100L, 120L};
            case SELLER_HUB:
                return new long[]{0L, 180L, 100L, 180L, 100L, 240L};
            case NOORTALK:
            case KHATAM:
                return new long[]{0L, 180L, 120L, 180L};
            default:
                return new long[]{0L, 200L};
        }
    }

    public static JSONObject getDiagnostics(Context context) {
        JSONObject out = new JSONObject();
        if (context == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return out;
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return out;
            List<NotificationChannel> list = nm.getNotificationChannels();
            for (NotificationChannel ch : list) {
                if (ch == null) continue;
                JSONObject info = new JSONObject();
                info.put("importance", ch.getImportance());
                Uri s = ch.getSound();
                info.put("hasSound", s != null);
                info.put("soundUri", s != null ? s.toString() : "");
                info.put("blocked", ch.getImportance() == NotificationManager.IMPORTANCE_NONE);
                out.put(ch.getId(), info);
            }
        } catch (Exception ignored) {}
        return out;
    }
}
