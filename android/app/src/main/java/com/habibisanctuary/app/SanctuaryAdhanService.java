package com.habibisanctuary.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.content.res.AssetFileDescriptor;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.RingtoneManager;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.util.Log;

import androidx.core.app.NotificationCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.Locale;

public class SanctuaryAdhanService extends Service {

    public static final String ACTION_PLAY_ADHAN = "com.habibisanctuary.app.ACTION_PLAY_ADHAN";
    public static final String ACTION_STOP_ADHAN = "com.habibisanctuary.app.ACTION_STOP_ADHAN";
    public static final String ACTION_DISABLE_ADHAN = "com.habibisanctuary.app.ACTION_DISABLE_ADHAN";
    public static final String ACTION_SNOOZE_TAHAJJUD = "com.habibisanctuary.app.ACTION_SNOOZE_TAHAJJUD";

    private static final int FOREGROUND_NOTIF_ID = 91042;
    private static final int FALLBACK_NOTIF_ID = 91048;
    private static final int PREVIEW_DONE_NOTIF_ID = 91049;
    private static final int TAHAJJUD_SNOOZE_REQUEST_CODE = 4049;
    private static final long TAHAJJUD_SNOOZE_MS = 10 * 60 * 1000L;
    private static final long PREVIEW_PLAYBACK_MS = 10 * 1000L;
    private static final long PREVIEW_SAFETY_MS = 35 * 1000L;
    private static final long MAX_PLAYBACK_MS = 5 * 60 * 1000L;
    private static final String CHROME_UA =
        "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36";

    private static final Object STATIC_LOCK = new Object();
    private static volatile SanctuaryAdhanService activeInstance = null;
    private static volatile MediaPlayer staticPlayerRef = null;
    private static volatile int staticSessionSeq = 0;

    private static final String ACTION_VOLUME_CHANGED = "android.media.VOLUME_CHANGED_ACTION";
    private static final String EXTRA_VOLUME_STREAM_TYPE = "android.media.EXTRA_VOLUME_STREAM_TYPE";
    private static final String EXTRA_VOLUME_STREAM_VALUE = "android.media.EXTRA_VOLUME_STREAM_VALUE";

    private final Object lock = new Object();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private MediaPlayer mediaPlayer;
    private PowerManager.WakeLock wakeLock;
    private AudioFocusRequest audioFocusRequest;
    private MediaSession mediaSession;
    private BroadcastReceiver volumeKeyReceiver;
    private boolean volumeReceiverRegistered = false;
    private volatile long volumeStopArmedAtMs = 0L;
    private volatile int baselineAlarmVol = -1;
    private volatile int baselineMusicVol = -1;
    private volatile int baselineRingVol = -1;
    private volatile int sessionSeq = 0;

    private volatile String activeTitle = "Habibi Sanctuary Adhan";
    private volatile String activeBody = "Hayya 'ala as-Salah — Come to prayer.";
    private volatile String activeChannelId = SanctuaryNotificationChannels.ADHAN;
    private volatile String activeActionUrl = "/#/prayers";
    private volatile String activePrayerName = "";
    private volatile String activePrayerTime = "";
    private volatile boolean activeIsExactAdhan = true;
    private volatile boolean activeIsTahajjud = false;
    private volatile String activeAdhanUrl = "";

    private final Runnable stopTimeoutRunnable = this::stopPlaybackAndSelf;
    private Runnable previewCutoffRunnable = null;
    private Runnable legacyDetachRunnable = null;
    private volatile Notification activeNotification = null;

    public static void forceStopNow(Context context) {
        synchronized (STATIC_LOCK) {
            staticSessionSeq++;
            if (staticPlayerRef != null) {
                try {
                    if (staticPlayerRef.isPlaying()) staticPlayerRef.stop();
                } catch (Exception ignored) {}
                try {
                    staticPlayerRef.reset();
                    staticPlayerRef.release();
                } catch (Exception ignored) {}
                staticPlayerRef = null;
            }
        }
        SanctuaryAdhanService inst = activeInstance;
        if (inst != null) {
            try {
                inst.stopPlaybackAndSelf();
            } catch (Exception ignored) {}
        }
        if (context != null) {
            stopSystemVibrationStatic(context);
            cancelAllAdhanNotifications(context);
            try {
                context.stopService(new Intent(context, SanctuaryAdhanService.class));
            } catch (Exception ignored) {}
        }
    }

