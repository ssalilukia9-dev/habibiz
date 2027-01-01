package com.habibisanctuary.app;

import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/**
 * Lightweight native Android push receiver using direct SSE streaming while
 * the app process is alive (even in the background outside the app) plus a
 * periodic JobScheduler catch-up poll when the process is killed/dozing.
 * Requires zero extra Gradle dependencies and no permanent foreground banner.
 */
public final class SanctuaryPushSyncManager {

    private static final String TAG = "SanctuaryPushSync";
    private static final String PREFS_NAME = "habibi_android_push_v1";
    private static final String KEY_BACKEND_URL = "backend_url";
    private static final String KEY_DEVICE_TOKEN = "device_token";
    private static final String KEY_LAST_SEQ = "last_seq";
    private static final int JOB_ID_PENDING_SYNC = 93101;
    private static final long PERIODIC_INTERVAL_MS = 15 * 60 * 1000L;

    private static volatile boolean streamRunning = false;
    private static volatile Thread streamThread = null;
    private static volatile HttpURLConnection activeConn = null;

    private SanctuaryPushSyncManager() {}

    public static synchronized void configureAndStart(
        Context context,
        String backendUrl,
        String deviceToken,
        long initialSeq
    ) {
        if (context == null || backendUrl == null || deviceToken == null) return;
        String cleanUrl = backendUrl.trim().replaceAll("/+$", "");
        String cleanToken = deviceToken.trim();
        if (cleanUrl.isEmpty() || cleanToken.isEmpty()) return;

        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        long prevSeq = prefs.getLong(KEY_LAST_SEQ, 0L);
        String prevToken = prefs.getString(KEY_DEVICE_TOKEN, "");
        long nextSeq = cleanToken.equals(prevToken) ? Math.max(prevSeq, initialSeq) : Math.max(0L, initialSeq);

        prefs.edit()
            .putString(KEY_BACKEND_URL, cleanUrl)
            .putString(KEY_DEVICE_TOKEN, cleanToken)
            .putLong(KEY_LAST_SEQ, nextSeq)
            .apply();

        schedulePeriodicJob(context.getApplicationContext());
        startStreamIfConfigured(context.getApplicationContext());
        startPersistentSyncService(context.getApplicationContext());
    }

    public static synchronized void clearAndStop(Context context) {
        stopStream();
        if (context == null) return;
        stopPersistentSyncService(context.getApplicationContext());
        try {
            context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .clear()
                .apply();
        } catch (Exception ignored) {}
        try {
            JobScheduler js = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (js != null) js.cancel(JOB_ID_PENDING_SYNC);
        } catch (Exception ignored) {}
        SanctuaryChatNotificationGrouper.clearAll(context);
    }

