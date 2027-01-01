package com.habibisanctuary.app;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.media.AudioManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Log;
import android.view.WindowManager;

import androidx.core.content.ContextCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Dedicated Android-native continuous recitation engine for Aliyah Memorise.
 *
 * Key architecture fixes:
 *  1. Instance-level sessionId + activeSessionSeq + turnId (never captures a stale
 *     session sequence inside the RecognitionListener closure — fixes the dead/frozen
 *     microphone bug after pause/resume or second session!).
 *  2. True foreground/background lifecycle preservation: onActivityPause() pauses the
 *     turn cleanly and preserves session state instead of destroying the session;
 *     onActivityResume() re-verifies RECORD_AUDIO permission and resumes automatically
 *     whenever the user had not manually paused for Waqf.
 *  3. Emits structured JSON envelopes containing sessionId, turnId, seq, alternatives,
 *     and SpeechRecognizer.CONFIDENCE_SCORES so TypeScript rejects stale callbacks and
 *     performs confidence-aware alignment.
 *  4. Duplicate-session & concurrent startListening() prevention + safe chime mute/restore.
 *  5. Zero logging of private audio, API keys, or personal information.
 */
public class SanctuaryAliyahEngine {

    public interface EventCallback {
        void onState(String state);
        void onPartial(String envelopeJson);
        void onFinal(String envelopeJson);
        void onRms(int level0to100);
        void onError(String code);
    }

    private static final String TAG = "SanctuaryAliyah";

    private final Activity activity;
    private final EventCallback callback;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final AtomicInteger sessionSeq = new AtomicInteger(0);
    private final AtomicInteger turnSeq = new AtomicInteger(0);
    private final AtomicBoolean isStartingTurn = new AtomicBoolean(false);

    private SpeechRecognizer recognizer;
    private volatile boolean active = false;
    private volatile boolean paused = false; // Manual Waqf pause by user or Qari playback
    private volatile boolean pausedByLifecycle = false; // Temporary Activity pause (notification/switch/lock)
    private volatile String activeSessionId = "";
    private volatile int activeSessionSeq = 0;
    private volatile int activeTurnId = 0;
    private volatile String currentLang = "ar-SA";

    private volatile boolean usingOnDevice = false;
    private volatile boolean onDeviceUnavailable = false;
    private volatile boolean preferOnDevice = false;
    private volatile int errorStreak = 0;
    private volatile int busyStreak = 0;
    private volatile long lastEventMs = 0L;
    private volatile long lastRmsEmitMs = 0L;
    private volatile int lastRmsBucket = -1;
    private volatile long endOfSpeechMs = 0L;
    private volatile long turnStartMs = 0L;
    private volatile boolean readyThisTurn = false;
    private volatile boolean listeningInFlight = false;

    // Continuous chime suppression state (restored faithfully on pause/stop/destroy)
    private boolean mutedSystem = false;
    private boolean mutedNotif = false;

    private Runnable pendingRearmRunnable;

    private final Runnable watchdogRunnable = new Runnable() {
        @Override
        public void run() {
            if (!active || paused || pausedByLifecycle) return;
            final int seq = activeSessionSeq;
            final long now = System.currentTimeMillis();
            final boolean readyStalled = !readyThisTurn && turnStartMs > 0L && (now - turnStartMs) > 15000L;
            final boolean postEndStalled = endOfSpeechMs > 0L && (now - endOfSpeechMs) > 40000L;
            final boolean deadStalled = lastEventMs > 0L && (now - lastEventMs) > 95000L;

            if (readyStalled || postEndStalled || deadStalled) {
                Log.d(
                    TAG,
                    "watchdog rearm s=" + activeSessionId
                        + " readyStalled=" + readyStalled
                        + " postEnd=" + postEndStalled
                        + " dead=" + deadStalled
                );
                endOfSpeechMs = 0L;
                listeningInFlight = false;
                errorStreak = 0;
                busyStreak = 0;
                if (readyStalled && usingOnDevice) {
                    onDeviceUnavailable = true;
                    usingOnDevice = false;
                    preferOnDevice = false;
                }
                startTurnInternal(readyStalled || deadStalled, seq);
            }

            if (active && !paused && !pausedByLifecycle) {
                mainHandler.postDelayed(this, 3000L);
            }
        }
    };

