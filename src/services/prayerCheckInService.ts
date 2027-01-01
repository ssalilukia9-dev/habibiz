import { getUserScopedItem, setUserScopedItem } from '../lib/userStorage.ts';

export type FivePrayerName = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export const FIVE_PRAYER_NAMES: FivePrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

export const PRAYER_CHECK_DELAY_MS = 20 * 60 * 1000;
export const PRAYER_CHECK_WINDOW_MS = 2.5 * 60 * 60 * 1000;

function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPrayedTodayMap(date: Date = new Date()): Record<string, boolean> {
  try {
    const raw = getUserScopedItem(`sanctuary_prayers_prayed_${getTodayKey(date)}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function isPrayerPrayedToday(prayerName: string, date: Date = new Date()): boolean {
  const map = getPrayedTodayMap(date);
  return Boolean(map[prayerName] || map[prayerName.toLowerCase()]);
}

export function markPrayerPrayedToday(prayerName: string, prayed = true, date: Date = new Date()): Record<string, boolean> {
  const key = `sanctuary_prayers_prayed_${getTodayKey(date)}`;
  const next = { ...getPrayedTodayMap(date), [prayerName]: prayed };
  setUserScopedItem(key, JSON.stringify(next));
  // Clear any snooze for this prayer
  if (prayed) {
    setUserScopedItem(`sanctuary_prayer_check_dismissed_${getTodayKey(date)}_${prayerName}`, 'prayed');
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sanctuary_prayer_status_changed', { detail: { prayerName, prayed } }));
  }
  return next;
}

export function snoozePrayerCheckToday(prayerName: string, minutes = 10, date: Date = new Date()): void {
  const snoozeUntil = Date.now() + Math.max(1, minutes) * 60 * 1000;
  setUserScopedItem(
    `sanctuary_prayer_check_snooze_${getTodayKey(date)}_${prayerName}`,
    String(snoozeUntil)
  );
  setUserScopedItem(
    `sanctuary_prayer_check_dismissed_${getTodayKey(date)}_${prayerName}`,
    String(snoozeUntil)
  );
}

export function dismissPrayerCheckToday(prayerName: string, date: Date = new Date()): void {
  setUserScopedItem(
    `sanctuary_prayer_check_dismissed_${getTodayKey(date)}_${prayerName}`,
    'dismissed'
  );
}

export function parsePrayerDateToday(timeStr: string | undefined, now: Date = new Date()): Date | null {
  if (!timeStr) return null;
  const match = String(timeStr).match(/(\d{1,2}):(\d{2})/);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (/\bpm\b/i.test(timeStr) && hours < 12) hours += 12;
  if (/\bam\b/i.test(timeStr) && hours === 12) hours = 0;
  if (!Number.isFinite(hours) || !Number.isFinite(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0, 0);
}

export interface DuePrayerCheckIn {
  prayerName: FivePrayerName;
  prayerTimeStr: string;
  prayerDate: Date;
  minutesSince: number;
}

/**
 * Checks whether any of the 5 daily prayers passed >= 20 minutes ago today,
 * is not yet marked as prayed, and has not been dismissed/currently snoozed.
 */
export function getDuePrayerCheckIn(
  timings: Record<string, string> | null | undefined,
  now: Date = new Date()
): DuePrayerCheckIn | null {
  if (!timings) return null;
  const todayKey = getTodayKey(now);
  const nowMs = now.getTime();
  const prayedMap = getPrayedTodayMap(now);

  // Iterate latest to earliest so we remind about the most recent prayer first
  for (let i = FIVE_PRAYER_NAMES.length - 1; i >= 0; i--) {
    const prayerName = FIVE_PRAYER_NAMES[i];
    if (prayedMap[prayerName] || prayedMap[prayerName.toLowerCase()]) continue;

    const rawTime = timings[prayerName] || timings[prayerName.toLowerCase()];
    const prayerDate = parsePrayerDateToday(rawTime, now);
    if (!prayerDate) continue;

    const elapsedMs = nowMs - prayerDate.getTime();
    if (elapsedMs < PRAYER_CHECK_DELAY_MS || elapsedMs > PRAYER_CHECK_WINDOW_MS) continue;

    const snoozeRaw = getUserScopedItem(`sanctuary_prayer_check_snooze_${todayKey}_${prayerName}`);
    if (snoozeRaw) {
      const snoozeUntil = Number(snoozeRaw);
      if (Number.isFinite(snoozeUntil) && nowMs < snoozeUntil) continue;
    }

    const dismissedRaw = getUserScopedItem(`sanctuary_prayer_check_dismissed_${todayKey}_${prayerName}`);
    if (dismissedRaw === 'prayed' || dismissedRaw === 'dismissed') continue;
    if (dismissedRaw) {
      const until = Number(dismissedRaw);
      if (Number.isFinite(until) && nowMs < until) continue;
    }

    return {
      prayerName,
      prayerTimeStr: prayerDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      prayerDate,
      minutesSince: Math.max(20, Math.floor(elapsedMs / 60_000)),
    };
  }

  return null;
}

export function getPrayerVirtuePrompt(prayerName: string): {
  title: string;
  motivation: string;
  rakats: string;
} {
  switch (prayerName.toLowerCase()) {
    case 'fajr':
      return {
        title: 'Rise for the Light of Fajr',
        motivation: 'Two rak’ahs before Fajr are better than the entire world and all it holds.',
        rakats: '2 Sunnah · 2 Fard',
      };
    case 'dhuhr':
      return {
        title: 'Pause & Reset With Dhuhr',
        motivation: 'Step back from the rush of midday — Allah awaits your heart in stillness.',
        rakats: '4 Sunnah · 4 Fard · 2 Sunnah',
      };
    case 'asr':
      return {
        title: 'Guard the Blessed Asr Hour',
        motivation: 'Whoever guards Fajr and Asr is promised entry into Paradise.',
        rakats: '4 Fard (4 Sunnah optional)',
      };
    case 'maghrib':
      return {
        title: 'Greet Sunset With Maghrib',
        motivation: 'The day has closed — seal your gratitude in the serene window of dusk.',
        rakats: '3 Fard · 2 Sunnah',
      };
    case 'isha':
      return {
        title: 'Close Your Night With Isha',
        motivation: 'Pray Isha with presence, and let your night rest beneath Allah’s protection.',
        rakats: '4 Fard · 2 Sunnah · Witr',
      };
    default:
      return {
        title: 'Have You Prayed?',
        motivation: 'Prayer is light, proof, and peace for the heart. Stand with calm energy.',
        rakats: 'Daily Obligatory Salah',
      };
  }
}
