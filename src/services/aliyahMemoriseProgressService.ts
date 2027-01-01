import { getUserScopedItem, setUserScopedItem } from '../lib/userStorage.ts';

export interface RevisionSessionRecord {
  id: string;
  date: string; // YYYY-MM-DD (local)
  timestamp: number;
  pageNumber: number;
  surahNumber: number;
  surahName: string;
  mode: 'case2_correction' | 'first_letters';
  totalWords: number;
  correctWords: number;
  mistakeCount: number;
  retentionRate: number; // 0..100
}

export interface PageRetentionSummary {
  pageNumber: number;
  surahNumber: number;
  surahName: string;
  attempts: number;
  bestRetention: number;
  lastRetention: number;
  mistakeCount: number;
  lastReviewedAt: number;
}

export interface AliyahProgressStore {
  sessions: RevisionSessionRecord[];
  pages: Record<string, PageRetentionSummary>;
}

export interface DailyProgressPoint {
  date: string;
  label: string;
  retention: number | null;
  sessionsCount: number;
  mistakes: number;
  isStreakDay: boolean;
}

export interface AliyahProgressStats {
  totalSessions: number;
  pagesReviewed: number;
  averageRetention: number;
  currentStreak: number;
  longestStreak: number;
  dailySeries: DailyProgressPoint[];
  weakestPages: PageRetentionSummary[];
  recentPages: PageRetentionSummary[];
}

const STORAGE_KEY = 'aliyah_memorise_progress_v1';
const MAX_SESSIONS = 200;

