import {
  calculateTahajjudTimings,
  getUpcomingWhiteDays,
  getUpcomingSpecialIslamicDays,
  getRamadanSelfCareGuidance,
} from '../islamicScheduleService.ts';
import { GLOBAL_ADHAN_LIST } from '../../constants.ts';
import { ANDROID_CHANNELS } from './channels.ts';
import type { NativeAlarmPayload, PremiumReminderStatus } from './types.ts';

const FIVE_PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const;

export function parseHourMinute(timeStr?: string): [number, number] | null {
  if (!timeStr) return null;
  const match = String(timeStr).match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return [h, m];
}

function format12h(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function dateAtTime(base: Date, dayOffset: number, hours: number, minutes: number): Date {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset, hours, minutes, 0, 0);
  return d;
}

export function getSelectedAdhanUrl(): string {
  try {
    const customUrl = (localStorage.getItem('preferred-adhan-custom-url') || '').trim();
    if (customUrl.startsWith('https://') || customUrl.startsWith('http://')) {
      return customUrl;
    }
    const savedId =
      localStorage.getItem('sanctuary_selected_adhan_id') ||
      localStorage.getItem('preferred-adhan-id') ||
      localStorage.getItem('adhan_muezzin');
    const found = GLOBAL_ADHAN_LIST.find((a) => a.id === savedId);
    if (found?.audioUrl) return found.audioUrl;
  } catch {
    // ignore
  }
  return GLOBAL_ADHAN_LIST[0]?.audioUrl || '';
}

export function buildPrayerAlarms(timings: Record<string, string>, daysAhead = 14): NativeAlarmPayload[] {
  if (!timings || typeof timings !== 'object') return [];
  const now = Date.now();
  const adhanUrl = getSelectedAdhanUrl();
  const alarms: NativeAlarmPayload[] = [];

  for (let d = 0; d < daysAhead; d++) {
    for (const prayer of FIVE_PRAYERS) {
      const hm = parseHourMinute(timings[prayer]);
      if (!hm) continue;
      const exactDate = dateAtTime(new Date(now), d, hm[0], hm[1]);
      const exactMs = exactDate.getTime();
      const timeLabel = format12h(exactDate);

      if (exactMs > now + 5_000) {
        alarms.push({
          key: `prayer-exact-${d}-${prayer.toLowerCase()}`,
          triggerAtMs: exactMs,
          title: `Time for ${prayer} Prayer`,
          body: `Hayya 'ala as-Salah (${timeLabel}). Tap to listen to the Adhan or open your prayer guide.`,
          channelId: ANDROID_CHANNELS.ADHAN,
          actionUrl: `/?athan=${encodeURIComponent(prayer)}&time=${encodeURIComponent(timeLabel)}#/adhan`,
          prayerName: prayer,
          prayerTime: timeLabel,
          isExactPrayerAdhan: true,
          useAlarmClock: true,
          adhanUrl,
        });
      }

      const preMs = exactMs - 15 * 60 * 1000;
      if (preMs > now + 5_000) {
        alarms.push({
          key: `prayer-pre15-${d}-${prayer.toLowerCase()}`,
          triggerAtMs: preMs,
          title: `${prayer} in 15 minutes`,
          body: `Prepare for Wudu and greet ${prayer} (${timeLabel}) with a calm heart.`,
          channelId: ANDROID_CHANNELS.PRAYERS,
          actionUrl: '/#/prayers',
          prayerName: prayer,
          prayerTime: timeLabel,
          isExactPrayerAdhan: false,
          useAlarmClock: false,
        });
      }

      // 20-minute post-prayer reminder notification (standard notification like pre-15m alert)
      const check20Ms = exactMs + 20 * 60 * 1000;
      if (check20Ms > now + 5_000) {
        alarms.push({
          key: `prayer-check20-${d}-${prayer.toLowerCase()}`,
          triggerAtMs: check20Ms,
          title: `Have you prayed ${prayer}?`,
          body: `It has been 20 minutes since ${prayer} (${timeLabel}). If you haven't prayed yet, take a calm moment now.`,
          channelId: ANDROID_CHANNELS.PRAYERS,
          actionUrl: '/#/prayers',
          prayerName: prayer,
          prayerTime: timeLabel,
          isExactPrayerAdhan: false,
          useAlarmClock: false,
        });
      }
    }
  }
  return alarms;
}

function getCalmTahajjudAdhanUrl(): string {
  try {
    const raw = localStorage.getItem('tahajjud-reminder-settings');
    const saved = raw ? JSON.parse(raw) : {};
    const sound = saved?.sound || 'calm_madinah_adhan';
    if (sound === 'custom' && saved?.customSoundUrl && /^https?:\/\//i.test(saved.customSoundUrl)) {
      return saved.customSoundUrl;
    }
    const idMap: Record<string, string> = {
      calm_madinah_adhan: 'madinah',
      calm_fajr_adhan: 'fajr_toubar',
      calm_levant_adhan: 'lebanon',
      calm_aqsa_adhan: 'aqsa',
      golden_adhan: 'arkani',
    };
    const targetId = idMap[sound] || 'madinah';
    const match = GLOBAL_ADHAN_LIST.find((a) => a.id === targetId);
    if (match?.audioUrl) return match.audioUrl;
  } catch {}
  return GLOBAL_ADHAN_LIST.find((a) => a.id === 'madinah')?.audioUrl || getSelectedAdhanUrl();
}

