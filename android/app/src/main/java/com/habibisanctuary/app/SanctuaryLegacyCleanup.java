package com.habibisanctuary.app;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Map;
import java.util.Set;

/**
 * Automatic & on-demand migration engine that completely cancels out any previous
 * Habibi Sanctuary notification system when upgrading an existing APK/AAB or
 * dropping the new files into an existing Android Studio project.
 *
 * Safe to run even if legacy classes were already deleted (uses reflection).
 */
public final class SanctuaryLegacyCleanup {

    private static final String TAG = "SanctuaryLegacyCleanup";
    private static final String PREFS_MIGRATION = "habibi_notif_migration_v2";
    private static final String KEY_CLEANUP_VERSION = "cleanup_version_done";
    private static final int CURRENT_CLEANUP_VERSION = 2;

    private static final String[] LEGACY_SERVICES = new String[]{
        "com.habibisanctuary.app.SanctuaryLivePushService",
        "com.habibisanctuary.app.SanctuaryTaskWatchdogService"
    };

    private static final String[] LEGACY_RECEIVERS = new String[]{
        "com.habibisanctuary.app.SanctuaryAlarmReceiver",
        "com.habibisanctuary.app.SanctuaryPushSyncReceiver"
    };

    private static final String[] LEGACY_PREFS = new String[]{
        "habibi_notif_alarms",
        "habibi_notif_alarms_v1",
        "habibi_alarm_prefs",
        "habibi_sanctuary_alarms",
        "sanctuary_alarms",
        "sanctuary_alarm_prefs",
        "sanctuary_native_alarms",
        "sanctuary_live_push",
        "sanctuary_live_push_prefs",
        "sanctuary_push_sync",
        "sanctuary_push_prefs",
        "habibi_live_push",
        "habibi_push_prefs",
        "sanctuary_watchdog_prefs"
    };

    private static final Set<String> ACTIVE_CHANNELS = new HashSet<>(Arrays.asList(
        SanctuaryNotificationChannels.ALL_CHANNELS
    ));

    private SanctuaryLegacyCleanup() {}