export function toLocalDateKey(input: number | Date = new Date()): string {
  const d = typeof input === 'number' ? new Date(input) : input;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function loadAliyahProgress(): AliyahProgressStore {
  try {
    const raw = getUserScopedItem(STORAGE_KEY);
    if (!raw) return { sessions: [], pages: {} };
    const parsed = JSON.parse(raw);
    return {
      sessions: Array.isArray(parsed?.sessions) ? parsed.sessions : [],
      pages: parsed?.pages && typeof parsed.pages === 'object' ? parsed.pages : {},
    };
  } catch {
    return { sessions: [], pages: {} };
  }
}

export function saveAliyahProgress(store: AliyahProgressStore): void {
  try {
    const trimmed: AliyahProgressStore = {
      sessions: store.sessions.slice(-MAX_SESSIONS),
      pages: store.pages,
    };
    setUserScopedItem(STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore storage errors
  }
}

export function recordAliyahRevisionSession(params: {
  pageNumber: number;
  surahNumber: number;
  surahName: string;
  mode: 'case2_correction' | 'first_letters';
  totalWords: number;
  correctWords: number;
  mistakeCount: number;
}): AliyahProgressStore {
  const store = loadAliyahProgress();
  const now = Date.now();
  const dateKey = toLocalDateKey(now);
  const safeTotal = Math.max(1, params.totalWords);
  const safeCorrect = Math.max(0, Math.min(safeTotal, params.correctWords));
  const retentionRate = Math.max(
    0,
    Math.min(100, Math.round(((safeCorrect - params.mistakeCount * 0.25) / safeTotal) * 100))
  );

  // Dedupe rapid double-logs of the exact same page within 10 seconds
  const last = store.sessions[store.sessions.length - 1];
  if (
    last &&
    last.pageNumber === params.pageNumber &&
    now - last.timestamp < 10_000 &&
    last.correctWords === safeCorrect &&
    last.mistakeCount === params.mistakeCount
  ) {
    return store;
  }

  const record: RevisionSessionRecord = {
    id: `rev_${now}_${Math.random().toString(36).slice(2, 7)}`,
    date: dateKey,
    timestamp: now,
    pageNumber: params.pageNumber,
    surahNumber: params.surahNumber,
    surahName: params.surahName,
    mode: params.mode,
    totalWords: safeTotal,
    correctWords: safeCorrect,
    mistakeCount: Math.max(0, params.mistakeCount),
    retentionRate,
  };

  const pageKey = String(params.pageNumber);
  const prevPage = store.pages[pageKey];
  store.pages[pageKey] = {
    pageNumber: params.pageNumber,
    surahNumber: params.surahNumber,
    surahName: params.surahName,
    attempts: (prevPage?.attempts || 0) + 1,
    bestRetention: Math.max(prevPage?.bestRetention ?? 0, retentionRate),
    lastRetention: retentionRate,
    mistakeCount: Math.max(0, params.mistakeCount),
    lastReviewedAt: now,
  };

  store.sessions.push(record);
  if (store.sessions.length > MAX_SESSIONS) {
    store.sessions = store.sessions.slice(-MAX_SESSIONS);
  }
  saveAliyahProgress(store);
  return store;
}

export function clearAliyahProgress(): AliyahProgressStore {
  const empty: AliyahProgressStore = { sessions: [], pages: {} };
  saveAliyahProgress(empty);
  return empty;
}

function addDays(dateKey: string, delta: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + delta);
  return toLocalDateKey(dt);
}

export function computeAliyahProgressStats(
  store: AliyahProgressStore,
  rangeDays: 7 | 14 = 14
): AliyahProgressStats {
  const sessions = store.sessions || [];
  const activeDates = new Set<string>(sessions.map((s) => s.date));

  // Compute current streak (ending today or yesterday so streak doesn't break mid-day)
  const todayKey = toLocalDateKey(new Date());
  const yesterdayKey = addDays(todayKey, -1);
  let currentStreak = 0;
  let cursor = activeDates.has(todayKey)
    ? todayKey
    : activeDates.has(yesterdayKey)
    ? yesterdayKey
    : '';
  while (cursor && activeDates.has(cursor)) {
    currentStreak++;
    cursor = addDays(cursor, -1);
  }

  // Compute longest streak across all recorded dates
  const sortedDates = Array.from(activeDates).sort();
  let longestStreak = 0;
  let run = 0;
  let prev = '';
  for (const dk of sortedDates) {
    if (prev && addDays(prev, 1) === dk) {
      run++;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prev = dk;
  }

  // Group sessions by day
  const byDay = new Map<string, RevisionSessionRecord[]>();
  for (const s of sessions) {
    const arr = byDay.get(s.date) || [];
    arr.push(s);
    byDay.set(s.date, arr);
  }

  const dailySeries: DailyProgressPoint[] = [];
  for (let offset = -(rangeDays - 1); offset <= 0; offset++) {
    const dt = new Date();
    dt.setDate(dt.getDate() + offset);
    const key = toLocalDateKey(dt);
    const daySessions = byDay.get(key) || [];
    const avgRet =
      daySessions.length > 0
        ? Math.round(daySessions.reduce((acc, s) => acc + s.retentionRate, 0) / daySessions.length)
        : null;
    const mistakes = daySessions.reduce((acc, s) => acc + s.mistakeCount, 0);
    dailySeries.push({
      date: key,
      label: dt.toLocaleDateString([], { month: 'short', day: 'numeric' }),
      retention: avgRet,
      sessionsCount: daySessions.length,
      mistakes,
      isStreakDay: daySessions.length > 0,
    });
  }

  const averageRetention =
    sessions.length > 0
      ? Math.round(sessions.reduce((acc, s) => acc + s.retentionRate, 0) / sessions.length)
      : 0;

  const pageSummaries = Object.values(store.pages || {});
  const weakestPages = [...pageSummaries]
    .sort((a, b) => a.lastRetention - b.lastRetention || b.lastReviewedAt - a.lastReviewedAt)
    .slice(0, 6);
  const recentPages = [...pageSummaries]
    .sort((a, b) => b.lastReviewedAt - a.lastReviewedAt)
    .slice(0, 6);

  return {
    totalSessions: sessions.length,
    pagesReviewed: pageSummaries.length,
    averageRetention,
    currentStreak,
    longestStreak,
    dailySeries,
    weakestPages,
    recentPages,
  };
}

// ---------------------------------------------------------------------------
// Aliyah Voice & Pitch Preferences
// ---------------------------------------------------------------------------

export interface AliyahVoiceSettings {
  voiceURI: string;
  geminiVoice: string;
  pitch: number; // 0.5 .. 1.5
  rate: number; // 0.75 .. 1.5
  speakFeedback: boolean;
}

export const DEFAULT_ALIYAH_VOICE_SETTINGS: AliyahVoiceSettings = {
  voiceURI: '',
  geminiVoice: 'Charon',
  pitch: 1.0,
  rate: 1.0,
  speakFeedback: true,
};

const VOICE_SETTINGS_KEY = 'aliyah_voice_settings_v1';

export function loadAliyahVoiceSettings(): AliyahVoiceSettings {
  try {
    const raw = localStorage.getItem(VOICE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_ALIYAH_VOICE_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      voiceURI: typeof parsed?.voiceURI === 'string' ? parsed.voiceURI : '',
      geminiVoice:
        typeof parsed?.geminiVoice === 'string' && parsed.geminiVoice.trim()
          ? parsed.geminiVoice.trim()
          : 'Charon',
      pitch: Math.max(0.5, Math.min(1.5, Number(parsed?.pitch) || 1.0)),
      rate: Math.max(0.75, Math.min(1.5, Number(parsed?.rate) || 1.0)),
      speakFeedback: parsed?.speakFeedback !== false,
    };
  } catch {
    return { ...DEFAULT_ALIYAH_VOICE_SETTINGS };
  }
}

export function saveAliyahVoiceSettings(settings: AliyahVoiceSettings): void {
  try {
    localStorage.setItem(
      VOICE_SETTINGS_KEY,
      JSON.stringify({
        voiceURI: settings.voiceURI || '',
        geminiVoice: (settings.geminiVoice || '').trim() || 'Charon',
        pitch: Math.max(0.5, Math.min(1.5, Number(settings.pitch) || 1.0)),
        rate: Math.max(0.75, Math.min(1.5, Number(settings.rate) || 1.0)),
        speakFeedback: Boolean(settings.speakFeedback),
      })
    );
  } catch {
    // ignore
  }
}