export function buildTahajjudAlarms(timings: Record<string, string>, daysAhead = 14): NativeAlarmPayload[] {
  const now = Date.now();
  const maghrib = timings?.Maghrib || timings?.maghrib || (typeof localStorage !== 'undefined' ? localStorage.getItem('last_maghrib_time') : '') || '18:30';
  const fajr = timings?.Fajr || timings?.fajr || (typeof localStorage !== 'undefined' ? localStorage.getItem('last_fajr_time') : '') || '05:00';
  let customOffsetMinutes = 0;
  let offsetMode = 'last_third';
  let customTime = '';
  try {
    const raw = localStorage.getItem('tahajjud_offset_minutes');
    if (raw) customOffsetMinutes = Number(raw) || 0;
    const savedRaw = localStorage.getItem('tahajjud-reminder-settings');
    if (savedRaw) {
      const parsed = JSON.parse(savedRaw);
      if (parsed?.offset) offsetMode = String(parsed.offset);
      if (typeof parsed?.customTime === 'string') customTime = parsed.customTime.trim();
    }
  } catch {
    // ignore
  }
  const calc = calculateTahajjudTimings(maghrib, fajr, new Date(now));
  const fajrHm = parseHourMinute(fajr) || [5, 0];
  let startHm = parseHourMinute(calc?.startTimeStr) || [3, 30];
  let preFajrSubtract = 0;
  let bodyText = 'The last third of the night has begun. Rise calmly for Qiyam Al-Layl and sincere Du’a.';

  const customHm = offsetMode === 'custom_time' ? parseHourMinute(customTime) : null;
  if (customHm) {
    startHm = customHm;
    customOffsetMinutes = 0;
    bodyText = 'Your personal Tahajjud alarm is ringing. Rise calmly for Qiyam Al-Layl and sincere Du’a.';
  } else if (offsetMode === '60_min_before_fajr') {
    startHm = fajrHm;
    preFajrSubtract = 60;
    customOffsetMinutes = 0;
    bodyText = '60 minutes until Fajr. Rise calmly for Tahajjud prayer and Du’a.';
  } else if (offsetMode === '45_min_before_fajr') {
    startHm = fajrHm;
    preFajrSubtract = 45;
    customOffsetMinutes = 0;
    bodyText = '45 minutes until Fajr. Rise calmly for Tahajjud prayer and Du’a.';
  } else if (offsetMode === '30_min_before_fajr') {
    startHm = fajrHm;
    preFajrSubtract = 30;
    customOffsetMinutes = 0;
    bodyText = '30 minutes until Fajr. Rise calmly for Tahajjud prayer and Du’a.';
  }

  const alarms: NativeAlarmPayload[] = [];
  const adhanUrl = getCalmTahajjudAdhanUrl();

  for (let d = 0; d < daysAhead; d++) {
    const trigger = dateAtTime(new Date(now), d, startHm[0], startHm[1]);
    trigger.setMinutes(trigger.getMinutes() - preFajrSubtract + customOffsetMinutes);
    if (trigger.getTime() <= now + 5_000) continue;
    const label = format12h(trigger);
    alarms.push({
      key: `tahajjud-exact-${d}`,
      triggerAtMs: trigger.getTime(),
      title: `Time for Tahajjud (${label})`,
      body: bodyText,
      channelId: ANDROID_CHANNELS.TAHAJJUD,
      actionUrl: `/?tahajjud=ringing&time=${encodeURIComponent(label)}#/resources?resId=adhkar&category=sleep`,
      prayerName: 'Tahajjud',
      prayerTime: label,
      isExactPrayerAdhan: false,
      useAlarmClock: true,
      adhanUrl,
    });
  }
  return alarms;
}

function readBoolPref(key: string, defaultValue = true): boolean {
  try {
    if (typeof localStorage === 'undefined') return defaultValue;
    const raw = localStorage.getItem(key);
    if (raw === null) {
      // Also check any user-scoped copy (suffix or prefix)
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.endsWith(`_${key}`)) {
          const v = localStorage.getItem(k);
          if (v !== null) return v !== 'false';
        }
      }
      return defaultValue;
    }
    return raw !== 'false';
  } catch {
    return defaultValue;
  }
}

