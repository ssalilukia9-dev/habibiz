package com.habibisanctuary.app;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;
import java.util.Locale;

/**
 * 100% Offline, self-renewing Islamic & engagement notification pack for Android APK/AAB.
 * - Requires ZERO internet connection and ZERO WebView startup.
 * - Automatically armed in MainActivity.onCreate() and SanctuaryBootReceiver.onReceive().
 * - Every time an offline alarm fires, SanctuaryNotificationReceiver calls
 *   rescheduleNextOccurrence() so the next day/week is armed automatically even if
 *   the user never reopens the app for months.
 */
public final class SanctuaryOfflinePack {

    private static final String TAG = "SanctuaryOfflinePack";
    private static final String PREFS_NAME = "habibi_notif_prefs_v2";
    private static final long DAY_MS = 24L * 60L * 60L * 1000L;
    private static final long WEEK_MS = 7L * DAY_MS;
    private static final int DAYS_AHEAD = 14;
    private static final int WEEKS_AHEAD = 4;
    private static final String KEY_SAVED_TIMINGS = "saved_prayer_timings_json";
    private static final String KEY_SAVED_ADHAN_URL = "saved_adhan_url";
    private static final String KEY_SAVED_PRAYER_FLAGS = "saved_prayer_enabled_json";
    private static final String KEY_USER_SIGNED_IN = "user_signed_in";
    private static final String[] FIVE_PRAYERS = new String[]{"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"};

    private static final String[][] DAILY_AYAHS = new String[][]{
        {"Daily Ayah · Ash-Sharh 94:6", "\"Verily, with every hardship comes ease.\" Pause for a quiet breath today."},
        {"Daily Ayah · Al-Baqarah 2:152", "\"So remember Me; I will remember you.\" Say SubhanAllah three times right now."},
        {"Daily Ayah · Ar-Ra'd 13:28", "\"By the remembrance of Allah hearts find rest.\" Take two peaceful minutes."},
        {"Daily Ayah · Al-Hadid 57:4", "\"And He is with you wherever you are.\" Walk into today with calm trust."},
        {"Daily Ayah · At-Talaq 65:3", "\"Whoever relies upon Allah — He is sufficient for him.\" Renew your Tawakkul."},
        {"Daily Ayah · Al-Baqarah 2:286", "\"Allah does not burden a soul beyond what it can bear.\" Keep going with hope."},
        {"Daily Ayah · Ibrahim 14:7", "\"If you are grateful, I will surely increase you.\" Name one blessing right now."},
        {"Daily Ayah · Ad-Duha 93:5", "\"Soon your Lord will give you, and you will be satisfied.\" Stay patient."},
        {"Daily Ayah · Al-Ankabut 29:69", "\"Those who strive for Us — We will guide them to Our paths.\""},
        {"Daily Ayah · Ghafir 40:60", "\"Call upon Me; I will respond to you.\" Raise your hands for a brief Du'a."},
        {"Daily Ayah · Az-Zumar 39:53", "\"Do not despair of the mercy of Allah. Indeed, Allah forgives all sins.\""},
        {"Daily Ayah · Al-Mulk 67:2", "\"He tests which of you is best in deed.\" Aim for sincerity in one small act."},
        {"Daily Ayah · Al-Asr 103:1-3", "\"Except those who believe, do good, and counsel truth and patience.\""},
        {"Daily Ayah · Al-Fatihah 1:5", "\"You alone we worship, and You alone we ask for help.\""}
    };

