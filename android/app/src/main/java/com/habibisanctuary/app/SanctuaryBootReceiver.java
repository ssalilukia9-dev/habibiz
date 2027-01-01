package com.habibisanctuary.app;

import android.app.AlarmManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.UserManager;
import android.util.Log;

/**
 * Restores all scheduled Prayer Adhan alarms, worship reminders, and the offline
 * multi-day inactivity chain after device reboot, app update, time/timezone change,
 * or exact-alarm permission toggle. Zero background services started.
 */
public class SanctuaryBootReceiver extends BroadcastReceiver {
    private static final String TAG = "SanctuaryBoot";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;
        String action = intent.getAction();
        boolean isExactAlarmStateChanged =
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.S &&
            AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED.equals(action);

        if (
            Intent.ACTION_BOOT_COMPLETED.equals(action) ||
            Intent.ACTION_LOCKED_BOOT_COMPLETED.equals(action) ||
            Intent.ACTION_MY_PACKAGE_REPLACED.equals(action) ||
            Intent.ACTION_TIME_CHANGED.equals(action) ||
            Intent.ACTION_TIMEZONE_CHANGED.equals(action) ||
            Intent.ACTION_USER_UNLOCKED.equals(action) ||
            "android.intent.action.QUICKBOOT_POWERON".equals(action) ||
            "com.htc.intent.action.QUICKBOOT_POWERON".equals(action) ||
            isExactAlarmStateChanged
        ) {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                UserManager um = (UserManager) context.getSystemService(Context.USER_SERVICE);
                if (um != null && !um.isUserUnlocked()) {
                    Log.i(TAG, "Device still locked during " + action + "; waiting for unlock");
                    return;
                }
            }
            Log.i(TAG, "Restoring Habibi Sanctuary alarms after " + action);
            try {
                SanctuaryNotificationCenter.init(context);
                if (!SanctuaryOfflinePack.isUserSignedIn(context) && !SanctuaryOfflinePack.hasSavedPrayerTimings(context)) {
                    Log.i(TAG, "Skipping alarm restore on " + action + " because user is not signed in and no timings are saved yet");
                    return;
                }
                SanctuaryAlarmScheduler.rescheduleAll(context);
                if (SanctuaryOfflinePack.isUserSignedIn(context)) {
                    SanctuaryOfflinePack.scheduleOfflinePack(context);
                    SanctuaryAlarmScheduler.ensureInactivityIfMissing(context);
                    SanctuaryPushSyncManager.schedulePeriodicJob(context);
                    SanctuaryPushSyncManager.startPersistentSyncService(context);
                }
                SanctuaryNotificationCenter.rescheduleCoreAlarms(context);
            } catch (Exception e) {
                Log.w(TAG, "Failed restoring alarms on " + action, e);
            }
        }
    }
}