export function buildRamadanAlarms(timings: Record<string, string>, isRamadanActive: boolean, daysAhead = 7): NativeAlarmPayload[] {
  if (!isRamadanActive) return [];
  if (!readBoolPref('ramadan_alarms_enabled', true)) return [];

  const suhoorOn = readBoolPref('ramadan_suhoor_alert', true);
  const iftarOn = readBoolPref('ramadan_iftar_dua_alert', true);
  const taraweehOn = readBoolPref('ramadan_taraweeh_alert', true);
  const selfCareOn = readBoolPref('ramadan_selfcare_alert', true);

  const now = Date.now();
  const baseDate = new Date(now);
  const alarms: NativeAlarmPayload[] = [];
  const fajrHm = parseHourMinute(timings?.Fajr || timings?.fajr) || [5, 0];
  const maghribHm = parseHourMinute(timings?.Maghrib || timings?.maghrib) || [18, 30];
  const ishaHm = parseHourMinute(timings?.Isha || timings?.isha) || [19, 50];

  const baseRamadanDay = (() => {
    try {
      const saved = Number(localStorage.getItem('ramadan-current-day') || '0');
      if (saved >= 1 && saved <= 30) return saved;
    } catch {}
    return 1;
  })();

  for (let d = 0; d < daysAhead; d++) {
    const dayNum = Math.min(30, baseRamadanDay + d);
    const guidance = getRamadanSelfCareGuidance(dayNum, 'suhoor');

    if (suhoorOn) {
      const suhoor = dateAtTime(baseDate, d, fajrHm[0], fajrHm[1]);
      suhoor.setMinutes(suhoor.getMinutes() - 45);
      if (suhoor.getTime() > now + 5_000) {
        alarms.push({
          key: `ramadan-suhoor-${d}`,
          triggerAtMs: suhoor.getTime(),
          title: `Suhoor Mubarak · Day ${dayNum}`,
          body: `45 min until Fajr. ${guidance?.phaseTip || 'Hydrate gently, eat with gratitude, and renew your Niyyah.'}`,
          channelId: ANDROID_CHANNELS.PRAYERS,
          actionUrl: '/#/ramadan',
          useAlarmClock: true,
        });
      }

      const imsak = dateAtTime(baseDate, d, fajrHm[0], fajrHm[1]);
      imsak.setMinutes(imsak.getMinutes() - 10);
      if (imsak.getTime() > now + 5_000) {
        alarms.push({
          key: `ramadan-imsak-${d}`,
          triggerAtMs: imsak.getTime(),
          title: 'Imsak · 10 Minutes to Fajr',
          body: 'Finish water & food softly, rinse your mouth, and welcome Fajr with calm presence.',
          channelId: ANDROID_CHANNELS.PRAYERS,
          actionUrl: '/#/ramadan',
        });
      }
    }

    if (selfCareOn) {
      const morningPace = dateAtTime(baseDate, d, 9, 30);
      if (morningPace.getTime() > now + 5_000) {
        alarms.push({
          key: `ramadan-morning-${d}`,
          triggerAtMs: morningPace.getTime(),
          title: `Ramadan Day ${dayNum} · Morning Barakah`,
          body: 'Guard your tongue, recite a few pages of Quran, and begin your day in remembrance.',
          channelId: ANDROID_CHANNELS.ENGAGEMENT,
          actionUrl: '/#/ramadan',
        });
      }

      const middayReset = dateAtTime(baseDate, d, 13, 45);
      if (middayReset.getTime() > now + 5_000) {
        alarms.push({
          key: `ramadan-midday-${d}`,
          triggerAtMs: middayReset.getTime(),
          title: 'Midday Spiritual Reset',
          body: 'Pause for 2 minutes of Istighfar & a calm breath. Rest without guilt — fasting is worship.',
          channelId: ANDROID_CHANNELS.ENGAGEMENT,
          actionUrl: '/#/ramadan',
        });
      }
    }

    if (iftarOn) {
      const preIftar = dateAtTime(baseDate, d, maghribHm[0], maghribHm[1]);
      preIftar.setMinutes(preIftar.getMinutes() - 15);
      if (preIftar.getTime() > now + 5_000) {
        alarms.push({
          key: `ramadan-preiftar-${d}`,
          triggerAtMs: preIftar.getTime(),
          title: 'Golden Du’a Window · 15m to Iftar',
          body: 'Raise your hands now — the supplication of the fasting person is never rejected.',
          channelId: ANDROID_CHANNELS.PRAYERS,
          actionUrl: '/#/ramadan',
          useAlarmClock: true,
        });
      }

      const iftarExact = dateAtTime(baseDate, d, maghribHm[0], maghribHm[1]);
      if (iftarExact.getTime() > now + 5_000) {
        alarms.push({
          key: `ramadan-iftar-${d}`,
          triggerAtMs: iftarExact.getTime(),
          title: `Iftar Time · Day ${dayNum}`,
          body: 'Break your fast with dates and water: "Dhahaba adh-dhama’u wabtallatil-‘urooqu wa thabatal-ajru in sha’ Allah."',
          channelId: ANDROID_CHANNELS.PRAYERS,
          actionUrl: '/#/ramadan',
          useAlarmClock: true,
        });
      }
    }

    if (taraweehOn) {
      const taraweeh = dateAtTime(baseDate, d, ishaHm[0], ishaHm[1]);
      taraweeh.setMinutes(taraweeh.getMinutes() + 20);
      if (taraweeh.getTime() > now + 5_000) {
        alarms.push({
          key: `ramadan-taraweeh-${d}`,
          triggerAtMs: taraweeh.getTime(),
          title: 'Taraweeh & Witr Call',
          body: 'Stand with serenity tonight — whoever prays Ramadan nights in faith is forgiven.',
          channelId: ANDROID_CHANNELS.PRAYERS,
          actionUrl: '/#/ramadan',
        });
      }
    }

    if (dayNum >= 21 && dayNum % 2 === 1) {
      const qadr = dateAtTime(baseDate, d, 22, 30);
      if (qadr.getTime() > now + 5_000) {
        alarms.push({
          key: `ramadan-qadr-${d}`,
          triggerAtMs: qadr.getTime(),
          title: `Odd Night ${dayNum} · Seek Laylatul Qadr`,
          body: 'Better than a thousand months: "Allahumma innaka ‘Afuwwun tuhibbul-‘afwa fa’fu ‘anni."',
          channelId: ANDROID_CHANNELS.PRAYERS,
          actionUrl: '/#/ramadan',
          useAlarmClock: true,
        });
      }
    }
  }
  return alarms;
}