    public static void cancelAllAdhanNotifications(Context context) {
        if (context == null) return;
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            nm.cancel(FOREGROUND_NOTIF_ID);
            nm.cancel(FOREGROUND_NOTIF_ID + 1);
            nm.cancel(FALLBACK_NOTIF_ID);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                android.service.notification.StatusBarNotification[] active = nm.getActiveNotifications();
                if (active != null) {
                    for (android.service.notification.StatusBarNotification sbn : active) {
                        if (sbn == null || sbn.getNotification() == null) continue;
                        String chId = "";
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                            chId = sbn.getNotification().getChannelId();
                        }
                        if (SanctuaryNotificationChannels.ADHAN.equals(chId)
                                || SanctuaryNotificationChannels.TAHAJJUD.equals(chId)
                                || sbn.getId() == FOREGROUND_NOTIF_ID
                                || sbn.getId() == FALLBACK_NOTIF_ID) {
                            nm.cancel(sbn.getTag(), sbn.getId());
                        }
                    }
                }
            }
        } catch (Exception ignored) {}
    }

    private static void stopSystemVibrationStatic(Context context) {
        try {
            Vibrator vibrator;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                vibrator = vm != null ? vm.getDefaultVibrator() : null;
            } else {
                vibrator = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
            }
            if (vibrator != null) vibrator.cancel();
        } catch (Exception ignored) {}
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            stopPlaybackAndSelf();
            return START_NOT_STICKY;
        }

        String action = intent.getAction();
        if (ACTION_STOP_ADHAN.equals(action)) {
            stopPlaybackAndSelf();
            return START_NOT_STICKY;
        }

        if (ACTION_DISABLE_ADHAN.equals(action)) {
            SanctuaryNotificationCenter.setCategoryEnabled(getApplicationContext(), SanctuaryNotificationCenter.CAT_ADHAN, false);
            SanctuaryOfflinePack.setCategoryEnabled(getApplicationContext(), "prayers", false);
            SanctuaryAlarmScheduler.cancelByPrefix(getApplicationContext(), "prayer-");
            cancelPreviewPrompt(getApplicationContext());
            cancelAllAdhanNotifications(getApplicationContext());
            stopPlaybackAndSelf();
            return START_NOT_STICKY;
        }

        if (ACTION_SNOOZE_TAHAJJUD.equals(action)) {
            String savedAdhanUrl = intent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_ADHAN_URL);
            scheduleNativeTahajjudSnooze(getApplicationContext(), savedAdhanUrl);
            try {
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                if (nm != null) {
                    int origReq = intent.getIntExtra(SanctuaryNotificationReceiver.EXTRA_REQUEST_CODE, -1);
                    if (origReq > 0) nm.cancel(origReq);
                }
            } catch (Exception ignored) {}
            cancelAllAdhanNotifications(getApplicationContext());
            stopPlaybackAndSelf();
            return START_NOT_STICKY;
        }

        activeInstance = this;

        String title = intent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_TITLE);
        String body = intent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_BODY);
        String rawChannel = intent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_CHANNEL_ID);
        String channelId = SanctuaryNotificationChannels.normalize(rawChannel);
        String actionUrl = intent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_ACTION_URL);
        String prayerName = intent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_PRAYER_NAME);
        String prayerTime = intent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_PRAYER_TIME);
        String adhanUrl = intent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_ADHAN_URL);
        boolean isTahajjud = "tahajjud".equalsIgnoreCase(prayerName)
            || (rawChannel != null && rawChannel.toLowerCase(Locale.US).contains("tahajjud"))
            || (actionUrl != null && actionUrl.contains("tahajjud="));
        boolean isExactAdhan = intent.getBooleanExtra(SanctuaryNotificationReceiver.EXTRA_IS_EXACT_ADHAN, !isTahajjud);
        if (!isTahajjud && isExactAdhan) {
            channelId = SanctuaryNotificationChannels.ADHAN;
        } else if (isTahajjud) {
            channelId = SanctuaryNotificationChannels.TAHAJJUD;
        }

        if (title == null || title.trim().isEmpty()) {
            if (isTahajjud) {
                title = "Time for Tahajjud";
            } else {
                title = (prayerName != null && !prayerName.trim().isEmpty())
                    ? "Time for " + prayerName + " Prayer"
                    : "Habibi Sanctuary Adhan";
            }
        }
        if (body == null || body.trim().isEmpty()) {
            body = isTahajjud
                ? "The gates of divine mercy are open. Stand in Qiyam Al-Layl or tap Stop Alarm."
                : "Hayya 'ala as-Salah — Tap Stop Adhan to silence.";
        }
        if (isTahajjud && (actionUrl == null || !actionUrl.contains("tahajjud="))) {
            actionUrl = "/?tahajjud=ringing&time=" + Uri.encode(prayerTime != null ? prayerTime : "") + "#/resources?resId=adhkar&category=sleep";
        }
        if (isAlarmVolumeMuted() && !body.toLowerCase(Locale.US).contains("alarm volume")) {
            body = body + " (Alarm volume is muted — turn up Alarm volume to hear Adhan.)";
        }

        SanctuaryNotificationChannels.ensure(getApplicationContext(), channelId);

        activeTitle = title;
        activeBody = body;
        activeChannelId = channelId;
        activeActionUrl = actionUrl;
        activePrayerName = prayerName;
        activePrayerTime = prayerTime;
        activeIsExactAdhan = isExactAdhan;
        activeIsTahajjud = isTahajjud;
        activeAdhanUrl = adhanUrl;

        // Clear any previous "Listen to Full Adhan" prompt when a new Adhan begins
        try {
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(PREVIEW_DONE_NOTIF_ID);
        } catch (Exception ignored) {}

        Notification notif = buildNotification(
            title, body, channelId, actionUrl, prayerName, prayerTime, isExactAdhan, adhanUrl, true
        );
        activeNotification = notif;
        boolean promotedToForeground = false;
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(FOREGROUND_NOTIF_ID, notif, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
            } else {
                startForeground(FOREGROUND_NOTIF_ID, notif);
            }
            promotedToForeground = true;
        } catch (Exception e) {
            Log.w("SanctuaryAdhanService", "Foreground Adhan promotion failed; posting audible fallback notification", e);
            postAudibleFallbackNotification();
            triggerSingleFallbackVibration();
        }

        acquireWakeLock();
        requestAlarmAudioFocus();
        registerExternalStopControls();
        if (promotedToForeground) {
            startAlarmVibration();
        }
        startAdhanAudio(adhanUrl);

        cancelPreviewCutoff();
        mainHandler.removeCallbacks(stopTimeoutRunnable);
        if (!isTahajjud && isExactAdhan) {
            // Hard safety timeout in case streaming stalls before start()
            mainHandler.postDelayed(stopTimeoutRunnable, PREVIEW_SAFETY_MS);
        } else {
            mainHandler.postDelayed(stopTimeoutRunnable, MAX_PLAYBACK_MS);
        }

        return START_NOT_STICKY;
    }

    private void refreshVolumeBaselineAfterStart() {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am != null) {
                baselineAlarmVol = am.getStreamVolume(AudioManager.STREAM_ALARM);
                baselineMusicVol = am.getStreamVolume(AudioManager.STREAM_MUSIC);
                baselineRingVol = am.getStreamVolume(AudioManager.STREAM_RING);
            }
        } catch (Exception ignored) {}
        volumeStopArmedAtMs = System.currentTimeMillis() + 1200L;
    }

    private void registerExternalStopControls() {
        unregisterExternalStopControls();
        refreshVolumeBaselineAfterStart();

        // 1. Broadcast listener for hardware volume button presses outside the app & on lock screen
        try {
            volumeKeyReceiver = new BroadcastReceiver() {
                @Override
                public void onReceive(Context context, Intent intent) {
                    if (intent == null || !ACTION_VOLUME_CHANGED.equals(intent.getAction())) return;
                    if (System.currentTimeMillis() < volumeStopArmedAtMs) return;
                    int stream = intent.getIntExtra(EXTRA_VOLUME_STREAM_TYPE, -1);
                    int nextVal = intent.getIntExtra(EXTRA_VOLUME_STREAM_VALUE, -1);
                    boolean changed = false;
                    if (stream == AudioManager.STREAM_ALARM && baselineAlarmVol >= 0 && nextVal != baselineAlarmVol) changed = true;
                    if (stream == AudioManager.STREAM_MUSIC && baselineMusicVol >= 0 && nextVal != baselineMusicVol) changed = true;
                    if (stream == AudioManager.STREAM_RING && baselineRingVol >= 0 && nextVal != baselineRingVol) changed = true;
                    if (changed) {
                        Log.i("SanctuaryAdhanService", "Volume button pressed — stopping Adhan");
                        mainHandler.post(SanctuaryAdhanService.this::stopPlaybackAndSelf);
                    }
                }
            };
            IntentFilter filter = new IntentFilter(ACTION_VOLUME_CHANGED);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                registerReceiver(volumeKeyReceiver, filter, Context.RECEIVER_EXPORTED);
            } else {
                registerReceiver(volumeKeyReceiver, filter);
            }
            volumeReceiverRegistered = true;
        } catch (Exception e) {
            Log.w("SanctuaryAdhanService", "Could not register volume receiver", e);
        }

        // 2. Active local MediaSession so media/lock-screen controls stop Adhan without hijacking local audio routing
        try {
            mediaSession = new MediaSession(getApplicationContext(), "HabibiSanctuaryAdhan");
            mediaSession.setFlags(
                MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS
            );
            mediaSession.setCallback(new MediaSession.Callback() {
                @Override
                public void onStop() {
                    mainHandler.post(SanctuaryAdhanService.this::stopPlaybackAndSelf);
                }

                @Override
                public void onPause() {
                    mainHandler.post(SanctuaryAdhanService.this::stopPlaybackAndSelf);
                }

                @Override
                public boolean onMediaButtonEvent(Intent mediaButtonIntent) {
                    mainHandler.post(SanctuaryAdhanService.this::stopPlaybackAndSelf);
                    return true;
                }
            });
            PlaybackState state = new PlaybackState.Builder()
                .setActions(
                    PlaybackState.ACTION_STOP
                        | PlaybackState.ACTION_PAUSE
                        | PlaybackState.ACTION_PLAY_PAUSE
                )
                .setState(PlaybackState.STATE_PLAYING, 0L, 1.0f)
                .build();
            mediaSession.setPlaybackState(state);
            mediaSession.setActive(true);
        } catch (Exception e) {
            Log.w("SanctuaryAdhanService", "Could not activate MediaSession stop controls", e);
        }
    }

    private void unregisterExternalStopControls() {
        if (legacyDetachRunnable != null) {
            mainHandler.removeCallbacks(legacyDetachRunnable);
            legacyDetachRunnable = null;
        }
        if (volumeReceiverRegistered && volumeKeyReceiver != null) {
            try {
                unregisterReceiver(volumeKeyReceiver);
            } catch (Exception ignored) {}
        }
        volumeReceiverRegistered = false;
        volumeKeyReceiver = null;
        if (mediaSession != null) {
            try {
                mediaSession.setActive(false);
                mediaSession.release();
            } catch (Exception ignored) {}
            mediaSession = null;
        }
    }

    private void cancelPreviewCutoff() {
        Runnable r = previewCutoffRunnable;
        if (r != null) {
            mainHandler.removeCallbacks(r);
            previewCutoffRunnable = null;
        }
    }

    private void schedulePreviewCutoff(final int mySeq, final int myStaticSeq) {
        if (activeIsTahajjud || !activeIsExactAdhan) return;
        cancelPreviewCutoff();
        previewCutoffRunnable = () -> {
            if (isSessionStillActive(mySeq, myStaticSeq)) {
                finishPreviewAndPromptFullAdhan();
            }
        };
        mainHandler.postDelayed(previewCutoffRunnable, PREVIEW_PLAYBACK_MS);
    }

    private void onAudioActuallyStarted(final int mySeq, final int myStaticSeq) {
        refreshVolumeBaselineAfterStart();
        schedulePreviewCutoff(mySeq, myStaticSeq);
        // On Android 14+ (API 34+), foreground notifications with setOngoing(false) + deleteIntent
        // are already swipeable without detaching. On Android 13 and below, wait until audio is
        // actively playing (+1.2s) before detaching so Doze protection is never lost early while
        // still letting users swipe the notification away to stop Adhan.
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            if (legacyDetachRunnable != null) {
                mainHandler.removeCallbacks(legacyDetachRunnable);
            }
            legacyDetachRunnable = () -> {
                if (!isSessionStillActive(mySeq, myStaticSeq) || activeInstance != this) return;
                Notification notif = activeNotification;
                if (notif == null) return;
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                        stopForeground(STOP_FOREGROUND_DETACH);
                    } else {
                        stopForeground(false);
                    }
                    NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                    if (nm != null) {
                        nm.notify(FOREGROUND_NOTIF_ID, notif);
                    }
                } catch (Exception ignored) {}
            };
            mainHandler.postDelayed(legacyDetachRunnable, 1200L);
        }
    }

    private void finishPreviewAndPromptFullAdhan() {
        final String prayerName = activePrayerName;
        final String prayerTime = activePrayerTime;
        final String actionUrl = (prayerName != null && !prayerName.trim().isEmpty())
            ? "/?athan=" + Uri.encode(prayerName) + "&time=" + Uri.encode(prayerTime != null ? prayerTime : "") + "&autoplay=true#/adhan"
            : "/?athan=Prayer&autoplay=true#/adhan";
        stopPlaybackAndSelf();
        postListenToFullAdhanPrompt(getApplicationContext(), prayerName, prayerTime, actionUrl);
    }

    private static void postListenToFullAdhanPrompt(Context context, String prayerName, String prayerTime, String actionUrl) {
        if (context == null) return;
        try {
            if (!SanctuaryAlarmScheduler.canPostNotifications(context)) return;
            String chId = SanctuaryNotificationChannels.PRAYERS;
            SanctuaryNotificationChannels.ensure(context, chId);
            String label = (prayerName != null && !prayerName.trim().isEmpty()) ? prayerName.trim() + " " : "";
            String title = "Listen to Full " + label + "Adhan";
            String body = "First 10 seconds played. Tap to open Habibi Sanctuary and listen to the full Adhan.";

            Intent openIntent = new Intent(context, MainActivity.class);
            openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            openIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_ACTION_URL, actionUrl);
            openIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_CHANNEL_ID, chId);
            if (prayerName != null) openIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_PRAYER_NAME, prayerName);
            if (prayerTime != null) openIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_PRAYER_TIME, prayerTime);
            openIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_IS_EXACT_ADHAN, false);

            PendingIntent openPi = PendingIntent.getActivity(
                context,
                PREVIEW_DONE_NOTIF_ID,
                openIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            Intent disableIntent = new Intent(context, SanctuaryAdhanStopReceiver.class);
            disableIntent.setAction(ACTION_DISABLE_ADHAN);
            PendingIntent disablePi = PendingIntent.getBroadcast(
                context,
                PREVIEW_DONE_NOTIF_ID + 1,
                disableIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );

            NotificationCompat.Builder builder = new NotificationCompat.Builder(context, chId)
                .setSmallIcon(R.drawable.ic_stat_sanctuary)
                .setColor(0xFF10B981)
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(true)
                .setSilent(true)
                .setContentIntent(openPi)
                .addAction(0, "Open Full Adhan", openPi)
                .addAction(0, "Turn Off Adhan", disablePi);

            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.notify(PREVIEW_DONE_NOTIF_ID, builder.build());
            }
        } catch (Exception e) {
            Log.w("SanctuaryAdhanService", "Could not post full Adhan prompt", e);
        }
    }

    public static void cancelPreviewPrompt(Context context) {
        if (context == null) return;
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(PREVIEW_DONE_NOTIF_ID);
        } catch (Exception ignored) {}
    }

    private void postAudibleFallbackNotification() {
        try {
            if (!SanctuaryAlarmScheduler.canPostNotifications(getApplicationContext())) return;
            String fallbackChannel = activeIsExactAdhan ? SanctuaryNotificationChannels.ADHAN : activeChannelId;
            SanctuaryNotificationChannels.ensure(getApplicationContext(), fallbackChannel);
            Notification audibleFallback = buildNotification(
                activeTitle,
                activeBody,
                fallbackChannel,
                activeActionUrl,
                activePrayerName,
                activePrayerTime,
                activeIsExactAdhan,
                activeAdhanUrl,
                false
            );
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) {
                nm.notify(FALLBACK_NOTIF_ID, audibleFallback);
            }
        } catch (Exception fallbackErr) {
            Log.e("SanctuaryAdhanService", "Audible fallback notification failed", fallbackErr);
        }
    }

    private boolean isAlarmVolumeMuted() {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            return am != null && am.getStreamVolume(AudioManager.STREAM_ALARM) == 0;
        } catch (Exception ignored) {
            return false;
        }
    }

    public static void scheduleNativeTahajjudSnooze(Context context, String adhanUrl) {
        if (context == null) return;
        try {
            long triggerAtMs = System.currentTimeMillis() + TAHAJJUD_SNOOZE_MS;
            String timeLabel = new SimpleDateFormat("h:mm a", Locale.getDefault()).format(new Date(triggerAtMs));
            String actionUrl = "/?tahajjud=ringing&time=" + Uri.encode(timeLabel) + "#/resources?resId=adhkar&category=sleep";

            JSONObject item = new JSONObject();
            item.put("key", "tahajjud-snooze-" + TAHAJJUD_SNOOZE_REQUEST_CODE);
            item.put("requestCode", TAHAJJUD_SNOOZE_REQUEST_CODE);
            item.put("triggerAtMs", triggerAtMs);
            item.put("title", "Tahajjud Snooze Reminder (" + timeLabel + ")");
            item.put("body", "Your 10-minute Tahajjud snooze is complete. Rise for Qiyam Al-Layl and make Du'a.");
            item.put("channelId", SanctuaryNotificationChannels.TAHAJJUD);
            item.put("actionUrl", actionUrl);
            item.put("prayerName", "Tahajjud");
            item.put("prayerTime", timeLabel);
            item.put("isExactPrayerAdhan", false);
            item.put("useAlarmClock", true);
            item.put("adhanUrl", adhanUrl != null ? adhanUrl : "");

            JSONArray list = new JSONArray();
            list.put(item);
            SanctuaryAlarmScheduler.cancelByPrefix(context, "tahajjud-snooze-");
            SanctuaryAlarmScheduler.scheduleList(context, list);
        } catch (Exception ignored) {}
    }

    private Notification buildNotification(
        String title,
        String body,
        String channelId,
        String actionUrl,
        String prayerName,
        String prayerTime,
        boolean isExactAdhan,
        String adhanUrl,
        boolean silentForMediaPlayer
    ) {
        boolean isTahajjud = "tahajjud".equalsIgnoreCase(prayerName)
            || (actionUrl != null && actionUrl.contains("tahajjud="));

        Intent openIntent = new Intent(this, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (actionUrl != null && !actionUrl.trim().isEmpty()) {
            openIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_ACTION_URL, actionUrl);
        } else if (isTahajjud) {
            openIntent.putExtra(
                SanctuaryNotificationReceiver.EXTRA_ACTION_URL,
                "/?tahajjud=ringing&time=" + Uri.encode(prayerTime != null ? prayerTime : "") + "#/resources?resId=adhkar&category=sleep"
            );
        } else if (prayerName != null && !prayerName.trim().isEmpty()) {
            openIntent.putExtra(
                SanctuaryNotificationReceiver.EXTRA_ACTION_URL,
                "/?athan=" + Uri.encode(prayerName) + "&time=" + Uri.encode(prayerTime != null ? prayerTime : "") + "#/adhan"
            );
        }
        openIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_CHANNEL_ID, channelId);
        if (prayerName != null) openIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_PRAYER_NAME, prayerName);
        if (prayerTime != null) openIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_PRAYER_TIME, prayerTime);
        openIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_IS_EXACT_ADHAN, isExactAdhan);

        PendingIntent contentPi = PendingIntent.getActivity(
            this,
            91043,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        int accentColor = isTahajjud ? 0xFF9333EA : 0xFF10B981;
        Notification publicNotif = SanctuaryNotificationReceiver.buildPublicVersion(
            this,
            channelId,
            accentColor,
            title,
            body,
            NotificationCompat.CATEGORY_ALARM
        );
        SanctuaryNotificationReceiver.wakeScreenBriefly(this);

        Intent dismissIntent = new Intent(this, SanctuaryAdhanStopReceiver.class);
        dismissIntent.setAction(ACTION_STOP_ADHAN);
        PendingIntent dismissPi = PendingIntent.getBroadcast(
            this,
            91044,
            dismissIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(this, channelId)
            .setSmallIcon(R.drawable.ic_stat_sanctuary)
            .setColor(accentColor)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setPublicVersion(publicNotif)
            .setOngoing(false)
            .setAutoCancel(true)
            .setDeleteIntent(dismissPi)
            .setContentIntent(contentPi)
            .setFullScreenIntent(contentPi, true);

        if (silentForMediaPlayer) {
            // Audio played directly by MediaPlayer on USAGE_ALARM stream and vibrated explicitly
            builder.setSilent(true);
        } else {
            builder.setSilent(false);
            builder.setDefaults(NotificationCompat.DEFAULT_VIBRATE | NotificationCompat.DEFAULT_LIGHTS);
            Uri soundUri = SanctuaryNotificationChannels.resolveSoundUri(this, channelId);
            if (soundUri != null) {
                builder.setSound(soundUri);
            }
        }

        if (isTahajjud) {
            builder.addAction(0, "Stop Alarm", dismissPi);
            Intent snoozeIntent = new Intent(this, SanctuaryAdhanStopReceiver.class);
            snoozeIntent.setAction(ACTION_SNOOZE_TAHAJJUD);
            if (adhanUrl != null) {
                snoozeIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_ADHAN_URL, adhanUrl);
            }
            PendingIntent snoozePi = PendingIntent.getBroadcast(
                this,
                91045,
                snoozeIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            builder.addAction(0, "Snooze 10m", snoozePi);
            builder.addAction(0, "Tahajjud Duas", contentPi);
        } else {
            builder.addAction(0, "Stop & Dismiss", dismissPi);
            Intent disableIntent = new Intent(this, SanctuaryAdhanStopReceiver.class);
            disableIntent.setAction(ACTION_DISABLE_ADHAN);
            PendingIntent disablePi = PendingIntent.getBroadcast(
                this,
                91046,
                disableIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
            );
            builder.addAction(0, "Turn Off Adhan", disablePi);
        }

        return builder.build();
    }

    private boolean hasActiveNetwork() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            if (cm == null) return false;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                Network network = cm.getActiveNetwork();
                if (network == null) return false;
                NetworkCapabilities caps = cm.getNetworkCapabilities(network);
                if (caps == null) return false;
                boolean hasInternet = caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
                boolean validated = Build.VERSION.SDK_INT < Build.VERSION_CODES.M
                    || caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
                return hasInternet && validated;
            } else {
                NetworkInfo info = cm.getActiveNetworkInfo();
                return info != null && info.isConnected();
            }
        } catch (Exception ignored) {
            return false;
        }
    }

    private Vibrator getVibrator() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                VibratorManager vm = (VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                return vm != null ? vm.getDefaultVibrator() : null;
            }
            return (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
        } catch (Exception ignored) {
            return null;
        }
    }

    private void startAlarmVibration() {
        try {
            Vibrator vibrator = getVibrator();
            if (vibrator == null || !vibrator.hasVibrator()) return;
            long[] pattern = new long[]{0L, 450L, 650L, 450L, 2400L};
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build();
                vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0), attrs);
            } else {
                vibrator.vibrate(pattern, 0);
            }
        } catch (Exception ignored) {}
    }

    private void triggerSingleFallbackVibration() {
        try {
            Vibrator vibrator = getVibrator();
            if (vibrator == null || !vibrator.hasVibrator()) return;
            long[] pattern = new long[]{0L, 500L, 300L, 500L};
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1));
            } else {
                vibrator.vibrate(pattern, -1);
            }
        } catch (Exception ignored) {}
    }

    private void stopAlarmVibration() {
        try {
            Vibrator vibrator = getVibrator();
            if (vibrator != null) {
                vibrator.cancel();
            }
        } catch (Exception ignored) {}
    }

    private void startAdhanAudio(final String adhanUrl) {
        final int mySeq;
        final int myStaticSeq;
        synchronized (STATIC_LOCK) {
            myStaticSeq = ++staticSessionSeq;
        }
        synchronized (lock) {
            mySeq = ++sessionSeq;
            releasePlayerLocked();
        }

        new Thread(() -> {
            if (
                hasActiveNetwork() &&
                adhanUrl != null &&
                (adhanUrl.startsWith("https://") || adhanUrl.startsWith("http://"))
            ) {
                boolean remoteStarted = tryPlayRemoteUrl(adhanUrl, mySeq, myStaticSeq);
                if (remoteStarted) {
                    return;
                }
            }
            if (sessionSeq == mySeq && staticSessionSeq == myStaticSeq) {
                playBundledAdhanFallback(mySeq, myStaticSeq);
            }
        }).start();
    }

    private boolean isSessionStillActive(int mySeq, int myStaticSeq) {
        return sessionSeq == mySeq && staticSessionSeq == myStaticSeq;
    }

    private boolean tryPlayRemoteUrl(String url, int mySeq, int myStaticSeq) {
        final Object prepareLock = new Object();
        final boolean[] outcome = new boolean[]{false, false}; // [done, success]

        try {
            MediaPlayer mp = new MediaPlayer();
            mp.setAudioAttributes(
                new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build()
            );
            HashMap<String, String> headers = new HashMap<>();
            headers.put("User-Agent", CHROME_UA);
            headers.put("Accept", "audio/mpeg, audio/*;q=0.9, */*;q=0.8");
            mp.setDataSource(getApplicationContext(), Uri.parse(url), headers);
            mp.setVolume(1.0f, 1.0f);
            mp.setOnPreparedListener(player -> {
                synchronized (prepareLock) {
                    if (!isSessionStillActive(mySeq, myStaticSeq) || outcome[0]) {
                        try { player.stop(); player.release(); } catch (Exception ignored) {}
                        return;
                    }
                    outcome[0] = true;
                    outcome[1] = true;
                    prepareLock.notifyAll();
                }
                synchronized (lock) {
                    if (!isSessionStillActive(mySeq, myStaticSeq)) {
                        try { player.stop(); player.release(); } catch (Exception ignored) {}
                        return;
                    }
                    mediaPlayer = player;
                }
                synchronized (STATIC_LOCK) {
                    if (staticSessionSeq != myStaticSeq) {
                        try { player.stop(); player.release(); } catch (Exception ignored) {}
                        synchronized (lock) { if (mediaPlayer == player) mediaPlayer = null; }
                        return;
                    }
                    staticPlayerRef = player;
                }
                try {
                    player.start();
                    onAudioActuallyStarted(mySeq, myStaticSeq);
                } catch (Exception e) {
                    playBundledAdhanFallback(mySeq, myStaticSeq);
                }
            });
            mp.setOnCompletionListener(player -> {
                if (isSessionStillActive(mySeq, myStaticSeq)) {
                    stopPlaybackAndSelf();
                }
            });
            mp.setOnErrorListener((player, what, extra) -> {
                boolean shouldFallback;
                synchronized (prepareLock) {
                    shouldFallback = !outcome[0];
                    outcome[0] = true;
                    outcome[1] = false;
                    prepareLock.notifyAll();
                }
                try { player.release(); } catch (Exception ignored) {}
                if (shouldFallback && isSessionStillActive(mySeq, myStaticSeq)) {
                    playBundledAdhanFallback(mySeq, myStaticSeq);
                }
                return true;
            });

            mp.prepareAsync();

            synchronized (prepareLock) {
                long deadline = System.currentTimeMillis() + 2500L;
                while (!outcome[0] && System.currentTimeMillis() < deadline && isSessionStillActive(mySeq, myStaticSeq)) {
                    try {
                        prepareLock.wait(400L);
                    } catch (InterruptedException ignored) {
                        break;
                    }
                }
                if (!outcome[0]) {
                    outcome[0] = true;
                    try { mp.reset(); mp.release(); } catch (Exception ignored) {}
                    return false;
                }
                return outcome[1];
            }
        } catch (Exception e) {
            return false;
        }
    }

    private void playBundledAdhanFallback(int mySeq, int myStaticSeq) {
        synchronized (lock) {
            if (!isSessionStillActive(mySeq, myStaticSeq)) return;
            releasePlayerLocked();
            try {
                MediaPlayer mp = new MediaPlayer();
                mp.setAudioAttributes(
                    new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                        .build()
                );
                AssetFileDescriptor afd = getResources().openRawResourceFd(R.raw.adhan_sanctuary);
                if (afd != null) {
                    mp.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
                    afd.close();
                    mp.setVolume(1.0f, 1.0f);
                    mp.setOnCompletionListener(p -> {
                        if (isSessionStillActive(mySeq, myStaticSeq)) stopPlaybackAndSelf();
                    });
                    mp.setOnErrorListener((p, what, extra) -> {
                        try { p.release(); } catch (Exception ignored) {}
                        if (isSessionStillActive(mySeq, myStaticSeq)) playSystemAlarmFallback(mySeq, myStaticSeq);
                        return true;
                    });
                    mp.prepare();
                    if (!isSessionStillActive(mySeq, myStaticSeq)) {
                        try { mp.release(); } catch (Exception ignored) {}
                        return;
                    }
                    mediaPlayer = mp;
                    synchronized (STATIC_LOCK) { staticPlayerRef = mp; }
                    mp.start();
                    onAudioActuallyStarted(mySeq, myStaticSeq);
                    if (isAlarmVolumeMuted()) {
                        triggerSingleFallbackVibration();
                    }
                    return;
                }
                mp.release();
            } catch (Exception ignored) {}
        }
        playSystemAlarmFallback(mySeq, myStaticSeq);
    }

    private void playSystemAlarmFallback(int mySeq, int myStaticSeq) {
        synchronized (lock) {
            if (!isSessionStillActive(mySeq, myStaticSeq)) return;
            releasePlayerLocked();
            try {
                Uri alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
                if (alarmUri == null) alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
                if (alarmUri == null) {
                    postAudibleFallbackNotification();
                    triggerSingleFallbackVibration();
                    stopPlaybackAndSelf();
                    return;
                }
                MediaPlayer mp = new MediaPlayer();
                mp.setAudioAttributes(
                    new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build()
                );
                mp.setDataSource(getApplicationContext(), alarmUri);
                mp.setLooping(true);
                mp.prepare();
                if (!isSessionStillActive(mySeq, myStaticSeq)) {
                    try { mp.release(); } catch (Exception ignored) {}
                    return;
                }
                mediaPlayer = mp;
                synchronized (STATIC_LOCK) { staticPlayerRef = mp; }
                mp.start();
                onAudioActuallyStarted(mySeq, myStaticSeq);
                if (isAlarmVolumeMuted()) {
                    triggerSingleFallbackVibration();
                }
                mainHandler.postDelayed(() -> {
                    if (isSessionStillActive(mySeq, myStaticSeq)) stopPlaybackAndSelf();
                }, 30000L);
            } catch (Exception ignored) {
                postAudibleFallbackNotification();
                triggerSingleFallbackVibration();
                stopPlaybackAndSelf();
            }
        }
    }

    private void acquireWakeLock() {
        try {
            if (wakeLock != null && wakeLock.isHeld()) return;
            PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "HabibiSanctuary::AdhanServiceWakeLock");
                wakeLock.acquire(MAX_PLAYBACK_MS);
            }
        } catch (Exception ignored) {}
    }

    private void requestAlarmAudioFocus() {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                AudioAttributes attrs = new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_ALARM)
                    .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                    .build();
                audioFocusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
                    .setAudioAttributes(attrs)
                    .build();
                am.requestAudioFocus(audioFocusRequest);
            } else {
                am.requestAudioFocus(null, AudioManager.STREAM_ALARM, AudioManager.AUDIOFOCUS_GAIN_TRANSIENT);
            }
        } catch (Exception ignored) {}
    }

    private void releasePlayerLocked() {
        MediaPlayer local = mediaPlayer;
        mediaPlayer = null;
        synchronized (STATIC_LOCK) {
            if (staticPlayerRef == local) {
                staticPlayerRef = null;
            }
        }
        if (local != null) {
            try {
                if (local.isPlaying()) local.stop();
            } catch (Exception ignored) {}
            try {
                local.reset();
                local.release();
            } catch (Exception ignored) {}
        }
    }

    private void stopPlaybackAndSelf() {
        cancelPreviewCutoff();
        unregisterExternalStopControls();
        mainHandler.removeCallbacks(stopTimeoutRunnable);
        stopAlarmVibration();
        synchronized (STATIC_LOCK) {
            staticSessionSeq++;
        }
        synchronized (lock) {
            sessionSeq++;
            releasePlayerLocked();
        }
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && audioFocusRequest != null) {
                am.abandonAudioFocusRequest(audioFocusRequest);
                audioFocusRequest = null;
            }
        } catch (Exception ignored) {}
        try {
            if (wakeLock != null && wakeLock.isHeld()) {
                wakeLock.release();
            }
        } catch (Exception ignored) {}
        cancelAllAdhanNotifications(getApplicationContext());
        if (activeInstance == this) {
            activeInstance = null;
        }
        try {
            stopForeground(STOP_FOREGROUND_REMOVE);
        } catch (Exception ignored) {}
        stopSelf();
    }

    @Override
    public void onDestroy() {
        cancelPreviewCutoff();
        unregisterExternalStopControls();
        mainHandler.removeCallbacks(stopTimeoutRunnable);
        stopAlarmVibration();
        synchronized (STATIC_LOCK) {
            staticSessionSeq++;
        }
        synchronized (lock) {
            sessionSeq++;
            releasePlayerLocked();
        }
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && audioFocusRequest != null) {
                am.abandonAudioFocusRequest(audioFocusRequest);
                audioFocusRequest = null;
            }
        } catch (Exception ignored) {}
        try {
            if (wakeLock != null && wakeLock.isHeld()) {
                wakeLock.release();
            }
        } catch (Exception ignored) {}
        cancelAllAdhanNotifications(getApplicationContext());
        if (activeInstance == this) {
            activeInstance = null;
        }
        super.onDestroy();
    }
}