    public static void startPersistentSyncService(Context context) {
        if (context == null || !isConfigured(context)) return;
        try {
            Context appCtx = context.getApplicationContext();
            android.content.Intent intent = new android.content.Intent(appCtx, SanctuaryPushSyncService.class);
            intent.setAction(SanctuaryPushSyncService.ACTION_START);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                appCtx.startForegroundService(intent);
            } else {
                appCtx.startService(intent);
            }
        } catch (Exception e) {
            // Android 12+ may restrict background FGS starts from certain states; JobScheduler remains active
            Log.d(TAG, "startPersistentSyncService deferred: " + e.getMessage());
        }
    }

    public static void stopPersistentSyncService(Context context) {
        if (context == null) return;
        try {
            Context appCtx = context.getApplicationContext();
            android.content.Intent intent = new android.content.Intent(appCtx, SanctuaryPushSyncService.class);
            intent.setAction(SanctuaryPushSyncService.ACTION_STOP);
            appCtx.stopService(intent);
        } catch (Exception ignored) {}
    }

    public static boolean isConfigured(Context context) {
        if (context == null) return false;
        if (!SanctuaryOfflinePack.isUserSignedIn(context)) return false;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String url = prefs.getString(KEY_BACKEND_URL, "");
        String token = prefs.getString(KEY_DEVICE_TOKEN, "");
        return url != null && !url.isEmpty() && token != null && !token.isEmpty();
    }

    public static void schedulePeriodicJob(Context context) {
        if (context == null || !isConfigured(context)) return;
        try {
            JobScheduler js = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (js == null) return;
            ComponentName component = new ComponentName(context, SanctuaryPushJobService.class);
            JobInfo.Builder builder = new JobInfo.Builder(JOB_ID_PENDING_SYNC, component)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                builder.setPeriodic(PERIODIC_INTERVAL_MS, 5 * 60 * 1000L);
            } else {
                builder.setPeriodic(PERIODIC_INTERVAL_MS);
            }
            js.schedule(builder.build());
        } catch (Exception e) {
            Log.w(TAG, "schedulePeriodicJob failed", e);
        }
    }

    public static synchronized void startStreamIfConfigured(final Context appCtx) {
        if (appCtx == null || !isConfigured(appCtx)) return;
        if (streamRunning && streamThread != null && streamThread.isAlive()) return;
        streamRunning = true;
        streamThread = new Thread(() -> runSseLoop(appCtx), "HabibiPushStream");
        streamThread.setDaemon(true);
        streamThread.start();
    }

    public static synchronized void stopStream() {
        streamRunning = false;
        HttpURLConnection conn = activeConn;
        activeConn = null;
        if (conn != null) {
            try { conn.disconnect(); } catch (Exception ignored) {}
        }
        Thread t = streamThread;
        streamThread = null;
        if (t != null) {
            try { t.interrupt(); } catch (Exception ignored) {}
        }
    }

    public static void fetchPendingOnce(Context context) {
        if (context == null || !isConfigured(context)) return;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String baseUrl = prefs.getString(KEY_BACKEND_URL, "");
        String token = prefs.getString(KEY_DEVICE_TOKEN, "");
        long since = prefs.getLong(KEY_LAST_SEQ, 0L);
        if (baseUrl == null || baseUrl.isEmpty() || token == null || token.isEmpty()) return;

        HttpURLConnection conn = null;
        try {
            URL url = new URL(baseUrl + "/api/push/android-pending?since=" + since);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(10000);
            conn.setReadTimeout(12000);
            conn.setRequestProperty("Authorization", "Bearer " + token);
            conn.setRequestProperty("Accept", "application/json");
            int code = conn.getResponseCode();
            if (code == 401) {
                Log.w(TAG, "Push token rejected (401); waiting for app re-registration");
                return;
            }
            if (code < 200 || code >= 300) return;

            StringBuilder sb = new StringBuilder();
            try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                String line;
                while ((line = br.readLine()) != null) {
                    sb.append(line);
                }
            }
            JSONObject obj = new JSONObject(sb.toString());
            JSONArray items = obj.optJSONArray("items");
            long maxSeq = since;
            if (items != null) {
                for (int i = 0; i < items.length(); i++) {
                    JSONObject item = items.optJSONObject(i);
                    if (item == null) continue;
                    long seq = item.optLong("seq", 0L);
                    if (seq > maxSeq) maxSeq = seq;
                    deliverPushItem(context, item);
                }
            }
            long latestSeq = obj.optLong("latestSeq", maxSeq);
            if (latestSeq > maxSeq && (items == null || items.length() < 25)) {
                maxSeq = latestSeq;
            }
            if (maxSeq > since) {
                prefs.edit().putLong(KEY_LAST_SEQ, maxSeq).apply();
            }
        } catch (Exception e) {
            Log.d(TAG, "fetchPendingOnce skipped: " + e.getMessage());
        } finally {
            if (conn != null) {
                try { conn.disconnect(); } catch (Exception ignored) {}
            }
        }
    }

    private static void runSseLoop(Context appCtx) {
        long backoffMs = 2000L;
        while (streamRunning && isConfigured(appCtx)) {
            SharedPreferences prefs = appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String baseUrl = prefs.getString(KEY_BACKEND_URL, "");
            String token = prefs.getString(KEY_DEVICE_TOKEN, "");
            long since = prefs.getLong(KEY_LAST_SEQ, 0L);
            if (baseUrl == null || baseUrl.isEmpty() || token == null || token.isEmpty()) break;

            HttpURLConnection conn = null;
            try {
                URL url = new URL(baseUrl + "/api/push/android-stream?since=" + since);
                conn = (HttpURLConnection) url.openConnection();
                activeConn = conn;
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(12000);
                conn.setReadTimeout(65000);
                conn.setRequestProperty("Authorization", "Bearer " + token);
                conn.setRequestProperty("Accept", "text/event-stream");
                conn.setRequestProperty("Cache-Control", "no-cache");

                int code = conn.getResponseCode();
                if (code == 401) {
                    Log.w(TAG, "SSE token unauthorized (401); pausing stream");
                    break;
                }
                if (code < 200 || code >= 300) {
                    Thread.sleep(backoffMs);
                    backoffMs = Math.min(30000L, backoffMs * 2L);
                    continue;
                }

                backoffMs = 2000L;
                try (BufferedReader br = new BufferedReader(new InputStreamReader(conn.getInputStream(), StandardCharsets.UTF_8))) {
                    String line;
                    String currentEvent = "";
                    StringBuilder dataBuf = new StringBuilder();
                    while (streamRunning && (line = br.readLine()) != null) {
                        if (line.startsWith(":")) continue; // keepalive comment
                        if (line.isEmpty()) {
                            if (dataBuf.length() > 0 && "push".equals(currentEvent)) {
                                try {
                                    JSONObject item = new JSONObject(dataBuf.toString());
                                    long seq = item.optLong("seq", 0L);
                                    deliverPushItem(appCtx, item);
                                    long prev = prefs.getLong(KEY_LAST_SEQ, 0L);
                                    if (seq > prev) {
                                        prefs.edit().putLong(KEY_LAST_SEQ, seq).apply();
                                    }
                                } catch (Exception ignored) {}
                            } else if (dataBuf.length() > 0 && "connected".equals(currentEvent)) {
                                try {
                                    JSONObject banner = new JSONObject(dataBuf.toString());
                                    long latest = banner.optLong("latestSeq", 0L);
                                    long prev = prefs.getLong(KEY_LAST_SEQ, 0L);
                                    if (banner.optInt("backlogCount", 0) == 0 && latest > prev) {
                                        prefs.edit().putLong(KEY_LAST_SEQ, latest).apply();
                                    }
                                } catch (Exception ignored) {}
                            }
                            currentEvent = "";
                            dataBuf.setLength(0);
                            continue;
                        }
                        if (line.startsWith("event:")) {
                            currentEvent = line.substring(6).trim();
                        } else if (line.startsWith("data:")) {
                            if (dataBuf.length() > 0) dataBuf.append('\n');
                            dataBuf.append(line.substring(5).trim());
                        }
                    }
                }
            } catch (Exception e) {
                if (!streamRunning) break;
                try {
                    Thread.sleep(backoffMs);
                } catch (InterruptedException ie) {
                    break;
                }
                backoffMs = Math.min(30000L, backoffMs * 2L);
            } finally {
                if (activeConn == conn) activeConn = null;
                if (conn != null) {
                    try { conn.disconnect(); } catch (Exception ignored) {}
                }
            }
        }
        streamRunning = false;
    }

    private static void deliverPushItem(Context context, JSONObject item) {
        if (context == null || item == null) return;
        if (!SanctuaryOfflinePack.isUserSignedIn(context)) return;
        SanctuaryNotificationCenter.routePushEvent(context, item);
    }
}
