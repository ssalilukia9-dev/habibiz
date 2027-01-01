package com.habibisanctuary.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.os.Build;
import android.os.IBinder;
import android.os.SystemClock;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

/**
 * Quiet START_STICKY background sync service that keeps Habibi Sanctuary's
 * instant notification stream alive even when the app is closed or swiped away
 * from Recents — giving messaging-app style delivery for chats, Firdaus group
 * alerts, NoorTalk activity, and Habibi Shop orders without requiring FCM.
 */
public class SanctuaryPushSyncService extends Service {

    private static final String TAG = "SanctuaryPushSvc";
    public static final String ACTION_START = "com.habibisanctuary.app.action.START_PUSH_SYNC";
    public static final String ACTION_STOP = "com.habibisanctuary.app.action.STOP_PUSH_SYNC";
    public static final int NOTIF_ID = 93102;

    private ConnectivityManager.NetworkCallback networkCallback;
    private boolean callbackRegistered = false;

    @Override
    public void onCreate() {
        super.onCreate();
        ensureSyncChannel(this);
        registerNetworkCallback();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        String action = intent != null ? intent.getAction() : ACTION_START;
        if (ACTION_STOP.equals(action) || !SanctuaryPushSyncManager.isConfigured(getApplicationContext())) {
            stopSelfSafely();
            return START_NOT_STICKY;
        }

        if (!promoteToForeground()) {
            stopSelf();
            return START_NOT_STICKY;
        }

        final Context appCtx = getApplicationContext();
        SanctuaryPushSyncManager.schedulePeriodicJob(appCtx);
        new Thread(() -> {
            try {
                SanctuaryPushSyncManager.fetchPendingOnce(appCtx);
            } catch (Exception ignored) {}
            SanctuaryPushSyncManager.startStreamIfConfigured(appCtx);
        }, "HabibiPushSvcInit").start();

        return START_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        super.onTaskRemoved(rootIntent);
        // App swiped away from Recents: keep instant delivery alive just like a messaging app
        Context appCtx = getApplicationContext();
        if (!SanctuaryPushSyncManager.isConfigured(appCtx)) return;
        SanctuaryPushSyncManager.schedulePeriodicJob(appCtx);
        try {
            Intent restartIntent = new Intent(appCtx, SanctuaryPushSyncService.class);
            restartIntent.setAction(ACTION_START);
            int piFlags = PendingIntent.FLAG_ONE_SHOT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                piFlags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pi = PendingIntent.getService(appCtx, NOTIF_ID, restartIntent, piFlags);
            AlarmManager am = (AlarmManager) appCtx.getSystemService(Context.ALARM_SERVICE);
            if (am != null) {
                am.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, SystemClock.elapsedRealtime() + 2500L, pi);
            }
        } catch (Exception e) {
            Log.d(TAG, "onTaskRemoved restart skipped: " + e.getMessage());
        }
    }

    @Override
    public void onDestroy() {
        unregisterNetworkCallback();
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    private boolean promoteToForeground() {
        try {
            Notification notif = buildQuietNotification(this);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_DATA_SYNC);
            } else {
                startForeground(NOTIF_ID, notif);
            }
            return true;
        } catch (Exception e) {
            Log.w(TAG, "Could not enter foreground for instant sync; JobScheduler remains active", e);
            return false;
        }
    }

    private void stopSelfSafely() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                stopForeground(STOP_FOREGROUND_REMOVE);
            } else {
                stopForeground(true);
            }
        } catch (Exception ignored) {}
        stopSelf();
    }

    private void registerNetworkCallback() {
        if (callbackRegistered) return;
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return;
            networkCallback = new ConnectivityManager.NetworkCallback() {
                @Override
                public void onAvailable(Network network) {
                    final Context appCtx = getApplicationContext();
                    if (!SanctuaryPushSyncManager.isConfigured(appCtx)) return;
                    new Thread(() -> {
                        try {
                            SanctuaryPushSyncManager.fetchPendingOnce(appCtx);
                        } catch (Exception ignored) {}
                        SanctuaryPushSyncManager.startStreamIfConfigured(appCtx);
                    }, "HabibiPushNetUp").start();
                }
            };
            NetworkRequest req = new NetworkRequest.Builder()
                .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                .build();
            cm.registerNetworkCallback(req, networkCallback);
            callbackRegistered = true;
        } catch (Exception e) {
            Log.d(TAG, "Network callback skipped: " + e.getMessage());
        }
    }

    private void unregisterNetworkCallback() {
        if (!callbackRegistered || networkCallback == null) return;
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm != null) {
                cm.unregisterNetworkCallback(networkCallback);
            }
        } catch (Exception ignored) {}
        callbackRegistered = false;
        networkCallback = null;
    }

    public static void ensureSyncChannel(Context context) {
        if (context == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            if (nm.getNotificationChannel(SanctuaryNotificationChannels.SYNC) != null) return;
            NotificationChannel ch = new NotificationChannel(
                SanctuaryNotificationChannels.SYNC,
                "Instant Background Alerts",
                NotificationManager.IMPORTANCE_MIN
            );
            ch.setDescription("Keeps messages, Firdaus updates, and order alerts arriving immediately when the app is closed.");
            ch.setShowBadge(false);
            ch.setSound(null, null);
            ch.enableVibration(false);
            ch.enableLights(false);
            ch.setLockscreenVisibility(Notification.VISIBILITY_SECRET);
            nm.createNotificationChannel(ch);
        } catch (Exception ignored) {}
    }

    private static Notification buildQuietNotification(Context context) {
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent contentIntent = PendingIntent.getActivity(context, NOTIF_ID, openIntent, piFlags);

        return new NotificationCompat.Builder(context, SanctuaryNotificationChannels.SYNC)
            .setSmallIcon(R.drawable.ic_stat_sanctuary)
            .setContentTitle("Habibi Sanctuary")
            .setContentText("Connected for instant messages and alerts")
            .setPriority(NotificationCompat.PRIORITY_MIN)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setOngoing(true)
            .setSilent(true)
            .setShowWhen(false)
            .setVisibility(NotificationCompat.VISIBILITY_SECRET)
            .setContentIntent(contentIntent)
            .build();
    }
}
