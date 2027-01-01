package com.habibisanctuary.app;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Single authoritative Android-native Notification Center for Habibi Sanctuary.
 * Owns the 5 core notification domains inside the app, outside the app, and when closed:
 *  - adhan    (habibi_adhan)    — Exact Prayer Adhan alarms (offline R.raw.adhan_sanctuary + 10s preview + Stop/Swipe/Turn Off)
 *  - tahajjud (habibi_tahajjud) — Exact Tahajjud alarms (offline last-third calculation + Snooze 10m + Stop)
 *  - chat     (habibi_messages) — Direct messages (grouped InboxStyle + deep-link)
 *  - noortalk (habibi_noortalk) — NoorTalk community posts, stories, comments, likes, follows
 *  - market   (habibi_seller)   — Habibi Shop orders, payments, deliveries, cancellations, reviews, stock alerts
 *
 * Persists a unified inbox (max 150 entries), deduplicates repeated deliveries via eventKey,
 * and schedules self-renewing offline alarms that survive reboots and closed-app kills.
 */
public final class SanctuaryNotificationCenter {

    private static final String TAG = "SanctuaryNotifCenter";

    public static final String CAT_ADHAN = "adhan";
    public static final String CAT_TAHAJJUD = "tahajjud";
    public static final String CAT_CHAT = "chat";
    public static final String CAT_NOORTALK = "noortalk";
    public static final String CAT_MARKET = "market";
    public static final String CAT_GENERAL = "general";

    public static final String[] CORE_CATEGORIES = new String[]{
        CAT_ADHAN,
        CAT_TAHAJJUD,
        CAT_CHAT,
        CAT_NOORTALK,
        CAT_MARKET
    };

    private static final String PREFS_NAME = "habibi_notif_center_v1";
    private static final String KEY_INBOX_JSON = "inbox_json";
    private static final String KEY_SEEN_KEYS = "seen_event_keys_json";
    private static final String KEY_TAHAJJUD_TIMINGS = "tahajjud_timings_json";
    private static final String KEY_TAHAJJUD_OFFSET = "tahajjud_offset_min";
    private static final String KEY_TAHAJJUD_OFFSET_MODE = "tahajjud_offset_mode";
    private static final String KEY_TAHAJJUD_CUSTOM_TIME = "tahajjud_custom_time";
    private static final String KEY_TAHAJJUD_ADHAN_URL = "tahajjud_adhan_url";

    private static final int MAX_INBOX_ITEMS = 150;
    private static final int MAX_SEEN_KEYS = 250;
    private static final int DAYS_AHEAD = 14;
    private static final Object LOCK = new Object();

    private SanctuaryNotificationCenter() {}

    public static void init(Context context) {
        if (context == null) return;
        Context appCtx = context.getApplicationContext();
        try {
            SanctuaryLegacyCleanup.runOnceIfNeeded(appCtx);
            SanctuaryNotificationChannels.ensureAll(appCtx);
            if (SanctuaryOfflinePack.isUserSignedIn(appCtx)) {
                rescheduleCoreAlarms(appCtx);
            }
        } catch (Exception e) {
            Log.w(TAG, "init warning", e);
        }
    }

    public static void rescheduleCoreAlarms(Context context) {
        if (context == null) return;
        Context appCtx = context.getApplicationContext();
        if (!SanctuaryOfflinePack.isUserSignedIn(appCtx)) return;
        try {
            SanctuaryOfflinePack.schedulePrayerAlarmsFromSaved(appCtx);
            scheduleTahajjudFromSaved(appCtx);
            scheduleKidsDailyAlarms(appCtx);
        } catch (Exception e) {
            Log.w(TAG, "rescheduleCoreAlarms warning", e);
        }
    }

    public static String normalizeCategory(String raw) {
        if (raw == null || raw.trim().isEmpty()) return CAT_GENERAL;
        String lower = raw.trim().toLowerCase(Locale.US);
        if (CAT_TAHAJJUD.equals(lower) || lower.contains("tahajjud") || lower.contains("qiyam")) {
            return CAT_TAHAJJUD;
        }
        if (CAT_ADHAN.equals(lower) || lower.contains("adhan") || lower.contains("athan")) {
            return CAT_ADHAN;
        }
        if (CAT_CHAT.equals(lower) || lower.contains("chat") || lower.contains("message") || lower.contains("dm") || lower.contains("inbox")) {
            return CAT_CHAT;
        }
        if (CAT_MARKET.equals(lower)
            || lower.contains("market")
            || lower.contains("seller")
            || lower.contains("order")
            || lower.contains("stock")
            || lower.contains("payout")
            || lower.contains("suq")) {
            return CAT_MARKET;
        }
        if (CAT_NOORTALK.equals(lower)
            || lower.contains("noortalk")
            || lower.contains("community")
            || lower.contains("post")
            || lower.contains("story")
            || lower.contains("comment")
            || lower.contains("reply")
            || lower.contains("follow")
            || lower.contains("like")
            || lower.contains("feed")) {
            return CAT_NOORTALK;
        }
        return CAT_GENERAL;
    }