export function buildDailyAdhkarAlarms(daysAhead = 14): NativeAlarmPayload[] {
  const now = Date.now();
  const alarms: NativeAlarmPayload[] = [];
  for (let d = 0; d < daysAhead; d++) {
    const morning = dateAtTime(new Date(now), d, 7, 30);
    if (morning.getTime() > now + 5_000) {
      alarms.push({
        key: `adhkar-morning-${d}`,
        triggerAtMs: morning.getTime(),
        title: 'Morning Adhkar',
        body: 'Begin your day in remembrance and protection with morning Adhkar.',
        channelId: ANDROID_CHANNELS.PRAYERS,
        actionUrl: '/#/resources?resId=adhkar&category=morning',
      });
    }
    const evening = dateAtTime(new Date(now), d, 17, 30);
    if (evening.getTime() > now + 5_000) {
      alarms.push({
        key: `adhkar-evening-${d}`,
        triggerAtMs: evening.getTime(),
        title: 'Evening Adhkar',
        body: 'Settle your heart before nightfall with evening remembrance.',
        channelId: ANDROID_CHANNELS.PRAYERS,
        actionUrl: '/#/resources?resId=adhkar&category=evening',
      });
    }
    const night = dateAtTime(new Date(now), d, 21, 30);
    if (night.getTime() > now + 5_000) {
      alarms.push({
        key: `adhkar-sleep-${d}`,
        triggerAtMs: night.getTime(),
        title: 'Du’a Before Sleep',
        body: 'End the night with Ayat al-Kursi and calming bedtime Adhkar.',
        channelId: ANDROID_CHANNELS.PRAYERS,
        actionUrl: '/#/resources?resId=adhkar&category=sleep',
      });
    }
  }
  return alarms;
}

export function buildWhiteDaysAlarms(): NativeAlarmPayload[] {
  const now = Date.now();
  const alarms: NativeAlarmPayload[] = [];
  try {
    const result = getUpcomingWhiteDays();
    const upcoming = [
      ...(result?.currentMonthDays || []),
      ...(result?.nextMonthDays || []),
    ].slice(0, 6);
    for (const day of upcoming) {
      const target = day?.gregorianDate ? new Date(day.gregorianDate) : null;
      if (!target || Number.isNaN(target.getTime())) continue;
      const eve = new Date(target.getFullYear(), target.getMonth(), target.getDate() - 1, 20, 0, 0, 0);
      if (eve.getTime() > now + 5_000) {
        alarms.push({
          key: `whitedays-eve-${day.hijriMonthIdx}-${day.hijriDay}`,
          triggerAtMs: eve.getTime(),
          title: 'White Days Fast Tomorrow',
          body: `Tomorrow is the ${day.hijriDay}th of ${day.hijriMonthName} (Ayyam al-Beed). Consider setting your fast intention tonight.`,
          channelId: ANDROID_CHANNELS.PRAYERS,
          actionUrl: '/#/prayers',
        });
      }
    }
  } catch {
    // ignore
  }
  return alarms;
}

export function buildSpecialIslamicDaysAlarms(): NativeAlarmPayload[] {
  const now = Date.now();
  const alarms: NativeAlarmPayload[] = [];
  try {
    const upcoming = getUpcomingSpecialIslamicDays(4) || [];
    for (const item of upcoming) {
      const target = item?.gregorianDate ? new Date(item.gregorianDate) : null;
      if (!target || Number.isNaN(target.getTime())) continue;
      const morning = new Date(target.getFullYear(), target.getMonth(), target.getDate(), 8, 30, 0, 0);
      if (morning.getTime() > now + 5_000) {
        const slug = String(item.id || item.title || 'day').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 24);
        alarms.push({
          key: `islamicday-${slug}`,
          triggerAtMs: morning.getTime(),
          title: item.title || 'Blessed Islamic Day',
          body: item.morningBody || item.eveBody || 'Today is a special occasion in the Islamic calendar.',
          channelId: ANDROID_CHANNELS.PRAYERS,
          actionUrl: '/#/prayers',
        });
      }
    }
  } catch {
    // ignore
  }
  return alarms;
}

export function buildDailyKhatamAlarms(daysAhead = 5): NativeAlarmPayload[] {
  const now = Date.now();
  const alarms: NativeAlarmPayload[] = [];
  for (let d = 0; d < daysAhead; d++) {
    const at = dateAtTime(new Date(now), d, 19, 0);
    if (at.getTime() > now + 5_000) {
      alarms.push({
        key: `khatam-daily-${d}`,
        triggerAtMs: at.getTime(),
        title: 'Khatam Journey Reminder',
        body: 'Watch today’s Khatam reflection and read a few verses to keep your streak alive.',
        channelId: ANDROID_CHANNELS.KHATAM,
        actionUrl: '/#/khatam',
      });
    }
  }
  return alarms;
}

