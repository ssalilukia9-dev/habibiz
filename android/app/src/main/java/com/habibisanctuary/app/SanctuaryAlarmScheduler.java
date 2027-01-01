package com.habibisanctuary.app;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.PowerManager;
import android.util.Log;

import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Iterator;
import java.util.Locale;

/**
 * Reliable, battery-friendly AlarmManager scheduler for Habibi Sanctuary APK & AAB.
 * - Uses AlarmManager.setAlarmClock() for exact Prayer Adhan, Tahajjud, Suhoor/Iftar,
 *   and closed-app test alarms so Doze mode never swallows them.
 * - Uses setExactAndAllowWhileIdle() (falling back to setAndAllowWhileIdle() when
 *   exact-alarm permission is disabled) for all other reminders.
 * - Persists every armed alarm in SharedPreferences so BOOT_COMPLETED, TIME_SET,
 *   TIMEZONE_CHANGED, and MY_PACKAGE_REPLACED restore them automatically.
 * - Maintains an offline 2/4/7/14/21/30-day inactivity re-engagement chain that works
 *   even with zero internet connection.
 */
public final class SanctuaryAlarmScheduler {

    private static final String TAG = "SanctuaryScheduler";
    private static final String PREFS_NAME = "habibi_notif_alarms_v2";
    private static final String KEY_ALARMS_JSON = "armed_alarms";
    private static final String KEY_LAST_ACTIVITY_MS = "last_activity_ms";
    private static final String KEY_FCM_TOKEN = "fcm_token";
    private static final int BRIDGE_VERSION = 2;

    private static final Object LOCK = new Object();
    private static volatile String lastAlarmStatus = "idle";
    private static volatile String lastAlarmError = "";

    private static final String INACTIVITY_PREFIX = "inactivity-";
    private static final long DAY_MS = 24L * 60L * 60L * 1000L;

    private static final int[] INACTIVITY_DAYS = new int[]{2, 4, 7, 14, 21, 30};
    private static final String[] INACTIVITY_TITLES = new String[]{
        "We miss you in the Sanctuary",
        "Your daily peace awaits",
        "Come join the Ummah today",
        "A gentle Dua for your return",
        "Your Khatam journey is waiting",
        "The doors of Habibi Sanctuary are open"
    };
    private static final String[] INACTIVITY_BODIES = new String[]{
        "Take two calm minutes for Adhkar, a verse of Quran, or today's prayer times.",
        "It has been a few days. Return for your prayer schedule, reflection, and community.",
        "New NoorTalk reflections and Khatam videos are ready for you. Assalamu Alaikum!",
        "Even one ayah a day illuminates the heart. Come back when you are ready.",
        "Check in with today's prayer times and pick up right where you left off.",
        "We are glad to be your companion. Tap to return to Habibi Sanctuary."
    };

    private SanctuaryAlarmScheduler() {}

    public static void recordNotificationResult(boolean ok, String detail) {
        lastAlarmStatus = ok ? "delivered" : "failed";
        lastAlarmError = ok ? "" : (detail != null ? detail : "Notification blocked");
    }

    private static SharedPreferences getPrefs(Context context) {
        return context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
    }

    public static int requestCodeForKey(String key, int explicitCode) {
        if (explicitCode > 0) return explicitCode;
        if (key == null || key.isEmpty()) {
            return 10000 + (int) (Math.abs(System.nanoTime()) % 800000);
        }
        int h = key.hashCode() & 0x7FFFFFFF;
        return 10000 + (h % 800000);
    }

    public static boolean canPostNotifications(Context context) {
        if (context == null) return false;
        try {
            if (Build.VERSION.SDK_INT >= 33) {
                if (ContextCompat.checkSelfPermission(context, "android.permission.POST_NOTIFICATIONS")
                    != PackageManager.PERMISSION_GRANTED) {
                    return false;
                }
            }
            return NotificationManagerCompat.from(context).areNotificationsEnabled();
        } catch (Exception ignored) {
            return false;
        }
    }

    public static boolean canScheduleExactAlarms(Context context) {
        if (context == null) return false;
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return true;
        try {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            return am != null && am.canScheduleExactAlarms();
        } catch (Exception ignored) {
            return false;
        }
    }