    public static String resolveCategory(String rawChannelOrType, String actionUrl) {
        String byType = normalizeCategory(rawChannelOrType);
        if (!CAT_GENERAL.equals(byType)) return byType;
        if (actionUrl != null && !actionUrl.trim().isEmpty()) {
            String url = actionUrl.trim().toLowerCase(Locale.US);
            if (url.contains("tahajjud=")) return CAT_TAHAJJUD;
            if (url.contains("athan=") || url.contains("/adhan")) return CAT_ADHAN;
            if (url.contains("/chat") || url.contains("room=")) return CAT_CHAT;
            if (url.contains("/seller-hub") || url.contains("/market") || url.contains("tab=orders")) return CAT_MARKET;
            if (url.contains("/feed") || url.contains("/community") || url.contains("post=")) return CAT_NOORTALK;
        }
        return CAT_GENERAL;
    }

    public static String resolveChannelForCategory(String category) {
        String cat = normalizeCategory(category);
        switch (cat) {
            case CAT_ADHAN:
                return SanctuaryNotificationChannels.ADHAN;
            case CAT_TAHAJJUD:
                return SanctuaryNotificationChannels.TAHAJJUD;
            case CAT_CHAT:
                return SanctuaryNotificationChannels.MESSAGES;
            case CAT_NOORTALK:
                return SanctuaryNotificationChannels.NOORTALK;
            case CAT_MARKET:
                return SanctuaryNotificationChannels.SELLER_HUB;
            default:
                return SanctuaryNotificationChannels.ANNOUNCEMENTS;
        }
    }

    public static boolean isCategoryEnabled(Context context, String category) {
        if (context == null) return false;
        String cat = normalizeCategory(category);
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        if (CAT_ADHAN.equals(cat)) {
            boolean centerEnabled = prefs.getBoolean("cat_" + CAT_ADHAN, true);
            boolean legacyEnabled = SanctuaryOfflinePack.isCategoryEnabled(context, "prayers");
            return centerEnabled && legacyEnabled;
        }
        if (CAT_TAHAJJUD.equals(cat)) {
            boolean centerEnabled = prefs.getBoolean("cat_" + CAT_TAHAJJUD, true);
            boolean legacyEnabled = SanctuaryOfflinePack.isCategoryEnabled(context, "tahajjud");
            return centerEnabled && legacyEnabled;
        }
        return prefs.getBoolean("cat_" + cat, true);
    }

    public static void setCategoryEnabled(Context context, String category, boolean enabled) {
        if (context == null) return;
        String cat = normalizeCategory(category);
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putBoolean("cat_" + cat, enabled).apply();

        if (CAT_ADHAN.equals(cat)) {
            SanctuaryOfflinePack.setCategoryEnabled(context, "prayers", enabled);
            if (!enabled) {
                SanctuaryAlarmScheduler.cancelByPrefix(context, "prayer-");
                SanctuaryAdhanService.forceStopNow(context);
            } else if (SanctuaryOfflinePack.isUserSignedIn(context)) {
                SanctuaryOfflinePack.schedulePrayerAlarmsFromSaved(context);
            }
        } else if (CAT_TAHAJJUD.equals(cat)) {
            SanctuaryOfflinePack.setCategoryEnabled(context, "tahajjud", enabled);
            if (!enabled) {
                SanctuaryAlarmScheduler.cancelByPrefix(context, "tahajjud-");
            } else if (SanctuaryOfflinePack.isUserSignedIn(context)) {
                scheduleTahajjudFromSaved(context);
            }
        }
    }

    public static String getPreferencesJson(Context context) {
        JSONObject out = new JSONObject();
        try {
            for (String cat : CORE_CATEGORIES) {
                out.put(cat, isCategoryEnabled(context, cat));
            }
        } catch (Exception ignored) {}
        return out.toString();
    }

    private static boolean hasSeenEvent(Context context, String eventKey) {
        if (context == null || eventKey == null || eventKey.trim().isEmpty()) return false;
        String clean = eventKey.trim();
        synchronized (LOCK) {
            try {
                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                JSONArray arr = new JSONArray(prefs.getString(KEY_SEEN_KEYS, "[]"));
                for (int i = 0; i < arr.length(); i++) {
                    if (clean.equals(arr.optString(i))) return true;
                }
            } catch (Exception ignored) {}
        }
        return false;
    }

