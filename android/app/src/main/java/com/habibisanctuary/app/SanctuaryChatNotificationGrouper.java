package com.habibisanctuary.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.util.Log;

import androidx.core.app.NotificationCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * WhatsApp-style single grouped chat notification manager for Android.
 * Accumulates unread chat messages from all users into ONE notification
 * (ID 92001), suppresses alerts for the conversation the user is currently
 * viewing, and cleanly clears entries when read or swiped away.
 */
public final class SanctuaryChatNotificationGrouper {

    private static final String TAG = "SanctuaryChatGroup";
    private static final String PREFS_NAME = "habibi_chat_unread_v1";
    private static final String KEY_ITEMS = "unread_messages_json";
    private static final int MAX_ITEMS = 30;
    public static final int CHAT_GROUP_NOTIF_ID = 92001;
    public static final String ACTION_CLEAR_CHAT_NOTIFS = "com.habibisanctuary.app.ACTION_CLEAR_CHAT_NOTIFS";

    private static volatile boolean appInForeground = false;
    private static volatile String activeRoomId = "";
    private static volatile String activePeerUid = "";

    private SanctuaryChatNotificationGrouper() {}

    public static void setAppInForeground(boolean foreground) {
        appInForeground = foreground;
        if (!foreground) {
            // Keep activeRoomId cleared while outside the app so all incoming messages notify
            activeRoomId = "";
            activePeerUid = "";
        }
    }

    public static void setActiveChatContext(String roomId, String peerUid) {
        activeRoomId = roomId != null ? roomId.trim() : "";
        activePeerUid = peerUid != null ? peerUid.trim() : "";
    }

    public static boolean isViewingConversation(String actionUrl, String roomId, String senderId) {
        if (!appInForeground) return false;
        String curRoom = activeRoomId;
        String curPeer = activePeerUid;
        if (curRoom.isEmpty() && curPeer.isEmpty()) return false;

        String incomingRoom = roomId != null ? roomId.trim() : extractRoomId(actionUrl);
        if (!curRoom.isEmpty() && !incomingRoom.isEmpty() && curRoom.equals(incomingRoom)) {
            return true;
        }
        String incomingSender = senderId != null ? senderId.trim() : "";
        if (!curPeer.isEmpty() && !incomingSender.isEmpty() && curPeer.equals(incomingSender)) {
            return true;
        }
        if (!curPeer.isEmpty() && !incomingRoom.isEmpty() && incomingRoom.startsWith("direct_") && incomingRoom.contains(curPeer)) {
            return true;
        }
        return false;
    }

    public static boolean isChatNotification(String channelId, String type, String actionUrl) {
        String ch = SanctuaryNotificationChannels.normalize(channelId);
        if (SanctuaryNotificationChannels.MESSAGES.equals(ch)) return true;
        String t = type != null ? type.toLowerCase(Locale.US) : "";
        if (t.equals("chat") || t.equals("chat_message") || t.equals("chat_request") || t.equals("chat_request_accepted") || t.equals("friend_request")) {
            return true;
        }
        String u = actionUrl != null ? actionUrl.toLowerCase(Locale.US) : "";
        return u.contains("/chat");
    }

    public static String extractRoomId(String actionUrl) {
        if (actionUrl == null || actionUrl.isEmpty()) return "";
        try {
            int qIdx = actionUrl.indexOf("room=");
            if (qIdx < 0) return "";
            String sub = actionUrl.substring(qIdx + 5);
            int ampIdx = sub.indexOf('&');
            if (ampIdx >= 0) sub = sub.substring(0, ampIdx);
            int hashIdx = sub.indexOf('#');
            if (hashIdx >= 0) sub = sub.substring(0, hashIdx);
            return Uri.decode(sub).trim();
        } catch (Exception ignored) {
            return "";
        }
    }

