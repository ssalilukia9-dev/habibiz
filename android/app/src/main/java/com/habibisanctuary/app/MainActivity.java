package com.habibisanctuary.app;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.media.AudioAttributes;
import android.media.AudioManager;
import android.media.MediaPlayer;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.provider.Settings;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.util.Log;
import android.view.Surface;
import android.view.View;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;

import androidx.core.app.ActivityCompat;
import androidx.core.app.NotificationCompat;
import androidx.core.content.ContextCompat;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.ConsumeParams;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryProductDetailsResult;
import com.android.billingclient.api.QueryPurchasesParams;
import com.android.billingclient.api.UnfetchedProduct;
import com.getcapacitor.BridgeActivity;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInAccount;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.tasks.Task;

import org.json.JSONArray;
import org.json.JSONObject;

import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

public class MainActivity extends BridgeActivity {

    private static final int REQ_NOTIF_PERMISSION = 4001;
    private static final int REQ_AUDIO_PERMISSION = 4002;
    private static final int REQ_GOOGLE_SIGNIN = 4003;
    private static final int REQ_LOCATION_PERMISSION = 4004;
    private static final String CHROME_UA =
        "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36";

    private TextToSpeech tts;
    private volatile boolean ttsReady = false;
    private final Object ttsLock = new Object();
    private MediaPlayer nativePlayer;
    private final Object playerLock = new Object();
    private final AtomicInteger audioSessionSeq = new AtomicInteger(0);
    private volatile String pendingDeepLinkUrl = null;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private BillingClient billingClient;
    private final Map<String, ProductDetails> billingProductCache = new ConcurrentHashMap<>();
    private final AtomicBoolean billingConnecting = new AtomicBoolean(false);
    private volatile String activePurchaseProductId = "";