    private static void markEventSeen(Context context, String eventKey) {
        if (context == null || eventKey == null || eventKey.trim().isEmpty()) return;
        String clean = eventKey.trim();
        synchronized (LOCK) {
            try {
                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                JSONArray arr = new JSONArray(prefs.getString(KEY_SEEN_KEYS, "[]"));
                for (int i = 0; i < arr.length(); i++) {
                    if (clean.equals(arr.optString(i))) return;
                }
                JSONArray next = new JSONArray();
                next.put(clean);
                int limit = Math.min(arr.length(), MAX_SEEN_KEYS - 1);
                for (int i = 0; i < limit; i++) {
                    next.put(arr.optString(i));
                }
                prefs.edit().putString(KEY_SEEN_KEYS, next.toString()).apply();
            } catch (Exception ignored) {}
        }
    }

    public static void recordInboxItem(
        Context context,
        String id,
        String category,
        String title,
        String body,
        String actionUrl,
        long createdAtMs,
        boolean read,
        String eventKey
    ) {
        if (context == null) return;
        String safeTitle = (title != null && !title.trim().isEmpty()) ? title.trim() : "Habibi Sanctuary";
        String safeBody = (body != null && !body.trim().isEmpty()) ? body.trim() : "";
        String safeUrl = (actionUrl != null && !actionUrl.trim().isEmpty()) ? actionUrl.trim() : "/#/notifications";
        String safeCat = resolveCategory(category, safeUrl);
        long safeTs = createdAtMs > 0 ? createdAtMs : System.currentTimeMillis();
        String safeId = (id != null && !id.trim().isEmpty())
            ? id.trim()
            : ("nc_" + safeCat + "_" + safeTs + "_" + Math.abs(safeTitle.hashCode() % 10000));

        synchronized (LOCK) {
            try {
                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                JSONArray existing = new JSONArray(prefs.getString(KEY_INBOX_JSON, "[]"));

                // Deduplicate by id or eventKey
                for (int i = 0; i < existing.length(); i++) {
                    JSONObject item = existing.optJSONObject(i);
                    if (item == null) continue;
                    if (safeId.equals(item.optString("id"))) return;
                    if (eventKey != null && !eventKey.trim().isEmpty()
                        && eventKey.trim().equals(item.optString("eventKey"))) {
                        return;
                    }
                }

                JSONObject record = new JSONObject();
                record.put("id", safeId);
                record.put("category", safeCat);
                record.put("channelId", resolveChannelForCategory(safeCat));
                record.put("title", safeTitle);
                record.put("body", safeBody);
                record.put("actionUrl", safeUrl);
                record.put("createdAtMs", safeTs);
                record.put("read", read);
                record.put("eventKey", eventKey != null ? eventKey.trim() : "");

                JSONArray next = new JSONArray();
                next.put(record);
                int limit = Math.min(existing.length(), MAX_INBOX_ITEMS - 1);
                for (int i = 0; i < limit; i++) {
                    next.put(existing.optJSONObject(i));
                }
                prefs.edit().putString(KEY_INBOX_JSON, next.toString()).apply();
            } catch (Exception e) {
                Log.w(TAG, "recordInboxItem failed", e);
            }
        }
    }

    public static void recordAlarmFired(
        Context context,
        String alarmKey,
        String rawChannelId,
        String title,
        String body,
        String actionUrl
    ) {
        if (context == null) return;
        String cat = resolveCategory(
            (alarmKey != null && alarmKey.startsWith("tahajjud-")) ? CAT_TAHAJJUD : rawChannelId,
            actionUrl
        );
        String eventKey = (alarmKey != null && !alarmKey.isEmpty())
            ? ("alarm:" + alarmKey + ":" + (System.currentTimeMillis() / 60000L))
            : "";
        recordInboxItem(context, "", cat, title, body, actionUrl, System.currentTimeMillis(), false, eventKey);
    }

    /**
     * Unified entry point for all server push items (SSE & periodic JobScheduler).
     */
    public static boolean routePushEvent(Context context, JSONObject item) {
        if (context == null || item == null) return false;
        if (!SanctuaryOfflinePack.isUserSignedIn(context)) return false;

        try {
            JSONObject payload = new JSONObject();
            long seq = item.optLong("seq", 0L);
            String title = item.optString("title", "Habibi Sanctuary");
            String body = item.optString("body", "New update from Habibi Sanctuary");
            String type = item.optString("type", "noortalk");
            String rawChannel = item.optString("channelId", "");
            String actionUrl = item.optString("actionUrl", "/#/notifications");
            String senderId = item.optString("excludeUserId", "");
            String explicitEventKey = item.optString("eventKey", "");
            String eventKey = !explicitEventKey.isEmpty()
                ? explicitEventKey
                : (seq > 0 ? "push_seq_" + seq : ("push:" + type + ":" + title + ":" + body));

            payload.put("id", seq > 0 ? "push_" + seq : "");
            payload.put("title", title);
            payload.put("body", body);
            payload.put("category", resolveCategory(!rawChannel.isEmpty() ? rawChannel : type, actionUrl));
            payload.put("channelId", !rawChannel.isEmpty() ? rawChannel : type);
            payload.put("actionUrl", actionUrl);
            payload.put("senderId", senderId);
            payload.put("eventKey", eventKey);
            payload.put("createdAtMs", item.optLong("createdAtMs", System.currentTimeMillis()));
            payload.put("showTray", true);
            return postEvent(context, payload);
        } catch (Exception e) {
            Log.w(TAG, "routePushEvent failed", e);
            return false;
        }
    }