    /**
     * Runs once automatically after installing/upgrading over an older build.
     */
    public static void runOnceIfNeeded(Context context) {
        if (context == null) return;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_MIGRATION, Context.MODE_PRIVATE);
        int done = prefs.getInt(KEY_CLEANUP_VERSION, 0);
        if (done >= CURRENT_CLEANUP_VERSION) {
            // Always keep legacy services/receivers disabled if they somehow exist in project
            stopLegacyServices(context);
            disableLegacyComponents(context);
            return;
        }
        forceCleanup(context);
    }

    /**
     * Force-cleans all legacy notification services, receivers, alarms, prefs,
     * lingering tray banners, and obsolete channels, then ensures the 7 new channels.
     */
    public static JSONObject forceCleanup(Context context) {
        JSONObject report = new JSONObject();
        if (context == null) return report;

        int servicesStopped = stopLegacyServices(context);
        int receiversDisabled = disableLegacyComponents(context);
        int alarmsCancelled = cancelLegacyPrefsAlarms(context);
        int prefsCleared = clearLegacyPrefsFiles(context);
        int channelsDeleted = SanctuaryNotificationChannels.deleteLegacyChannelsAndReturnCount(context);
        boolean trayCleared = clearActiveNotifications(context);

        try {
            context.getSharedPreferences(PREFS_MIGRATION, Context.MODE_PRIVATE)
                .edit()
                .putInt(KEY_CLEANUP_VERSION, CURRENT_CLEANUP_VERSION)
                .putLong("last_cleanup_ms", System.currentTimeMillis())
                .apply();
        } catch (Exception ignored) {}

        // Ensure the 7 clean production channels exist right after wiping old ones.
        SanctuaryNotificationChannels.ensureAll(context);

        try {
            report.put("success", true);
            report.put("servicesStopped", servicesStopped);
            report.put("receiversDisabled", receiversDisabled);
            report.put("alarmsCancelled", alarmsCancelled);
            report.put("prefsCleared", prefsCleared);
            report.put("channelsDeleted", channelsDeleted);
            report.put("trayCleared", trayCleared);
            report.put("activeChannels", new JSONArray(ACTIVE_CHANNELS));
        } catch (Exception ignored) {}

        Log.i(TAG, "Legacy notification cleanup complete: " + report);
        return report;
    }

    private static int stopLegacyServices(Context context) {
        int count = 0;
        for (String clsName : LEGACY_SERVICES) {
            try {
                Class<?> cls = Class.forName(clsName);
                Intent stopIntent = new Intent(context, cls);
                context.stopService(stopIntent);
                count++;
                Log.i(TAG, "Stopped legacy service: " + clsName);
            } catch (ClassNotFoundException ignored) {
                // Already deleted in this build — expected and clean.
            } catch (Exception e) {
                Log.w(TAG, "Could not stop legacy service " + clsName, e);
            }
        }
        return count;
    }

    private static int disableLegacyComponents(Context context) {
        int count = 0;
        PackageManager pm = context.getPackageManager();
        for (String clsName : LEGACY_RECEIVERS) {
            try {
                Class.forName(clsName); // Only disable if still compiled into the APK
                ComponentName cn = new ComponentName(context, clsName);
                pm.setComponentEnabledSetting(
                    cn,
                    PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                    PackageManager.DONT_KILL_APP
                );
                count++;
                Log.i(TAG, "Disabled legacy receiver: " + clsName);
            } catch (ClassNotFoundException ignored) {
                // Already deleted — expected.
            } catch (Exception e) {
                Log.w(TAG, "Could not disable legacy receiver " + clsName, e);
            }
        }
        for (String clsName : LEGACY_SERVICES) {
            try {
                Class.forName(clsName);
                ComponentName cn = new ComponentName(context, clsName);
                pm.setComponentEnabledSetting(
                    cn,
                    PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                    PackageManager.DONT_KILL_APP
                );
                count++;
                Log.i(TAG, "Disabled legacy service component: " + clsName);
            } catch (ClassNotFoundException ignored) {
                // Already deleted — expected.
            } catch (Exception e) {
                Log.w(TAG, "Could not disable legacy service " + clsName, e);
            }
        }
        return count;
    }

    private static int cancelLegacyPrefsAlarms(Context context) {
        AlarmManager am = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return 0;

        int cancelled = 0;
        // Also cancel any old alarms registered against known legacy receivers/actions
        for (String prefsName : LEGACY_PREFS) {
            try {
                SharedPreferences sp = context.getSharedPreferences(prefsName, Context.MODE_PRIVATE);
                Map<String, ?> all = sp.getAll();
                if (all == null || all.isEmpty()) continue;

                for (Map.Entry<String, ?> entry : all.entrySet()) {
                    Object val = entry.getValue();
                    if (val instanceof String) {
                        String raw = ((String) val).trim();
                        if (raw.startsWith("{")) {
                            cancelled += cancelAlarmsFromJsonObject(context, am, new JSONObject(raw));
                        } else if (raw.startsWith("[")) {
                            JSONArray arr = new JSONArray(raw);
                            for (int i = 0; i < arr.length(); i++) {
                                JSONObject obj = arr.optJSONObject(i);
                                if (obj != null) {
                                    cancelled += cancelSingleLegacyAlarm(context, am, obj.optString("key", ""), obj.optInt("requestCode", 0));
                                }
                            }
                        }
                    }
                }
            } catch (Exception ignored) {}
        }

        // Cancel common legacy watchdog/push sync periodic alarms via action strings
        String[] legacyActions = new String[]{
            "com.habibisanctuary.app.ACTION_PUSH_SYNC_POLL",
            "com.habibisanctuary.app.ACTION_WATCHDOG_CHECK",
            "com.habibisanctuary.app.ACTION_LIVE_SYNC_PING"
        };
        int[] legacyReqCodes = new int[]{0, 1, 7001, 7002, 7003, 9001, 9002, 41000, 42000};
        for (String action : legacyActions) {
            for (int code : legacyReqCodes) {
                cancelled += cancelByAction(context, am, action, code);
            }
        }
        return cancelled;
    }

    private static int cancelAlarmsFromJsonObject(Context context, AlarmManager am, JSONObject map) {
        int cancelled = 0;
        Iterator<String> it = map.keys();
        while (it.hasNext()) {
            String key = it.next();
            JSONObject obj = map.optJSONObject(key);
            int reqCode = obj != null ? obj.optInt("requestCode", obj.optInt("id", 0)) : 0;
            cancelled += cancelSingleLegacyAlarm(context, am, key, reqCode);
        }
        return cancelled;
    }

    private static int cancelSingleLegacyAlarm(Context context, AlarmManager am, String key, int reqCode) {
        int count = 0;
        int code = reqCode > 0 ? reqCode : SanctuaryAlarmScheduler.requestCodeForKey(key, 0);
        // Cancel against new receiver action pattern if reused
        count += cancelByAction(context, am, "com.habibisanctuary.app.ALARM_" + key, code);
        count += cancelByAction(context, am, "com.habibisanctuary.app.PRAYER_ALARM_" + key, code);
        count += cancelByAction(context, am, "", code);

        // Cancel against legacy receiver class if still present in project
        for (String clsName : LEGACY_RECEIVERS) {
            try {
                Class<?> cls = Class.forName(clsName);
                Intent i1 = new Intent(context, cls);
                if (key != null && !key.isEmpty()) i1.setAction("com.habibisanctuary.app.ALARM_" + key);
                PendingIntent pi1 = PendingIntent.getBroadcast(
                    context, code, i1, PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                );
                if (pi1 != null) {
                    am.cancel(pi1);
                    pi1.cancel();
                    count++;
                }
                Intent i2 = new Intent(context, cls);
                PendingIntent pi2 = PendingIntent.getBroadcast(
                    context, code, i2, PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                );
                if (pi2 != null) {
                    am.cancel(pi2);
                    pi2.cancel();
                    count++;
                }
            } catch (ClassNotFoundException ignored) {
                // Expected when legacy receiver removed
            } catch (Exception ignored) {}
        }
        return count;
    }

    private static int cancelByAction(Context context, AlarmManager am, String action, int reqCode) {
        int cancelled = 0;
        try {
            Intent intent = new Intent(context, SanctuaryNotificationReceiver.class);
            if (action != null && !action.isEmpty()) intent.setAction(action);
            PendingIntent pi = PendingIntent.getBroadcast(
                context, reqCode, intent, PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
            );
            if (pi != null) {
                am.cancel(pi);
                pi.cancel();
                cancelled++;
            }
        } catch (Exception ignored) {}
        if (action != null && !action.isEmpty()) {
            try {
                Intent implicit = new Intent(action);
                implicit.setPackage(context.getPackageName());
                PendingIntent pi = PendingIntent.getBroadcast(
                    context, reqCode, implicit, PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE
                );
                if (pi != null) {
                    am.cancel(pi);
                    pi.cancel();
                    cancelled++;
                }
            } catch (Exception ignored) {}
        }
        return cancelled;
    }

    private static int clearLegacyPrefsFiles(Context context) {
        int cleared = 0;
        for (String name : LEGACY_PREFS) {
            try {
                SharedPreferences sp = context.getSharedPreferences(name, Context.MODE_PRIVATE);
                if (!sp.getAll().isEmpty()) {
                    sp.edit().clear().apply();
                    cleared++;
                }
            } catch (Exception ignored) {}
        }
        return cleared;
    }

    private static boolean clearActiveNotifications(Context context) {
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.cancelAll();
                return true;
            }
        } catch (Exception ignored) {}
        return false;
    }
}