    public static synchronized boolean postOrUpdate(
        Context context,
        String rawTitle,
        String rawBody,
        String actionUrl,
        String senderId
    ) {
        if (context == null) return false;
        String safeUrl = (actionUrl != null && !actionUrl.trim().isEmpty()) ? actionUrl.trim() : "/#/chat";
        String roomId = extractRoomId(safeUrl);

        // Suppress alert completely if the user is actively viewing this exact chat right now
        if (isViewingConversation(safeUrl, roomId, senderId)) {
            Log.d(TAG, "Suppressing chat notification for actively viewed room=" + roomId);
            return true;
        }

        if (!SanctuaryAlarmScheduler.canPostNotifications(context)) {
            return false;
        }

        String channelId = SanctuaryNotificationChannels.MESSAGES;
        SanctuaryNotificationChannels.ensure(context, channelId);

        NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            android.app.NotificationChannel ch = nm.getNotificationChannel(channelId);
            if (ch != null && ch.getImportance() == NotificationManager.IMPORTANCE_NONE) {
                return false;
            }
        }

        String senderLabel = sanitizeSender(rawTitle);
        String msgText = (rawBody != null && !rawBody.trim().isEmpty()) ? rawBody.trim() : "New message";
        String groupKey = !roomId.isEmpty() ? roomId : senderLabel.toLowerCase(Locale.US);