    /**
     * Unified entry point for posting any notification through the Android Notification Center.
     * Handles deduplication, inbox persistence, category toggles, grouped chat alerts,
     * and full Adhan/Tahajjud alarm dispatch.
     */
    public static boolean postEvent(Context context, JSONObject payload) {
        if (context == null || payload == null) return false;
        Context appCtx = context.getApplicationContext();

        try {
            String title = payload.optString("title", "Habibi Sanctuary");
            String body = payload.optString("body", "Assalamu Alaikum — tap to open.");
            String actionUrl = payload.optString("actionUrl", "/#/notifications");
            String rawCat = payload.optString("category", payload.optString("channelId", ""));
            String category = resolveCategory(rawCat, actionUrl);
            String channelId = resolveChannelForCategory(category);
            String eventKey = payload.optString("eventKey", "").trim();
            String id = payload.optString("id", "").trim();
            String senderId = payload.optString("senderId", "").trim();
            boolean showTray = payload.optBoolean("showTray", true);
            boolean recordInbox = payload.optBoolean("recordInbox", true);
            boolean isTest = payload.optBoolean("isTest", false);
            long createdAtMs = payload.optLong("createdAtMs", System.currentTimeMillis());

            if (!isTest && !eventKey.isEmpty() && hasSeenEvent(appCtx, eventKey)) {
                return false;
            }
            if (!eventKey.isEmpty()) {
                markEventSeen(appCtx, eventKey);
            }

            if (recordInbox) {
                recordInboxItem(appCtx, id, category, title, body, actionUrl, createdAtMs, false, eventKey);
            }

            if (!showTray) return true;
            if (!isTest && !isCategoryEnabled(appCtx, category)) {
                Log.d(TAG, "Category muted in Notification Center: " + category);
                return false;
            }

            SanctuaryNotificationChannels.ensure(appCtx, channelId);

            if (CAT_CHAT.equals(category)) {
                return SanctuaryChatNotificationGrouper.postOrUpdate(appCtx, title, body, actionUrl, senderId);
            }

            if (CAT_ADHAN.equals(category) && payload.optBoolean("triggerAlarmService", false)) {
                Intent svc = new Intent(appCtx, SanctuaryAdhanService.class);
                svc.setAction(SanctuaryAdhanService.ACTION_PLAY_ADHAN);
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_TITLE, title);
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_BODY, body);
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_CHANNEL_ID, SanctuaryNotificationChannels.ADHAN);
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_ACTION_URL, actionUrl);
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_PRAYER_NAME, payload.optString("prayerName", "Prayer"));
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_PRAYER_TIME, payload.optString("prayerTime", ""));
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_IS_EXACT_ADHAN, true);
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_ADHAN_URL, payload.optString("adhanUrl", ""));
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    appCtx.startForegroundService(svc);
                } else {
                    appCtx.startService(svc);
                }
                return true;
            }

            if (CAT_TAHAJJUD.equals(category) && payload.optBoolean("triggerAlarmService", false)) {
                Intent svc = new Intent(appCtx, SanctuaryAdhanService.class);
                svc.setAction(SanctuaryAdhanService.ACTION_PLAY_ADHAN);
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_TITLE, title);
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_BODY, body);
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_CHANNEL_ID, SanctuaryNotificationChannels.TAHAJJUD);
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_ACTION_URL, actionUrl);
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_PRAYER_NAME, "Tahajjud");
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_PRAYER_TIME, payload.optString("prayerTime", ""));
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_IS_EXACT_ADHAN, false);
                svc.putExtra(SanctuaryNotificationReceiver.EXTRA_ADHAN_URL, payload.optString("adhanUrl", ""));
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    appCtx.startForegroundService(svc);
                } else {
                    appCtx.startService(svc);
                }
                return true;
            }

            int notifId = 30000 + (int) (Math.abs((eventKey.isEmpty() ? title + createdAtMs : eventKey).hashCode()) % 650000);
            return SanctuaryNotificationReceiver.showDirect(
                appCtx,
                title,
                body,
                channelId,
                actionUrl,
                notifId,
                false
            );
        } catch (Exception e) {
            Log.e(TAG, "postEvent failed", e);
            return false;
        }
    }

    public static String getInboxJson(Context context) {
        if (context == null) return "[]";
        synchronized (LOCK) {
            try {
                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                return prefs.getString(KEY_INBOX_JSON, "[]");
            } catch (Exception ignored) {
                return "[]";
            }
        }
    }

    public static int getUnreadCount(Context context) {
        if (context == null) return 0;
        int count = 0;
        synchronized (LOCK) {
            try {
                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                JSONArray arr = new JSONArray(prefs.getString(KEY_INBOX_JSON, "[]"));
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.optJSONObject(i);
                    if (obj != null && !obj.optBoolean("read", false)) {
                        count++;
                    }
                }
            } catch (Exception ignored) {}
        }
        return count;
    }

    public static boolean markRead(Context context, String id) {
        if (context == null || id == null || id.trim().isEmpty()) return false;
        String clean = id.trim();
        synchronized (LOCK) {
            try {
                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                JSONArray arr = new JSONArray(prefs.getString(KEY_INBOX_JSON, "[]"));
                boolean changed = false;
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.optJSONObject(i);
                    if (obj != null && clean.equals(obj.optString("id")) && !obj.optBoolean("read", false)) {
                        obj.put("read", true);
                        changed = true;
                    }
                }
                if (changed) {
                    prefs.edit().putString(KEY_INBOX_JSON, arr.toString()).apply();
                }
                return changed;
            } catch (Exception ignored) {
                return false;
            }
        }
    }

    public static boolean markAllRead(Context context) {
        if (context == null) return false;
        synchronized (LOCK) {
            try {
                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                JSONArray arr = new JSONArray(prefs.getString(KEY_INBOX_JSON, "[]"));
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.optJSONObject(i);
                    if (obj != null) obj.put("read", true);
                }
                prefs.edit().putString(KEY_INBOX_JSON, arr.toString()).apply();
                return true;
            } catch (Exception ignored) {
                return false;
            }
        }
    }

    public static boolean deleteItem(Context context, String id) {
        if (context == null || id == null || id.trim().isEmpty()) return false;
        String clean = id.trim();
        synchronized (LOCK) {
            try {
                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                JSONArray arr = new JSONArray(prefs.getString(KEY_INBOX_JSON, "[]"));
                JSONArray next = new JSONArray();
                boolean removed = false;
                for (int i = 0; i < arr.length(); i++) {
                    JSONObject obj = arr.optJSONObject(i);
                    if (obj == null) continue;
                    if (clean.equals(obj.optString("id"))) {
                        removed = true;
                        continue;
                    }
                    next.put(obj);
                }
                if (removed) {
                    prefs.edit().putString(KEY_INBOX_JSON, next.toString()).apply();
                }
                return removed;
            } catch (Exception ignored) {
                return false;
            }
        }
    }

    public static void clearAll(Context context) {
        if (context == null) return;
        synchronized (LOCK) {
            try {
                SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
                prefs.edit().putString(KEY_INBOX_JSON, "[]").apply();
            } catch (Exception ignored) {}
        }
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancelAll();
        } catch (Exception ignored) {}
        SanctuaryChatNotificationGrouper.clearAll(context);
    }

    /**
     * Persists Tahajjud prayer timings (Fajr & Maghrib) + offset natively and arms 14 days
     * of exact AlarmClock wake-ups that survive reboots, app closure, and offline periods.
     */
    public static int saveAndScheduleTahajjud(
        Context context,
        String timingsJson,
        int offsetMinutes,
        String adhanUrl
    ) {
        if (context == null) return 0;
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            SharedPreferences.Editor editor = prefs.edit();
            if (timingsJson != null && !timingsJson.trim().isEmpty()) {
                editor.putString(KEY_TAHAJJUD_TIMINGS, timingsJson.trim());
                try {
                    JSONObject parsedMeta = new JSONObject(timingsJson.trim());
                    if (parsedMeta.has("_tahajjudOffsetMode")) {
                        editor.putString(KEY_TAHAJJUD_OFFSET_MODE, parsedMeta.optString("_tahajjudOffsetMode", "last_third").trim());
                    }
                    if (parsedMeta.has("_tahajjudCustomTime")) {
                        editor.putString(KEY_TAHAJJUD_CUSTOM_TIME, parsedMeta.optString("_tahajjudCustomTime", "").trim());
                    }
                } catch (Exception ignored) {}
            }
            editor.putInt(KEY_TAHAJJUD_OFFSET, Math.max(-180, Math.min(180, offsetMinutes)));
            if (adhanUrl != null) {
                editor.putString(KEY_TAHAJJUD_ADHAN_URL, adhanUrl.trim());
            }
            editor.commit();
            return scheduleTahajjudFromSaved(context);
        } catch (Exception e) {
            Log.w(TAG, "saveAndScheduleTahajjud failed", e);
            return 0;
        }
    }

    public static int scheduleTahajjudFromSaved(Context context) {
        if (context == null) return 0;
        if (!SanctuaryOfflinePack.isUserSignedIn(context) || !isCategoryEnabled(context, CAT_TAHAJJUD)) {
            SanctuaryAlarmScheduler.cancelByPrefix(context, "tahajjud-exact-");
            return 0;
        }
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String timingsStr = prefs.getString(KEY_TAHAJJUD_TIMINGS, "");
            if (timingsStr == null || timingsStr.trim().isEmpty()) {
                // Fall back to saved prayer timings stored by SanctuaryOfflinePack
                SharedPreferences legacy = context.getSharedPreferences("habibi_notif_prefs_v2", Context.MODE_PRIVATE);
                timingsStr = legacy.getString("saved_prayer_timings_json", "");
            }

            int offsetMin = prefs.getInt(KEY_TAHAJJUD_OFFSET, 0);
            String offsetMode = prefs.getString(KEY_TAHAJJUD_OFFSET_MODE, "last_third");
            String customTime = prefs.getString(KEY_TAHAJJUD_CUSTOM_TIME, "");
            String adhanUrl = prefs.getString(KEY_TAHAJJUD_ADHAN_URL, "");

            int tHour = -1;
            int tMin = -1;
            String alarmBody = "The blessed last third of the night has begun. Rise for Qiyam Al-Layl and sincere Du'a.";

            if ("custom_time".equals(offsetMode)) {
                int[] customHm = parseHourMinute(customTime);
                if (customHm != null) {
                    tHour = customHm[0];
                    tMin = customHm[1];
                    alarmBody = "Your personal Tahajjud alarm is ringing. Rise for Qiyam Al-Layl and sincere Du'a.";
                }
            }

            if (tHour < 0) {
                if (timingsStr == null || timingsStr.trim().isEmpty()) return 0;
                JSONObject timings = new JSONObject(timingsStr);
                String fajrRaw = timings.optString("Fajr", timings.optString("fajr", ""));
                String maghribRaw = timings.optString("Maghrib", timings.optString("maghrib", ""));
                int[] fajrHm = parseHourMinute(fajrRaw);
                int[] maghribHm = parseHourMinute(maghribRaw);
                if (fajrHm == null || maghribHm == null) return 0;

                int totalMin;
                if ("60_min_before_fajr".equals(offsetMode)) {
                    totalMin = (fajrHm[0] * 60 + fajrHm[1]) - 60;
                    alarmBody = "60 minutes until Fajr. Rise calmly for Tahajjud prayer and Du'a.";
                } else if ("45_min_before_fajr".equals(offsetMode)) {
                    totalMin = (fajrHm[0] * 60 + fajrHm[1]) - 45;
                    alarmBody = "45 minutes until Fajr. Rise calmly for Tahajjud prayer and Du'a.";
                } else if ("30_min_before_fajr".equals(offsetMode)) {
                    totalMin = (fajrHm[0] * 60 + fajrHm[1]) - 30;
                    alarmBody = "30 minutes until Fajr. Rise calmly for Tahajjud prayer and Du'a.";
                } else {
                    int maghribMin = maghribHm[0] * 60 + maghribHm[1];
                    int fajrNextMin = (fajrHm[0] * 60 + fajrHm[1]) + (24 * 60);
                    int nightDuration = fajrNextMin - maghribMin;
                    if (nightDuration <= 60 || nightDuration > 18 * 60) {
                        nightDuration = 10 * 60;
                    }
                    totalMin = maghribMin + Math.round((nightDuration * 2.0f) / 3.0f) + offsetMin;
                }
                totalMin = ((totalMin % (24 * 60)) + (24 * 60)) % (24 * 60);
                tHour = totalMin / 60;
                tMin = totalMin % 60;
            }

            long now = System.currentTimeMillis();
            JSONArray batch = new JSONArray();
            SimpleDateFormat fmt = new SimpleDateFormat("h:mm a", Locale.getDefault());

            for (int d = 0; d < DAYS_AHEAD; d++) {
                Calendar c = Calendar.getInstance();
                c.add(Calendar.DAY_OF_YEAR, d);
                c.set(Calendar.HOUR_OF_DAY, tHour);
                c.set(Calendar.MINUTE, tMin);
                c.set(Calendar.SECOND, 0);
                c.set(Calendar.MILLISECOND, 0);
                long triggerAtMs = c.getTimeInMillis();
                if (triggerAtMs <= now + 10_000L) continue;

                String timeLabel = fmt.format(new Date(triggerAtMs));
                JSONObject item = new JSONObject();
                item.put("key", "tahajjud-exact-" + d);
                item.put("triggerAtMs", triggerAtMs);
                item.put("title", "Time for Tahajjud (" + timeLabel + ")");
                item.put("body", alarmBody);
                item.put("channelId", SanctuaryNotificationChannels.TAHAJJUD);
                item.put("actionUrl", "/?tahajjud=ringing&time=" + Uri.encode(timeLabel) + "#/resources?resId=adhkar&category=sleep");
                item.put("prayerName", "Tahajjud");
                item.put("prayerTime", timeLabel);
                item.put("isExactPrayerAdhan", false);
                item.put("useAlarmClock", true);
                if (adhanUrl != null && !adhanUrl.isEmpty()) {
                    item.put("adhanUrl", adhanUrl);
                }
                batch.put(item);
            }

            if (batch.length() > 0) {
                SanctuaryAlarmScheduler.cancelByPrefix(context, "tahajjud-exact-");
                return SanctuaryAlarmScheduler.scheduleList(context, batch);
            }
        } catch (Exception e) {
            Log.w(TAG, "scheduleTahajjudFromSaved failed", e);
        }
        return 0;
    }

    /**
     * Schedules 2 gentle daily reminders (10:00 AM & 5:30 PM) for parents to visit
     * the Kids Section with their children, even when the app is closed or offline.
     */
    public static int scheduleKidsDailyAlarms(Context context) {
        if (context == null) return 0;
        Context appCtx = context.getApplicationContext();
        try {
            SharedPreferences prefs = appCtx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            if (!prefs.getBoolean("kids_daily_enabled", true)) {
                SanctuaryAlarmScheduler.cancelByPrefix(appCtx, "kids-daily-");
                return 0;
            }

            long now = System.currentTimeMillis();
            String[] morningTitles = new String[]{
                "Kids Story Time",
                "Morning Family Watch",
                "Learn & Smile Together",
                "Prophetic Values for Kids"
            };
            String[] morningBodies = new String[]{
                "Sit together for a short, inspiring Islamic story in the Kids Section.",
                "Discover gentle Quran lessons and daily duas made for children today.",
                "Open the Kids Section for a wholesome Islamic video with your little ones.",
                "Start the day with kindness, gratitude, and faith-filled stories in Kids Section."
            };
            String[] eveningTitles = new String[]{
                "Evening Family Video Time",
                "Bedtime Duas & Stories",
                "Quality Screen Time",
                "Moments That Last"
            };
            String[] eveningBodies = new String[]{
                "Wind down together with a peaceful Islamic story from the Kids Section.",
                "Visit the Kids Section with your children before bedtime for calm reminders.",
                "Bring the family together for today's featured Kids Section video.",
                "Check in to the Kids Section for uplifting Islamic videos your kids will love."
            };

            JSONArray batch = new JSONArray();
            Calendar today = Calendar.getInstance();
            int dayOfYear = today.get(Calendar.DAY_OF_YEAR);

            for (int d = 0; d < DAYS_AHEAD; d++) {
                int idx = (dayOfYear + d) % morningTitles.length;

                Calendar am = Calendar.getInstance();
                am.add(Calendar.DAY_OF_YEAR, d);
                am.set(Calendar.HOUR_OF_DAY, 10);
                am.set(Calendar.MINUTE, 0);
                am.set(Calendar.SECOND, 0);
                am.set(Calendar.MILLISECOND, 0);
                if (am.getTimeInMillis() > now + 10_000L) {
                    JSONObject item = new JSONObject();
                    item.put("key", "kids-daily-am-" + d);
                    item.put("triggerAtMs", am.getTimeInMillis());
                    item.put("title", morningTitles[idx]);
                    item.put("body", morningBodies[idx]);
                    item.put("channelId", SanctuaryNotificationChannels.KHATAM);
                    item.put("actionUrl", "/#/kids");
                    item.put("isExactPrayerAdhan", false);
                    item.put("useAlarmClock", false);
                    batch.put(item);
                }

                Calendar pm = Calendar.getInstance();
                pm.add(Calendar.DAY_OF_YEAR, d);
                pm.set(Calendar.HOUR_OF_DAY, 17);
                pm.set(Calendar.MINUTE, 30);
                pm.set(Calendar.SECOND, 0);
                pm.set(Calendar.MILLISECOND, 0);
                if (pm.getTimeInMillis() > now + 10_000L) {
                    JSONObject item = new JSONObject();
                    item.put("key", "kids-daily-pm-" + d);
                    item.put("triggerAtMs", pm.getTimeInMillis());
                    item.put("title", eveningTitles[idx]);
                    item.put("body", eveningBodies[idx]);
                    item.put("channelId", SanctuaryNotificationChannels.KHATAM);
                    item.put("actionUrl", "/#/kids");
                    item.put("isExactPrayerAdhan", false);
                    item.put("useAlarmClock", false);
                    batch.put(item);
                }
            }

            if (batch.length() > 0) {
                SanctuaryAlarmScheduler.cancelByPrefix(appCtx, "kids-daily-");
                return SanctuaryAlarmScheduler.scheduleList(appCtx, batch);
            }
        } catch (Exception e) {
            Log.w(TAG, "scheduleKidsDailyAlarms failed", e);
        }
        return 0;
    }

    /**
     * Schedules an immediate or delayed test alert for any of the 5 core categories
     * so users can verify delivery inside the app, outside the app, and when closed.
     */
    public static boolean scheduleTestForCategory(Context context, String rawCategory, int delaySeconds) {
        if (context == null) return false;
        Context appCtx = context.getApplicationContext();
        String cat = normalizeCategory(rawCategory);
        if (CAT_GENERAL.equals(cat)) cat = CAT_MARKET;
        int safeDelay = Math.max(0, Math.min(300, delaySeconds));
        long triggerAtMs = System.currentTimeMillis() + (safeDelay * 1000L);

        String title;
        String body;
        String channelId = resolveChannelForCategory(cat);
        String actionUrl;
        boolean isExactAdhan = false;
        String prayerName = "";

        switch (cat) {
            case CAT_ADHAN:
                title = "Adhan Notification Center Test";
                body = "Offline Adhan alarm check — swipe, wait 10s, or tap Stop & Dismiss.";
                actionUrl = "/?athan=Test&time=Now#/adhan";
                isExactAdhan = true;
                prayerName = "Test";
                break;
            case CAT_TAHAJJUD:
                title = "Tahajjud Alarm Center Test";
                body = "Blessed night wake-up check — tap Snooze 10m or Stop Alarm.";
                actionUrl = "/?tahajjud=ringing&time=Now#/resources?resId=adhkar&category=sleep";
                prayerName = "Tahajjud";
                break;
            case CAT_CHAT:
                title = "New Message · Test";
                body = "Assalamu Alaikum! Chat notifications are routed through Android Notification Center.";
                actionUrl = "/#/chat";
                break;
            case CAT_NOORTALK:
                title = "NoorTalk Community Test";
                body = "A new reflection was shared on NoorTalk. Tap to open the community feed.";
                actionUrl = "/#/feed";
                break;
            case CAT_MARKET:
            default:
                title = "Habibi Shop · Order Test";
                body = "New order #TEST received in Seller Hub. Tap to review order details.";
                actionUrl = "/#/seller-hub?section=orders";
                break;
        }

        if (safeDelay <= 1) {
            try {
                JSONObject payload = new JSONObject();
                payload.put("title", title);
                payload.put("body", body);
                payload.put("category", cat);
                payload.put("channelId", channelId);
                payload.put("actionUrl", actionUrl);
                payload.put("prayerName", prayerName);
                payload.put("isTest", true);
                payload.put("showTray", true);
                payload.put("recordInbox", true);
                payload.put("triggerAlarmService", isExactAdhan || CAT_TAHAJJUD.equals(cat));
                payload.put("eventKey", "test:" + cat + ":" + System.currentTimeMillis());
                return postEvent(appCtx, payload);
            } catch (Exception e) {
                Log.w(TAG, "immediate test failed", e);
                return false;
            }
        }

        try {
            JSONObject alarm = new JSONObject();
            alarm.put("key", "test-nc-" + cat + "-" + System.currentTimeMillis());
            alarm.put("triggerAtMs", triggerAtMs);
            alarm.put("title", title);
            alarm.put("body", body);
            alarm.put("channelId", channelId);
            alarm.put("actionUrl", actionUrl);
            alarm.put("prayerName", prayerName);
            alarm.put("isExactPrayerAdhan", isExactAdhan);
            alarm.put("useAlarmClock", isExactAdhan || CAT_TAHAJJUD.equals(cat));
            JSONArray batch = new JSONArray();
            batch.put(alarm);
            return SanctuaryAlarmScheduler.scheduleList(appCtx, batch) > 0;
        } catch (Exception e) {
            Log.w(TAG, "delayed test failed", e);
            return false;
        }
    }

    public static String getDiagnosticsJson(Context context) {
        JSONObject out = new JSONObject();
        if (context == null) return "{}";
        try {
            out.put("notificationsEnabled", SanctuaryAlarmScheduler.canPostNotifications(context));
            out.put("exactAlarmsAllowed", SanctuaryAlarmScheduler.canScheduleExactAlarms(context));
            out.put("signedIn", SanctuaryOfflinePack.isUserSignedIn(context));
            out.put("unreadCount", getUnreadCount(context));
            out.put("scheduledCount", SanctuaryAlarmScheduler.getSavedCount(context));
            out.put("preferences", new JSONObject(getPreferencesJson(context)));
            out.put("channels", SanctuaryNotificationChannels.getDiagnostics(context));
            JSONArray inbox = new JSONArray(getInboxJson(context));
            out.put("inboxCount", inbox.length());
            out.put("pushConfigured", SanctuaryPushSyncManager.isConfigured(context));
            out.put("sdkInt", Build.VERSION.SDK_INT);
        } catch (Exception ignored) {}
        return out.toString();
    }

    private static int[] parseHourMinute(String raw) {
        if (raw == null || raw.isEmpty()) return null;
        Matcher m = Pattern.compile("(\\d{1,2}):(\\d{2})").matcher(raw);
        if (!m.find()) return null;
        try {
            int h = Integer.parseInt(m.group(1));
            int min = Integer.parseInt(m.group(2));
            if (h < 0 || h > 23 || min < 0 || min > 59) return null;
            return new int[]{h, min};
        } catch (Exception ignored) {
            return null;
        }
    }
}