    private SensorManager compassSensorManager;
    private Sensor rotationVectorSensor;
    private Sensor accelSensor;
    private Sensor magnetSensor;
    private final float[] lastAccel = new float[3];
    private final float[] lastMagnet = new float[3];
    private boolean hasAccel = false;
    private boolean hasMagnet = false;
    private float smoothedAzimuth = Float.NaN;
    private long lastCompassEmitMs = 0L;
    private volatile boolean compassActive = false;
    private SensorEventListener compassListener;
    private SpeechRecognizer nativeSpeechRecognizer;
    private SanctuaryAliyahEngine aliyahEngine;
    private volatile boolean nativeSpeechActive = false;
    private volatile String nativeSpeechLang = "ar-SA";
    private volatile boolean nativeSpeechUsingOnDevice = false;
    private volatile boolean nativeSpeechPreferOnDevice = false;
    private volatile boolean nativeSpeechOnDeviceUnavailable = false;
    private volatile int nativeSpeechErrorStreak = 0;
    private volatile int nativeSpeechBusyStreak = 0;
    private volatile long nativeSpeechLastEventMs = 0L;
    private volatile long nativeSpeechStartMs = 0L;
    private volatile long nativeSpeechEndOfSpeechMs = 0L;
    private volatile boolean nativeSpeechReadyThisTurn = false;
    private volatile boolean speechBeepMutedSystem = false;
    private volatile boolean speechBeepMutedNotif = false;
    private final AtomicInteger nativeSpeechSessionSeq = new AtomicInteger(0);
    private volatile Runnable pendingSpeechRestartRunnable = null;
    private final Runnable restoreSpeechBeepRunnable = new Runnable() {
        @Override
        public void run() {
            restoreSpeechRestartBeep();
        }
    };
    private void muteSpeechRestartBeep() {
        try {
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;
            mainHandler.removeCallbacks(restoreSpeechBeepRunnable);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                if (!speechBeepMutedSystem && !am.isStreamMute(AudioManager.STREAM_SYSTEM)) {
                    am.adjustStreamVolume(AudioManager.STREAM_SYSTEM, AudioManager.ADJUST_MUTE, 0);
                    speechBeepMutedSystem = true;
                }
                if (!speechBeepMutedNotif && !am.isStreamMute(AudioManager.STREAM_NOTIFICATION)) {
                    am.adjustStreamVolume(AudioManager.STREAM_NOTIFICATION, AudioManager.ADJUST_MUTE, 0);
                    speechBeepMutedNotif = true;
                }
            }
            // Fail-safe restore so the user's phone is never left muted even if callbacks stall
            mainHandler.postDelayed(restoreSpeechBeepRunnable, 1200L);
        } catch (Exception ignored) {}
    }
    private void restoreSpeechRestartBeep() {
        try {
            mainHandler.removeCallbacks(restoreSpeechBeepRunnable);
            if (!speechBeepMutedSystem && !speechBeepMutedNotif) return;
            AudioManager am = (AudioManager) getSystemService(Context.AUDIO_SERVICE);
            if (am == null) {
                speechBeepMutedSystem = false;
                speechBeepMutedNotif = false;
                return;
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                if (speechBeepMutedSystem) {
                    am.adjustStreamVolume(AudioManager.STREAM_SYSTEM, AudioManager.ADJUST_UNMUTE, 0);
                    speechBeepMutedSystem = false;
                }
                if (speechBeepMutedNotif) {
                    am.adjustStreamVolume(AudioManager.STREAM_NOTIFICATION, AudioManager.ADJUST_UNMUTE, 0);
                    speechBeepMutedNotif = false;
                }
            }
        } catch (Exception ignored) {
            speechBeepMutedSystem = false;
            speechBeepMutedNotif = false;
        }
    }
    private void cancelPendingSpeechRestart() {
        final Runnable prev = pendingSpeechRestartRunnable;
        pendingSpeechRestartRunnable = null;
        if (prev != null) {
            mainHandler.removeCallbacks(prev);
        }
        mainHandler.removeCallbacks(nativeSpeechRestartRunnable);
    }
    private void scheduleNativeSpeechRestart(final boolean forceRecreate, final int sessionSeq, final long delayMs) {
        cancelPendingSpeechRestart();
        final Runnable next = () -> {
            pendingSpeechRestartRunnable = null;
            if (nativeSpeechActive && sessionSeq == nativeSpeechSessionSeq.get()) {
                startNativeSpeechInternal(forceRecreate, sessionSeq);
            }
        };
        pendingSpeechRestartRunnable = next;
        mainHandler.postDelayed(next, delayMs);
    }
    private final Runnable nativeSpeechRestartRunnable = new Runnable() {
        @Override
        public void run() {
            if (nativeSpeechActive) {
                startNativeSpeechInternal(true, nativeSpeechSessionSeq.get());
            }
        }
    };
    private final Runnable nativeSpeechWatchdogRunnable = new Runnable() {
        @Override
        public void run() {
            if (!nativeSpeechActive) return;
            final int seq = nativeSpeechSessionSeq.get();
            final long now = System.currentTimeMillis();
            final boolean readyStalled = !nativeSpeechReadyThisTurn && nativeSpeechStartMs > 0L && (now - nativeSpeechStartMs) > 10000L;
            // Generous post-end window so natural Quranic pauses (waqf/breath) never kill or reset the mic
            final boolean postEndStalled = nativeSpeechEndOfSpeechMs > 0L && (now - nativeSpeechEndOfSpeechMs) > 7000L;
            // Detect genuinely dead sessions without interrupting slow, thoughtful recitation
            final boolean silentStalled = nativeSpeechLastEventMs > 0L && (now - nativeSpeechLastEventMs) > 90000L;
            if (readyStalled || postEndStalled || silentStalled) {
                if (nativeSpeechUsingOnDevice) {
                    nativeSpeechOnDeviceUnavailable = true;
                    nativeSpeechUsingOnDevice = false;
                }
                nativeSpeechEndOfSpeechMs = 0L;
                nativeSpeechErrorStreak = 0;
                nativeSpeechBusyStreak = 0;
                startNativeSpeechInternal(true, seq);
            }
            if (nativeSpeechActive) {
                mainHandler.postDelayed(this, 1500L);
            }
        }
    };
    private final BroadcastReceiver mediaStateReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if (intent == null) return;
            if (SanctuaryAdhanStopReceiver.ACTION_ADHAN_STOPPED.equals(intent.getAction())) {
                audioSessionSeq.incrementAndGet();
                releaseNativePlayer();
                notifyJsCallback("__onAndroidAdhanStopped", String.valueOf(System.currentTimeMillis()));
                return;
            }
            String stateJson = intent.getStringExtra(SanctuaryMediaPlaybackService.EXTRA_STATE_JSON);
            if (stateJson != null && !stateJson.isEmpty()) {
                notifyJsCallback("__onAndroidMediaState", stateJson);
            }
        }
    };
    private boolean mediaStateReceiverRegistered = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        // Initialize unified Android Notification Center (ensures channels & cleans legacy channels)
        SanctuaryNotificationCenter.init(getApplicationContext());
        // Only arm alarms and request notification permission after user signs in (prevents uncalibrated prayer times)
        if (SanctuaryOfflinePack.isUserSignedIn(getApplicationContext())) {
            SanctuaryAlarmScheduler.recordActivityAndResetInactivity(getApplicationContext());
            SanctuaryOfflinePack.scheduleOfflinePack(getApplicationContext());
            SanctuaryNotificationCenter.rescheduleCoreAlarms(getApplicationContext());
        }

        try {
            IntentFilter mediaFilter = new IntentFilter(SanctuaryMediaPlaybackService.BROADCAST_STATE);
            mediaFilter.addAction(SanctuaryAdhanStopReceiver.ACTION_ADHAN_STOPPED);
            if (Build.VERSION.SDK_INT >= 33) {
                registerReceiver(mediaStateReceiver, mediaFilter, Context.RECEIVER_NOT_EXPORTED);
            } else {
                registerReceiver(mediaStateReceiver, mediaFilter);
            }
            mediaStateReceiverRegistered = true;
        } catch (Exception ignored) {}

        // Request runtime notification permission on Android 13+ only after sign-in
        if (Build.VERSION.SDK_INT >= 33 && SanctuaryOfflinePack.isUserSignedIn(getApplicationContext())) {
            if (ContextCompat.checkSelfPermission(this, "android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this, new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIF_PERMISSION);
            }
        }

        WebView webView = (this.bridge != null) ? this.bridge.getWebView() : null;
        if (webView != null) {
            WebSettings settings = webView.getSettings();
            // Unlock programmatic <audio>, Web Audio, Adhan & alarms inside Android APK/AAB WebView
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setDomStorageEnabled(true);
            settings.setDatabaseEnabled(true);
            settings.setJavaScriptEnabled(true);
            settings.setGeolocationEnabled(true);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
            settings.setCacheMode(WebSettings.LOAD_DEFAULT);
            webView.setLayerType(View.LAYER_TYPE_HARDWARE, null);

            CookieManager cookieManager = CookieManager.getInstance();
            cookieManager.setAcceptCookie(true);
            cookieManager.setAcceptThirdPartyCookies(webView, true);

            // Preserve Capacitor's BridgeWebChromeClient (handles file picker, geolocation, camera & mic permissions)
            webView.addJavascriptInterface(new AndroidAudioBridge(webView), "AndroidAudioBridge");
        }

        handleIncomingIntent(getIntent());
        initGooglePlayBilling();
        aliyahEngine = new SanctuaryAliyahEngine(this, new SanctuaryAliyahEngine.EventCallback() {
            @Override
            public void onState(String state) {
                notifyJsCallback("__onAliyahEngineState", state);
            }

            @Override
            public void onPartial(String altsJson) {
                notifyJsCallback("__onAliyahEnginePartial", altsJson);
            }

            @Override
            public void onFinal(String altsJson) {
                notifyJsCallback("__onAliyahEngineFinal", altsJson);
            }

            @Override
            public void onRms(int level0to100) {
                notifyJsCallback("__onAliyahEngineRms", String.valueOf(level0to100));
            }

            @Override
            public void onError(String code) {
                notifyJsCallback("__onAliyahEngineError", code);
            }
        });

        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                tts.setAudioAttributes(
                    new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_MEDIA)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                        .build()
                );
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override
                    public void onStart(String utteranceId) {}

                    @Override
                    public void onDone(String utteranceId) {
                        if (utteranceId != null && !utteranceId.contains("__part_")) {
                            notifyJsCallback("__onAndroidTtsEnd", utteranceId);
                        }
                    }

                    @Override
                    public void onError(String utteranceId) {
                        if (utteranceId != null && !utteranceId.contains("__part_")) {
                            notifyJsCallback("__onAndroidTtsEnd", utteranceId);
                        }
                    }
                });
                synchronized (ttsLock) {
                    ttsReady = true;
                    ttsLock.notifyAll();
                }
            }
        });
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_AUDIO_PERMISSION) {
            boolean granted = grantResults != null && grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            notifyJsCallback("__onAndroidMicPermission", granted ? "granted" : "denied");
        } else if (requestCode == REQ_LOCATION_PERMISSION) {
            boolean granted = hasAnyLocationPermission();
            if (!granted && grantResults != null) {
                for (int res : grantResults) {
                    if (res == PackageManager.PERMISSION_GRANTED) {
                        granted = true;
                        break;
                    }
                }
            }
            notifyJsCallback("__onAndroidLocationPermission", granted ? "granted" : "denied");
        } else if (requestCode == REQ_NOTIF_PERMISSION) {
            boolean granted = grantResults != null && grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            if (granted && SanctuaryOfflinePack.isUserSignedIn(getApplicationContext())) {
                Context appCtx = getApplicationContext();
                SanctuaryNotificationChannels.ensureAll(appCtx);
                SanctuaryAlarmScheduler.rescheduleAll(appCtx);
                SanctuaryAlarmScheduler.recordActivityAndResetInactivity(appCtx);
            }
            notifyJsCallback("__onAndroidNotifPermission", granted ? "granted" : "denied");
        }
    }

    private boolean hasAnyLocationPermission() {
        return ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED
            || ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_GOOGLE_SIGNIN) {
            JSONObject payload = new JSONObject();
            try {
                Task<GoogleSignInAccount> task = GoogleSignIn.getSignedInAccountFromIntent(data);
                GoogleSignInAccount account = task.getResult(ApiException.class);
                if (account != null && account.getIdToken() != null && !account.getIdToken().isEmpty()) {
                    payload.put("success", true);
                    payload.put("idToken", account.getIdToken());
                    payload.put("email", account.getEmail() != null ? account.getEmail() : "");
                    payload.put("displayName", account.getDisplayName() != null ? account.getDisplayName() : "");
                    payload.put("photoUrl", account.getPhotoUrl() != null ? account.getPhotoUrl().toString() : "");
                    notifyJsCallback("__onAndroidGoogleSignIn", payload.toString());
                    return;
                }
                payload.put("success", false);
                payload.put("errorCode", -1);
                payload.put("message", "Google Sign-In did not return an ID token.");
                payload.put("sha1", computeAppSigningSha1());
                payload.put("sha256", computeAppSigningSha256());
                payload.put("packageName", getPackageName());
            } catch (ApiException e) {
                try {
                    payload.put("success", false);
                    payload.put("errorCode", e.getStatusCode());
                    payload.put("cancelled", e.getStatusCode() == 12501);
                    payload.put("message", e.getMessage() != null ? e.getMessage() : ("Google Sign-In error " + e.getStatusCode()));
                    payload.put("sha1", computeAppSigningSha1());
                    payload.put("sha256", computeAppSigningSha256());
                    payload.put("packageName", getPackageName());
                } catch (Exception ignored) {}
            } catch (Exception e) {
                try {
                    payload.put("success", false);
                    payload.put("errorCode", -2);
                    payload.put("message", e.getMessage() != null ? e.getMessage() : "Google Sign-In failed");
                    payload.put("sha1", computeAppSigningSha1());
                    payload.put("sha256", computeAppSigningSha256());
                    payload.put("packageName", getPackageName());
                } catch (Exception ignored) {}
            }
            notifyJsCallback("__onAndroidGoogleSignIn", payload.toString());
        }
    }

    private String computeAppSigningSha1() {
        return computeAppSigningDigest("SHA-1");
    }

    private String computeAppSigningSha256() {
        return computeAppSigningDigest("SHA-256");
    }

    private String computeAppSigningDigest(String algorithm) {
        try {
            PackageManager pm = getPackageManager();
            Signature[] signatures = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                PackageInfo info = pm.getPackageInfo(getPackageName(), PackageManager.GET_SIGNING_CERTIFICATES);
                if (info.signingInfo != null) {
                    signatures = info.signingInfo.hasMultipleSigners()
                        ? info.signingInfo.getApkContentsSigners()
                        : info.signingInfo.getSigningCertificateHistory();
                }
            } else {
                @SuppressWarnings("deprecation")
                PackageInfo info = pm.getPackageInfo(getPackageName(), PackageManager.GET_SIGNATURES);
                signatures = info.signatures;
            }
            if (signatures == null || signatures.length == 0) return "";
            MessageDigest md = MessageDigest.getInstance(algorithm);
            byte[] digest = md.digest(signatures[0].toByteArray());
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < digest.length; i++) {
                if (i > 0) sb.append(":");
                sb.append(String.format(Locale.US, "%02X", digest[i] & 0xFF));
            }
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleIncomingIntent(intent);
    }

    @Override
    public void onResume() {
        super.onResume();
        SanctuaryChatNotificationGrouper.setAppInForeground(true);
        SanctuaryNotificationChannels.ensureAll(getApplicationContext());
        if (SanctuaryOfflinePack.isUserSignedIn(getApplicationContext())) {
            SanctuaryAlarmScheduler.recordActivityAndResetInactivity(getApplicationContext());
            SanctuaryPushSyncManager.startStreamIfConfigured(getApplicationContext());
            SanctuaryPushSyncManager.startPersistentSyncService(getApplicationContext());
        }
        if (compassActive) {
            registerCompassSensors();
        }
        String latestMedia = SanctuaryMediaPlaybackService.getLatestStateJson();
        if (latestMedia != null && !latestMedia.isEmpty()) {
            notifyJsCallback("__onAndroidMediaState", latestMedia);
        }
        if (aliyahEngine != null) {
            aliyahEngine.onActivityResume();
        }
        notifyJsCallback("__onAndroidAppResume", String.valueOf(System.currentTimeMillis()));
    }

    @Override
    public void onPause() {
        SanctuaryChatNotificationGrouper.setAppInForeground(false);
        unregisterCompassSensors();
        if (nativeSpeechActive) {
            stopNativeSpeechInternal(true);
        }
        if (aliyahEngine != null) {
            aliyahEngine.onActivityPause();
        }
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                CookieManager.getInstance().flush();
            }
        } catch (Exception ignored) {}
        super.onPause();
    }

    @Override
    public void onStop() {
        SanctuaryChatNotificationGrouper.setAppInForeground(false);
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                CookieManager.getInstance().flush();
            }
        } catch (Exception ignored) {}
        if (SanctuaryPushSyncManager.isConfigured(getApplicationContext())) {
            SanctuaryPushSyncManager.schedulePeriodicJob(getApplicationContext());
            SanctuaryPushSyncManager.startStreamIfConfigured(getApplicationContext());
            SanctuaryPushSyncManager.startPersistentSyncService(getApplicationContext());
        }
        super.onStop();
    }

    private void applyAlarmLockScreenFlags(final boolean enable) {
        runOnUiThread(() -> {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
                    setShowWhenLocked(enable);
                    setTurnScreenOn(enable);
                } else if (enable) {
                    getWindow().addFlags(
                        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                    );
                } else {
                    getWindow().clearFlags(
                        WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                        WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
                    );
                }
                if (enable) {
                    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                } else {
                    getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                }
            } catch (Exception ignored) {}
        });
    }

    private void handleIncomingIntent(Intent intent) {
        if (intent == null) return;
        String actionUrl = intent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_ACTION_URL);
        String channelId = intent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_CHANNEL_ID);
        boolean isExactAdhan = intent.getBooleanExtra(SanctuaryNotificationReceiver.EXTRA_IS_EXACT_ADHAN, false);
        boolean isAlarmWake = isExactAdhan
            || SanctuaryNotificationChannels.ADHAN.equals(channelId)
            || (actionUrl != null && (actionUrl.contains("tahajjud=ringing") || actionUrl.contains("athan=")));
        if (isAlarmWake) {
            applyAlarmLockScreenFlags(true);
        }
        if (actionUrl != null && !actionUrl.trim().isEmpty()) {
            String normalized = actionUrl.startsWith("sanctuary://")
                ? actionUrl
                : "sanctuary://route" + (actionUrl.startsWith("/") ? actionUrl : "/" + actionUrl);
            pendingDeepLinkUrl = normalized;
            notifyJsCallback("__onNativeDeepLink", normalized);
        }
        Uri data = intent.getData();
        if (data == null) return;
        String url = data.toString();
        if (url.startsWith("sanctuary://")) {
            pendingDeepLinkUrl = url;
            notifyJsCallback("__onNativeDeepLink", url);
        }
    }

    private void notifyJsCallback(final String fnName, final String arg) {
        final WebView webView = (this.bridge != null) ? this.bridge.getWebView() : null;
        if (webView == null) return;
        final String safeArg = JSONObject.quote(arg != null ? arg : "");
        final String js = "if (window." + fnName + ") { window." + fnName + "(" + safeArg + "); }";
        if (Looper.myLooper() == Looper.getMainLooper()) {
            webView.evaluateJavascript(js, null);
        } else {
            runOnUiThread(() -> webView.evaluateJavascript(js, null));
        }
    }

    private void releaseNativePlayer() {
        synchronized (playerLock) {
            if (nativePlayer != null) {
                try {
                    if (nativePlayer.isPlaying()) {
                        nativePlayer.stop();
                    }
                } catch (Exception ignored) {}
                try {
                    nativePlayer.reset();
                    nativePlayer.release();
                } catch (Exception ignored) {}
                nativePlayer = null;
            }
        }
    }

    private List<String> splitTtsText(String text, int maxLen) {
        List<String> parts = new ArrayList<>();
        String clean = text.trim();
        if (clean.length() <= maxLen) {
            parts.add(clean);
            return parts;
        }
        int start = 0;
        while (start < clean.length()) {
            int end = Math.min(start + maxLen, clean.length());
            if (end < clean.length()) {
                int splitAt = clean.lastIndexOf(' ', end);
                if (splitAt > start + (maxLen / 2)) {
                    end = splitAt;
                }
            }
            String chunk = clean.substring(start, end).trim();
            if (!chunk.isEmpty()) {
                parts.add(chunk);
            }
            start = end + (end < clean.length() && clean.charAt(end) == ' ' ? 1 : 0);
        }
        return parts;
    }

    private boolean registerCompassSensors() {
        try {
            if (compassSensorManager == null) {
                compassSensorManager = (SensorManager) getSystemService(SENSOR_SERVICE);
            }
            if (compassSensorManager == null) return false;

            if (compassListener == null) {
                compassListener = new SensorEventListener() {
                    private final float[] rotationMatrix = new float[9];
                    private final float[] remappedMatrix = new float[9];
                    private final float[] orientation = new float[3];

                    @Override
                    public void onSensorChanged(SensorEvent event) {
                        if (!compassActive || event == null) return;
                        float azimuthDeg = Float.NaN;
                        if (event.sensor.getType() == Sensor.TYPE_ROTATION_VECTOR) {
                            SensorManager.getRotationMatrixFromVector(rotationMatrix, event.values);
                            azimuthDeg = computeRemappedAzimuth(rotationMatrix, remappedMatrix, orientation);
                        } else if (event.sensor.getType() == Sensor.TYPE_ACCELEROMETER) {
                            System.arraycopy(event.values, 0, lastAccel, 0, Math.min(3, event.values.length));
                            hasAccel = true;
                        } else if (event.sensor.getType() == Sensor.TYPE_MAGNETIC_FIELD) {
                            System.arraycopy(event.values, 0, lastMagnet, 0, Math.min(3, event.values.length));
                            hasMagnet = true;
                        }

                        if (Float.isNaN(azimuthDeg) && hasAccel && hasMagnet) {
                            if (SensorManager.getRotationMatrix(rotationMatrix, null, lastAccel, lastMagnet)) {
                                azimuthDeg = computeRemappedAzimuth(rotationMatrix, remappedMatrix, orientation);
                            }
                        }

                        if (!Float.isNaN(azimuthDeg)) {
                            if (Float.isNaN(smoothedAzimuth)) {
                                smoothedAzimuth = azimuthDeg;
                            } else {
                                float diff = ((azimuthDeg - smoothedAzimuth + 540f) % 360f) - 180f;
                                smoothedAzimuth = ((smoothedAzimuth + diff * 0.22f) + 360f) % 360f;
                            }
                            long now = System.currentTimeMillis();
                            if (now - lastCompassEmitMs >= 45L) {
                                lastCompassEmitMs = now;
                                notifyJsCallback("__onAndroidCompassHeading", String.format(Locale.US, "%.2f", smoothedAzimuth));
                            }
                        }
                    }

                    @Override
                    public void onAccuracyChanged(Sensor sensor, int accuracy) {}
                };
            }

            unregisterCompassSensors();
            rotationVectorSensor = compassSensorManager.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
            if (rotationVectorSensor != null) {
                return compassSensorManager.registerListener(compassListener, rotationVectorSensor, SensorManager.SENSOR_DELAY_UI);
            }
            accelSensor = compassSensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER);
            magnetSensor = compassSensorManager.getDefaultSensor(Sensor.TYPE_MAGNETIC_FIELD);
            if (accelSensor != null && magnetSensor != null) {
                boolean ok1 = compassSensorManager.registerListener(compassListener, accelSensor, SensorManager.SENSOR_DELAY_UI);
                boolean ok2 = compassSensorManager.registerListener(compassListener, magnetSensor, SensorManager.SENSOR_DELAY_UI);
                return ok1 && ok2;
            }
        } catch (Exception ignored) {}
        return false;
    }

    private float computeRemappedAzimuth(float[] rotationMatrix, float[] remappedMatrix, float[] orientation) {
        int rotation = Surface.ROTATION_0;
        try {
            if (getWindowManager() != null && getWindowManager().getDefaultDisplay() != null) {
                rotation = getWindowManager().getDefaultDisplay().getRotation();
            }
        } catch (Exception ignored) {}

        int axisX = SensorManager.AXIS_X;
        int axisY = SensorManager.AXIS_Y;
        if (rotation == Surface.ROTATION_90) {
            axisX = SensorManager.AXIS_Y;
            axisY = SensorManager.AXIS_MINUS_X;
        } else if (rotation == Surface.ROTATION_180) {
            axisX = SensorManager.AXIS_MINUS_X;
            axisY = SensorManager.AXIS_MINUS_Y;
        } else if (rotation == Surface.ROTATION_270) {
            axisX = SensorManager.AXIS_MINUS_Y;
            axisY = SensorManager.AXIS_X;
        }
        SensorManager.remapCoordinateSystem(rotationMatrix, axisX, axisY, remappedMatrix);
        SensorManager.getOrientation(remappedMatrix, orientation);
        float deg = (float) Math.toDegrees(orientation[0]);
        return (deg + 360f) % 360f;
    }

    private void unregisterCompassSensors() {
        try {
            if (compassSensorManager != null && compassListener != null) {
                compassSensorManager.unregisterListener(compassListener);
            }
        } catch (Exception ignored) {}
    }

    @Override
    public void onDestroy() {
        compassActive = false;
        unregisterCompassSensors();
        if (mediaStateReceiverRegistered) {
            try {
                unregisterReceiver(mediaStateReceiver);
            } catch (Exception ignored) {}
            mediaStateReceiverRegistered = false;
        }
        mainHandler.removeCallbacksAndMessages(null);
        restoreSpeechRestartBeep();
        stopNativeSpeechInternal(false);
        if (aliyahEngine != null) {
            aliyahEngine.onDestroy();
        }
        audioSessionSeq.incrementAndGet();
        releaseNativePlayer();
        if (tts != null) {
            try {
                tts.stop();
                tts.shutdown();
            } catch (Exception ignored) {}
            tts = null;
        }
        if (billingClient != null) {
            try {
                billingClient.endConnection();
            } catch (Exception ignored) {}
            billingClient = null;
        }
        super.onDestroy();
    }

    private void initGooglePlayBilling() {
        try {
            if (billingClient != null) return;
            PendingPurchasesParams pendingParams = PendingPurchasesParams.newBuilder()
                .enableOneTimeProducts()
                .build();
            billingClient = BillingClient.newBuilder(this)
                .setListener(purchasesUpdatedListener)
                .enablePendingPurchases(pendingParams)
                .enableAutoServiceReconnection()
                .build();
            ensureBillingConnected(null, null);
        } catch (Exception e) {
            Log.w("MainActivity", "initGooglePlayBilling failed", e);
        }
    }

    private final PurchasesUpdatedListener purchasesUpdatedListener = (billingResult, purchases) -> {
        int code = billingResult.getResponseCode();
        if (code == BillingClient.BillingResponseCode.OK && purchases != null && !purchases.isEmpty()) {
            for (Purchase purchase : purchases) {
                emitPurchaseResultFromPurchase(purchase);
            }
        } else if (code == BillingClient.BillingResponseCode.USER_CANCELED) {
            emitPurchaseError("cancelled", activePurchaseProductId, "Google Play checkout was cancelled.");
        } else if (code == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
            emitPurchaseError("already_owned", activePurchaseProductId, "You already own this item. Tap Restore Purchases to sync it.");
        } else if (code == BillingClient.BillingResponseCode.ITEM_UNAVAILABLE) {
            emitPurchaseError("item_unavailable", activePurchaseProductId, "This product is not yet active in Google Play Console.");
        } else {
            String msg = billingResult.getDebugMessage();
            emitPurchaseError("service_unavailable", activePurchaseProductId,
                (msg != null && !msg.trim().isEmpty()) ? msg : "Google Play Billing returned code " + code);
        }
    };

    private void ensureBillingConnected(final Runnable onReady, final Runnable onError) {
        if (billingClient == null) {
            if (onError != null) onError.run();
            return;
        }
        if (billingClient.isReady()) {
            if (onReady != null) onReady.run();
            return;
        }
        if (!billingConnecting.compareAndSet(false, true)) {
            mainHandler.postDelayed(() -> {
                if (billingClient != null && billingClient.isReady()) {
                    if (onReady != null) onReady.run();
                } else if (onError != null) {
                    onError.run();
                }
            }, 900);
            return;
        }
        try {
            billingClient.startConnection(new BillingClientStateListener() {
                @Override
                public void onBillingSetupFinished(BillingResult billingResult) {
                    billingConnecting.set(false);
                    if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                        if (onReady != null) onReady.run();
                    } else {
                        Log.w("MainActivity", "Play Billing setup finished with code " + billingResult.getResponseCode());
                        if (onError != null) onError.run();
                    }
                }

                @Override
                public void onBillingServiceDisconnected() {
                    billingConnecting.set(false);
                }
            });
        } catch (Exception e) {
            billingConnecting.set(false);
            if (onError != null) onError.run();
        }
    }

    private void emitPurchaseResultFromPurchase(Purchase purchase) {
        try {
            List<String> products = purchase.getProducts();
            String pid = (products != null && !products.isEmpty()) ? products.get(0) : activePurchaseProductId;
            int state = purchase.getPurchaseState();
            JSONObject obj = new JSONObject();
            obj.put("productId", pid != null ? pid : "");
            obj.put("orderId", purchase.getOrderId() != null ? purchase.getOrderId() : "");
            obj.put("purchaseToken", purchase.getPurchaseToken() != null ? purchase.getPurchaseToken() : "");
            obj.put("purchaseTime", purchase.getPurchaseTime());
            obj.put("acknowledged", purchase.isAcknowledged());
            if (state == Purchase.PurchaseState.PURCHASED) {
                obj.put("success", true);
                obj.put("status", "purchased");
                obj.put("message", "Google Play purchase completed.");
            } else if (state == Purchase.PurchaseState.PENDING) {
                obj.put("success", false);
                obj.put("status", "pending");
                obj.put("message", "Payment is pending confirmation from Google Play.");
            } else {
                obj.put("success", false);
                obj.put("status", "error");
                obj.put("message", "Purchase was not completed.");
            }
            notifyJsCallback("__onGooglePlayPurchaseResult", obj.toString());
        } catch (Exception e) {
            Log.w("MainActivity", "emitPurchaseResultFromPurchase failed", e);
        }
    }

    private void emitPurchaseError(String status, String productId, String message) {
        try {
            JSONObject obj = new JSONObject();
            obj.put("success", false);
            obj.put("status", status);
            obj.put("productId", productId != null ? productId : "");
            obj.put("message", message != null ? message : "Google Play Billing error.");
            notifyJsCallback("__onGooglePlayPurchaseResult", obj.toString());
        } catch (Exception ignored) {}
    }

    private JSONObject serializeProductDetails(ProductDetails pd) throws Exception {
        JSONObject obj = new JSONObject();
        obj.put("productId", pd.getProductId());
        obj.put("productType", pd.getProductType());
        obj.put("title", pd.getTitle() != null ? pd.getTitle() : pd.getName());
        obj.put("description", pd.getDescription() != null ? pd.getDescription() : "");
        if (BillingClient.ProductType.SUBS.equals(pd.getProductType())) {
            List<ProductDetails.SubscriptionOfferDetails> offers = pd.getSubscriptionOfferDetails();
            if (offers != null && !offers.isEmpty()) {
                List<ProductDetails.PricingPhase> phases = offers.get(0).getPricingPhases().getPricingPhaseList();
                if (phases != null && !phases.isEmpty()) {
                    ProductDetails.PricingPhase phase = phases.get(phases.size() - 1);
                    obj.put("formattedPrice", phase.getFormattedPrice());
                    obj.put("priceCurrencyCode", phase.getPriceCurrencyCode());
                    obj.put("priceAmountMicros", phase.getPriceAmountMicros());
                }
            }
        } else {
            ProductDetails.OneTimePurchaseOfferDetails oneTime = pd.getOneTimePurchaseOfferDetails();
            if (oneTime != null) {
                obj.put("formattedPrice", oneTime.getFormattedPrice());
                obj.put("priceCurrencyCode", oneTime.getPriceCurrencyCode());
                obj.put("priceAmountMicros", oneTime.getPriceAmountMicros());
            }
        }
        return obj;
    }

    private boolean isSubscriptionProductId(String productId) {
        return "sanctuary_standard_monthly".equals(productId) || "sanctuary_vip_yearly".equals(productId);
    }

    private void queryProductDetailsByType(List<String> subsIds, List<String> inappIds, Runnable onComplete) {
        final JSONArray collected = new JSONArray();
        final AtomicInteger pending = new AtomicInteger(0);
        if (!subsIds.isEmpty()) pending.incrementAndGet();
        if (!inappIds.isEmpty()) pending.incrementAndGet();
        if (pending.get() == 0) {
            try {
                JSONObject out = new JSONObject();
                out.put("products", collected);
                notifyJsCallback("__onGooglePlayProducts", out.toString());
            } catch (Exception ignored) {}
            if (onComplete != null) onComplete.run();
            return;
        }

        Runnable finishOne = () -> {
            if (pending.decrementAndGet() == 0) {
                try {
                    JSONObject out = new JSONObject();
                    out.put("products", collected);
                    notifyJsCallback("__onGooglePlayProducts", out.toString());
                } catch (Exception ignored) {}
                if (onComplete != null) onComplete.run();
            }
        };

        if (!subsIds.isEmpty()) {
            querySingleProductType(subsIds, BillingClient.ProductType.SUBS, collected, finishOne);
        }
        if (!inappIds.isEmpty()) {
            querySingleProductType(inappIds, BillingClient.ProductType.INAPP, collected, finishOne);
        }
    }

    private void querySingleProductType(List<String> ids, String type, JSONArray collected, Runnable done) {
        try {
            List<QueryProductDetailsParams.Product> productList = new ArrayList<>();
            for (String id : ids) {
                if (id == null || id.trim().isEmpty()) continue;
                productList.add(QueryProductDetailsParams.Product.newBuilder()
                    .setProductId(id.trim())
                    .setProductType(type)
                    .build());
            }
            if (productList.isEmpty()) {
                done.run();
                return;
            }
            QueryProductDetailsParams params = QueryProductDetailsParams.newBuilder()
                .setProductList(productList)
                .build();
            billingClient.queryProductDetailsAsync(params, (billingResult, productDetailsResult) -> {
                if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK && productDetailsResult != null) {
                    List<ProductDetails> fetched = productDetailsResult.getProductDetailsList();
                    if (fetched != null) {
                        for (ProductDetails pd : fetched) {
                            billingProductCache.put(pd.getProductId(), pd);
                            try {
                                synchronized (collected) {
                                    collected.put(serializeProductDetails(pd));
                                }
                            } catch (Exception ignored) {}
                        }
                    }
                    List<UnfetchedProduct> unfetched = productDetailsResult.getUnfetchedProductList();
                    if (unfetched != null && !unfetched.isEmpty()) {
                        for (UnfetchedProduct u : unfetched) {
                            Log.w("MainActivity", "Unfetched Play product " + u.getProductId() + " code=" + u.getStatusCode());
                        }
                    }
                }
                done.run();
            });
        } catch (Exception e) {
            Log.w("MainActivity", "querySingleProductType failed", e);
            done.run();
        }
    }

    private void launchBillingFlowForDetails(ProductDetails pd, String obfuscatedAccountId) {
        runOnUiThread(() -> {
            try {
                if (billingClient == null || !billingClient.isReady()) {
                    emitPurchaseError("service_unavailable", pd.getProductId(), "Google Play Billing is not ready.");
                    return;
                }
                BillingFlowParams.ProductDetailsParams.Builder pdBuilder = BillingFlowParams.ProductDetailsParams.newBuilder()
                    .setProductDetails(pd);
                if (BillingClient.ProductType.SUBS.equals(pd.getProductType())) {
                    List<ProductDetails.SubscriptionOfferDetails> offers = pd.getSubscriptionOfferDetails();
                    if (offers == null || offers.isEmpty()) {
                        emitPurchaseError("item_unavailable", pd.getProductId(), "No active subscription offer found in Google Play Console.");
                        return;
                    }
                    pdBuilder.setOfferToken(offers.get(0).getOfferToken());
                }
                List<BillingFlowParams.ProductDetailsParams> paramsList = new ArrayList<>();
                paramsList.add(pdBuilder.build());
                BillingFlowParams.Builder flowBuilder = BillingFlowParams.newBuilder()
                    .setProductDetailsParamsList(paramsList);
                if (obfuscatedAccountId != null && !obfuscatedAccountId.trim().isEmpty()) {
                    flowBuilder.setObfuscatedAccountId(obfuscatedAccountId.trim());
                }
                BillingResult res = billingClient.launchBillingFlow(MainActivity.this, flowBuilder.build());
                if (res.getResponseCode() != BillingClient.BillingResponseCode.OK) {
                    emitPurchaseError("service_unavailable", pd.getProductId(),
                        res.getDebugMessage() != null && !res.getDebugMessage().isEmpty()
                            ? res.getDebugMessage()
                            : "Could not open Google Play checkout (code " + res.getResponseCode() + ").");
                }
            } catch (Exception e) {
                emitPurchaseError("service_unavailable", pd.getProductId(), "Failed to start Google Play checkout.");
            }
        });
    }

    private void destroyNativeSpeechRecognizer() {
        if (nativeSpeechRecognizer != null) {
            try {
                nativeSpeechRecognizer.cancel();
            } catch (Exception ignored) {}
            try {
                nativeSpeechRecognizer.destroy();
            } catch (Exception ignored) {}
            nativeSpeechRecognizer = null;
        }
    }

    private void stopNativeSpeechInternal(boolean notifyJs) {
        nativeSpeechSessionSeq.incrementAndGet();
        nativeSpeechActive = false;
        nativeSpeechReadyThisTurn = false;
        nativeSpeechStartMs = 0L;
        nativeSpeechEndOfSpeechMs = 0L;
        nativeSpeechLastEventMs = 0L;
        nativeSpeechBusyStreak = 0;
        nativeSpeechErrorStreak = 0;
        cancelPendingSpeechRestart();
        mainHandler.removeCallbacks(nativeSpeechWatchdogRunnable);
        restoreSpeechRestartBeep();
        runOnUiThread(() -> {
            restoreSpeechRestartBeep();
            destroyNativeSpeechRecognizer();
            try {
                getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } catch (Exception ignored) {}
            if (notifyJs) {
                notifyJsCallback("__onAndroidSpeechState", "stopped");
            }
        });
    }

    private String bundleResultsToJson(Bundle bundle) {
        JSONArray arr = new JSONArray();
        if (bundle != null) {
            ArrayList<String> matches = bundle.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
            if (matches != null) {
                for (String item : matches) {
                    if (item != null && !item.trim().isEmpty()) {
                        arr.put(item.trim());
                    }
                }
            }
        }
        return arr.toString();
    }

    private void startNativeSpeechInternal(final boolean forceRecreate, final int sessionSeq) {
        runOnUiThread(() -> {
            if (!nativeSpeechActive || sessionSeq != nativeSpeechSessionSeq.get()) return;
            if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                nativeSpeechActive = false;
                notifyJsCallback("__onAndroidSpeechError", "not-allowed");
                return;
            }
            if (!SpeechRecognizer.isRecognitionAvailable(MainActivity.this)) {
                nativeSpeechActive = false;
                notifyJsCallback("__onAndroidSpeechError", "unavailable");
                return;
            }

            try {
                getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } catch (Exception ignored) {}

            try {
                if (forceRecreate) {
                    destroyNativeSpeechRecognizer();
                }
                if (nativeSpeechRecognizer == null) {
                    // Prefer standard Google cloud/hybrid SpeechRecognizer (matches Chrome browser Arabic streaming accuracy).
                    // Only try createOnDeviceSpeechRecognizer after repeated network failures.
                    boolean tryOnDevice = nativeSpeechPreferOnDevice
                        && !nativeSpeechOnDeviceUnavailable
                        && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S;
                    if (tryOnDevice) {
                        try {
                            if (SpeechRecognizer.isOnDeviceRecognitionAvailable(MainActivity.this)) {
                                nativeSpeechRecognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(MainActivity.this);
                                nativeSpeechUsingOnDevice = true;
                            } else {
                                nativeSpeechOnDeviceUnavailable = true;
                                nativeSpeechPreferOnDevice = false;
                                nativeSpeechUsingOnDevice = false;
                                nativeSpeechRecognizer = SpeechRecognizer.createSpeechRecognizer(MainActivity.this);
                            }
                        } catch (Exception ignored) {
                            nativeSpeechOnDeviceUnavailable = true;
                            nativeSpeechPreferOnDevice = false;
                            nativeSpeechUsingOnDevice = false;
                            nativeSpeechRecognizer = SpeechRecognizer.createSpeechRecognizer(MainActivity.this);
                        }
                    } else {
                        nativeSpeechUsingOnDevice = false;
                        nativeSpeechRecognizer = SpeechRecognizer.createSpeechRecognizer(MainActivity.this);
                    }
                    nativeSpeechRecognizer.setRecognitionListener(new RecognitionListener() {
                        @Override
                        public void onReadyForSpeech(Bundle params) {
                            if (!nativeSpeechActive || sessionSeq != nativeSpeechSessionSeq.get()) return;
                            nativeSpeechErrorStreak = 0;
                            nativeSpeechBusyStreak = 0;
                            nativeSpeechEndOfSpeechMs = 0L;
                            nativeSpeechReadyThisTurn = true;
                            nativeSpeechLastEventMs = System.currentTimeMillis();
                            // Restore system beep shortly after recognizer finishes opening the mic
                            mainHandler.removeCallbacks(restoreSpeechBeepRunnable);
                            mainHandler.postDelayed(restoreSpeechBeepRunnable, 220L);
                            notifyJsCallback("__onAndroidSpeechState", "listening");
                        }

                        @Override
                        public void onBeginningOfSpeech() {
                            if (sessionSeq != nativeSpeechSessionSeq.get()) return;
                            nativeSpeechEndOfSpeechMs = 0L;
                            nativeSpeechLastEventMs = System.currentTimeMillis();
                        }

                        @Override
                        public void onRmsChanged(float rmsdB) {
                            // Intentionally do NOT refresh nativeSpeechLastEventMs here: onRmsChanged keeps firing
                            // even when Google's recognizer hangs silently without returning transcripts.
                        }

                        @Override
                        public void onBufferReceived(byte[] buffer) {}

                        @Override
                        public void onEndOfSpeech() {
                            if (sessionSeq != nativeSpeechSessionSeq.get()) return;
                            long now = System.currentTimeMillis();
                            nativeSpeechEndOfSpeechMs = now;
                            nativeSpeechLastEventMs = now;
                        }

                        @Override
                        public void onError(int error) {
                            if (!nativeSpeechActive || sessionSeq != nativeSpeechSessionSeq.get()) return;
                            nativeSpeechLastEventMs = System.currentTimeMillis();
                            nativeSpeechReadyThisTurn = false;
                            nativeSpeechEndOfSpeechMs = 0L;
                            if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                                nativeSpeechActive = false;
                                notifyJsCallback("__onAndroidSpeechError", "not-allowed");
                                return;
                            }
                            if (error == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED || error == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE) {
                                nativeSpeechActive = false;
                                notifyJsCallback("__onAndroidSpeechError", "language-unavailable");
                                return;
                            }
                            if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                                // Natural Quranic pause or waqf: let AudioRecord settle cleanly without colliding or chiming
                                nativeSpeechErrorStreak = 0;
                                nativeSpeechBusyStreak = 0;
                                scheduleNativeSpeechRestart(false, sessionSeq, 260L);
                                return;
                            }
                            if (error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY) {
                                nativeSpeechBusyStreak++;
                                try {
                                    if (nativeSpeechRecognizer != null) {
                                        nativeSpeechRecognizer.cancel();
                                    }
                                } catch (Exception ignored) {}
                                boolean shouldRecreate = nativeSpeechBusyStreak >= 3;
                                if (shouldRecreate) nativeSpeechBusyStreak = 0;
                                scheduleNativeSpeechRestart(shouldRecreate, sessionSeq, shouldRecreate ? 380L : 260L);
                                return;
                            }
                            // Never silently kill the mic during a long recitation due to transient network/server/audio hiccups
                            nativeSpeechErrorStreak++;
                            long backoffMs = Math.min(1000L, 240L + (nativeSpeechErrorStreak * 90L));
                            if (error == SpeechRecognizer.ERROR_AUDIO) {
                                backoffMs = Math.min(800L, 300L + (nativeSpeechErrorStreak * 60L));
                            } else if (error == SpeechRecognizer.ERROR_NETWORK || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) {
                                if (nativeSpeechErrorStreak >= 6 && !nativeSpeechOnDeviceUnavailable && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                                    // Trigger on-device fallback on next recreate so RecognitionListener is properly attached
                                    nativeSpeechPreferOnDevice = true;
                                    nativeSpeechErrorStreak = 0;
                                }
                            }
                            if (nativeSpeechUsingOnDevice && (
                                error == SpeechRecognizer.ERROR_CLIENT ||
                                error == SpeechRecognizer.ERROR_SERVER
                            )) {
                                nativeSpeechOnDeviceUnavailable = true;
                                nativeSpeechPreferOnDevice = false;
                                nativeSpeechUsingOnDevice = false;
                            }
                            scheduleNativeSpeechRestart(true, sessionSeq, backoffMs);
                        }

                        @Override
                        public void onResults(Bundle results) {
                            if (!nativeSpeechActive || sessionSeq != nativeSpeechSessionSeq.get()) return;
                            nativeSpeechErrorStreak = 0;
                            nativeSpeechBusyStreak = 0;
                            nativeSpeechReadyThisTurn = false;
                            nativeSpeechEndOfSpeechMs = 0L;
                            nativeSpeechLastEventMs = System.currentTimeMillis();
                            String json = bundleResultsToJson(results);
                            notifyJsCallback("__onAndroidSpeechFinal", json);
                            if (nativeSpeechActive && sessionSeq == nativeSpeechSessionSeq.get()) {
                                // Smooth 220ms release window avoids mic-freeze collisions on ayah transitions
                                scheduleNativeSpeechRestart(false, sessionSeq, 220L);
                            }
                        }

                        @Override
                        public void onPartialResults(Bundle partialResults) {
                            if (!nativeSpeechActive || sessionSeq != nativeSpeechSessionSeq.get()) return;
                            nativeSpeechErrorStreak = 0;
                            nativeSpeechBusyStreak = 0;
                            nativeSpeechLastEventMs = System.currentTimeMillis();
                            String json = bundleResultsToJson(partialResults);
                            if (!"[]".equals(json)) {
                                notifyJsCallback("__onAndroidSpeechPartial", json);
                            }
                        }

                        @Override
                        public void onEvent(int eventType, Bundle params) {}
                    });
                }

                nativeSpeechReadyThisTurn = false;
                nativeSpeechEndOfSpeechMs = 0L;
                nativeSpeechStartMs = System.currentTimeMillis();
                nativeSpeechLastEventMs = nativeSpeechStartMs;

                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, nativeSpeechLang);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, nativeSpeechLang);
                intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
                intent.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, false);
                intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, getPackageName());
                // Generous Quranic waqf/breathing silence thresholds so pausing never cuts off recitation
                intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 60000L);
                intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 12000L);
                intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 15000L);
                // Suppress jarring system mic-activation chime during continuous recitation restarts
                muteSpeechRestartBeep();
                nativeSpeechRecognizer.startListening(intent);
            } catch (Exception e) {
                if (nativeSpeechUsingOnDevice) {
                    nativeSpeechOnDeviceUnavailable = true;
                    nativeSpeechUsingOnDevice = false;
                    scheduleNativeSpeechRestart(true, sessionSeq, 80L);
                    return;
                }
                nativeSpeechErrorStreak++;
                if (nativeSpeechErrorStreak > 12) {
                    nativeSpeechActive = false;
                    notifyJsCallback("__onAndroidSpeechError", "start_failed");
                } else {
                    scheduleNativeSpeechRestart(true, sessionSeq, Math.min(600L, 120L + (nativeSpeechErrorStreak * 40L)));
                }
            }
        });
    }

    public class AndroidAudioBridge {
        private final WebView webView;

        AndroidAudioBridge(WebView webView) {
            this.webView = webView;
        }

        @JavascriptInterface
        public boolean isAvailable() {
            return true;
        }

        @JavascriptInterface
        public boolean isSpeakReady() {
            return tts != null && ttsReady;
        }

        @JavascriptInterface
        public boolean isSpeaking() {
            try {
                return tts != null && ttsReady && tts.isSpeaking();
            } catch (Exception ignored) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean hasMicPermission() {
            return ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED;
        }

        @JavascriptInterface
        public void requestMicPermission() {
            runOnUiThread(() -> {
                if (ContextCompat.checkSelfPermission(MainActivity.this, Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                    notifyJsCallback("__onAndroidMicPermission", "granted");
                } else {
                    ActivityCompat.requestPermissions(
                        MainActivity.this,
                        new String[]{Manifest.permission.RECORD_AUDIO},
                        REQ_AUDIO_PERMISSION
                    );
                }
            });
        }

        @JavascriptInterface
        public boolean hasNativeSpeechRecognizer() {
            try {
                return SpeechRecognizer.isRecognitionAvailable(MainActivity.this);
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean startNativeSpeech(final String lang) {
            try {
                if (!SpeechRecognizer.isRecognitionAvailable(MainActivity.this)) {
                    return false;
                }
                final int seq = nativeSpeechSessionSeq.incrementAndGet();
                nativeSpeechLang = (lang != null && !lang.trim().isEmpty()) ? lang.trim() : "ar-SA";
                nativeSpeechErrorStreak = 0;
                nativeSpeechBusyStreak = 0;
                nativeSpeechPreferOnDevice = false;
                nativeSpeechActive = true;
                nativeSpeechReadyThisTurn = false;
                nativeSpeechEndOfSpeechMs = 0L;
                nativeSpeechStartMs = System.currentTimeMillis();
                nativeSpeechLastEventMs = nativeSpeechStartMs;
                cancelPendingSpeechRestart();
                mainHandler.removeCallbacks(nativeSpeechWatchdogRunnable);
                mainHandler.postDelayed(nativeSpeechWatchdogRunnable, 1000L);
                startNativeSpeechInternal(true, seq);
                return true;
            } catch (Exception e) {
                nativeSpeechActive = false;
                return false;
            }
        }

        @JavascriptInterface
        public void stopNativeSpeech() {
            stopNativeSpeechInternal(false);
        }

        @JavascriptInterface
        public boolean hasAliyahEngine() {
            return aliyahEngine != null && aliyahEngine.isAvailable();
        }

        @JavascriptInterface
        public boolean startAliyahSession(final String lang) {
            if (nativeSpeechActive) {
                stopNativeSpeechInternal(false);
            }
            return aliyahEngine != null && aliyahEngine.startSession(lang);
        }

        @JavascriptInterface
        public String getAliyahSessionId() {
            return aliyahEngine != null ? aliyahEngine.getActiveSessionId() : "";
        }

        @JavascriptInterface
        public void pauseAliyahSession() {
            if (aliyahEngine != null) aliyahEngine.pauseSession();
        }

        @JavascriptInterface
        public void resumeAliyahSession() {
            if (aliyahEngine != null) aliyahEngine.resumeSession();
        }

        @JavascriptInterface
        public void stopAliyahSession() {
            if (aliyahEngine != null) aliyahEngine.stopSession(false);
        }

        @JavascriptInterface
        public boolean hasLocationPermission() {
            return hasAnyLocationPermission();
        }

        @JavascriptInterface
        public void requestLocationPermission() {
            runOnUiThread(() -> {
                if (hasAnyLocationPermission()) {
                    notifyJsCallback("__onAndroidLocationPermission", "granted");
                } else {
                    ActivityCompat.requestPermissions(
                        MainActivity.this,
                        new String[]{
                            Manifest.permission.ACCESS_FINE_LOCATION,
                            Manifest.permission.ACCESS_COARSE_LOCATION
                        },
                        REQ_LOCATION_PERMISSION
                    );
                }
            });
        }

        @JavascriptInterface
        public boolean isLocationEnabled() {
            try {
                LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
                if (lm == null) return false;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    return lm.isLocationEnabled();
                }
                return lm.isProviderEnabled(LocationManager.GPS_PROVIDER)
                    || lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER);
            } catch (Exception e) {
                return true;
            }
        }

        @JavascriptInterface
        public void openLocationSettings() {
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS);
                    intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(intent);
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void getCurrentLocationNative(final String requestId) {
            final String safeReqId = (requestId != null && !requestId.isEmpty()) ? requestId : ("loc_" + System.currentTimeMillis());
            if (!hasAnyLocationPermission()) {
                emitNativeLocationError(safeReqId, "PERMISSION_DENIED", "Location permission has not been granted.");
                return;
            }
            mainHandler.post(() -> {
                try {
                    final LocationManager lm = (LocationManager) getSystemService(LOCATION_SERVICE);
                    if (lm == null) {
                        emitNativeLocationError(safeReqId, "UNAVAILABLE", "Android LocationManager is unavailable.");
                        return;
                    }

                    Location bestCached = null;
                    String[] candidateProviders = new String[]{
                        LocationManager.GPS_PROVIDER,
                        LocationManager.NETWORK_PROVIDER,
                        LocationManager.PASSIVE_PROVIDER
                    };
                    for (String p : candidateProviders) {
                        try {
                            Location loc = lm.getLastKnownLocation(p);
                            if (loc != null && isBetterLocation(loc, bestCached)) {
                                bestCached = loc;
                            }
                        } catch (SecurityException | IllegalArgumentException ignored) {}
                    }

                    long now = System.currentTimeMillis();
                    if (bestCached != null && (now - bestCached.getTime()) <= 120_000L && bestCached.getAccuracy() <= 150f) {
                        emitNativeLocationSuccess(safeReqId, bestCached);
                        return;
                    }

                    final Location fallbackCached = bestCached;
                    final AtomicBoolean completed = new AtomicBoolean(false);
                    final List<LocationListener> activeListeners = new ArrayList<>();
                    final Runnable cleanupAll = () -> {
                        for (LocationListener l : activeListeners) {
                            try {
                                lm.removeUpdates(l);
                            } catch (Exception ignored) {}
                        }
                        activeListeners.clear();
                    };

                    List<String> activeProviders = new ArrayList<>();
                    if (lm.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) {
                        activeProviders.add(LocationManager.NETWORK_PROVIDER);
                    }
                    if (lm.isProviderEnabled(LocationManager.GPS_PROVIDER)) {
                        activeProviders.add(LocationManager.GPS_PROVIDER);
                    }
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        try {
                            if (lm.hasProvider(LocationManager.FUSED_PROVIDER) && lm.isProviderEnabled(LocationManager.FUSED_PROVIDER)) {
                                activeProviders.add(LocationManager.FUSED_PROVIDER);
                            }
                        } catch (Exception ignored) {}
                    }

                    if (activeProviders.isEmpty()) {
                        if (fallbackCached != null) {
                            emitNativeLocationSuccess(safeReqId, fallbackCached);
                        } else {
                            emitNativeLocationError(safeReqId, "LOCATION_DISABLED", "Device Location (GPS) is switched off.");
                        }
                        return;
                    }

                    final Runnable timeoutRunnable = () -> {
                        if (completed.compareAndSet(false, true)) {
                            cleanupAll.run();
                            if (fallbackCached != null) {
                                emitNativeLocationSuccess(safeReqId, fallbackCached);
                            } else {
                                emitNativeLocationError(safeReqId, "TIMEOUT", "Timed out waiting for a GPS fix.");
                            }
                        }
                    };
                    mainHandler.postDelayed(timeoutRunnable, 8000L);

                    for (String provider : activeProviders) {
                        LocationListener listener = new LocationListener() {
                            @Override
                            public void onLocationChanged(Location location) {
                                if (location != null && completed.compareAndSet(false, true)) {
                                    mainHandler.removeCallbacks(timeoutRunnable);
                                    cleanupAll.run();
                                    emitNativeLocationSuccess(safeReqId, location);
                                }
                            }

                            @Override
                            public void onStatusChanged(String p, int status, Bundle extras) {}

                            @Override
                            public void onProviderEnabled(String p) {}

                            @Override
                            public void onProviderDisabled(String p) {}
                        };
                        activeListeners.add(listener);
                        try {
                            lm.requestLocationUpdates(provider, 0L, 0f, listener, Looper.getMainLooper());
                        } catch (Exception ignored) {}
                    }
                } catch (Exception e) {
                    emitNativeLocationError(safeReqId, "ERROR", e.getMessage() != null ? e.getMessage() : "Location failed.");
                }
            });
        }

        private boolean isBetterLocation(Location candidate, Location currentBest) {
            if (currentBest == null) return true;
            long timeDelta = candidate.getTime() - currentBest.getTime();
            if (timeDelta > 120_000L) return true;
            if (timeDelta < -120_000L) return false;
            return candidate.getAccuracy() < currentBest.getAccuracy();
        }

        private void emitNativeLocationSuccess(String requestId, Location loc) {
            try {
                JSONObject obj = new JSONObject();
                obj.put("success", true);
                obj.put("requestId", requestId);
                obj.put("lat", loc.getLatitude());
                obj.put("lng", loc.getLongitude());
                obj.put("accuracy", loc.hasAccuracy() ? loc.getAccuracy() : 0);
                obj.put("provider", loc.getProvider() != null ? loc.getProvider() : "android");
                notifyJsCallback("__onAndroidLocationResult", obj.toString());
            } catch (Exception ignored) {}
        }

        private void emitNativeLocationError(String requestId, String code, String message) {
            try {
                JSONObject obj = new JSONObject();
                obj.put("success", false);
                obj.put("requestId", requestId);
                obj.put("code", code);
                obj.put("message", message);
                notifyJsCallback("__onAndroidLocationResult", obj.toString());
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public boolean startCompass() {
            compassActive = true;
            runOnUiThread(MainActivity.this::registerCompassSensors);
            return true;
        }

        @JavascriptInterface
        public void stopCompass() {
            compassActive = false;
            runOnUiThread(MainActivity.this::unregisterCompassSensors);
        }

        @JavascriptInterface
        public boolean openExternalUrl(final String url) {
            if (url == null) return false;
            final String trimmed = url.trim();
            if (!trimmed.startsWith("https://") && !trimmed.startsWith("http://") && !trimmed.startsWith("geo:")) {
                return false;
            }
            try {
                Intent viewIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(trimmed));
                viewIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(viewIntent);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public String consumePendingDeepLink() {
            String url = pendingDeepLinkUrl;
            pendingDeepLinkUrl = null;
            return url;
        }

        @JavascriptInterface
        public void setNativeWindowBackground(final String hexColor) {
            if (hexColor == null || hexColor.trim().isEmpty()) return;
            runOnUiThread(() -> {
                try {
                    int parsed = android.graphics.Color.parseColor(hexColor.trim());
                    if (getWindow() != null && getWindow().getDecorView() != null) {
                        getWindow().getDecorView().setBackgroundColor(parsed);
                    }
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public boolean hasGoogleSignIn() {
            return true;
        }

        @JavascriptInterface
        public String getAppSigningSha1() {
            return computeAppSigningSha1();
        }

        @JavascriptInterface
        public String getAppSigningSha256() {
            return computeAppSigningSha256();
        }

        @JavascriptInterface
        public boolean signInWithGoogleNative(final String serverClientId) {
            if (serverClientId == null || serverClientId.trim().isEmpty()) {
                try {
                    JSONObject err = new JSONObject();
                    err.put("success", false);
                    err.put("errorCode", -3);
                    err.put("message", "Missing Firebase OAuth client ID.");
                    notifyJsCallback("__onAndroidGoogleSignIn", err.toString());
                } catch (Exception ignored) {}
                return false;
            }
            runOnUiThread(() -> {
                try {
                    GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                        .requestIdToken(serverClientId.trim())
                        .requestEmail()
                        .requestProfile()
                        .build();
                    GoogleSignInClient client = GoogleSignIn.getClient(MainActivity.this, gso);
                    client.signOut().addOnCompleteListener(MainActivity.this, task -> {
                        try {
                            Intent signInIntent = client.getSignInIntent();
                            startActivityForResult(signInIntent, REQ_GOOGLE_SIGNIN);
                        } catch (Exception launchErr) {
                            try {
                                JSONObject err = new JSONObject();
                                err.put("success", false);
                                err.put("errorCode", -4);
                                err.put("message", launchErr.getMessage() != null ? launchErr.getMessage() : "Unable to launch Google Sign-In.");
                                err.put("sha1", computeAppSigningSha1());
                                err.put("sha256", computeAppSigningSha256());
                                err.put("packageName", getPackageName());
                                notifyJsCallback("__onAndroidGoogleSignIn", err.toString());
                            } catch (Exception ignored) {}
                        }
                    });
                } catch (Exception e) {
                    try {
                        JSONObject err = new JSONObject();
                        err.put("success", false);
                        err.put("errorCode", -5);
                        err.put("message", e.getMessage() != null ? e.getMessage() : "Google Play Services unavailable.");
                        err.put("sha1", computeAppSigningSha1());
                        err.put("sha256", computeAppSigningSha256());
                        err.put("packageName", getPackageName());
                        notifyJsCallback("__onAndroidGoogleSignIn", err.toString());
                    } catch (Exception ignored) {}
                }
            });
            return true;
        }

        @JavascriptInterface
        public void signOutGoogleNative(final String serverClientId) {
            if (serverClientId == null || serverClientId.trim().isEmpty()) return;
            runOnUiThread(() -> {
                try {
                    GoogleSignInOptions gso = new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
                        .requestIdToken(serverClientId.trim())
                        .requestEmail()
                        .build();
                    GoogleSignIn.getClient(MainActivity.this, gso).signOut();
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public boolean speak(final String text, final String lang, final float rate, final String sessionId) {
            if (tts == null || text == null || text.trim().isEmpty()) {
                return false;
            }
            if (!ttsReady) {
                synchronized (ttsLock) {
                    long deadline = System.currentTimeMillis() + 600L;
                    while (!ttsReady && System.currentTimeMillis() < deadline) {
                        try {
                            ttsLock.wait(200L);
                        } catch (InterruptedException ignored) {
                            break;
                        }
                    }
                }
            }
            if (!ttsReady) {
                return false;
            }
            try {
                if ("ar".equalsIgnoreCase(lang)) {
                    int langResult = tts.setLanguage(Locale.forLanguageTag("ar-SA"));
                    if (langResult == TextToSpeech.LANG_MISSING_DATA || langResult == TextToSpeech.LANG_NOT_SUPPORTED) {
                        int genericAr = tts.setLanguage(new Locale("ar"));
                        if (genericAr == TextToSpeech.LANG_MISSING_DATA || genericAr == TextToSpeech.LANG_NOT_SUPPORTED) {
                            return false;
                        }
                    }
                } else {
                    int langResult = tts.setLanguage(Locale.US);
                    if (langResult == TextToSpeech.LANG_MISSING_DATA || langResult == TextToSpeech.LANG_NOT_SUPPORTED) {
                        int defResult = tts.setLanguage(Locale.getDefault());
                        if (defResult == TextToSpeech.LANG_MISSING_DATA || defResult == TextToSpeech.LANG_NOT_SUPPORTED) {
                            return false;
                        }
                    }
                }
                tts.setSpeechRate(Math.max(0.5f, Math.min(2.0f, rate)));

                final String finalSessionId = sessionId != null ? sessionId : "tts";
                List<String> parts = splitTtsText(text, 3500);
                for (int i = 0; i < parts.size(); i++) {
                    boolean isLast = (i == parts.size() - 1);
                    String uttId = isLast ? finalSessionId : (finalSessionId + "__part_" + i);
                    Bundle params = new Bundle();
                    params.putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, uttId);
                    tts.speak(
                        parts.get(i),
                        i == 0 ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD,
                        params,
                        uttId
                    );
                }
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void stopSpeak() {
            if (tts != null) {
                try {
                    tts.stop();
                } catch (Exception ignored) {}
            }
        }

        @JavascriptInterface
        public void playUrl(final String url, final float volume, final boolean loop, final String sessionId) {
            if (url == null || url.trim().isEmpty()) {
                notifyJsCallback("__onAndroidAudioError", sessionId);
                return;
            }
            final int mySeq = audioSessionSeq.incrementAndGet();
            new Thread(() -> {
                synchronized (playerLock) {
                    if (audioSessionSeq.get() != mySeq) {
                        return;
                    }
                    releaseNativePlayer();
                    try {
                        MediaPlayer mp = new MediaPlayer();
                        mp.setAudioAttributes(
                            new AudioAttributes.Builder()
                                .setUsage(AudioAttributes.USAGE_MEDIA)
                                .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
                                .build()
                        );
                        HashMap<String, String> headers = new HashMap<>();
                        headers.put("User-Agent", CHROME_UA);
                        headers.put("Accept", "audio/mpeg, audio/*;q=0.9, */*;q=0.8");
                        if (url.contains("translate.google")) {
                            headers.put("Referer", "https://translate.google.com/");
                        }
                        mp.setDataSource(MainActivity.this, Uri.parse(url), headers);
                        float clampedVol = Math.max(0.0f, Math.min(1.0f, volume));
                        mp.setVolume(clampedVol, clampedVol);
                        mp.setLooping(loop);
                        mp.setOnPreparedListener(player -> {
                            if (audioSessionSeq.get() != mySeq) {
                                try { player.stop(); player.release(); } catch (Exception ignored) {}
                                return;
                            }
                            try {
                                notifyJsCallback("__onAndroidAudioPrepared", sessionId);
                                player.start();
                            } catch (Exception e) {
                                notifyJsCallback("__onAndroidAudioError", sessionId);
                            }
                        });
                        mp.setOnCompletionListener(player -> {
                            if (audioSessionSeq.get() == mySeq && !loop) {
                                notifyJsCallback("__onAndroidAudioEnd", sessionId);
                            }
                        });
                        mp.setOnErrorListener((player, what, extra) -> {
                            if (audioSessionSeq.get() == mySeq) {
                                notifyJsCallback("__onAndroidAudioError", sessionId);
                            }
                            return true;
                        });
                        nativePlayer = mp;
                        mp.prepareAsync();
                    } catch (Exception e) {
                        if (audioSessionSeq.get() == mySeq) {
                            notifyJsCallback("__onAndroidAudioError", sessionId);
                        }
                    }
                }
            }).start();
        }

        @JavascriptInterface
        public void setUrlVolume(final float volume) {
            synchronized (playerLock) {
                if (nativePlayer != null) {
                    try {
                        float v = Math.max(0.0f, Math.min(1.0f, volume));
                        nativePlayer.setVolume(v, v);
                    } catch (Exception ignored) {}
                }
            }
        }

        @JavascriptInterface
        public void stopUrl() {
            audioSessionSeq.incrementAndGet();
            releaseNativePlayer();
            try {
                SanctuaryAdhanService.forceStopNow(getApplicationContext());
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void playNotificationSound() {
            try {
                Uri notification = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
                if (notification == null) {
                    notification = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE);
                }
                if (notification != null) {
                    Ringtone r = RingtoneManager.getRingtone(getApplicationContext(), notification);
                    if (r != null) {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                            r.setAudioAttributes(
                                new AudioAttributes.Builder()
                                    .setUsage(AudioAttributes.USAGE_NOTIFICATION_COMMUNICATION_INSTANT)
                                    .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                                    .build()
                            );
                        }
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                            r.setVolume(1.0f);
                        }
                        r.play();
                    }
                }
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public boolean hasNotificationPermission() {
            return SanctuaryAlarmScheduler.canPostNotifications(getApplicationContext());
        }

        @JavascriptInterface
        public void ensureNotificationChannels() {
            try {
                SanctuaryNotificationChannels.ensureAll(getApplicationContext());
            } catch (Exception e) {
                Log.w("MainActivity", "ensureNotificationChannels failed", e);
            }
        }

        @JavascriptInterface
        public String cleanupLegacyNotificationSystem() {
            try {
                return SanctuaryLegacyCleanup.forceCleanup(getApplicationContext()).toString();
            } catch (Exception e) {
                Log.w("MainActivity", "cleanupLegacyNotificationSystem failed", e);
                return "{\"success\":false}";
            }
        }

        @JavascriptInterface
        public void requestNotificationPermission() {
            if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(MainActivity.this, "android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                runOnUiThread(() -> {
                    try {
                        ActivityCompat.requestPermissions(MainActivity.this, new String[]{"android.permission.POST_NOTIFICATIONS"}, REQ_NOTIF_PERMISSION);
                    } catch (Exception e) {
                        Log.w("MainActivity", "requestNotificationPermission failed", e);
                        SanctuaryAlarmScheduler.recordNotificationResult(false, "Permission prompt failed: " + e.getMessage());
                        notifyJsCallback("__onAndroidNotifPermission", "denied");
                    }
                });
            } else if (!SanctuaryAlarmScheduler.canPostNotifications(getApplicationContext())) {
                SanctuaryAlarmScheduler.recordNotificationResult(false, "Notifications are disabled in Android App Settings.");
                openAppNotificationSettings();
                notifyJsCallback("__onAndroidNotifPermission", "denied");
            } else {
                notifyJsCallback("__onAndroidNotifPermission", "granted");
            }
        }

        @JavascriptInterface
        public boolean canScheduleExactAlarms() {
            return SanctuaryAlarmScheduler.canScheduleExactAlarms(getApplicationContext());
        }

        @JavascriptInterface
        public void openExactAlarmSettings() {
            runOnUiThread(() -> {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
                        intent.setData(Uri.parse("package:" + getPackageName()));
                        startActivity(intent);
                    }
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public boolean canUseFullScreenIntent() {
            return SanctuaryAlarmScheduler.canUseFullScreenIntent(getApplicationContext());
        }

        @JavascriptInterface
        public void openFullScreenIntentSettings() {
            runOnUiThread(() -> {
                try {
                    if (Build.VERSION.SDK_INT >= 34) {
                        Intent intent = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT);
                        intent.setData(Uri.parse("package:" + getPackageName()));
                        startActivity(intent);
                        return;
                    }
                } catch (Exception ignored) {}
                openAppNotificationSettings();
            });
        }

        @JavascriptInterface
        public boolean isBatteryOptimizationIgnored() {
            return SanctuaryAlarmScheduler.isBatteryOptimizationIgnored(getApplicationContext());
        }

        @JavascriptInterface
        public void requestIgnoreBatteryOptimization() {
            runOnUiThread(() -> {
                try {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                        PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
                        if (pm != null && !pm.isIgnoringBatteryOptimizations(getPackageName())) {
                            Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                            intent.setData(Uri.parse("package:" + getPackageName()));
                            startActivity(intent);
                            return;
                        }
                    }
                } catch (Exception e) {
                    try {
                        Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                        startActivity(fallback);
                    } catch (Exception ignored) {}
                }
            });
        }

        @JavascriptInterface
        public int scheduleNativeAlarms(final String alarmsJson) {
            if (alarmsJson == null || alarmsJson.trim().isEmpty()) return 0;
            try {
                JSONArray array = new JSONArray(alarmsJson);
                return SanctuaryAlarmScheduler.scheduleList(getApplicationContext(), array);
            } catch (Exception e) {
                Log.e("MainActivity", "scheduleNativeAlarms failed", e);
                return 0;
            }
        }

        @JavascriptInterface
        public boolean scheduleTestAlarm(final String title, final String body, final String channelId, final int delaySeconds) {
            try {
                int clampedSec = Math.max(2, Math.min(60, delaySeconds));
                long triggerAtMs = System.currentTimeMillis() + (clampedSec * 1000L);
                JSONObject item = new JSONObject();
                item.put("key", "test-closed-app-" + triggerAtMs);
                item.put("triggerAtMs", triggerAtMs);
                item.put("title", (title != null && !title.trim().isEmpty()) ? title : "Habibi Sanctuary Alert Test");
                item.put("body", body != null ? body : "Notifications are working on your device.");
                item.put("channelId", (channelId != null && !channelId.trim().isEmpty()) ? channelId : SanctuaryNotificationChannels.ANNOUNCEMENTS);
                item.put("actionUrl", "/#/notifications");
                item.put("useAlarmClock", true);
                JSONArray arr = new JSONArray();
                arr.put(item);
                return SanctuaryAlarmScheduler.scheduleList(getApplicationContext(), arr) > 0;
            } catch (Exception e) {
                Log.e("MainActivity", "scheduleTestAlarm failed", e);
                return false;
            }
        }

        @JavascriptInterface
        public String getNotificationDiagnostics() {
            return SanctuaryAlarmScheduler.getDiagnosticsJson(getApplicationContext()).toString();
        }

        @JavascriptInterface
        public void cancelNativeAlarmsByPrefix(final String prefix) {
            if (prefix == null || prefix.trim().isEmpty()) return;
            try {
                SanctuaryAlarmScheduler.cancelByPrefix(getApplicationContext(), prefix);
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void recordAppActivity() {
            try {
                SanctuaryAlarmScheduler.recordActivityAndResetInactivity(getApplicationContext());
            } catch (Exception e) {
                Log.w("MainActivity", "recordAppActivity failed", e);
            }
        }

        @JavascriptInterface
        public void setUserSignedIn(final boolean signedIn) {
            try {
                Context appCtx = getApplicationContext();
                SanctuaryOfflinePack.setUserSignedIn(appCtx, signedIn);
                if (signedIn) {
                    SanctuaryNotificationChannels.ensureAll(appCtx);
                    SanctuaryAlarmScheduler.recordActivityAndResetInactivity(appCtx);
                    if (Build.VERSION.SDK_INT >= 33 &&
                        ContextCompat.checkSelfPermission(MainActivity.this, "android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
                        runOnUiThread(() -> ActivityCompat.requestPermissions(
                            MainActivity.this,
                            new String[]{"android.permission.POST_NOTIFICATIONS"},
                            REQ_NOTIF_PERMISSION
                        ));
                    }
                } else {
                    SanctuaryPushSyncManager.clearAndStop(appCtx);
                }
            } catch (Exception e) {
                Log.w("MainActivity", "setUserSignedIn failed", e);
            }
        }

        @JavascriptInterface
        public void setActiveChatRoom(final String roomId, final String peerUid) {
            SanctuaryChatNotificationGrouper.setActiveChatContext(roomId, peerUid);
        }

        @JavascriptInterface
        public void clearChatNotificationsForRoom(final String roomId) {
            SanctuaryChatNotificationGrouper.clearForRoom(getApplicationContext(), roomId);
        }

        @JavascriptInterface
        public void setNotificationCategoryEnabled(final String category, final boolean enabled) {
            try {
                SanctuaryOfflinePack.setCategoryEnabled(getApplicationContext(), category, enabled);
            } catch (Exception e) {
                Log.w("MainActivity", "setNotificationCategoryEnabled failed", e);
            }
        }

        @JavascriptInterface
        public int ensureOfflineNotificationPack() {
            try {
                int count = SanctuaryOfflinePack.scheduleOfflinePack(getApplicationContext());
                count += SanctuaryOfflinePack.schedulePrayerAlarmsFromSaved(getApplicationContext());
                return count;
            } catch (Exception e) {
                Log.w("MainActivity", "ensureOfflineNotificationPack failed", e);
                return 0;
            }
        }

        @JavascriptInterface
        public int saveNativePrayerTimings(
            final String timingsJson,
            final String adhanUrl,
            final String enabledPrayersJson
        ) {
            try {
                return SanctuaryOfflinePack.savePrayerTimings(
                    getApplicationContext(),
                    timingsJson,
                    adhanUrl,
                    enabledPrayersJson
                );
            } catch (Exception e) {
                Log.w("MainActivity", "saveNativePrayerTimings failed", e);
                return 0;
            }
        }

        @JavascriptInterface
        public boolean showImmediateNotification(
            final String title,
            final String body,
            final String rawChannelId,
            final String actionUrl,
            final int notifId
        ) {
            return SanctuaryNotificationReceiver.show(
                getApplicationContext(),
                title,
                body,
                rawChannelId,
                actionUrl,
                notifId
            );
        }

        @JavascriptInterface
        public void saveFcmToken(final String token) {
            try {
                SanctuaryAlarmScheduler.saveFcmToken(getApplicationContext(), token);
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public boolean isFcmConfigured() {
            return SanctuaryAlarmScheduler.isFcmConfigured(getApplicationContext());
        }

        @JavascriptInterface
        public boolean registerBackgroundPushSync(
            final String backendUrl,
            final String deviceToken,
            final long initialSeq
        ) {
            try {
                SanctuaryPushSyncManager.configureAndStart(
                    getApplicationContext(),
                    backendUrl,
                    deviceToken,
                    initialSeq
                );
                return true;
            } catch (Exception e) {
                Log.w("MainActivity", "registerBackgroundPushSync failed", e);
                return SanctuaryAlarmScheduler.isFcmConfigured(getApplicationContext());
            }
        }

        @JavascriptInterface
        public boolean clearBackgroundPushSync() {
            try {
                SanctuaryAlarmScheduler.saveFcmToken(getApplicationContext(), "");
                SanctuaryPushSyncManager.clearAndStop(getApplicationContext());
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean isLivePushServiceActive() {
            Context appCtx = getApplicationContext();
            return SanctuaryAlarmScheduler.isFcmConfigured(appCtx) || SanctuaryPushSyncManager.isConfigured(appCtx);
        }

        @JavascriptInterface
        public boolean restartLivePushService() {
            try {
                Context appCtx = getApplicationContext();
                SanctuaryNotificationChannels.ensureAll(appCtx);
                SanctuaryAlarmScheduler.rescheduleAll(appCtx);
                SanctuaryPushSyncManager.schedulePeriodicJob(appCtx);
                SanctuaryPushSyncManager.startStreamIfConfigured(appCtx);
                SanctuaryPushSyncManager.startPersistentSyncService(appCtx);
                return SanctuaryAlarmScheduler.isFcmConfigured(appCtx) || SanctuaryPushSyncManager.isConfigured(appCtx);
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean openAppNotificationSettings() {
            try {
                Intent intent;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                    intent.putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
                } else {
                    intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                    intent.setData(Uri.parse("package:" + getPackageName()));
                }
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(intent);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean isIgnoringBatteryOptimizations() {
            try {
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
                    return true;
                }
                PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
                return pm != null && pm.isIgnoringBatteryOptimizations(getPackageName());
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean requestIgnoreBatteryOptimizations() {
            try {
                if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
                    return true;
                }
                PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
                if (pm != null && pm.isIgnoringBatteryOptimizations(getPackageName())) {
                    return true;
                }
                Intent intent = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS);
                intent.setData(Uri.parse("package:" + getPackageName()));
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(intent);
                return true;
            } catch (Exception e) {
                try {
                    Intent fallback = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                    fallback.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                    startActivity(fallback);
                    return true;
                } catch (Exception ignored) {
                    return false;
                }
            }
        }

        @JavascriptInterface
        public boolean playMediaPlaylist(final String payloadJson) {
            if (payloadJson == null || payloadJson.trim().isEmpty()) return false;
            try {
                Intent svc = new Intent(MainActivity.this, SanctuaryMediaPlaybackService.class);
                svc.setAction(SanctuaryMediaPlaybackService.ACTION_SET_PLAYLIST);
                svc.putExtra(SanctuaryMediaPlaybackService.EXTRA_PAYLOAD_JSON, payloadJson);
                ContextCompat.startForegroundService(MainActivity.this, svc);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean playMediaSingle(
            final String url,
            final String title,
            final String subtitle,
            final float volume,
            final boolean loop,
            final String sessionId,
            final String route
        ) {
            if (url == null || url.trim().isEmpty()) return false;
            try {
                Intent svc = new Intent(MainActivity.this, SanctuaryMediaPlaybackService.class);
                svc.setAction(SanctuaryMediaPlaybackService.ACTION_PLAY_SINGLE);
                svc.putExtra(SanctuaryMediaPlaybackService.EXTRA_URL, url);
                svc.putExtra(SanctuaryMediaPlaybackService.EXTRA_TITLE, title != null ? title : "Habibi Sanctuary Audio");
                svc.putExtra(SanctuaryMediaPlaybackService.EXTRA_SUBTITLE, subtitle != null ? subtitle : "Muslim Habibi");
                svc.putExtra(SanctuaryMediaPlaybackService.EXTRA_VOLUME, volume);
                svc.putExtra(SanctuaryMediaPlaybackService.EXTRA_LOOP, loop);
                svc.putExtra(SanctuaryMediaPlaybackService.EXTRA_SESSION_ID, sessionId != null ? sessionId : "single");
                svc.putExtra(SanctuaryMediaPlaybackService.EXTRA_ROUTE, route != null ? route : "/#/");
                ContextCompat.startForegroundService(MainActivity.this, svc);
                return true;
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void mediaPlay() {
            sendMediaServiceAction(SanctuaryMediaPlaybackService.ACTION_PLAY);
        }

        @JavascriptInterface
        public void mediaPause() {
            sendMediaServiceAction(SanctuaryMediaPlaybackService.ACTION_PAUSE);
        }

        @JavascriptInterface
        public void mediaTogglePlay() {
            sendMediaServiceAction(SanctuaryMediaPlaybackService.ACTION_TOGGLE);
        }

        @JavascriptInterface
        public void mediaNext() {
            sendMediaServiceAction(SanctuaryMediaPlaybackService.ACTION_NEXT);
        }

        @JavascriptInterface
        public void mediaPrev() {
            sendMediaServiceAction(SanctuaryMediaPlaybackService.ACTION_PREV);
        }

        @JavascriptInterface
        public void mediaSeekTo(final long positionMs) {
            try {
                Intent svc = new Intent(MainActivity.this, SanctuaryMediaPlaybackService.class);
                svc.setAction(SanctuaryMediaPlaybackService.ACTION_SEEK_TO);
                svc.putExtra(SanctuaryMediaPlaybackService.EXTRA_SEEK_MS, Math.max(0L, positionMs));
                startService(svc);
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void mediaSetSpeed(final float speed) {
            try {
                Intent svc = new Intent(MainActivity.this, SanctuaryMediaPlaybackService.class);
                svc.setAction(SanctuaryMediaPlaybackService.ACTION_SET_SPEED);
                svc.putExtra(SanctuaryMediaPlaybackService.EXTRA_SPEED, speed);
                startService(svc);
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void mediaSetRepeatMode(final String repeatMode) {
            try {
                Intent svc = new Intent(MainActivity.this, SanctuaryMediaPlaybackService.class);
                svc.setAction(SanctuaryMediaPlaybackService.ACTION_SET_REPEAT);
                svc.putExtra(SanctuaryMediaPlaybackService.EXTRA_REPEAT_MODE, repeatMode != null ? repeatMode : "none");
                startService(svc);
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void mediaSetAutoPlay(final boolean enabled) {
            try {
                Intent svc = new Intent(MainActivity.this, SanctuaryMediaPlaybackService.class);
                svc.setAction(SanctuaryMediaPlaybackService.ACTION_SET_AUTOPLAY);
                svc.putExtra(SanctuaryMediaPlaybackService.EXTRA_AUTOPLAY, enabled);
                startService(svc);
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void mediaSetVolume(final float volume) {
            try {
                Intent svc = new Intent(MainActivity.this, SanctuaryMediaPlaybackService.class);
                svc.setAction(SanctuaryMediaPlaybackService.ACTION_SET_VOLUME);
                svc.putExtra(SanctuaryMediaPlaybackService.EXTRA_VOLUME, volume);
                startService(svc);
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public void mediaStop() {
            sendMediaServiceAction(SanctuaryMediaPlaybackService.ACTION_STOP);
        }

        @JavascriptInterface
        public String getMediaStateJson() {
            return SanctuaryMediaPlaybackService.getLatestStateJson();
        }

        @JavascriptInterface
        public boolean saveRememberedSessionNative(final String sessionJson) {
            if (sessionJson == null || sessionJson.trim().isEmpty()) return false;
            try {
                getSharedPreferences("habibi_auth_prefs_v1", Context.MODE_PRIVATE)
                    .edit()
                    .putString("remembered_user_json", sessionJson.trim())
                    .putBoolean("explicit_logout", false)
                    .commit();
                return true;
            } catch (Exception e) {
                Log.w("MainActivity", "saveRememberedSessionNative failed", e);
                return false;
            }
        }

        @JavascriptInterface
        public String getRememberedSessionNative() {
            try {
                android.content.SharedPreferences prefs = getSharedPreferences("habibi_auth_prefs_v1", Context.MODE_PRIVATE);
                if (prefs.getBoolean("explicit_logout", false)) {
                    return "";
                }
                return prefs.getString("remembered_user_json", "");
            } catch (Exception e) {
                return "";
            }
        }

        @JavascriptInterface
        public boolean isExplicitlySignedOutNative() {
            try {
                return getSharedPreferences("habibi_auth_prefs_v1", Context.MODE_PRIVATE)
                    .getBoolean("explicit_logout", false);
            } catch (Exception e) {
                return false;
            }
        }

        @JavascriptInterface
        public void clearRememberedSessionNative() {
            try {
                getSharedPreferences("habibi_auth_prefs_v1", Context.MODE_PRIVATE)
                    .edit()
                    .remove("remembered_user_json")
                    .putBoolean("explicit_logout", true)
                    .commit();
            } catch (Exception e) {
                Log.w("MainActivity", "clearRememberedSessionNative failed", e);
            }
        }

        @JavascriptInterface
        public boolean isGooglePlayBillingAvailable() {
            return billingClient != null;
        }

        @JavascriptInterface
        public boolean queryGooglePlayProducts(final String productIdsJson) {
            if (billingClient == null || productIdsJson == null || productIdsJson.trim().isEmpty()) return false;
            final List<String> subsIds = new ArrayList<>();
            final List<String> inappIds = new ArrayList<>();
            try {
                JSONArray arr = new JSONArray(productIdsJson);
                for (int i = 0; i < arr.length(); i++) {
                    String id = arr.optString(i, "").trim();
                    if (id.isEmpty()) continue;
                    if (isSubscriptionProductId(id)) {
                        subsIds.add(id);
                    } else {
                        inappIds.add(id);
                    }
                }
            } catch (Exception e) {
                return false;
            }
            ensureBillingConnected(
                () -> queryProductDetailsByType(subsIds, inappIds, null),
                () -> {
                    try {
                        JSONObject out = new JSONObject();
                        out.put("products", new JSONArray());
                        notifyJsCallback("__onGooglePlayProducts", out.toString());
                    } catch (Exception ignored) {}
                }
            );
            return true;
        }

        @JavascriptInterface
        public boolean launchGooglePlayPurchase(final String productId, final String productType, final String obfuscatedAccountId) {
            if (billingClient == null || productId == null || productId.trim().isEmpty()) return false;
            final String cleanId = productId.trim();
            final String resolvedType = "subs".equalsIgnoreCase(productType)
                ? BillingClient.ProductType.SUBS
                : BillingClient.ProductType.INAPP;
            activePurchaseProductId = cleanId;
            ensureBillingConnected(() -> {
                ProductDetails cached = billingProductCache.get(cleanId);
                if (cached != null) {
                    launchBillingFlowForDetails(cached, obfuscatedAccountId);
                    return;
                }
                List<String> subs = new ArrayList<>();
                List<String> inapp = new ArrayList<>();
                if (BillingClient.ProductType.SUBS.equals(resolvedType)) subs.add(cleanId);
                else inapp.add(cleanId);
                queryProductDetailsByType(subs, inapp, () -> {
                    ProductDetails loaded = billingProductCache.get(cleanId);
                    if (loaded != null) {
                        launchBillingFlowForDetails(loaded, obfuscatedAccountId);
                    } else {
                        emitPurchaseError("item_unavailable", cleanId,
                            "Product '" + cleanId + "' was not found or is not active in Google Play Console.");
                    }
                });
            }, () -> emitPurchaseError("service_unavailable", cleanId, "Could not connect to Google Play Store billing service."));
            return true;
        }

        @JavascriptInterface
        public boolean restoreGooglePlayPurchases() {
            if (billingClient == null) return false;
            ensureBillingConnected(() -> {
                final JSONArray combined = new JSONArray();
                final AtomicInteger pending = new AtomicInteger(2);
                final AtomicBoolean hadError = new AtomicBoolean(false);
                Runnable finishOne = () -> {
                    if (pending.decrementAndGet() == 0) {
                        try {
                            JSONObject out = new JSONObject();
                            out.put("success", !hadError.get() || combined.length() > 0);
                            out.put("purchases", combined);
                            notifyJsCallback("__onGooglePlayRestore", out.toString());
                        } catch (Exception ignored) {}
                    }
                };
                String[] types = new String[]{BillingClient.ProductType.SUBS, BillingClient.ProductType.INAPP};
                for (String type : types) {
                    QueryPurchasesParams qp = QueryPurchasesParams.newBuilder().setProductType(type).build();
                    billingClient.queryPurchasesAsync(qp, (billingResult, purchases) -> {
                        if (billingResult.getResponseCode() == BillingClient.BillingResponseCode.OK && purchases != null) {
                            for (Purchase p : purchases) {
                                if (p.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
                                try {
                                    JSONObject item = new JSONObject();
                                    List<String> prods = p.getProducts();
                                    item.put("productId", (prods != null && !prods.isEmpty()) ? prods.get(0) : "");
                                    JSONArray pArr = new JSONArray();
                                    if (prods != null) {
                                        for (String s : prods) pArr.put(s);
                                    }
                                    item.put("products", pArr);
                                    item.put("orderId", p.getOrderId() != null ? p.getOrderId() : "");
                                    item.put("purchaseToken", p.getPurchaseToken() != null ? p.getPurchaseToken() : "");
                                    item.put("purchaseTime", p.getPurchaseTime());
                                    item.put("acknowledged", p.isAcknowledged());
                                    synchronized (combined) {
                                        combined.put(item);
                                    }
                                } catch (Exception ignored) {}
                            }
                        } else {
                            hadError.set(true);
                        }
                        finishOne.run();
                    });
                }
            }, () -> {
                try {
                    JSONObject out = new JSONObject();
                    out.put("success", false);
                    out.put("purchases", new JSONArray());
                    out.put("message", "Could not connect to Google Play Store billing service.");
                    notifyJsCallback("__onGooglePlayRestore", out.toString());
                } catch (Exception ignored) {}
            });
            return true;
        }

        @JavascriptInterface
        public void acknowledgeGooglePlayPurchase(final String purchaseToken) {
            if (billingClient == null || purchaseToken == null || purchaseToken.trim().isEmpty()) return;
            ensureBillingConnected(() -> {
                AcknowledgePurchaseParams params = AcknowledgePurchaseParams.newBuilder()
                    .setPurchaseToken(purchaseToken.trim())
                    .build();
                billingClient.acknowledgePurchase(params, res ->
                    Log.d("MainActivity", "acknowledgePurchase code=" + res.getResponseCode()));
            }, null);
        }

        @JavascriptInterface
        public void consumeGooglePlayPurchase(final String purchaseToken) {
            if (billingClient == null || purchaseToken == null || purchaseToken.trim().isEmpty()) return;
            ensureBillingConnected(() -> {
                ConsumeParams params = ConsumeParams.newBuilder()
                    .setPurchaseToken(purchaseToken.trim())
                    .build();
                billingClient.consumeAsync(params, (res, token) ->
                    Log.d("MainActivity", "consumeAsync code=" + res.getResponseCode()));
            }, null);
        }

        @JavascriptInterface
        public String ncGetInboxJson() {
            return SanctuaryNotificationCenter.getInboxJson(getApplicationContext());
        }

        @JavascriptInterface
        public int ncGetUnreadCount() {
            return SanctuaryNotificationCenter.getUnreadCount(getApplicationContext());
        }

        @JavascriptInterface
        public boolean ncMarkRead(final String id) {
            return SanctuaryNotificationCenter.markRead(getApplicationContext(), id);
        }

        @JavascriptInterface
        public boolean ncMarkAllRead() {
            return SanctuaryNotificationCenter.markAllRead(getApplicationContext());
        }

        @JavascriptInterface
        public boolean ncDelete(final String id) {
            return SanctuaryNotificationCenter.deleteItem(getApplicationContext(), id);
        }

        @JavascriptInterface
        public void ncClearAll() {
            SanctuaryNotificationCenter.clearAll(getApplicationContext());
        }

        @JavascriptInterface
        public void ncSetCategoryEnabled(final String category, final boolean enabled) {
            SanctuaryNotificationCenter.setCategoryEnabled(getApplicationContext(), category, enabled);
        }

        @JavascriptInterface
        public String ncGetPreferencesJson() {
            return SanctuaryNotificationCenter.getPreferencesJson(getApplicationContext());
        }

        @JavascriptInterface
        public boolean ncPostEvent(final String jsonPayload) {
            if (jsonPayload == null || jsonPayload.trim().isEmpty()) return false;
            try {
                JSONObject payload = new JSONObject(jsonPayload);
                return SanctuaryNotificationCenter.postEvent(getApplicationContext(), payload);
            } catch (Exception e) {
                Log.w("MainActivity", "ncPostEvent failed", e);
                return false;
            }
        }

        @JavascriptInterface
        public int ncSaveTahajjudConfig(final String timingsJson, final int offsetMinutes, final String adhanUrl) {
            return SanctuaryNotificationCenter.saveAndScheduleTahajjud(getApplicationContext(), timingsJson, offsetMinutes, adhanUrl);
        }

        @JavascriptInterface
        public boolean ncTriggerTest(final String category, final int delaySeconds) {
            return SanctuaryNotificationCenter.scheduleTestForCategory(getApplicationContext(), category, delaySeconds);
        }

        @JavascriptInterface
        public String ncGetDiagnosticsJson() {
            return SanctuaryNotificationCenter.getDiagnosticsJson(getApplicationContext());
        }

        private void sendMediaServiceAction(final String action) {
            try {
                Intent svc = new Intent(MainActivity.this, SanctuaryMediaPlaybackService.class);
                svc.setAction(action);
                startService(svc);
            } catch (Exception ignored) {}
        }
    }
}