        try {
            JSONArray list = loadItems(context);
            JSONObject entry = new JSONObject();
            entry.put("roomKey", groupKey);
            entry.put("roomId", roomId);
            entry.put("sender", senderLabel);
            entry.put("text", msgText.length() > 180 ? msgText.substring(0, 180) : msgText);
            entry.put("actionUrl", safeUrl);
            entry.put("ts", System.currentTimeMillis());
            list.put(entry);

            // Keep only the latest MAX_ITEMS unread entries
            if (list.length() > MAX_ITEMS) {
                JSONArray trimmed = new JSONArray();
                for (int i = list.length() - MAX_ITEMS; i < list.length(); i++) {
                    trimmed.put(list.getJSONObject(i));
                }
                list = trimmed;
            }
            saveItems(context, list);
            renderGroupedNotification(context, nm, list, false);
            SanctuaryAlarmScheduler.recordNotificationResult(true, "");
            return true;
        } catch (Exception e) {
            Log.w(TAG, "Failed posting grouped chat notification", e);
            return false;
        }
    }

    public static synchronized void clearForRoom(Context context, String roomId) {
        if (context == null) return;
        try {
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (roomId == null || roomId.trim().isEmpty()) {
                clearAll(context);
                return;
            }
            String cleanRoom = roomId.trim();
            JSONArray list = loadItems(context);
            JSONArray remaining = new JSONArray();
            for (int i = 0; i < list.length(); i++) {
                JSONObject obj = list.optJSONObject(i);
                if (obj == null) continue;
                String r = obj.optString("roomId", "");
                String rk = obj.optString("roomKey", "");
                if (cleanRoom.equals(r) || cleanRoom.equals(rk)) continue;
                remaining.put(obj);
            }
            saveItems(context, remaining);
            if (nm == null) return;
            if (remaining.length() == 0) {
                nm.cancel(CHAT_GROUP_NOTIF_ID);
            } else {
                renderGroupedNotification(context, nm, remaining, true);
            }
        } catch (Exception ignored) {}
    }

    public static synchronized void clearAll(Context context) {
        if (context == null) return;
        try {
            saveItems(context, new JSONArray());
            NotificationManager nm = (NotificationManager) context.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm != null) nm.cancel(CHAT_GROUP_NOTIF_ID);
        } catch (Exception ignored) {}
    }

    private static void renderGroupedNotification(
        Context context,
        NotificationManager nm,
        JSONArray list,
        boolean silentUpdate
    ) {
        int totalCount = list.length();
        if (totalCount == 0) {
            nm.cancel(CHAT_GROUP_NOTIF_ID);
            return;
        }

        Set<String> distinctChats = new LinkedHashSet<>();
        Map<String, JSONObject> latestByChat = new LinkedHashMap<>();
        List<String> lines = new ArrayList<>();

        for (int i = 0; i < list.length(); i++) {
            JSONObject obj = list.optJSONObject(i);
            if (obj == null) continue;
            String key = obj.optString("roomKey", obj.optString("sender", "chat"));
            distinctChats.add(key);
            latestByChat.put(key, obj);
        }

        int chatCount = distinctChats.size();
        JSONObject lastObj = list.optJSONObject(totalCount - 1);
        String lastSender = lastObj != null ? lastObj.optString("sender", "Habibi Chat") : "Habibi Chat";
        String lastText = lastObj != null ? lastObj.optString("text", "New message") : "New message";
        String lastUrl = lastObj != null ? lastObj.optString("actionUrl", "/#/chat") : "/#/chat";

        String contentTitle;
        String contentText;
        String targetUrl;

        if (chatCount == 1) {
            contentTitle = totalCount == 1
                ? lastSender
                : lastSender + " (" + totalCount + " messages)";
            contentText = lastText;
            targetUrl = lastUrl;
        } else {
            contentTitle = totalCount + " new messages from " + chatCount + " chats";
            StringBuilder preview = new StringBuilder();
            int shown = 0;
            List<JSONObject> latestList = new ArrayList<>(latestByChat.values());
            for (int i = latestList.size() - 1; i >= 0 && shown < 3; i--) {
                JSONObject o = latestList.get(i);
                if (preview.length() > 0) preview.append(", ");
                preview.append(o.optString("sender", "User"));
                shown++;
            }
            contentText = preview.toString();
            targetUrl = "/#/chat";
        }

        int startIdx = Math.max(0, totalCount - 7);
        for (int i = startIdx; i < totalCount; i++) {
            JSONObject obj = list.optJSONObject(i);
            if (obj == null) continue;
            String sender = obj.optString("sender", "User");
            String text = obj.optString("text", "");
            if (chatCount == 1) {
                lines.add(text);
            } else {
                lines.add(sender + ": " + text);
            }
        }

        NotificationCompat.InboxStyle style = new NotificationCompat.InboxStyle()
            .setBigContentTitle(contentTitle)
            .setSummaryText(totalCount + (totalCount == 1 ? " message" : " messages") + " · " + chatCount + (chatCount == 1 ? " chat" : " chats"));
        for (String line : lines) {
            style.addLine(line);
        }

        String channelId = SanctuaryNotificationChannels.MESSAGES;
        int accentColor = SanctuaryNotificationChannels.resolveAccentColor(channelId);

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        openIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_ACTION_URL, targetUrl);
        openIntent.putExtra(SanctuaryNotificationReceiver.EXTRA_CHANNEL_ID, channelId);
        PendingIntent contentPi = PendingIntent.getActivity(
            context,
            CHAT_GROUP_NOTIF_ID,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Intent clearIntent = new Intent(context, SanctuaryAdhanStopReceiver.class);
        clearIntent.setAction(ACTION_CLEAR_CHAT_NOTIFS);
        PendingIntent clearPi = PendingIntent.getBroadcast(
            context,
            CHAT_GROUP_NOTIF_ID + 1,
            clearIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        Notification publicNotif = SanctuaryNotificationReceiver.buildPublicVersion(
            context,
            channelId,
            accentColor,
            contentTitle,
            contentText,
            NotificationCompat.CATEGORY_MESSAGE
        );

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_stat_sanctuary)
            .setColor(accentColor)
            .setContentTitle(contentTitle)
            .setContentText(contentText)
            .setSubText("Messages")
            .setStyle(style)
            .setNumber(totalCount)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setPublicVersion(publicNotif)
            .setAutoCancel(true)
            .setOnlyAlertOnce(silentUpdate)
            .setSilent(silentUpdate)
            .setContentIntent(contentPi)
            .setDeleteIntent(clearPi)
            .addAction(0, "Open Chat", contentPi);

        if (!silentUpdate) {
            builder.setVibrate(SanctuaryNotificationChannels.resolveVibration(channelId));
            builder.setLights(accentColor, 500, 1200);
            Uri soundUri = SanctuaryNotificationChannels.resolveSoundUri(context, channelId);
            if (soundUri != null) builder.setSound(soundUri);
        }

        nm.notify(CHAT_GROUP_NOTIF_ID, builder.build());
    }

    private static String sanitizeSender(String rawTitle) {
        if (rawTitle == null || rawTitle.trim().isEmpty()) return "Habibi Chat";
        String s = rawTitle.replace("💬", "").replace("🤝", "").trim();
        return s.isEmpty() ? "Habibi Chat" : s;
    }

    private static JSONArray loadItems(Context context) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String raw = prefs.getString(KEY_ITEMS, "[]");
            return new JSONArray(raw != null ? raw : "[]");
        } catch (Exception ignored) {
            return new JSONArray();
        }
    }

    private static void saveItems(Context context, JSONArray arr) {
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putString(KEY_ITEMS, arr.toString()).apply();
        } catch (Exception ignored) {}
    }
}