    public static boolean canUseFullScreenIntent(Context context) {
        if (context == null) return false;
        if (Build.VERSION.SDK_INT < 34) return true;
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            return nm != null && nm.canUseFullScreenIntent();
        } catch (Exception ignored) {
            return false;
        }
    }

    public static boolean isBatteryOptimizationIgnored(Context context) {
        if (context == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true;
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            return pm != null && pm.isIgnoringBatteryOptimizations(context.getPackageName());
        } catch (Exception ignored) {
            return true;
        }
    }

    /**
     * True once google-services.json has been placed in android/app/ and compiled into the APK/AAB.
     */
    public static boolean isFcmConfigured(Context context) {
        if (context == null) return false;
        try {
            int resId = context.getResources().getIdentifier("google_app_id", "string", context.getPackageName());
            if (resId == 0) return false;
            String val = context.getString(resId);
            return val != null && !val.trim().isEmpty();
        } catch (Exception ignored) {
            return false;
        }
    }

    public static void saveFcmToken(Context context, String token) {
        if (context == null) return;
        getPrefs(context).edit().putString(KEY_FCM_TOKEN, token != null ? token.trim() : "").apply();
    }

    public static String getFcmToken(Context context) {
        if (context == null) return "";
        return getPrefs(context).getString(KEY_FCM_TOKEN, "");
    }

    private static JSONObject loadSavedMap(Context context) {
        try {
            String raw = getPrefs(context).getString(KEY_ALARMS_JSON, "{}");
            if (raw == null || raw.trim().isEmpty()) return new JSONObject();
            return new JSONObject(raw);
        } catch (Exception ignored) {
            return new JSONObject();
        }
    }

    private static void saveMap(Context context, JSONObject map) {
        try {
            getPrefs(context).edit().putString(KEY_ALARMS_JSON, map.toString()).commit();
        } catch (Exception e) {
            Log.w(TAG, "Failed saving alarm map", e);
        }
    }

    public static int getSavedCount(Context context) {
        if (context == null) return 0;
        synchronized (LOCK) {
            long now = System.currentTimeMillis();
            JSONObject map = loadSavedMap(context);
            int count = 0;
            Iterator<String> it = map.keys();
            while (it.hasNext()) {
                String key = it.next();
                JSONObject obj = map.optJSONObject(key);
                if (obj != null && obj.optLong("triggerAtMs", 0L) > now) {
                    count++;
                }
            }
            return count;
        }
    }

    public static void removeSavedByKey(Context context, String key) {
        if (context == null || key == null || key.isEmpty()) return;
        synchronized (LOCK) {
            JSONObject map = loadSavedMap(context);
            if (map.has(key)) {
                map.remove(key);
                saveMap(context, map);
            }
        }
    }

    public static int scheduleList(Context context, JSONArray items) {
        if (context == null || items == null || items.length() == 0) return 0;
        synchronized (LOCK) {
            SanctuaryNotificationChannels.ensureAll(context);
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (am == null) {
                recordNotificationResult(false, "AlarmManager service unavailable.");
                return 0;
            }

            long now = System.currentTimeMillis();
            JSONObject saved = loadSavedMap(context);
            int scheduled = 0;

            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.optJSONObject(i);
                if (item == null) continue;

                long triggerAtMs = item.optLong("triggerAtMs", 0L);
                if (triggerAtMs <= now + 500L) continue;

                String key = item.optString("key", "alarm-" + triggerAtMs + "-" + i).trim();
                if (key.isEmpty()) key = "alarm-" + triggerAtMs + "-" + i;

                int reqCode = requestCodeForKey(key, item.optInt("requestCode", 0));
                String title = item.optString("title", "Habibi Sanctuary");
                String body = item.optString("body", "Assalamu Alaikum — tap to open.");
                String channelId = SanctuaryNotificationChannels.normalize(item.optString("channelId", SanctuaryNotificationChannels.ANNOUNCEMENTS));
                String actionUrl = item.optString("actionUrl", "/#/notifications");
                String prayerName = item.optString("prayerName", "");
                String prayerTime = item.optString("prayerTime", "");
                String adhanUrl = item.optString("adhanUrl", "");
                boolean isExactAdhan = item.optBoolean("isExactPrayerAdhan", false);
                boolean useAlarmClock = item.optBoolean("useAlarmClock", false)
                    || isExactAdhan
                    || SanctuaryNotificationChannels.ADHAN.equals(channelId)
                    || key.toLowerCase(Locale.US).startsWith("tahajjud-")
                    || key.toLowerCase(Locale.US).startsWith("test-closed-app-")
                    || key.toLowerCase(Locale.US).startsWith("ramadan-suhoor")
                    || key.toLowerCase(Locale.US).startsWith("ramadan-iftar");

                try {
                    JSONObject persisted = new JSONObject(item.toString());
                    persisted.put("key", key);
                    persisted.put("requestCode", reqCode);
                    persisted.put("channelId", channelId);
                    persisted.put("useAlarmClock", useAlarmClock);
                    saved.put(key, persisted);
                } catch (Exception ignored) {}

                Intent broadcastIntent = new Intent(context, SanctuaryNotificationReceiver.class);
                broadcastIntent.setAction("com.habibisanctuary.app.ALARM_" + key);
                broadcastIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_ALARM_KEY, key);
                broadcastIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_REQUEST_CODE, reqCode);
                broadcastIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_TITLE, title);
                broadcastIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_BODY, body);
                broadcastIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_CHANNEL_ID, channelId);
                broadcastIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_ACTION_URL, actionUrl);
                broadcastIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_PRAYER_NAME, prayerName);
                broadcastIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_PRAYER_TIME, prayerTime);
                broadcastIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_ADHAN_URL, adhanUrl);
                broadcastIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_IS_EXACT_ADHAN, isExactAdhan);

                PendingIntent pi = PendingIntent.getBroadcast(
                    context,
                    reqCode,
                    broadcastIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );

                if (armPendingIntent(context, am, triggerAtMs, pi, reqCode, actionUrl, useAlarmClock)) {
                    scheduled++;
                }
            }

            pruneExpired(saved, now);
            saveMap(context, saved);
            if (scheduled > 0) {
                lastAlarmStatus = "armed:" + scheduled;
            }
            return scheduled;
        }
    }

    private static boolean armPendingIntent(
        Context context,
        AlarmManager am,
        long triggerAtMs,
        PendingIntent firePi,
        int reqCode,
        String actionUrl,
        boolean useAlarmClock
    ) {
        boolean exactAllowed = canScheduleExactAlarms(context);
        if (useAlarmClock && Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP && exactAllowed) {
            try {
                Intent showIntent = new Intent(context, MainActivity.class);
                showIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                if (actionUrl != null && !actionUrl.isEmpty()) {
                    showIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_ACTION_URL, actionUrl);
                }
                PendingIntent showPi = PendingIntent.getActivity(
                    context,
                    reqCode + 900000,
                    showIntent,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
                );
                AlarmManager.AlarmClockInfo info = new AlarmManager.AlarmClockInfo(triggerAtMs, showPi);
                am.setAlarmClock(info, firePi);
                return true;
            } catch (Exception e) {
                Log.w(TAG, "setAlarmClock failed; trying setExactAndAllowWhileIdle", e);
            }
        }
        try {
            if (exactAllowed) {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, firePi);
                } else {
                    am.setExact(AlarmManager.RTC_WAKEUP, triggerAtMs, firePi);
                }
                return true;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, firePi);
            } else {
                am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, firePi);
            }
            return true;
        } catch (SecurityException se) {
            Log.w(TAG, "Exact alarm denied; falling back to inexact allow-while-idle", se);
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMs, firePi);
                } else {
                    am.set(AlarmManager.RTC_WAKEUP, triggerAtMs, firePi);
                }
                return true;
            } catch (Exception e2) {
                Log.e(TAG, "Fallback alarm scheduling failed", e2);
                recordNotificationResult(false, "AlarmManager error: " + e2.getMessage());
                return false;
            }
        } catch (Exception e) {
            Log.e(TAG, "Failed arming alarm", e);
            recordNotificationResult(false, "AlarmManager error: " + e.getMessage());
            return false;
        }
    }

    public static void cancelByPrefix(Context context, String prefix) {
        if (context == null || prefix == null || prefix.isEmpty()) return;
        synchronized (LOCK) {
            AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            JSONObject saved = loadSavedMap(context);
            JSONArray toRemove = new JSONArray();

            Iterator<String> it = saved.keys();
            while (it.hasNext()) {
                String key = it.next();
                if (key.startsWith(prefix)) {
                    toRemove.put(key);
                    JSONObject item = saved.optJSONObject(key);
                    if (am != null && item != null) {
                        int reqCode = requestCodeForKey(key, item.optInt("requestCode", 0));
                        Intent intent = new Intent(context, SanctuaryNotificationReceiver.class);
                        intent.setAction("com.habibisanctuary.app.ALARM_" + key);
                        PendingIntent pi = PendingIntent.getBroadcast(
                            context,
                            reqCode,
                            intent,
                            PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                        );
                        if (pi != null) {
                            try {
                                am.cancel(pi);
                                pi.cancel();
                            } catch (Exception ignored) {}
                        }
                    }
                }
            }

            for (int i = 0; i < toRemove.length(); i++) {
                saved.remove(toRemove.optString(i));
            }
            saveMap(context, saved);
        }
    }

    public static int rescheduleAll(Context context) {
        if (context == null) return 0;
        synchronized (LOCK) {
            long now = System.currentTimeMillis();
            JSONObject saved = loadSavedMap(context);
            JSONArray active = new JSONArray();
            Iterator<String> it = saved.keys();
            while (it.hasNext()) {
                String key = it.next();
                JSONObject obj = saved.optJSONObject(key);
                if (obj != null && obj.optLong("triggerAtMs", 0L) > now + 500L) {
                    active.put(obj);
                }
            }
            if (active.length() == 0) {
                saveMap(context, new JSONObject());
                return 0;
            }
            return scheduleList(context, active);
        }
    }

    public static void recordActivityAndResetInactivity(Context context) {
        if (context == null) return;
        synchronized (LOCK) {
            long now = System.currentTimeMillis();
            getPrefs(context).edit().putLong(KEY_LAST_ACTIVITY_MS, now).apply();
            scheduleInactivityChain(context, now);
        }
    }

    public static void ensureInactivityIfMissing(Context context) {
        if (context == null) return;
        synchronized (LOCK) {
            JSONObject saved = loadSavedMap(context);
            long now = System.currentTimeMillis();
            boolean hasFuture = false;
            Iterator<String> it = saved.keys();
            while (it.hasNext()) {
                String key = it.next();
                if (key.startsWith(INACTIVITY_PREFIX)) {
                    JSONObject obj = saved.optJSONObject(key);
                    if (obj != null && obj.optLong("triggerAtMs", 0L) > now + 60_000L) {
                        hasFuture = true;
                        break;
                    }
                }
            }
            if (!hasFuture) {
                long base = getPrefs(context).getLong(KEY_LAST_ACTIVITY_MS, now);
                scheduleInactivityChain(context, base > 0L ? base : now);
            }
        }
    }

    private static void scheduleInactivityChain(Context context, long baseMs) {
        cancelByPrefix(context, INACTIVITY_PREFIX);
        JSONArray list = new JSONArray();
        long now = System.currentTimeMillis();
        for (int i = 0; i < INACTIVITY_DAYS.length; i++) {
            int day = INACTIVITY_DAYS[i];
            long triggerAt = baseMs + (day * DAY_MS);
            if (triggerAt <= now + 60_000L) continue;
            try {
                JSONObject obj = new JSONObject();
                obj.put("key", INACTIVITY_PREFIX + day + "d");
                obj.put("requestCode", 78000 + day);
                obj.put("triggerAtMs", triggerAt);
                obj.put("title", INACTIVITY_TITLES[i]);
                obj.put("body", INACTIVITY_BODIES[i]);
                obj.put("channelId", SanctuaryNotificationChannels.ENGAGEMENT);
                obj.put("actionUrl", day % 2 == 0 ? "/#/prayers" : "/#/community");
                obj.put("useAlarmClock", false);
                list.put(obj);
            } catch (Exception ignored) {}
        }
        if (list.length() > 0) {
            scheduleList(context, list);
        }
    }

    private static void pruneExpired(JSONObject map, long now) {
        JSONArray expired = new JSONArray();
        Iterator<String> it = map.keys();
        while (it.hasNext()) {
            String key = it.next();
            JSONObject obj = map.optJSONObject(key);
            if (obj == null || obj.optLong("triggerAtMs", 0L) <= now) {
                expired.put(key);
            }
        }
        for (int i = 0; i < expired.length(); i++) {
            map.remove(expired.optString(i));
        }
    }

    public static JSONObject getDiagnosticsJson(Context context) {
        JSONObject diag = new JSONObject();
        try {
            boolean postGranted = Build.VERSION.SDK_INT < 33
                || ContextCompat.checkSelfPermission(context, "android.permission.POST_NOTIFICATIONS")
                == PackageManager.PERMISSION_GRANTED;
            boolean fcmConfigured = isFcmConfigured(context);
            String fcmToken = getFcmToken(context);

            diag.put("bridgeVersion", BRIDGE_VERSION);
            diag.put("sdkInt", Build.VERSION.SDK_INT);
            diag.put("postNotifGranted", postGranted);
            diag.put("areNotificationsEnabled", canPostNotifications(context));
            diag.put("exactAlarmsGranted", canScheduleExactAlarms(context));
            diag.put("fullScreenIntentGranted", canUseFullScreenIntent(context));
            diag.put("batteryIgnored", isBatteryOptimizationIgnored(context));
            diag.put("savedAlarmsCount", getSavedCount(context));
            diag.put("fcmConfigured", fcmConfigured);
            diag.put("fcmTokenPresent", fcmToken != null && !fcmToken.isEmpty());
            diag.put("lastAlarmStatus", lastAlarmStatus);
            diag.put("lastAlarmError", lastAlarmError);
            diag.put("channels", SanctuaryNotificationChannels.getDiagnostics(context));
        } catch (Exception e) {
            Log.w(TAG, "getDiagnosticsJson failed", e);
        }
        return diag;
    }
}