    private static final String[][] DAILY_HADITHS = new String[][]{
        {"Hadith of the Day", "\"The best of you are those with the best character.\" (Bukhari)"},
        {"Hadith of the Day", "\"Purity is half of faith, and Alhamdulillah fills the scale.\" (Muslim)"},
        {"Hadith of the Day", "\"Make things easy and do not make them difficult; give glad tidings.\" (Bukhari)"},
        {"Hadith of the Day", "\"Smiling in your brother's face is charity.\" (Tirmidhi)"},
        {"Hadith of the Day", "\"The most beloved deeds to Allah are those done consistently, even if small.\" (Bukhari)"},
        {"Hadith of the Day", "\"A good word is charity.\" (Bukhari & Muslim)"},
        {"Hadith of the Day", "\"Whoever relieves a believer's hardship, Allah relieves theirs.\" (Muslim)"},
        {"Hadith of the Day", "\"Guard your prayer, for it is light, proof, and salvation.\" (Ahmad)"},
        {"Hadith of the Day", "\"He who is not grateful to people is not grateful to Allah.\" (Tirmidhi)"},
        {"Hadith of the Day", "\"Two words light on the tongue, heavy on the scale: SubhanAllah wa bihamdihi.\" (Bukhari)"}
    };

    private static final String[][] DAILY_DHIKR = new String[][]{
        {"Quiet Dhikr Pause", "Take 30 seconds: SubhanAllah (10x), Alhamdulillah (10x), Allahu Akbar (10x)."},
        {"Istighfar Reset", "Whisper \"Astaghfirullah al-Azim\" three times and lighten your heart."},
        {"Salawat Moment", "Send blessings upon the Prophet (SAW): \"Allahumma salli 'ala Muhammad.\""},
        {"La hawla wa la quwwata", "Release stress with \"La hawla wa la quwwata illa billah.\""},
        {"HasbunAllah", "Center your mind: \"HasbunAllahu wa ni'mal wakeel.\""},
        {"Gratitude Breath", "Pause your task for a moment and say \"Alhamdulillah 'ala kulli hal.\""},
        {"Light on the Tongue", "Recite \"SubhanAllahi wa bihamdihi, SubhanAllahil-Azim.\""}
    };

    private static final String[][] DAILY_GRATITUDE = new String[][]{
        {"Evening Gratitude Check-In", "Write down or whisper one blessing Allah gave you today."},
        {"Gentle Reflection", "Before sleep, forgive anyone who bothered you today for the sake of Allah."},
        {"Heart Check", "What small good deed made today meaningful? Say Alhamdulillah for it."},
        {"Peaceful Close", "Renew your intention for tomorrow's Fajr and rest with remembrance."}
    };

    private SanctuaryOfflinePack() {}

    public static void setUserSignedIn(Context context, boolean signedIn) {
        if (context == null) return;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putBoolean(KEY_USER_SIGNED_IN, signedIn).apply();
        if (!signedIn) {
            cancelAllUserAlarms(context);
            SanctuaryAdhanService.forceStopNow(context);
        }
    }

    public static boolean isUserSignedIn(Context context) {
        if (context == null) return false;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getBoolean(KEY_USER_SIGNED_IN, false);
    }