export function buildDailyNoorTalkAlarms(daysAhead = 5): NativeAlarmPayload[] {
  const now = Date.now();
  const alarms: NativeAlarmPayload[] = [];
  for (let d = 0; d < daysAhead; d++) {
    const at = dateAtTime(new Date(now), d, 14, 0);
    if (at.getTime() > now + 5_000) {
      alarms.push({
        key: `noortalk-daily-${d}`,
        triggerAtMs: at.getTime(),
        title: 'NoorTalk Community',
        body: 'See fresh reflections, stories, and reminders shared by the Ummah today.',
        channelId: ANDROID_CHANNELS.NOORTALK,
        actionUrl: '/#/feed',
      });
    }
  }
  return alarms;
}

export function buildPremiumAlarms(status: PremiumReminderStatus | null): NativeAlarmPayload[] {
  if (!status || status.isLifetime) return [];
  const now = Date.now();
  if (status.isPremium && status.expiresAt) {
    const expMs = new Date(status.expiresAt).getTime();
    if (Number.isFinite(expMs) && expMs > now + 2 * 86_400_000) {
      return [
        {
          key: 'premium-expiring-soon',
          triggerAtMs: expMs - 48 * 3_600_000,
          title: 'Sanctuary Pass Renewing Soon',
          body: 'Your Sanctuary Pass expires in 2 days. Tap to continue uninterrupted access.',
          channelId: ANDROID_CHANNELS.ANNOUNCEMENTS,
          actionUrl: '/#/premium',
        },
      ];
    }
  }
  if (!status.isPremium && status.trialExpired) {
    const at = dateAtTime(new Date(now), 2, 11, 0);
    return [
      {
        key: 'premium-trial-expired',
        triggerAtMs: at.getTime(),
        title: 'Continue Your Sanctuary Pass',
        body: 'Your trial ended — unlock full Ad-Free Quran audio, themes, and tools anytime.',
        channelId: ANDROID_CHANNELS.ANNOUNCEMENTS,
        actionUrl: '/#/premium',
      },
    ];
  }
  return [];
}

export function buildInactivityAlarms(baseMs = Date.now()): NativeAlarmPayload[] {
  const days = [2, 4, 7, 14, 21, 30];
  const titles = [
    'We miss you in the Sanctuary',
    'Your daily peace awaits',
    'Come join the Ummah today',
    'A gentle Du’a for your return',
    'Your Khatam journey is waiting',
    'The doors of Habibi Sanctuary are open',
  ];
  const bodies = [
    'Take two calm minutes for Adhkar, a verse of Quran, or today’s prayer times.',
    'It has been a few days. Return for your prayer schedule, reflection, and community.',
    'New NoorTalk reflections and Khatam videos are ready for you. Assalamu Alaikum!',
    'Even one ayah a day illuminates the heart. Come back when you are ready.',
    'Check in with today’s prayer times and pick up right where you left off.',
    'We are glad to be your companion. Tap to return to Habibi Sanctuary.',
  ];
  const now = Date.now();
  return days
    .map((day, idx) => {
      const triggerAtMs = baseMs + day * 86_400_000;
      if (triggerAtMs <= now + 60_000) return null;
      return {
        key: `inactivity-${day}d`,
        requestCode: 78000 + day,
        triggerAtMs,
        title: titles[idx],
        body: bodies[idx],
        channelId: ANDROID_CHANNELS.ENGAGEMENT,
        actionUrl: day % 2 === 0 ? '/#/prayers' : '/#/community',
      } as NativeAlarmPayload;
    })
    .filter((x): x is NativeAlarmPayload => Boolean(x));
}

const DAILY_AYAHS: Array<{ title: string; body: string }> = [
  {
    title: 'Daily Ayah · Ash-Sharh 94:6',
    body: '"Verily, with every hardship comes ease." Take a quiet breath and open the Quran today.',
  },
  {
    title: 'Daily Ayah · Al-Baqarah 2:152',
    body: '"So remember Me; I will remember you." Tap to read a verse or log morning Adhkar.',
  },
  {
    title: 'Daily Ayah · Ar-Ra\'d 13:28',
    body: '"Unquestionably, by the remembrance of Allah hearts are assured." Find peace for 2 minutes.',
  },
  {
    title: 'Daily Ayah · Al-Hadid 57:4',
    body: '"And He is with you wherever you are." Begin today with gratitude and clarity.',
  },
  {
    title: 'Daily Ayah · At-Talaq 65:3',
    body: '"Whoever relies upon Allah — then He is sufficient for him." Start your day with Tawakkul.',
  },
  {
    title: 'Daily Ayah · Al-Baqarah 2:286',
    body: '"Allah does not burden a soul beyond that it can bear." Keep going with hope.',
  },
  {
    title: 'Daily Ayah · Ibrahim 14:7',
    body: '"If you are grateful, I will surely increase you." Reflect on one blessing right now.',
  },
];

