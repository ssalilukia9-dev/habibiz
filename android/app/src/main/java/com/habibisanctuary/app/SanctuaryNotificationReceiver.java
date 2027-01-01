package com.habibisanctuary.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.util.Log;

import androidx.core.app.NotificationCompat;

/**
 * Unified, production-grade Android BroadcastReceiver for all scheduled
 * Habibi Sanctuary notifications, exact Prayer Adhan alarms, Tahajjud wake-ups,
 * and offline multi-day re-engagement reminders.
 */
public class SanctuaryNotificationReceiver extends BroadcastReceiver {

    private static final String TAG = "SanctuaryNotifRx";

    public static final String EXTRA_ALARM_KEY = "sanctuary_alarm_key";
    public static final String EXTRA_REQUEST_CODE = "sanctuary_request_code";
    public static final String EXTRA_TITLE = "sanctuary_title";
    public static final String EXTRA_BODY = "sanctuary_body";
    public static final String EXTRA_CHANNEL_ID = "sanctuary_channel_id";
    public static final String EXTRA_ACTION_URL = "sanctuary_action_url";
    public static final String EXTRA_PRAYER_NAME = "sanctuary_prayer_name";
    public static final String EXTRA_PRAYER_TIME = "sanctuary_prayer_time";
    public static final String EXTRA_IS_EXACT_ADHAN = "sanctuary_is_exact_adhan";
    public static final String EXTRA_ADHAN_URL = "sanctuary_adhan_url";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;

        final Context appCtx = context.getApplicationContext();
        final String alarmKey = intent.getStringExtra(EXTRA_ALARM_KEY);
        if (alarmKey != null && !alarmKey.isEmpty()) {
            SanctuaryAlarmScheduler.removeSavedByKey(appCtx, alarmKey);
            SanctuaryOfflinePack.rescheduleNextOccurrence(appCtx, alarmKey, intent);
        }

        final String rawChannelId = intent.getStringExtra(EXTRA_CHANNEL_ID);
        final String channelId = SanctuaryNotificationChannels.normalize(rawChannelId);
        final String title = safeText(intent.getStringExtra(EXTRA_TITLE), "Habibi Sanctuary");
        final String body = safeText(intent.getStringExtra(EXTRA_BODY), "Assalamu Alaikum — tap to open.");
        final String actionUrl = safeText(intent.getStringExtra(EXTRA_ACTION_URL), "/#/notifications");
        final String prayerName = safeText(intent.getStringExtra(EXTRA_PRAYER_NAME), "");
        final String prayerTime = safeText(intent.getStringExtra(EXTRA_PRAYER_TIME), "");
        final String adhanUrl = safeText(intent.getStringExtra(EXTRA_ADHAN_URL), "");
        final int requestCode = intent.getIntExtra(EXTRA_REQUEST_CODE, (int) (Math.abs(System.nanoTime()) % 700000));
        final boolean isExactAdhan = intent.getBooleanExtra(EXTRA_IS_EXACT_ADHAN, false);
        final boolean isPrayerAlarm = alarmKey != null && alarmKey.startsWith("prayer-");
        final boolean isTahajjudAlarm = (alarmKey != null && alarmKey.startsWith("tahajjud-"))
            || (rawChannelId != null && rawChannelId.toLowerCase().contains("tahajjud"));

        final boolean isTestAlarm = alarmKey != null && alarmKey.toLowerCase().startsWith("test-");
        final boolean hasSavedTimings = SanctuaryOfflinePack.hasSavedPrayerTimings(appCtx);
        if (!isTestAlarm && !SanctuaryOfflinePack.isUserSignedIn(appCtx) && !(hasSavedTimings && (isExactAdhan || isPrayerAlarm || isTahajjudAlarm))) {
            Log.d(TAG, "Skipping alarm because user is not signed in and no saved prayer timings exist");
            return;
        }

        if (!isTestAlarm && (isExactAdhan || isPrayerAlarm) && !SanctuaryNotificationCenter.isCategoryEnabled(appCtx, SanctuaryNotificationCenter.CAT_ADHAN)) {
            Log.d(TAG, "Skipping prayer/Adhan alarm because user disabled Adhan notifications");
            return;
        }
        if (!isTestAlarm && isTahajjudAlarm && !SanctuaryNotificationCenter.isCategoryEnabled(appCtx, SanctuaryNotificationCenter.CAT_TAHAJJUD)) {
            Log.d(TAG, "Skipping Tahajjud alarm because user disabled Tahajjud notifications");
            return;
        }

