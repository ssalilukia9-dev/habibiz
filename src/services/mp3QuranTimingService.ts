// Official MP3Quran Ayat Timing Sync Service
// Provides exact millisecond-level start_time / end_time verse synchronization
// for full-Surah Quran reciters (Islam Sobhi, Raad Al-Kurdi, Hazza Al-Balushi,
// Mansour Al-Salimi, Noreen Mohammad Siddiq, Okasha Kameny).

import { resolveReciterInfo } from '../constants.ts';

export interface AyahTimingEntry {
  ayah: number;        // 1-based ayah number in surah
  startMs: number;     // milliseconds from start of surah MP3
  endMs: number;       // milliseconds from start of surah MP3
}

const TIMING_CACHE_PREFIX = 'habibi_mp3quran_timing_v1:';
const memoryCache = new Map<string, AyahTimingEntry[]>();
const inFlightRequests = new Map<string, Promise<AyahTimingEntry[] | null>>();

// Verified official mp3quran.net/api/v3/ayat_timing/reads IDs matching each full-surah server folder
export const FULL_SURAH_TIMING_IDS: Record<number, number> = {
  26: 253, // Islam Sobhi (cdn.mp3quran.net/audio/islam-sobhi/r1/)
  27: 221, // Raad Al-Kurdi (cdn.mp3quran.net/audio/raad-kurdi/r1/)
  28: 231, // Hazza Al-Balushi (cdn.mp3quran.net/audio/hazza-balushi/r1/)
  29: 245, // Mansour Al-Salimi (cdn.mp3quran.net/audio/mansour-salimi/r1/)
  34: 138, // Noreen Mohammad Siddiq (cdn.mp3quran.net/audio/noreen-siddiq/r1/)
  35: 296, // Okasha Kameny (cdn.mp3quran.net/audio/okasha-kameny/r2/)
};

export function getMp3QuranTimingReadId(reciterId: number): number | null {
  const reciter = resolveReciterInfo(reciterId);
  if (typeof reciter.mp3QuranTimingId === 'number' && reciter.mp3QuranTimingId > 0) {
    return reciter.mp3QuranTimingId;
  }
  return FULL_SURAH_TIMING_IDS[reciter.id] ?? null;
}

function normalizeEntries(raw: unknown): AyahTimingEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries: AyahTimingEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const ayah = Number(obj.ayah);
    const startMs = Number(obj.start_time ?? obj.startMs);
    const endMs = Number(obj.end_time ?? obj.endMs);
    if (!Number.isFinite(ayah) || ayah < 1) continue;
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs < startMs) continue;
    entries.push({ ayah, startMs, endMs });
  }
  entries.sort((a, b) => a.ayah - b.ayah);
  return entries;
}

function readPersisted(key: string): AyahTimingEntry[] | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(TIMING_CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const normalized = normalizeEntries(parsed);
    return normalized.length > 0 ? normalized : null;
  } catch {
    return null;
  }
}

function writePersisted(key: string, entries: AyahTimingEntry[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    // Store compact tuples to minimize storage usage
    const compact = entries.map((e) => ({ ayah: e.ayah, start_time: e.startMs, end_time: e.endMs }));
    localStorage.setItem(TIMING_CACHE_PREFIX + key, JSON.stringify(compact));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export async function fetchFullSurahTimings(
  reciterId: number,
  surahNumber: number
): Promise<AyahTimingEntry[] | null> {
  const readId = getMp3QuranTimingReadId(reciterId);
  if (!readId || !surahNumber || surahNumber < 1 || surahNumber > 114) {
    return null;
  }

  const key = `${readId}:${surahNumber}`;
  const mem = memoryCache.get(key);
  if (mem) return mem;

  const persisted = readPersisted(key);
  if (persisted) {
    memoryCache.set(key, persisted);
    return persisted;
  }

  const pending = inFlightRequests.get(key);
  if (pending) return pending;

  const req = (async (): Promise<AyahTimingEntry[] | null> => {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(
        `https://www.mp3quran.net/api/v3/ayat_timing?surah=${surahNumber}&read=${readId}`,
        { signal: controller.signal }
      );
      clearTimeout(timeout);
      if (!res.ok) return null;
      const json = await res.json();
      const entries = normalizeEntries(json);
      if (entries.length === 0) return null;
      memoryCache.set(key, entries);
      writePersisted(key, entries);
      return entries;
    } catch {
      return null;
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, req);
  return req;
}

export function getCachedFullSurahTimings(
  reciterId: number,
  surahNumber: number
): AyahTimingEntry[] | null {
  const readId = getMp3QuranTimingReadId(reciterId);
  if (!readId) return null;
  const key = `${readId}:${surahNumber}`;
  const mem = memoryCache.get(key);
  if (mem) return mem;
  const persisted = readPersisted(key);
  if (persisted) {
    memoryCache.set(key, persisted);
    return persisted;
  }
  return null;
}

/**
 * Returns the 1-based ayah number currently being recited for a given playback time (ms).
 * Handles leading Bismillah silence (returns ayah 1) and brief waqf pauses between ayahs smoothly.
 */
export function getActiveAyahByTimeMs(
  timings: AyahTimingEntry[] | null | undefined,
  currentTimeMs: number
): number | null {
  if (!timings || timings.length === 0) return null;
  const t = Math.max(0, currentTimeMs);

  if (t < timings[0].startMs) {
    return timings[0].ayah;
  }

  let lo = 0;
  let hi = timings.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const entry = timings[mid];
    if (t >= entry.startMs && t < entry.endMs) {
      return entry.ayah;
    }
    if (t < entry.startMs) {
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }

  // Between two ayahs (waqf pause): hold the ayah that just finished until the next one begins
  if (hi >= 0 && hi < timings.length) {
    return timings[hi].ayah;
  }
  return timings[timings.length - 1].ayah;
}

export function getAyahStartTimeSec(
  timings: AyahTimingEntry[] | null | undefined,
  ayahNumberInSurah: number
): number | null {
  if (!timings || timings.length === 0) return null;
  const match = timings.find((e) => e.ayah === ayahNumberInSurah);
  return match ? Math.max(0, match.startMs / 1000) : null;
}