export function buildJumuahAlarms(weeksAhead = 4): NativeAlarmPayload[] {
  const now = Date.now();
  const alarms: NativeAlarmPayload[] = [];
  const today = new Date(now);
  const daysUntilFriday = (5 - today.getDay() + 7) % 7;

  for (let w = 0; w < weeksAhead; w++) {
    const offset = daysUntilFriday + w * 7;
    const kahf = dateAtTime(today, offset, 10, 0);
    if (kahf.getTime() > now + 5_000) {
      alarms.push({
        key: `jumuah-kahf-${w}`,
        triggerAtMs: kahf.getTime(),
        title: "Jumu'ah Mubarak · Surah Al-Kahf",
        body: 'Illuminate the week between two Fridays — tap to read or listen to Surah Al-Kahf.',
        channelId: ANDROID_CHANNELS.PRAYERS,
        actionUrl: '/#/quran?surah=18',
      });
    }
    const sadaqah = dateAtTime(today, offset, 13, 30);
    if (sadaqah.getTime() > now + 5_000) {
      alarms.push({
        key: `jumuah-sadaqah-${w}`,
        triggerAtMs: sadaqah.getTime(),
        title: 'Friday Sadaqah Reminder',
        body: 'Small charity given on Jumu’ah brings lasting Barakah. Explore active Firdaus causes.',
        channelId: ANDROID_CHANNELS.ENGAGEMENT,
        actionUrl: '/#/firdaus-charity',
      });
    }
    const salawat = dateAtTime(today, offset, 15, 30);
    if (salawat.getTime() > now + 5_000) {
      alarms.push({
        key: `jumuah-duaa-${w}`,
        triggerAtMs: salawat.getTime(),
        title: 'Last Hour of Friday · Du’a & Salawat',
        body: 'Send abundant blessings upon the Prophet (SAW) and ask Allah for what is in your heart.',
        channelId: ANDROID_CHANNELS.PRAYERS,
        actionUrl: '/#/resources?resId=duas',
      });
    }
  }
  return alarms;
}

export function buildDailyQuranAndStreakAlarms(daysAhead = 14): NativeAlarmPayload[] {
  const now = Date.now();
  const alarms: NativeAlarmPayload[] = [];
  const today = new Date(now);
  const startDayOfYear = Math.floor(
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
      Date.UTC(today.getFullYear(), 0, 0)) /
      86_400_000
  );

  for (let d = 0; d < daysAhead; d++) {
    const ayah = DAILY_AYAHS[(startDayOfYear + d) % DAILY_AYAHS.length];
    const morning = dateAtTime(today, d, 9, 0);
    if (morning.getTime() > now + 5_000) {
      alarms.push({
        key: `quran-daily-${d}`,
        triggerAtMs: morning.getTime(),
        title: ayah.title,
        body: ayah.body,
        channelId: ANDROID_CHANNELS.KHATAM,
        actionUrl: '/#/quran',
      });
    }
    const streak = dateAtTime(today, d, 20, 30);
    if (streak.getTime() > now + 5_000) {
      alarms.push({
        key: `quran-streak-${d}`,
        triggerAtMs: streak.getTime(),
        title: 'Protect Your Daily Streak',
        body: 'Before midnight, log one prayer, Adhkar, or ayah to keep your Hasanat streak growing.',
        channelId: ANDROID_CHANNELS.ENGAGEMENT,
        actionUrl: '/#/prayers',
      });
    }
  }
  return alarms;
}

const DAILY_FIRDAUS_PROMPTS = [
  {
    title: 'Daily Firdaus Hub Check-In',
    body: 'See active clean water, orphan care, and relief drives in Firdaus Charity Hub.',
  },
  {
    title: 'Barakah in Every Small Gift',
    body: 'Visit Firdaus Charity Hub for verified field updates and community announcements.',
  },
  {
    title: 'Sadaqah Brings Ease',
    body: 'Check today’s Firdaus Charity group updates and support a cause close to your heart.',
  },
  {
    title: 'Together for Mercy',
    body: 'Drop by Firdaus Charity Hub to track live confirmed gifts and new humanitarian drives.',
  },
];

export function buildDailyFirdausReminderAlarms(daysAhead = 14): NativeAlarmPayload[] {
  const now = Date.now();
  const alarms: NativeAlarmPayload[] = [];
  const today = new Date(now);
  const startDayOfYear = Math.floor(
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
      Date.UTC(today.getFullYear(), 0, 0)) /
      86_400_000
  );

  for (let d = 0; d < daysAhead; d++) {
    const prompt = DAILY_FIRDAUS_PROMPTS[(startDayOfYear + d) % DAILY_FIRDAUS_PROMPTS.length];
    const noon = dateAtTime(today, d, 12, 30);
    if (noon.getTime() > now + 5_000) {
      alarms.push({
        key: `firdaus-daily-${d}`,
        triggerAtMs: noon.getTime(),
        title: prompt.title,
        body: prompt.body,
        channelId: ANDROID_CHANNELS.ENGAGEMENT,
        actionUrl: '/#/firdaus-charity',
      });
    }
  }
  return alarms;
}