        final String effectiveChannelId = isTahajjudAlarm
            ? SanctuaryNotificationChannels.TAHAJJUD
            : (isExactAdhan ? SanctuaryNotificationChannels.ADHAN : channelId);

        SanctuaryNotificationChannels.ensure(appCtx, effectiveChannelId);
        SanctuaryNotificationCenter.recordAlarmFired(appCtx, alarmKey, effectiveChannelId, title, body, actionUrl);
        wakeScreenBriefly(appCtx);

        // Route exact Prayer Adhan & Tahajjud alarms to SanctuaryAdhanService for loud looping audio
        if (isExactAdhan || isTahajjudAlarm) {
            Intent svcIntent = new Intent(appCtx, SanctuaryAdhanService.class);
            svcIntent.setAction(SanctuaryAdhanService.ACTION_PLAY_ADHAN);
            svcIntent.putExtra(EXTRA_REQUEST_CODE, requestCode);
            svcIntent.putExtra(EXTRA_TITLE, title);
            svcIntent.putExtra(EXTRA_BODY, body);
            svcIntent.putExtra(EXTRA_CHANNEL_ID, effectiveChannelId);
            svcIntent.putExtra(EXTRA_ACTION_URL, actionUrl);
            svcIntent.putExtra(EXTRA_PRAYER_NAME, prayerName);
            svcIntent.putExtra(EXTRA_PRAYER_TIME, prayerTime);
            svcIntent.putExtra(EXTRA_IS_EXACT_ADHAN, isExactAdhan);
            svcIntent.putExtra(EXTRA_ADHAN_URL, adhanUrl);
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    appCtx.startForegroundService(svcIntent);
                } else {
                    appCtx.startService(svcIntent);
                }
                return;
            } catch (Exception e) {
                Log.w(TAG, "Adhan foreground service unavailable; posting high-priority alert", e);
                // Fall through to standard notification below so the user never misses the alert.
            }
        }

        showDirect(appCtx, title, body, effectiveChannelId, actionUrl, requestCode, isExactAdhan || isTahajjudAlarm);
    }

    public static boolean show(
        Context context,
        String title,
        String body,
        String rawChannelId,
        String actionUrl,
        int notifId
    ) {
        return show(context, title, body, rawChannelId, actionUrl, notifId, false);
    }

    public static boolean show(
        Context context,
        String title,
        String body,
        String rawChannelId,
        String actionUrl,
        int notifId,
        boolean fullScreen
    ) {
        if (context == null) return false;
        String cat = SanctuaryNotificationCenter.resolveCategory(rawChannelId, actionUrl);
        if (!fullScreen && !SanctuaryNotificationCenter.CAT_GENERAL.equals(cat)) {
            SanctuaryNotificationCenter.recordInboxItem(context, "", cat, title, body, actionUrl, System.currentTimeMillis(), false, "");
        }
        return showDirect(context, title, body, rawChannelId, actionUrl, notifId, fullScreen);
    }

    public static boolean showDirect(
        Context context,
        String title,
        String body,
        String rawChannelId,
        String actionUrl,
        int notifId,
        boolean fullScreen
    ) {
        if (context == null) return false;
        try {
            if (!SanctuaryAlarmScheduler.canPostNotifications(context)) {
                SanctuaryAlarmScheduler.recordNotificationResult(false, "POST_NOTIFICATIONS permission denied or app notifications disabled in Android Settings.");
                return false;
            }
            String channelId = SanctuaryNotificationChannels.normalize(rawChannelId);
            SanctuaryNotificationChannels.ensure(context, channelId);

            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) {
                SanctuaryAlarmScheduler.recordNotificationResult(false, "NotificationManager unavailable.");
                return false;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                android.app.NotificationChannel ch = nm.getNotificationChannel(channelId);
                if (ch != null && ch.getImportance() == NotificationManager.IMPORTANCE_NONE) {
                    SanctuaryAlarmScheduler.recordNotificationResult(false, "Channel \"" + channelId + "\" is muted in Android Settings.");
                    return false;
                }
            }

            String safeTitle = safeText(title, "Habibi Sanctuary");
            String safeBody = safeText(body, "Assalamu Alaikum — tap to open.");
            String safeUrl = safeText(actionUrl, "/#/notifications");
            if (!fullScreen && SanctuaryChatNotificationGrouper.isChatNotification(channelId, rawChannelId, safeUrl)) {
                return SanctuaryChatNotificationGrouper.postOrUpdate(context, safeTitle, safeBody, safeUrl, "");
            }
            int safeId = notifId > 0 ? notifId : (10000 + (int) (Math.abs(System.nanoTime()) % 800000));

            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            openIntent.putExtra(EXTRA_ACTION_URL, safeUrl);
            openIntent.putExtra(EXTRA_CHANNEL_ID, channelId);
            PendingIntent contentPi = PendingIntent.getActivity(
                context,
                safeId,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            int accentColor = SanctuaryNotificationChannels.resolveAccentColor(channelId);
            String category = resolveCategory(channelId, fullScreen);
            Notification publicNotif = buildPublicVersion(context, channelId, accentColor, safeTitle, safeBody, category);

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, channelId)
                .setSmallIcon(R.drawable.ic_stat_sanctuary)
                .setColor(accentColor)
                .setContentTitle(safeTitle)
                .setContentText(safeBody)
                .setSubText(SanctuaryNotificationChannels.resolveSubText(channelId))
                .setStyle(new NotificationCompat.BigTextStyle().bigText(safeBody).setBigContentTitle(safeTitle))
                .setPriority(fullScreen || SanctuaryNotificationChannels.ADHAN.equals(channelId)
                    ? NotificationCompat.PRIORITY_MAX
                    : NotificationCompat.PRIORITY_HIGH)
                .setCategory(category)
                .setGroup(channelId)
                .setGroupAlertBehavior(NotificationCompat.GROUP_ALERT_ALL)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setPublicVersion(publicNotif)
                .setAutoCancel(true)
                .setOnlyAlertOnce(false)
                .setContentIntent(contentPi)
                .setVibrate(SanctuaryNotificationChannels.resolveVibration(channelId))
                .setLights(accentColor, 600, 1400);

            boolean isAdhanFallback = fullScreen || SanctuaryNotificationChannels.ADHAN.equals(channelId);
            if (isAdhanFallback) {
                Intent stopIntent = new Intent(context, SanctuaryAdhanStopReceiver.class);
                stopIntent.setAction(SanctuaryAdhanService.ACTION_STOP_ADHAN);
                stopIntent.putExtra(EXTRA_REQUEST_CODE, safeId);
                PendingIntent stopPi = PendingIntent.getBroadcast(
                    context,
                    safeId + 100001,
                    stopIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                builder.setDeleteIntent(stopPi);
                builder.addAction(0, "Stop & Dismiss", stopPi);
                Intent disableIntent = new Intent(context, SanctuaryAdhanStopReceiver.class);
                disableIntent.setAction(SanctuaryAdhanService.ACTION_DISABLE_ADHAN);
                disableIntent.putExtra(EXTRA_REQUEST_CODE, safeId);
                PendingIntent disablePi = PendingIntent.getBroadcast(
                    context,
                    safeId + 100002,
                    disableIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                builder.addAction(0, "Turn Off Adhan", disablePi);
                builder.setFullScreenIntent(contentPi, true);
            } else {
                String primaryLabel = resolveActionLabel(channelId, safeUrl);
                builder.addAction(0, primaryLabel, contentPi);
            }

            Uri soundUri = SanctuaryNotificationChannels.resolveSoundUri(context, channelId);
            if (soundUri != null) {
                builder.setSound(soundUri);
            }

            nm.notify(safeId, builder.build());
            SanctuaryAlarmScheduler.recordNotificationResult(true, "");
            return true;
        } catch (Exception e) {
            Log.e(TAG, "show notification failed", e);
            SanctuaryAlarmScheduler.recordNotificationResult(false, "Exception: " + e.getMessage());
            return false;
        }
    }

    private static String resolveActionLabel(String channelId, String actionUrl) {
        String url = actionUrl != null ? actionUrl.toLowerCase() : "";
        if (url.contains("surah=18")) return "Read Surah Kahf";
        if (url.contains("/coin-shop")) return "Claim Gift";
        if (url.contains("/charity")) return "Give Sadaqah";
        if (url.contains("/quran")) return "Open Quran";
        if (url.contains("/progress")) return "View Progress";
        if (url.contains("category=morning") || url.contains("category=evening") || url.contains("category=sleep")) {
            return "Open Adhkar";
        }
        if (url.contains("/seller-hub") && url.contains("section=products")) return "Restock Item";
        if (url.contains("/seller-hub") && url.contains("section=verification")) return "View Review";
        if (url.contains("/seller-hub") && url.contains("section=orders")) return "View Order";
        if (url.contains("/seller-hub")) return "Open Seller Hub";
        if (url.contains("/market") && url.contains("tab=orders")) return "Track Order";
        if (url.contains("/ramadan")) return "Ramadan Guide";
        if (SanctuaryNotificationChannels.ADHAN.equals(channelId)) return "Listen to Adhan";
        if (SanctuaryNotificationChannels.TAHAJJUD.equals(channelId)) return "Open Tahajjud";
        if (SanctuaryNotificationChannels.PRAYERS.equals(channelId)) return "Open Prayers";
        if (SanctuaryNotificationChannels.MESSAGES.equals(channelId)) return "Open Chat";
        if (SanctuaryNotificationChannels.KHATAM.equals(channelId)) return "Watch Now";
        if (SanctuaryNotificationChannels.NOORTALK.equals(channelId)) return "View Post";
        if (SanctuaryNotificationChannels.SELLER_HUB.equals(channelId)) return "Open Seller Hub";
        if (SanctuaryNotificationChannels.ENGAGEMENT.equals(channelId)) return "Open Sanctuary";
        return "Open";
    }

    public static Notification buildPublicVersion(
        Context context,
        String channelId,
        int accentColor,
        String title,
        String body,
        String category
    ) {
        return new NotificationCompat.Builder(context, SanctuaryNotificationChannels.normalize(channelId))
            .setSmallIcon(R.drawable.ic_stat_sanctuary)
            .setColor(accentColor)
            .setContentTitle(safeText(title, "Habibi Sanctuary"))
            .setContentText(safeText(body, "Open Habibi Sanctuary"))
            .setCategory(category != null ? category : NotificationCompat.CATEGORY_REMINDER)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .build();
    }

    public static void wakeScreenBriefly(Context context) {
        if (context == null) return;
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm == null || pm.isInteractive()) return;
            @SuppressWarnings("deprecation")
            PowerManager.WakeLock wl = pm.newWakeLock(
                PowerManager.SCREEN_BRIGHT_WAKE_LOCK
                    | PowerManager.ACQUIRE_CAUSES_WAKEUP
                    | PowerManager.ON_AFTER_RELEASE,
                "HabibiSanctuary::NotifWake"
            );
            wl.acquire(4_500L);
        } catch (Exception ignored) {}
    }

    private static String resolveCategory(String channelId, boolean fullScreen) {
        if (fullScreen || SanctuaryNotificationChannels.ADHAN.equals(channelId) || SanctuaryNotificationChannels.TAHAJJUD.equals(channelId)) {
            return NotificationCompat.CATEGORY_ALARM;
        }
        if (SanctuaryNotificationChannels.MESSAGES.equals(channelId)) {
            return NotificationCompat.CATEGORY_MESSAGE;
        }
        if (SanctuaryNotificationChannels.SELLER_HUB.equals(channelId)) {
            return NotificationCompat.CATEGORY_EVENT;
        }
        if (SanctuaryNotificationChannels.NOORTALK.equals(channelId) || SanctuaryNotificationChannels.KHATAM.equals(channelId)) {
            return NotificationCompat.CATEGORY_SOCIAL;
        }
        return NotificationCompat.CATEGORY_REMINDER;
    }

    private static String safeText(String val, String fallback) {
        return (val != null && !val.trim().isEmpty()) ? val.trim() : fallback;
    }
}