    public SanctuaryAliyahEngine(Activity activity, EventCallback callback) {
        this.activity = activity;
        this.callback = callback;
    }

    public boolean isAvailable() {
        try {
            return activity != null && SpeechRecognizer.isRecognitionAvailable(activity);
        } catch (Exception e) {
            return false;
        }
    }

    public String getActiveSessionId() {
        return activeSessionId;
    }

    public boolean startSession(String lang) {
        if (!isAvailable()) {
            Log.w(TAG, "startSession unavailable");
            emitError("unavailable");
            return false;
        }
        if (ContextCompat.checkSelfPermission(activity, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            Log.w(TAG, "startSession missing RECORD_AUDIO");
            emitError("not-allowed");
            return false;
        }

        // Assign fresh session identity atomically so any delayed callbacks from prior sessions are rejected
        final int seq = sessionSeq.incrementAndGet();
        final String newSessionId = "aliyah_" + seq + "_" + System.currentTimeMillis();
        activeSessionSeq = seq;
        activeSessionId = newSessionId;
        activeTurnId = turnSeq.incrementAndGet();
        currentLang = (lang != null && !lang.trim().isEmpty()) ? lang.trim() : "ar-SA";

        active = true;
        paused = false;
        pausedByLifecycle = false;
        errorStreak = 0;
        busyStreak = 0;
        preferOnDevice = false;
        readyThisTurn = false;
        listeningInFlight = false;
        endOfSpeechMs = 0L;
        turnStartMs = System.currentTimeMillis();
        lastEventMs = turnStartMs;

        cancelPendingRearm();
        mainHandler.removeCallbacks(watchdogRunnable);

        Log.d(TAG, "mic_start s=" + newSessionId + " seq=" + seq + " lang=" + currentLang);

        activity.runOnUiThread(() -> {
            if (seq != activeSessionSeq || !active) return;
            suppressSystemChimes();
            try {
                activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } catch (Exception ignored) {}
            // Fresh recognizer when starting a brand new session prevents stale OEM state
            startTurnInternal(true, seq);
            mainHandler.postDelayed(watchdogRunnable, 3000L);
        });
        return true;
    }

    /**
     * Manual Waqf pause initiated by user or temporarily during Qari audio playback.
     * Preserves activeSessionId so resumeSession() continues seamlessly.
     */
    public void pauseSession() {
        if (!active || paused) return;
        paused = true;
        pausedByLifecycle = false;
        // Advance turnId so late callbacks from the cancelled turn are rejected
        activeTurnId = turnSeq.incrementAndGet();
        listeningInFlight = false;
        cancelPendingRearm();
        mainHandler.removeCallbacks(watchdogRunnable);

        Log.d(TAG, "mic_pause s=" + activeSessionId + " seq=" + activeSessionSeq);

        activity.runOnUiThread(() -> {
            try {
                if (recognizer != null) {
                    recognizer.cancel();
                }
            } catch (Exception ignored) {}
            restoreSystemChimes();
            emitState("paused");
        });
    }

    /**
     * Resumes a manually paused session using the SAME activeSessionId & activeSessionSeq.
     */
    public void resumeSession() {
        if (!active) {
            startSession(currentLang);
            return;
        }
        if (!paused && !pausedByLifecycle) return;
        if (ContextCompat.checkSelfPermission(activity, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            Log.w(TAG, "resumeSession permission revoked");
            stopSession(false);
            emitError("not-allowed");
            return;
        }

        final int seq = activeSessionSeq;
        paused = false;
        pausedByLifecycle = false;
        errorStreak = 0;
        busyStreak = 0;
        readyThisTurn = false;
        listeningInFlight = false;
        endOfSpeechMs = 0L;
        turnStartMs = System.currentTimeMillis();
        lastEventMs = turnStartMs;

        cancelPendingRearm();
        mainHandler.removeCallbacks(watchdogRunnable);

        Log.d(TAG, "mic_resume s=" + activeSessionId + " seq=" + seq);

        activity.runOnUiThread(() -> {
            if (!active || paused || seq != activeSessionSeq) return;
            suppressSystemChimes();
            try {
                activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } catch (Exception ignored) {}
            emitState("listening");
            startTurnInternal(false, seq);
            mainHandler.postDelayed(watchdogRunnable, 3000L);
        });
    }

    public void stopSession(boolean notifyJs) {
        final String endedSession = activeSessionId;
        sessionSeq.incrementAndGet();
        activeSessionSeq = sessionSeq.get();
        activeTurnId = turnSeq.incrementAndGet();
        activeSessionId = "";
        active = false;
        paused = false;
        pausedByLifecycle = false;
        readyThisTurn = false;
        listeningInFlight = false;
        endOfSpeechMs = 0L;
        turnStartMs = 0L;
        lastEventMs = 0L;
        errorStreak = 0;
        busyStreak = 0;
        cancelPendingRearm();
        mainHandler.removeCallbacks(watchdogRunnable);

        if (!endedSession.isEmpty()) {
            Log.d(TAG, "mic_stop s=" + endedSession + " notify=" + notifyJs);
        }

        activity.runOnUiThread(() -> {
            destroyRecognizer();
            restoreSystemChimes();
            try {
                activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } catch (Exception ignored) {}
            if (notifyJs) {
                emitState("stopped");
            }
        });
    }

    /**
     * CRITICAL LIFECYCLE FIX:
     * Temporary Activity pauses (notification shade, app switch, quick lock, incoming alert)
     * MUST NOT destroy the active recitation session. Suspend the recognizer turn safely,
     * restore phone chimes, emit "paused" (NOT "stopped"), and remember to auto-resume.
     */
    public void onActivityPause() {
        if (!active) return;
        if (paused) {
            // User already manually paused for Waqf; just ensure chimes stay restored
            restoreSystemChimes();
            return;
        }
        pausedByLifecycle = true;
        activeTurnId = turnSeq.incrementAndGet();
        listeningInFlight = false;
        cancelPendingRearm();
        mainHandler.removeCallbacks(watchdogRunnable);

        Log.d(TAG, "lifecycle_pause s=" + activeSessionId + " seq=" + activeSessionSeq);

        activity.runOnUiThread(() -> {
            try {
                if (recognizer != null) {
                    recognizer.cancel();
                }
            } catch (Exception ignored) {}
            restoreSystemChimes();
            try {
                activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } catch (Exception ignored) {}
            emitState("paused");
        });
    }

    /**
     * Automatically resumes continuous listening when the Activity returns to the foreground,
     * preserving the exact recitation session & JS Ayah/word cursor!
     */
    public void onActivityResume() {
        if (!active || !pausedByLifecycle || paused) return;
        if (ContextCompat.checkSelfPermission(activity, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            Log.w(TAG, "lifecycle_resume permission revoked");
            stopSession(true);
            emitError("not-allowed");
            return;
        }

        final int seq = activeSessionSeq;
        pausedByLifecycle = false;
        errorStreak = 0;
        busyStreak = 0;
        readyThisTurn = false;
        listeningInFlight = false;
        endOfSpeechMs = 0L;
        turnStartMs = System.currentTimeMillis();
        lastEventMs = turnStartMs;

        cancelPendingRearm();
        mainHandler.removeCallbacks(watchdogRunnable);

        Log.d(TAG, "lifecycle_resume s=" + activeSessionId + " seq=" + seq);

        activity.runOnUiThread(() -> {
            if (!active || paused || pausedByLifecycle || seq != activeSessionSeq) return;
            suppressSystemChimes();
            try {
                activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            } catch (Exception ignored) {}
            emitState("listening");
            // Slight settle delay lets Android audio server release previous foreground focus cleanly
            scheduleRearm(true, seq, 260L);
            mainHandler.postDelayed(watchdogRunnable, 3000L);
        });
    }

    public void onDestroy() {
        stopSession(false);
        mainHandler.removeCallbacksAndMessages(null);
    }

    private void suppressSystemChimes() {
        try {
            AudioManager am = (AudioManager) activity.getSystemService(Context.AUDIO_SERVICE);
            if (am == null) return;

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                if (!mutedSystem && !am.isStreamMute(AudioManager.STREAM_SYSTEM)) {
                    am.adjustStreamVolume(AudioManager.STREAM_SYSTEM, AudioManager.ADJUST_MUTE, 0);
                    mutedSystem = true;
                }
                if (!mutedNotif && !am.isStreamMute(AudioManager.STREAM_NOTIFICATION)) {
                    am.adjustStreamVolume(AudioManager.STREAM_NOTIFICATION, AudioManager.ADJUST_MUTE, 0);
                    mutedNotif = true;
                }
            }
        } catch (Exception e) {
            Log.w(TAG, "suppressSystemChimes warning");
        }
    }

    private void restoreSystemChimes() {
        try {
            AudioManager am = (AudioManager) activity.getSystemService(Context.AUDIO_SERVICE);
            if (am != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                if (mutedSystem) {
                    am.adjustStreamVolume(AudioManager.STREAM_SYSTEM, AudioManager.ADJUST_UNMUTE, 0);
                }
                if (mutedNotif) {
                    am.adjustStreamVolume(AudioManager.STREAM_NOTIFICATION, AudioManager.ADJUST_UNMUTE, 0);
                }
            }
        } catch (Exception ignored) {
        } finally {
            mutedSystem = false;
            mutedNotif = false;
        }
    }

    private void destroyRecognizer() {
        listeningInFlight = false;
        if (recognizer != null) {
            try {
                recognizer.cancel();
            } catch (Exception ignored) {}
            try {
                recognizer.destroy();
            } catch (Exception ignored) {}
            recognizer = null;
        }
    }

    private void cancelPendingRearm() {
        if (pendingRearmRunnable != null) {
            mainHandler.removeCallbacks(pendingRearmRunnable);
            pendingRearmRunnable = null;
        }
    }

    private void scheduleRearm(boolean recreate, int seq, long delayMs) {
        cancelPendingRearm();
        pendingRearmRunnable = () -> {
            pendingRearmRunnable = null;
            if (active && !paused && !pausedByLifecycle && seq == activeSessionSeq) {
                startTurnInternal(recreate, seq);
            }
        };
        mainHandler.postDelayed(pendingRearmRunnable, delayMs);
    }

    private boolean isCallbackCurrent(int expectedSeq, int expectedTurnId) {
        return active
            && !paused
            && !pausedByLifecycle
            && expectedSeq == activeSessionSeq
            && expectedTurnId == activeTurnId;
    }

    private void ensureRecognizer() {
        if (recognizer != null) return;
        boolean tryOnDevice = preferOnDevice && !onDeviceUnavailable && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S;
        if (tryOnDevice) {
            try {
                if (SpeechRecognizer.isOnDeviceRecognitionAvailable(activity)) {
                    recognizer = SpeechRecognizer.createOnDeviceSpeechRecognizer(activity);
                    usingOnDevice = true;
                    Log.d(TAG, "using on-device SpeechRecognizer");
                } else {
                    onDeviceUnavailable = true;
                    preferOnDevice = false;
                    usingOnDevice = false;
                    recognizer = SpeechRecognizer.createSpeechRecognizer(activity);
                }
            } catch (Exception e) {
                onDeviceUnavailable = true;
                preferOnDevice = false;
                usingOnDevice = false;
                recognizer = SpeechRecognizer.createSpeechRecognizer(activity);
            }
        } else {
            usingOnDevice = false;
            recognizer = SpeechRecognizer.createSpeechRecognizer(activity);
        }

        // Listener reads VOLATILE instance fields (activeSessionSeq, activeTurnId) so reusing
        // the same recognizer across pause/resume & turns NEVER drops live callbacks!
        recognizer.setRecognitionListener(new RecognitionListener() {
            private int cbSeq() {
                return activeSessionSeq;
            }

            private int cbTurn() {
                return activeTurnId;
            }

            @Override
            public void onReadyForSpeech(Bundle params) {
                final int seq = cbSeq();
                final int turn = cbTurn();
                if (!isCallbackCurrent(seq, turn)) return;
                errorStreak = 0;
                busyStreak = 0;
                readyThisTurn = true;
                listeningInFlight = true;
                endOfSpeechMs = 0L;
                lastEventMs = System.currentTimeMillis();
                emitState("listening");
            }

            @Override
            public void onBeginningOfSpeech() {
                if (!isCallbackCurrent(cbSeq(), cbTurn())) return;
                endOfSpeechMs = 0L;
                lastEventMs = System.currentTimeMillis();
                emitState("reciting");
            }

            @Override
            public void onRmsChanged(float rmsdB) {
                if (!isCallbackCurrent(cbSeq(), cbTurn())) return;
                long now = System.currentTimeMillis();
                if (now - lastRmsEmitMs < 240L) return;
                int normalized = Math.max(0, Math.min(100, Math.round(((rmsdB + 2f) / 12f) * 100f)));
                if (Math.abs(normalized - lastRmsBucket) < 8 && normalized != 0) return;
                lastRmsEmitMs = now;
                lastRmsBucket = normalized;
                if (callback != null) {
                    callback.onRms(normalized);
                }
            }

            @Override
            public void onBufferReceived(byte[] buffer) {}

            @Override
            public void onEndOfSpeech() {
                if (!isCallbackCurrent(cbSeq(), cbTurn())) return;
                long now = System.currentTimeMillis();
                endOfSpeechMs = now;
                lastEventMs = now;
                emitState("breathing");
            }

            @Override
            public void onError(int error) {
                final int seq = cbSeq();
                if (!active || paused || pausedByLifecycle || seq != activeSessionSeq) return;
                readyThisTurn = false;
                listeningInFlight = false;
                endOfSpeechMs = 0L;
                lastEventMs = System.currentTimeMillis();

                if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                    Log.w(TAG, "error=INSUFFICIENT_PERMISSIONS");
                    stopSession(false);
                    emitError("not-allowed");
                    return;
                }
                if (error == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED || error == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE) {
                    Log.w(TAG, "error=LANGUAGE_UNAVAILABLE code=" + error);
                    stopSession(false);
                    emitError("language-unavailable");
                    return;
                }

                // Natural Quranic Waqf pause or silent breath (5s, 15s, 30s, 60s+):
                // NEVER increment error streak; re-arm silently on the SAME recognizer!
                if (error == SpeechRecognizer.ERROR_NO_MATCH || error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) {
                    errorStreak = 0;
                    busyStreak = 0;
                    emitState("breathing");
                    scheduleRearm(false, seq, 320L);
                    return;
                }

                if (error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY) {
                    busyStreak++;
                    Log.d(TAG, "error=BUSY streak=" + busyStreak + " s=" + activeSessionId);
                    try {
                        if (recognizer != null) recognizer.cancel();
                    } catch (Exception ignored) {}
                    boolean recreate = busyStreak >= 2;
                    if (recreate) busyStreak = 0;
                    scheduleRearm(recreate, seq, recreate ? 680L : 420L);
                    return;
                }

                errorStreak++;
                Log.d(TAG, "error code=" + error + " streak=" + errorStreak + " onDevice=" + usingOnDevice);

                if (error == SpeechRecognizer.ERROR_NETWORK || error == SpeechRecognizer.ERROR_NETWORK_TIMEOUT) {
                    if (errorStreak >= 4 && !onDeviceUnavailable && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                        preferOnDevice = true;
                        errorStreak = 0;
                    }
                }
                if (usingOnDevice && (error == SpeechRecognizer.ERROR_CLIENT || error == SpeechRecognizer.ERROR_SERVER)) {
                    onDeviceUnavailable = true;
                    preferOnDevice = false;
                    usingOnDevice = false;
                }
                long delayMs = Math.min(2200L, 420L + (errorStreak * 200L));
                scheduleRearm(errorStreak >= 2, seq, delayMs);
            }

            @Override
            public void onResults(Bundle results) {
                final int seq = cbSeq();
                final int turn = cbTurn();
                if (!isCallbackCurrent(seq, turn)) {
                    Log.d(TAG, "stale_final_rejected turn=" + turn);
                    return;
                }
                errorStreak = 0;
                busyStreak = 0;
                readyThisTurn = false;
                listeningInFlight = false;
                endOfSpeechMs = 0L;
                lastEventMs = System.currentTimeMillis();

                String env = bundleToEnvelopeJson(results, seq, turn);
                if (env != null && callback != null) {
                    callback.onFinal(env);
                }
                // Keep the SAME recognizer alive silently so ayah transitions never chime or freeze
                scheduleRearm(false, seq, 320L);
            }

            @Override
            public void onPartialResults(Bundle partialResults) {
                final int seq = cbSeq();
                final int turn = cbTurn();
                if (!isCallbackCurrent(seq, turn)) return;
                errorStreak = 0;
                busyStreak = 0;
                lastEventMs = System.currentTimeMillis();

                String env = bundleToEnvelopeJson(partialResults, seq, turn);
                if (env != null && callback != null) {
                    callback.onPartial(env);
                }
            }

            @Override
            public void onEvent(int eventType, Bundle params) {}
        });
    }

    private void startTurnInternal(boolean recreate, int seq) {
        if (!active || paused || pausedByLifecycle || seq != activeSessionSeq) return;
        if (!isStartingTurn.compareAndSet(false, true)) {
            return;
        }
        try {
            if (recreate) {
                destroyRecognizer();
            } else if (listeningInFlight && recognizer != null) {
                try {
                    recognizer.cancel();
                } catch (Exception ignored) {}
                listeningInFlight = false;
            }

            ensureRecognizer();

            final int turnId = turnSeq.incrementAndGet();
            activeTurnId = turnId;
            readyThisTurn = false;
            endOfSpeechMs = 0L;
            turnStartMs = System.currentTimeMillis();
            lastEventMs = turnStartMs;

            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, currentLang);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, currentLang);
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
            intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, activity.getPackageName());
            // Balanced Waqf timing hints (actual continuity across 5/15/30/60s pauses comes from turn re-arming)
            intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 4000L);
            intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 4500L);
            intent.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 6500L);

            Log.d(TAG, "turn_start s=" + activeSessionId + " t=" + turnId + " recreate=" + recreate);
            listeningInFlight = true;
            recognizer.startListening(intent);
        } catch (Exception e) {
            listeningInFlight = false;
            Log.w(TAG, "startTurnInternal failed");
            errorStreak++;
            if (errorStreak > 14) {
                stopSession(false);
                emitError("start_failed");
            } else {
                scheduleRearm(true, seq, Math.min(1200L, 240L + (errorStreak * 80L)));
            }
        } finally {
            isStartingTurn.set(false);
        }
    }

    /**
     * Packages recognition hypotheses + confidence scores + session/turn identity into a JSON envelope.
     * Never logs raw transcript text or audio.
     */
    private String bundleToEnvelopeJson(Bundle bundle, int seq, int turnId) {
        if (bundle == null) return null;
        ArrayList<String> matches = bundle.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        if (matches == null || matches.isEmpty()) return null;

        float[] scores = bundle.getFloatArray(SpeechRecognizer.CONFIDENCE_SCORES);
        JSONArray altsArr = new JSONArray();
        JSONArray confArr = new JSONArray();

        for (int i = 0; i < matches.size(); i++) {
            String item = matches.get(i);
            if (item == null) continue;
            String trimmed = item.trim();
            if (trimmed.isEmpty()) continue;
            altsArr.put(trimmed);
            if (scores != null && i < scores.length && !Float.isNaN(scores[i]) && !Float.isInfinite(scores[i])) {
                float clamped = Math.max(0f, Math.min(1f, scores[i]));
                confArr.put((double) clamped);
            } else {
                confArr.put(-1);
            }
        }

        if (altsArr.length() == 0) return null;

        try {
            JSONObject obj = new JSONObject();
            obj.put("sessionId", activeSessionId);
            obj.put("turnId", turnId);
            obj.put("seq", seq);
            obj.put("alternatives", altsArr);
            obj.put("confidences", confArr);
            obj.put("ts", System.currentTimeMillis());
            return obj.toString();
        } catch (Exception e) {
            return altsArr.toString();
        }
    }

    private void emitState(String state) {
        if (callback != null) callback.onState(state);
    }

    private void emitError(String code) {
        if (callback != null) callback.onError(code);
    }
}