const DAILY_KIDS_MORNING_PROMPTS = [
  {
    title: 'Kids Story Time',
    body: 'Sit together for a short, inspiring Islamic story in the Kids Section.',
  },
  {
    title: 'Morning Family Watch',
    body: 'Discover gentle Quran lessons and daily duas made for children today.',
  },
  {
    title: 'Learn & Smile Together',
    body: 'Open the Kids Section for a wholesome Islamic video with your little ones.',
  },
  {
    title: 'Prophetic Values for Kids',
    body: 'Start the day with kindness, gratitude, and faith-filled stories in Kids Section.',
  },
];

const DAILY_KIDS_EVENING_PROMPTS = [
  {
    title: 'Evening Family Video Time',
    body: 'Wind down together with a peaceful Islamic story from the Kids Section.',
  },
  {
    title: 'Bedtime Duas & Stories',
    body: 'Visit the Kids Section with your children before bedtime for calm reminders.',
  },
  {
    title: 'Quality Screen Time',
    body: 'Bring the family together for today’s featured Kids Section video.',
  },
  {
    title: 'Moments That Last',
    body: 'Check in to the Kids Section for uplifting Islamic videos your kids will love.',
  },
];

export function buildDailyKidsVideoReminderAlarms(daysAhead = 14): NativeAlarmPayload[] {
  const now = Date.now();
  const alarms: NativeAlarmPayload[] = [];
  const today = new Date(now);
  const startDayOfYear = Math.floor(
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
      Date.UTC(today.getFullYear(), 0, 0)) /
      86_400_000
  );

  for (let d = 0; d < daysAhead; d++) {
    const idx = (startDayOfYear + d) % DAILY_KIDS_MORNING_PROMPTS.length;
    const morning = dateAtTime(today, d, 10, 0);
    if (morning.getTime() > now + 5_000) {
      const prompt = DAILY_KIDS_MORNING_PROMPTS[idx];
      alarms.push({
        key: `kids-daily-am-${d}`,
        triggerAtMs: morning.getTime(),
        title: prompt.title,
        body: prompt.body,
        channelId: ANDROID_CHANNELS.KHATAM,
        actionUrl: '/#/kids',
      });
    }

    const evening = dateAtTime(today, d, 17, 30);
    if (evening.getTime() > now + 5_000) {
      const prompt = DAILY_KIDS_EVENING_PROMPTS[idx];
      alarms.push({
        key: `kids-daily-pm-${d}`,
        triggerAtMs: evening.getTime(),
        title: prompt.title,
        body: prompt.body,
        channelId: ANDROID_CHANNELS.KHATAM,
        actionUrl: '/#/kids',
      });
    }
  }
  return alarms;
}


export function buildDailyRewardsAlarms(daysAhead = 14): NativeAlarmPayload[] {
  const now = Date.now();
  const alarms: NativeAlarmPayload[] = [];
  const today = new Date(now);

  for (let d = 0; d < daysAhead; d++) {
    const gift = dateAtTime(today, d, 12, 30);
    if (gift.getTime() > now + 5_000) {
      alarms.push({
        key: `rewards-daily-${d}`,
        triggerAtMs: gift.getTime(),
        title: 'Daily Barakah Gift Waiting',
        body: 'Claim your daily Coin Shop bonus and check today’s community challenges.',
        channelId: ANDROID_CHANNELS.ENGAGEMENT,
        actionUrl: '/#/coin-shop',
      });
    }
  }

  const daysUntilSunday = (7 - today.getDay()) % 7;
  for (let w = 0; w < 4; w++) {
    const recap = dateAtTime(today, daysUntilSunday + w * 7, 11, 0);
    if (recap.getTime() > now + 5_000) {
      alarms.push({
        key: `rewards-weekly-${w}`,
        triggerAtMs: recap.getTime(),
        title: 'Your Weekly Spiritual Recap',
        body: 'See how many prayers, verses, and Hasanat you built this week in Sanctuary.',
        channelId: ANDROID_CHANNELS.ENGAGEMENT,
        actionUrl: '/#/progress',
      });
    }
  }
  return alarms;
}

const OFFLINE_HADITHS: Array<{ title: string; body: string }> = [
  { title: 'Hadith of the Day', body: '"The best of you are those with the best character." (Bukhari)' },
  { title: 'Hadith of the Day', body: '"Purity is half of faith, and Alhamdulillah fills the scale." (Muslim)' },
  { title: 'Hadith of the Day', body: '"Make things easy and do not make them difficult; give glad tidings." (Bukhari)' },
  { title: 'Hadith of the Day', body: '"Smiling in your brother’s face is charity." (Tirmidhi)' },
  { title: 'Hadith of the Day', body: '"The most beloved deeds to Allah are those done consistently, even if small." (Bukhari)' },
  { title: 'Hadith of the Day', body: '"A good word is charity." (Bukhari & Muslim)' },
  { title: 'Hadith of the Day', body: '"Whoever relieves a believer’s hardship, Allah relieves theirs." (Muslim)' },
  { title: 'Hadith of the Day', body: '"Guard your prayer, for it is light, proof, and salvation." (Ahmad)' },
  { title: 'Hadith of the Day', body: '"He who is not grateful to people is not grateful to Allah." (Tirmidhi)' },
  { title: 'Hadith of the Day', body: '"Two words light on the tongue, heavy on the scale: SubhanAllah wa bihamdihi." (Bukhari)' },
];