    public static boolean hasSavedPrayerTimings(Context context) {
        if (context == null) return false;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_SAVED_TIMINGS, "");
        return raw != null && !raw.trim().isEmpty();
    }

    public static void cancelAllUserAlarms(Context context) {
        if (context == null) return;
        String[] prefixes = new String[]{
            "prayer-", "tahajjud-", "adhkar-", "quran-", "hadith-", "dhikr-",
            "gratitude-", "sunnahfast-", "whitedays-", "islamicday-", "ramadan-",
            "jumuah-", "rewards-", "khatam-", "noortalk-", "premium-", "inactivity-"
        };
        for (String p : prefixes) {
            SanctuaryAlarmScheduler.cancelByPrefix(context, p);
        }
    }

    public static void setCategoryEnabled(Context context, String category, boolean enabled) {
        if (context == null || category == null || category.trim().isEmpty()) return;
        String key = "cat_" + category.trim().toLowerCase(Locale.US);
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putBoolean(key, enabled).apply();

        if (!enabled) {
            cancelCategory(context, category.trim().toLowerCase(Locale.US));
        } else if (isUserSignedIn(context)) {
            scheduleOfflinePack(context);
        }
    }

    public static boolean isCategoryEnabled(Context context, String category) {
        if (context == null || category == null || category.trim().isEmpty()) return false;
        String normalized = category.trim().toLowerCase(Locale.US);
        String key = "cat_" + normalized;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getBoolean(key, true);
    }

    private static void cancelCategory(Context context, String cat) {
        switch (cat) {
            case "adhkar":
                SanctuaryAlarmScheduler.cancelByPrefix(context, "adhkar-");
                break;
            case "quran":
                SanctuaryAlarmScheduler.cancelByPrefix(context, "quran-");
                break;
            case "hadith":
                SanctuaryAlarmScheduler.cancelByPrefix(context, "hadith-");
                SanctuaryAlarmScheduler.cancelByPrefix(context, "dhikr-");
                SanctuaryAlarmScheduler.cancelByPrefix(context, "gratitude-");
                break;
            case "sunnahfast":
                SanctuaryAlarmScheduler.cancelByPrefix(context, "sunnahfast-");
                break;
            case "jumuah":
                SanctuaryAlarmScheduler.cancelByPrefix(context, "jumuah-");
                break;
            case "rewards":
                SanctuaryAlarmScheduler.cancelByPrefix(context, "rewards-");
                break;
            case "prayers":
                SanctuaryAlarmScheduler.cancelByPrefix(context, "prayer-");
                break;
            case "tahajjud":
                SanctuaryAlarmScheduler.cancelByPrefix(context, "tahajjud-");
                break;
            default:
                break;
        }
    }

    /**
     * Saves prayer timings, chosen Adhan URL, and per-prayer toggles natively so Prayer Adhans
     * continue firing accurately after reboot or weeks offline without opening WebView.
     */
    public static int savePrayerTimings(
        Context context,
        String timingsJson,
        String adhanUrl,
        String enabledPrayersJson
    ) {
        if (context == null) return 0;
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            SharedPreferences.Editor editor = prefs.edit();
            if (timingsJson != null && !timingsJson.trim().isEmpty()) {
                editor.putString(KEY_SAVED_TIMINGS, timingsJson.trim());
            }
            if (adhanUrl != null && !adhanUrl.trim().isEmpty()) {
                editor.putString(KEY_SAVED_ADHAN_URL, adhanUrl.trim());
            }
            if (enabledPrayersJson != null && !enabledPrayersJson.trim().isEmpty()) {
                editor.putString(KEY_SAVED_PRAYER_FLAGS, enabledPrayersJson.trim());
            }
            editor.commit();
            int scheduled = schedulePrayerAlarmsFromSaved(context);
            SanctuaryNotificationCenter.scheduleTahajjudFromSaved(context);
            return scheduled;
        } catch (Exception e) {
            Log.w(TAG, "savePrayerTimings failed", e);
            return 0;
        }
    }

    /**
     * Schedules 14 days of exact Prayer Adhans (AlarmClock) + 15-min pre-prayer alerts
     * directly from natively saved timings — zero internet or WebView needed.
     */
    public static int schedulePrayerAlarmsFromSaved(Context context) {
        if (context == null) return 0;
        if (!isUserSignedIn(context)) {
            SanctuaryAlarmScheduler.cancelByPrefix(context, "prayer-");
            return 0;
        }
        if (!isCategoryEnabled(context, "prayers")) {
            SanctuaryAlarmScheduler.cancelByPrefix(context, "prayer-");
            return 0;
        }
        try {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String timingsStr = prefs.getString(KEY_SAVED_TIMINGS, "");
            String adhanUrl = prefs.getString(KEY_SAVED_ADHAN_URL, "");
            String flagsStr = prefs.getString(KEY_SAVED_PRAYER_FLAGS, "");

            JSONObject flags = new JSONObject();
            if (flagsStr != null && !flagsStr.trim().isEmpty()) {
                try { flags = new JSONObject(flagsStr); } catch (Exception ignored) {}
            }
            if (flags.has("Global") && !flags.optBoolean("Global", true)) {
                SanctuaryAlarmScheduler.cancelByPrefix(context, "prayer-");
                return 0;
            }
            boolean adhanSoundEnabled = !flags.has("Adhan") || flags.optBoolean("Adhan", true);

            JSONObject timings = new JSONObject();
            if (timingsStr != null && !timingsStr.trim().isEmpty()) {
                try { timings = new JSONObject(timingsStr); } catch (Exception ignored) {}
            }

            long now = System.currentTimeMillis();
            JSONArray batch = new JSONArray();

            for (int d = 0; d < DAYS_AHEAD; d++) {
                for (int i = 0; i < FIVE_PRAYERS.length; i++) {
                    String prayer = FIVE_PRAYERS[i];
                    if (flags.has(prayer) && !flags.optBoolean(prayer, true)) {
                        continue;
                    }
                    String rawTime = timings.optString(prayer, "");
                    if (rawTime.isEmpty()) {
                        rawTime = timings.optString(prayer.toLowerCase(Locale.US), "");
                    }
                    int[] hm = parseHourMinute(rawTime);
                    if (hm == null) continue;

                    long exactMs = atOffset(d, hm[0], hm[1]);
                    String timeLabel = format12h(exactMs);

                    if (exactMs > now + 10_000L) {
                        JSONObject exact = new JSONObject();
                        exact.put("key", "prayer-exact-" + d + "-" + prayer.toLowerCase(Locale.US));
                        exact.put("triggerAtMs", exactMs);
                        exact.put("title", "Time for " + prayer + " Prayer");
                        exact.put("body", "Hayya 'ala as-Salah (" + timeLabel + "). Tap Stop Adhan to silence or open your prayer guide.");
                        exact.put("channelId", adhanSoundEnabled ? SanctuaryNotificationChannels.ADHAN : SanctuaryNotificationChannels.PRAYERS);
                        exact.put("actionUrl", "/?athan=" + android.net.Uri.encode(prayer) + "&time=" + android.net.Uri.encode(timeLabel) + "#/adhan");
                        exact.put("prayerName", prayer);
                        exact.put("prayerTime", timeLabel);
                        exact.put("isExactPrayerAdhan", adhanSoundEnabled);
                        exact.put("useAlarmClock", true);
                        if (adhanUrl != null && !adhanUrl.isEmpty()) {
                            exact.put("adhanUrl", adhanUrl);
                        }
                        batch.put(exact);
                    }

                    long preMs = exactMs - (15L * 60L * 1000L);
                    if (preMs > now + 10_000L) {
                        JSONObject pre = new JSONObject();
                        pre.put("key", "prayer-pre15-" + d + "-" + prayer.toLowerCase(Locale.US));
                        pre.put("triggerAtMs", preMs);
                        pre.put("title", prayer + " in 15 minutes");
                        pre.put("body", "Prepare for Wudu and greet " + prayer + " (" + timeLabel + ") with a calm heart.");
                        pre.put("channelId", SanctuaryNotificationChannels.PRAYERS);
                        pre.put("actionUrl", "/#/prayers");
                        pre.put("prayerName", prayer);
                        pre.put("prayerTime", timeLabel);
                        pre.put("isExactPrayerAdhan", false);
                        pre.put("useAlarmClock", false);
                        batch.put(pre);
                    }
                }
            }

            if (batch.length() > 0) {
                SanctuaryAlarmScheduler.cancelByPrefix(context, "prayer-");
                return SanctuaryAlarmScheduler.scheduleList(context, batch);
            }
        } catch (Exception e) {
            Log.w(TAG, "schedulePrayerAlarmsFromSaved failed", e);
        }
        return 0;
    }

    private static int[] parseHourMinute(String raw) {
        if (raw == null || raw.isEmpty()) return null;
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("(\\d{1,2}):(\\d{2})").matcher(raw);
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

    private static String format12h(long millis) {
        try {
            return new java.text.SimpleDateFormat("h:mm a", Locale.getDefault()).format(new java.util.Date(millis));
        } catch (Exception ignored) {
            return "";
        }
    }

    /**
     * Ensures the full 14-day offline pack is armed (works with zero internet & zero WebView).
     */
    public static int scheduleOfflinePack(Context context) {
        if (context == null || !isUserSignedIn(context)) return 0;
        try {
            long now = System.currentTimeMillis();
            JSONArray batch = new JSONArray();
            Calendar base = Calendar.getInstance();
            int dayOfYear = base.get(Calendar.DAY_OF_YEAR);

            // 1. Daily Adhkar (Morning 07:30, Evening 17:30, Sleep 21:30)
            if (isCategoryEnabled(context, "adhkar")) {
                for (int d = 0; d < DAYS_AHEAD; d++) {
                    addIfFuture(batch, now, "adhkar-morning-" + d, atOffset(d, 7, 30),
                        "Morning Adhkar",
                        "Begin your day in remembrance and protection with morning Adhkar.",
                        SanctuaryNotificationChannels.PRAYERS,
                        "/#/resources?resId=adhkar&category=morning",
                        false);
                    addIfFuture(batch, now, "adhkar-evening-" + d, atOffset(d, 17, 30),
                        "Evening Adhkar",
                        "Settle your heart before nightfall with evening remembrance.",
                        SanctuaryNotificationChannels.PRAYERS,
                        "/#/resources?resId=adhkar&category=evening",
                        false);
                    addIfFuture(batch, now, "adhkar-sleep-" + d, atOffset(d, 21, 30),
                        "Du'a Before Sleep",
                        "End the night with Ayat al-Kursi and calming bedtime Adhkar.",
                        SanctuaryNotificationChannels.PRAYERS,
                        "/#/resources?resId=adhkar&category=sleep",
                        false);
                }
            }

            // 2. Daily Ayah (09:00) + Streak Saver (20:30)
            if (isCategoryEnabled(context, "quran")) {
                for (int d = 0; d < DAYS_AHEAD; d++) {
                    String[] ayah = DAILY_AYAHS[(dayOfYear + d) % DAILY_AYAHS.length];
                    addIfFuture(batch, now, "quran-daily-" + d, atOffset(d, 9, 0),
                        ayah[0], ayah[1],
                        SanctuaryNotificationChannels.KHATAM,
                        "/#/quran",
                        false);
                    addIfFuture(batch, now, "quran-streak-" + d, atOffset(d, 20, 30),
                        "Protect Your Daily Streak",
                        "Log one prayer, Adhkar, or ayah before midnight to keep your Hasanat streak growing.",
                        SanctuaryNotificationChannels.ENGAGEMENT,
                        "/#/prayers",
                        false);
                }
            }

            // 3. Offline Hadith (11:15) + Quiet Dhikr Pause (15:00) + Gratitude (21:00)
            if (isCategoryEnabled(context, "hadith")) {
                for (int d = 0; d < DAYS_AHEAD; d++) {
                    String[] hadith = DAILY_HADITHS[(dayOfYear + d) % DAILY_HADITHS.length];
                    String[] dhikr = DAILY_DHIKR[(dayOfYear + d) % DAILY_DHIKR.length];
                    String[] grat = DAILY_GRATITUDE[(dayOfYear + d) % DAILY_GRATITUDE.length];
                    addIfFuture(batch, now, "hadith-daily-" + d, atOffset(d, 11, 15),
                        hadith[0], hadith[1],
                        SanctuaryNotificationChannels.PRAYERS,
                        "/#/resources?resId=hadith",
                        false);
                    addIfFuture(batch, now, "dhikr-daily-" + d, atOffset(d, 15, 0),
                        dhikr[0], dhikr[1],
                        SanctuaryNotificationChannels.ENGAGEMENT,
                        "/#/resources?resId=tasbih",
                        false);
                    addIfFuture(batch, now, "gratitude-daily-" + d, atOffset(d, 21, 0),
                        grat[0], grat[1],
                        SanctuaryNotificationChannels.ENGAGEMENT,
                        "/#/resources?resId=adhkar&category=sleep",
                        false);
                }
            }

            // 4. Daily Barakah Gift (12:30) + Sunday Weekly Recap (11:00)
            if (isCategoryEnabled(context, "rewards")) {
                for (int d = 0; d < DAYS_AHEAD; d++) {
                    addIfFuture(batch, now, "rewards-daily-" + d, atOffset(d, 12, 30),
                        "Daily Barakah Gift Waiting",
                        "Claim your daily bonus and take a mindful minute in Habibi Sanctuary.",
                        SanctuaryNotificationChannels.ENGAGEMENT,
                        "/#/coin-shop",
                        false);
                }
                int daysUntilSunday = (Calendar.SUNDAY - base.get(Calendar.DAY_OF_WEEK) + 7) % 7;
                for (int w = 0; w < WEEKS_AHEAD; w++) {
                    addIfFuture(batch, now, "rewards-weekly-" + w, atOffset(daysUntilSunday + (w * 7), 11, 0),
                        "Your Weekly Spiritual Recap",
                        "Review your prayers, verses, and Hasanat progress from this week.",
                        SanctuaryNotificationChannels.ENGAGEMENT,
                        "/#/progress",
                        false);
                }
            }

            // 5. Sunnah Monday & Thursday Fasting Eve (Sunday & Wednesday 20:00)
            if (isCategoryEnabled(context, "sunnahfast")) {
                int toSunday = (Calendar.SUNDAY - base.get(Calendar.DAY_OF_WEEK) + 7) % 7;
                int toWednesday = (Calendar.WEDNESDAY - base.get(Calendar.DAY_OF_WEEK) + 7) % 7;
                for (int w = 0; w < WEEKS_AHEAD; w++) {
                    addIfFuture(batch, now, "sunnahfast-mon-" + w, atOffset(toSunday + (w * 7), 20, 0),
                        "Sunnah Fast Tomorrow (Monday)",
                        "Consider setting your intention tonight to fast Monday, the beloved Sunnah day.",
                        SanctuaryNotificationChannels.PRAYERS,
                        "/#/prayers",
                        false);
                    addIfFuture(batch, now, "sunnahfast-thu-" + w, atOffset(toWednesday + (w * 7), 20, 0),
                        "Sunnah Fast Tomorrow (Thursday)",
                        "Deeds are presented on Thursday — consider setting your fast intention tonight.",
                        SanctuaryNotificationChannels.PRAYERS,
                        "/#/prayers",
                        false);
                }
            }

            // 6. Friday Jumu'ah Pack (Kahf 10:00, Sadaqah 13:30, Last-Hour Du'a 15:30)
            if (isCategoryEnabled(context, "jumuah")) {
                int toFriday = (Calendar.FRIDAY - base.get(Calendar.DAY_OF_WEEK) + 7) % 7;
                for (int w = 0; w < WEEKS_AHEAD; w++) {
                    int off = toFriday + (w * 7);
                    addIfFuture(batch, now, "jumuah-kahf-" + w, atOffset(off, 10, 0),
                        "Jumu'ah Mubarak · Surah Al-Kahf",
                        "Illuminate the week between two Fridays — tap to read Surah Al-Kahf.",
                        SanctuaryNotificationChannels.PRAYERS,
                        "/#/quran?surah=18",
                        false);
                    addIfFuture(batch, now, "jumuah-sadaqah-" + w, atOffset(off, 13, 30),
                        "Friday Sadaqah Reminder",
                        "Small charity given on Jumu'ah brings lasting Barakah.",
                        SanctuaryNotificationChannels.ENGAGEMENT,
                        "/#/charity",
                        false);
                    addIfFuture(batch, now, "jumuah-duaa-" + w, atOffset(off, 15, 30),
                        "Last Hour of Friday · Du'a & Salawat",
                        "Send abundant Salawat upon the Prophet (SAW) and ask Allah for what is in your heart.",
                        SanctuaryNotificationChannels.PRAYERS,
                        "/#/resources?resId=duas",
                        false);
                }
            }

            if (batch.length() > 0) {
                return SanctuaryAlarmScheduler.scheduleList(context, batch);
            }
        } catch (Exception e) {
            Log.w(TAG, "scheduleOfflinePack failed", e);
        }
        return 0;
    }

    /**
     * Automatically called inside SanctuaryNotificationReceiver whenever an offline alarm fires,
     * rolling the next occurrence forward so alarms continue forever even if the user never opens the app.
     */
    public static void rescheduleNextOccurrence(Context context, String alarmKey, Intent firedIntent) {
        if (context == null || alarmKey == null || alarmKey.isEmpty() || firedIntent == null) return;
        if (!isUserSignedIn(context)) return;
        String lower = alarmKey.toLowerCase(Locale.US);
        // Never repeat one-off test or snooze alarms
        if (lower.startsWith("test-") || lower.contains("-snooze-") || lower.startsWith("inactivity-")) {
            return;
        }
        try {
            long intervalMs = 0L;
            String nextTitle = firedIntent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_TITLE);
            String nextBody = firedIntent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_BODY);

            if (lower.startsWith("prayer-exact-") || lower.startsWith("prayer-pre15-") || lower.startsWith("tahajjud-exact-")) {
                if (lower.startsWith("prayer-") && !isCategoryEnabled(context, "prayers")) return;
                if (lower.startsWith("tahajjud-") && !isCategoryEnabled(context, "tahajjud")) return;
                intervalMs = DAYS_AHEAD * DAY_MS;
            } else if (lower.startsWith("adhkar-")) {
                if (!isCategoryEnabled(context, "adhkar")) return;
                intervalMs = DAYS_AHEAD * DAY_MS;
            } else if (lower.startsWith("quran-")) {
                if (!isCategoryEnabled(context, "quran")) return;
                intervalMs = DAYS_AHEAD * DAY_MS;
                if (lower.startsWith("quran-daily-")) {
                    int idx = (Calendar.getInstance().get(Calendar.DAY_OF_YEAR) + DAYS_AHEAD) % DAILY_AYAHS.length;
                    nextTitle = DAILY_AYAHS[idx][0];
                    nextBody = DAILY_AYAHS[idx][1];
                }
            } else if (lower.startsWith("hadith-") || lower.startsWith("dhikr-") || lower.startsWith("gratitude-")) {
                if (!isCategoryEnabled(context, "hadith")) return;
                intervalMs = DAYS_AHEAD * DAY_MS;
                int dayIdx = Calendar.getInstance().get(Calendar.DAY_OF_YEAR) + DAYS_AHEAD;
                if (lower.startsWith("hadith-")) {
                    nextTitle = DAILY_HADITHS[dayIdx % DAILY_HADITHS.length][0];
                    nextBody = DAILY_HADITHS[dayIdx % DAILY_HADITHS.length][1];
                } else if (lower.startsWith("dhikr-")) {
                    nextTitle = DAILY_DHIKR[dayIdx % DAILY_DHIKR.length][0];
                    nextBody = DAILY_DHIKR[dayIdx % DAILY_DHIKR.length][1];
                } else {
                    nextTitle = DAILY_GRATITUDE[dayIdx % DAILY_GRATITUDE.length][0];
                    nextBody = DAILY_GRATITUDE[dayIdx % DAILY_GRATITUDE.length][1];
                }
            } else if (lower.startsWith("rewards-daily-")) {
                if (!isCategoryEnabled(context, "rewards")) return;
                intervalMs = DAYS_AHEAD * DAY_MS;
            } else if (lower.startsWith("rewards-weekly-")) {
                if (!isCategoryEnabled(context, "rewards")) return;
                intervalMs = WEEKS_AHEAD * WEEK_MS;
            } else if (lower.startsWith("jumuah-")) {
                if (!isCategoryEnabled(context, "jumuah")) return;
                intervalMs = WEEKS_AHEAD * WEEK_MS;
            } else if (lower.startsWith("sunnahfast-")) {
                if (!isCategoryEnabled(context, "sunnahfast")) return;
                intervalMs = WEEKS_AHEAD * WEEK_MS;
            }

            if (intervalMs <= 0L) return;
            long nextTriggerMs = System.currentTimeMillis() + intervalMs;
            scheduleClone(context, alarmKey, firedIntent, nextTitle, nextBody, nextTriggerMs);
        } catch (Exception e) {
            Log.w(TAG, "rescheduleNextOccurrence failed for " + alarmKey, e);
        }
    }

    private static void scheduleClone(
        Context context,
        String alarmKey,
        Intent firedIntent,
        String title,
        String body,
        long nextTriggerMs
    ) {
        try {
            // Align to clean minute mark so drift never accumulates across days
            Calendar cal = Calendar.getInstance();
            cal.setTimeInMillis(nextTriggerMs);
            cal.set(Calendar.SECOND, 0);
            cal.set(Calendar.MILLISECOND, 0);
            long alignedMs = cal.getTimeInMillis();
            if (alignedMs <= System.currentTimeMillis() + 60_000L) {
                alignedMs = nextTriggerMs;
            }

            JSONObject obj = new JSONObject();
            obj.put("key", alarmKey);
            obj.put("triggerAtMs", alignedMs);
            obj.put("title", title != null ? title : firedIntent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_TITLE));
            obj.put("body", body != null ? body : firedIntent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_BODY));
            obj.put("channelId", SanctuaryNotificationChannels.normalize(
                firedIntent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_CHANNEL_ID)
            ));
            obj.put("actionUrl", firedIntent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_ACTION_URL));
            obj.put("prayerName", firedIntent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_PRAYER_NAME));
            obj.put("prayerTime", firedIntent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_PRAYER_TIME));
            obj.put("adhanUrl", firedIntent.getStringExtra(SanctuaryNotificationReceiver.EXTRA_ADHAN_URL));
            obj.put("isExactPrayerAdhan", firedIntent.getBooleanExtra(SanctuaryNotificationReceiver.EXTRA_IS_EXACT_ADHAN, false));
            obj.put("useAlarmClock",
                firedIntent.getBooleanExtra(SanctuaryNotificationReceiver.EXTRA_IS_EXACT_ADHAN, false)
                    || alarmKey.startsWith("tahajjud-"));

            JSONArray arr = new JSONArray();
            arr.put(obj);
            SanctuaryAlarmScheduler.scheduleList(context, arr);
        } catch (Exception e) {
            Log.w(TAG, "scheduleClone failed for " + alarmKey, e);
        }
    }

    private static long atOffset(int dayOffset, int hour, int minute) {
        Calendar c = Calendar.getInstance();
        c.add(Calendar.DAY_OF_YEAR, dayOffset);
        c.set(Calendar.HOUR_OF_DAY, hour);
        c.set(Calendar.MINUTE, minute);
        c.set(Calendar.SECOND, 0);
        c.set(Calendar.MILLISECOND, 0);
        return c.getTimeInMillis();
    }

    private static void addIfFuture(
        JSONArray batch,
        long now,
        String key,
        long triggerAtMs,
        String title,
        String body,
        String channelId,
        String actionUrl,
        boolean useAlarmClock
    ) {
        if (triggerAtMs <= now + 10_000L) return;
        try {
            JSONObject obj = new JSONObject();
            obj.put("key", key);
            obj.put("triggerAtMs", triggerAtMs);
            obj.put("title", title);
            obj.put("body", body);
            obj.put("channelId", channelId);
            obj.put("actionUrl", actionUrl);
            obj.put("useAlarmClock", useAlarmClock);
            batch.put(obj);
        } catch (Exception ignored) {}
    }
}
