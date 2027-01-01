package com.habibisanctuary.app;

import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

/**
 * Reliable BroadcastReceiver for stopping, dismissing, snoozing, or disabling
 * Prayer Adhan & Tahajjud alarms from outside the app (notification buttons
 * and swipe-to-dismiss deleteIntent). Uses getBroadcast() instead of getService()
 * so Android 12-15 background service limits can never swallow a Stop tap.
 */
public class SanctuaryAdhanStopReceiver extends BroadcastReceiver {

    private static final String TAG = "SanctuaryAdhanStopRx";
    public static final String ACTION_ADHAN_STOPPED = "com.habibisanctuary.app.ACTION_ADHAN_STOPPED";

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;
        Context appCtx = context.getApplicationContext();
        String action = intent.getAction();
        Log.d(TAG, "Received Adhan action outside app: " + action);

        if (SanctuaryChatNotificationGrouper.ACTION_CLEAR_CHAT_NOTIFS.equals(action)) {
            SanctuaryChatNotificationGrouper.clearAll(appCtx);
            return;
        }

        if (SanctuaryAdhanService.ACTION_DISABLE_ADHAN.equals(action)) {
            SanctuaryOfflinePack.setCategoryEnabled(appCtx, "prayers", false);
            SanctuaryAlarmScheduler.cancelByPrefix(appCtx, "prayer-");
            SanctuaryAdhanService.cancelPreviewPrompt(appCtx);
            SanctuaryAdhanService.forceStopNow(appCtx);
            notifyActivityAdhanStopped(appCtx);
            return;
        }

        if (SanctuaryAdhanService.ACTION_SNOOZE_TAHAJJUD.equals(action)) {
            String savedAdhanUrl = intent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_ADHAN_URL);
            SanctuaryAdhanService.scheduleNativeTahajjudSnooze(appCtx, savedAdhanUrl);
            int origReq = intent.getIntExtra(SanctuaryNotificationReceiver.EXTRA_REQUEST_CODE, -1);
            if (origReq > 0) {
                try {
                    NotificationManager nm = (NotificationManager) appCtx.getSystemService(Context.NOTIFICATION_SERVICE);
                    if (nm != null) nm.cancel(origReq);
                } catch (Exception ignored) {}
            }
            SanctuaryAdhanService.forceStopNow(appCtx);
            notifyActivityAdhanStopped(appCtx);
            return;
        }

        // Default / ACTION_STOP_ADHAN / swipe-to-dismiss
        int origReq = intent.getIntExtra(SanctuaryNotificationReceiver.EXTRA_REQUEST_CODE, -1);
        if (origReq > 0) {
            try {
                NotificationManager nm = (NotificationManager) appCtx.getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) nm.cancel(origReq);
            } catch (Exception ignored) {}
        }
        SanctuaryAdhanService.forceStopNow(appCtx);
        notifyActivityAdhanStopped(appCtx);
    }

    private void notifyActivityAdhanStopped(Context appCtx) {
        try {
            Intent stopped = new Intent(ACTION_ADHAN_STOPPED);
            stopped.setPackage(appCtx.getPackageName());
            appCtx.sendBroadcast(stopped);
        } catch (Exception ignored) {}
    }
}
