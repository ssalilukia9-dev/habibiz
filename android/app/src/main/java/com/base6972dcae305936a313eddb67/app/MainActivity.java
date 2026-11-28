package com.base6972dcae305936a313eddb67.app;

import android.content.Intent;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.media.Ringtone;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.PowerManager;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

import org.json.JSONObject;

import java.util.HashMap;
import java.util.Locale;

public class MainActivity extends BridgeActivity {

    private TextToSpeech tts;
    private volatile boolean ttsReady = false;
    private MediaPlayer nativePlayer;
    private final Object playerLock = new Object();

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        WebView webView = (this.bridge != null) ? this.bridge.getWebView() : null;
        if (webView != null) {
            WebSettings settings = webView.getSettings();
            // Unlock programmatic <audio>, Web Audio, Adhan & alarms inside Android APK/AAB WebView
            settings.setMediaPlaybackRequiresUserGesture(false);
            settings.setDomStorageEnabled(true);
            settings.setJavaScriptEnabled(true);
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);

            webView.addJavascriptInterface(new AndroidAudioBridge(webView), "AndroidAudioBridge");
        }

        tts = new TextToSpeech(this, status -> {
            if (status == TextToSpeech.SUCCESS) {
                ttsReady = true;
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
                        notifyJsCallback("__onAndroidTtsEnd", utteranceId);
                    }

                    @Override
                    public void onError(String utteranceId) {
                        notifyJsCallback("__onAndroidTtsEnd", utteranceId);
                    }
                });
            }
        });
    }

    private void notifyJsCallback(final String fnName, final String arg) {
        final WebView webView = (this.bridge != null) ? this.bridge.getWebView() : null;
        if (webView == null) return;
        final String safeArg = JSONObject.quote(arg != null ? arg : "");
        runOnUiThread(() -> webView.evaluateJavascript(
            "if (window." + fnName + ") { window." + fnName + "(" + safeArg + "); }",
            null
        ));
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

    @Override
    public void onDestroy() {
        releaseNativePlayer();
        if (tts != null) {
            try {
                tts.stop();
                tts.shutdown();
            } catch (Exception ignored) {}
            tts = null;
        }
        super.onDestroy();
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
        public boolean speak(final String text, final String lang, final float rate, final String sessionId) {
            if (tts == null || !ttsReady || text == null || text.trim().isEmpty()) {
                return false;
            }
            try {
                Locale targetLocale = "ar".equalsIgnoreCase(lang)
                    ? Locale.forLanguageTag("ar-SA")
                    : Locale.US;
                int langResult = tts.setLanguage(targetLocale);
                if (langResult == TextToSpeech.LANG_MISSING_DATA || langResult == TextToSpeech.LANG_NOT_SUPPORTED) {
                    if ("ar".equalsIgnoreCase(lang)) {
                        int genericAr = tts.setLanguage(new Locale("ar"));
                        if (genericAr == TextToSpeech.LANG_MISSING_DATA || genericAr == TextToSpeech.LANG_NOT_SUPPORTED) {
                            tts.setLanguage(Locale.US);
                        }
                    } else {
                        tts.setLanguage(Locale.getDefault());
                    }
                }
                tts.setSpeechRate(Math.max(0.5f, Math.min(2.0f, rate)));

                Bundle params = new Bundle();
                params.putString(TextToSpeech.Engine.KEY_PARAM_UTTERANCE_ID, sessionId != null ? sessionId : "tts");
                tts.speak(text, TextToSpeech.QUEUE_FLUSH, params, sessionId != null ? sessionId : "tts");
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
            new Thread(() -> {
                synchronized (playerLock) {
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
                        headers.put("User-Agent", "HabibiSanctuary-Android/1.0");
                        mp.setDataSource(MainActivity.this, Uri.parse(url), headers);
                        float clampedVol = Math.max(0.0f, Math.min(1.0f, volume));
                        mp.setVolume(clampedVol, clampedVol);
                        mp.setLooping(loop);
                        mp.setOnPreparedListener(player -> {
                            try {
                                player.start();
                            } catch (Exception e) {
                                notifyJsCallback("__onAndroidAudioError", sessionId);
                            }
                        });
                        mp.setOnCompletionListener(player -> {
                            if (!loop) {
                                notifyJsCallback("__onAndroidAudioEnd", sessionId);
                            }
                        });
                        mp.setOnErrorListener((player, what, extra) -> {
                            notifyJsCallback("__onAndroidAudioError", sessionId);
                            return true;
                        });
                        nativePlayer = mp;
                        mp.prepareAsync();
                    } catch (Exception e) {
                        notifyJsCallback("__onAndroidAudioError", sessionId);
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
            releaseNativePlayer();
        }

        @JavascriptInterface
        public void playNotificationSound() {
            try {
                Uri notification = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
                if (notification != null) {
                    Ringtone r = RingtoneManager.getRingtone(getApplicationContext(), notification);
                    if (r != null) {
                        r.play();
                    }
                }
            } catch (Exception ignored) {}
        }

        @JavascriptInterface
        public boolean isBatteryOptimizationIgnored() {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                    PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
                    return pm != null && pm.isIgnoringBatteryOptimizations(getPackageName());
                }
            } catch (Exception ignored) {}
            return true;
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
    }
}