const OFFLINE_DHIKR: Array<{ title: string; body: string }> = [
  { title: 'Quiet Dhikr Pause', body: 'Take 30 seconds: SubhanAllah (10x), Alhamdulillah (10x), Allahu Akbar (10x).' },
  { title: 'Istighfar Reset', body: 'Whisper "Astaghfirullah al-Azim" three times and lighten your heart.' },
  { title: 'Salawat Moment', body: 'Send blessings upon the Prophet (SAW): "Allahumma salli ’ala Muhammad."' },
  { title: 'La hawla wa la quwwata', body: 'Release stress with "La hawla wa la quwwata illa billah."' },
  { title: 'HasbunAllah', body: 'Center your mind: "HasbunAllahu wa ni’mal wakeel."' },
  { title: 'Gratitude Breath', body: 'Pause for a moment and say "Alhamdulillah ’ala kulli hal."' },
  { title: 'Light on the Tongue', body: 'Recite "SubhanAllahi wa bihamdihi, SubhanAllahil-Azim."' },
];

const OFFLINE_GRATITUDE: Array<{ title: string; body: string }> = [
  { title: 'Evening Gratitude Check-In', body: 'Name one blessing Allah placed in your day today.' },
  { title: 'Gentle Reflection', body: 'Before sleep, forgive anyone who upset you today for the sake of Allah.' },
  { title: 'Heart Check', body: 'What small good deed made today meaningful? Say Alhamdulillah for it.' },
  { title: 'Peaceful Close', body: 'Renew your intention for tomorrow’s Fajr and rest in remembrance.' },
];

export function buildOfflineHadithAndDhikrAlarms(daysAhead = 14): NativeAlarmPayload[] {
  const now = Date.now();
  const alarms: NativeAlarmPayload[] = [];
  const today = new Date(now);
  const startDayOfYear = Math.floor(
    (Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) -
      Date.UTC(today.getFullYear(), 0, 0)) /
      86_400_000
  );

  for (let d = 0; d < daysAhead; d++) {
    const idx = startDayOfYear + d;
    const hadith = OFFLINE_HADITHS[idx % OFFLINE_HADITHS.length];
    const dhikr = OFFLINE_DHIKR[idx % OFFLINE_DHIKR.length];
    const grat = OFFLINE_GRATITUDE[idx % OFFLINE_GRATITUDE.length];

    const hAt = dateAtTime(today, d, 11, 15);
    if (hAt.getTime() > now + 5_000) {
      alarms.push({
        key: `hadith-daily-${d}`,
        triggerAtMs: hAt.getTime(),
        title: hadith.title,
        body: hadith.body,
        channelId: ANDROID_CHANNELS.PRAYERS,
        actionUrl: '/#/resources?resId=hadith',
      });
    }
    const dAt = dateAtTime(today, d, 15, 0);
    if (dAt.getTime() > now + 5_000) {
      alarms.push({
        key: `dhikr-daily-${d}`,
        triggerAtMs: dAt.getTime(),
        title: dhikr.title,
        body: dhikr.body,
        channelId: ANDROID_CHANNELS.ENGAGEMENT,
        actionUrl: '/#/resources?resId=tasbih',
      });
    }
    const gAt = dateAtTime(today, d, 21, 0);
    if (gAt.getTime() > now + 5_000) {
      alarms.push({
        key: `gratitude-daily-${d}`,
        triggerAtMs: gAt.getTime(),
        title: grat.title,
        body: grat.body,
        channelId: ANDROID_CHANNELS.ENGAGEMENT,
        actionUrl: '/#/resources?resId=adhkar&category=sleep',
      });
    }
  }
  return alarms;
}

export function buildSunnahFastingAlarms(weeksAhead = 4): NativeAlarmPayload[] {
  const now = Date.now();
  const alarms: NativeAlarmPayload[] = [];
  const today = new Date(now);
  const toSunday = (7 - today.getDay()) % 7;
  const toWednesday = (3 - today.getDay() + 7) % 7;

  for (let w = 0; w < weeksAhead; w++) {
    const monEve = dateAtTime(today, toSunday + w * 7, 20, 0);
    if (monEve.getTime() > now + 5_000) {
      alarms.push({
        key: `sunnahfast-mon-${w}`,
        triggerAtMs: monEve.getTime(),
        title: 'Sunnah Fast Tomorrow (Monday)',
        body: 'Consider setting your intention tonight to fast Monday, the beloved Sunnah day.',
        channelId: ANDROID_CHANNELS.PRAYERS,
        actionUrl: '/#/prayers',
      });
    }
    const thuEve = dateAtTime(today, toWednesday + w * 7, 20, 0);
    if (thuEve.getTime() > now + 5_000) {
      alarms.push({
        key: `sunnahfast-thu-${w}`,
        triggerAtMs: thuEve.getTime(),
        title: 'Sunnah Fast Tomorrow (Thursday)',
        body: 'Deeds are presented on Thursday — consider setting your fast intention tonight.',
        channelId: ANDROID_CHANNELS.PRAYERS,
        actionUrl: '/#/prayers',
      });
    }
  }
  return alarms;
}

