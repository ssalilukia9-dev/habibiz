import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  increment,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
  db,
} from '../lib/sanctuaryStore.ts';
import { HABIBI_KIDS_40_GAMES } from '../data/habibiKidsGamesPack.ts';
import {
  HABIBI_KIDS_DEFAULT_ARABIC,
  HABIBI_KIDS_DEFAULT_QURAN,
  HABIBI_KIDS_DEFAULT_SALAH,
  isBuiltInDefaultArabicId,
  isBuiltInDefaultQuranId,
  isBuiltInDefaultSalahId,
} from '../data/habibiKidsLearningDefaults.ts';

export {
  isBuiltInDefaultArabicId,
  isBuiltInDefaultQuranId,
  isBuiltInDefaultSalahId,
};

export type KidsDifficulty = 'beginner' | 'easy' | 'intermediate' | 'advanced';
export type KidsGameType = 'quiz' | 'puzzle' | 'matching' | 'memory';
export type KidsSalahGroup = 'wudu' | 'salah' | 'postures';
export type KidsNasheedCategory =
  | 'nasheed'
  | 'quran_recitation'
  | 'bedtime_story'
  | 'islamic_audio';

export const KIDS_DIFFICULTY_META: Record<
  KidsDifficulty,
  { label: string; ageHint: string; stars: number; badgeClass: string; activeClass: string }
> = {
  beginner: {
    label: 'Beginner',
    ageHint: 'Ages 4–5',
    stars: 1,
    badgeClass: 'text-emerald-800 dark:text-emerald-300 bg-emerald-500/12 border-emerald-600/25 dark:border-emerald-400/30',
    activeClass: 'bg-emerald-700 text-white border-emerald-700 dark:bg-emerald-600 dark:border-emerald-400',
  },
  easy: {
    label: 'Easy',
    ageHint: 'Ages 6–7',
    stars: 2,
    badgeClass: 'text-teal-800 dark:text-teal-300 bg-teal-500/12 border-teal-600/25 dark:border-teal-400/30',
    activeClass: 'bg-teal-700 text-white border-teal-700 dark:bg-teal-600 dark:border-teal-400',
  },
  intermediate: {
    label: 'Intermediate',
    ageHint: 'Ages 8–10',
    stars: 3,
    badgeClass: 'text-amber-800 dark:text-amber-300 bg-amber-500/15 border-amber-600/30 dark:border-amber-400/30',
    activeClass: 'bg-amber-600 text-white border-amber-600 dark:bg-amber-500 dark:text-slate-950 dark:border-amber-300',
  },
  advanced: {
    label: 'Advanced',
    ageHint: 'Ages 11–12',
    stars: 4,
    badgeClass: 'text-rose-800 dark:text-rose-300 bg-rose-500/12 border-rose-600/25 dark:border-rose-400/30',
    activeClass: 'bg-rose-700 text-white border-rose-700 dark:bg-rose-600 dark:border-rose-400',
  },
};

export interface KidsGameQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
  hint?: string;
  matchPair?: string; // Used in matching/puzzle modes
}

export interface KidsGameItem {
  id: string;
  title: string;
  description: string;
  type: KidsGameType;
  difficulty: KidsDifficulty;
  ageRange: string;
  category: string;
  questions: KidsGameQuestion[];
  starsReward: number;
  badgeLabel: string;
  thumbnailUrl?: string;
  isPublished: boolean;
  order: number;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface KidsArabicVowelForm {
  label: string; // e.g., Fatha, Kasra, Damma
  mark: string; // e.g., بَ
  sound: string; // e.g., ba
}

export interface KidsArabicLessonItem {
  id: string;
  letter: string;
  name: string;
  transliteration: string;
  soundGuide: string;
  vowelForms?: KidsArabicVowelForm[];
  exampleWord?: string;
  exampleTransliteration?: string;
  exampleMeaning?: string;
  audioUrl?: string;
  illustrationUrl?: string;
  category: string;
  difficulty: KidsDifficulty;
  starsReward: number;
  order: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface KidsQuranVerse {
  number: number;
  arabic: string;
  transliteration: string;
  translation: string;
}

export interface KidsQuranItem {
  id: string;
  surahNumber: number;
  title: string;
  arabicTitle: string;
  ayahRange: string;
  verses: KidsQuranVerse[];
  translation?: string;
  audioUrl?: string;
  reciter?: string;
  difficulty: KidsDifficulty;
  memorisationTip?: string;
  starsReward: number;
  thumbnailUrl?: string;
  order: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface KidsSalahStepItem {
  id: string;
  group: KidsSalahGroup;
  prayerType?: string;
  stepNumber: number;
  title: string;
  arabicText?: string;
  transliteration?: string;
  meaning?: string;
  instruction: string;
  illustrationUrl?: string;
  audioUrl?: string;
  starsReward: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface KidsNasheedItem {
  id: string;
  title: string;
  artist: string;
  category: KidsNasheedCategory;
  playlist: string;
  duration: string;
  ageRange?: string;
  audioUrl: string;
  coverUrl?: string;
  description?: string;
  lyrics?: string;
  likes: number;
  likesCount: number;
  likedBy: string[];
  order: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface KidsVideoItem {
  id: string;
  title: string;
  description: string;
  speaker: string;
  category: string;
  videoUrl: string;
  youtubeId?: string;
  thumbnailUrl?: string;
  duration: string;
  ageRange?: string;
  likes: number;
  likesCount: number;
  likedBy: string[];
  commentsCount: number;
  views: number;
  featured: boolean;
  order: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface KidsVideoComment {
  id: string;
  videoId: string;
  userId: string;
  userName: string;
  userPhoto?: string;
  text: string;
  parentCommentId?: string;
  replyToUser?: string;
  likesCount?: number;
  likedBy?: string[];
  createdAt?: string;
}

export interface KidsProgressState {
  stars: number;
  completedGames: string[];
  gameHighScores: Record<string, number>;
  completedArabic: string[];
  completedQuran: string[];
  completedSalahSteps: string[];
  earnedBadges: string[];
  favouriteNasheeds: string[];
  customPlaylists: Record<string, string[]>;
  streakDays: number;
  lastActiveDate: string;
}

export const KIDS_COLLECTIONS = {
  games: 'kids_games',
  arabic: 'kids_arabic_lessons',
  quran: 'kids_quran_items',
  salah: 'kids_salah_steps',
  nasheeds: 'kids_nasheeds',
  videos: 'kids_videos',
} as const;

const CACHE_TTL_MS = 5 * 60 * 1000;
const memoryCache = new Map<string, { ts: number; data: any[] }>();

function safeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function cleanObject<T extends Record<string, any>>(obj: T): Partial<T> {
  const out: Record<string, any> = {};
  Object.entries(obj).forEach(([key, val]) => {
    if (val !== undefined) out[key] = val;
  });
  return out as Partial<T>;
}

function toIsoString(value: any): string {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  if (typeof value?.toDate === 'function') {
    try {
      return value.toDate().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  return new Date().toISOString();
}

export function extractYouTubeVideoId(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /[?&]v=([a-zA-Z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function getVideoThumbnail(url?: string, customThumb?: string): string {
  if (customThumb && customThumb.trim()) return customThumb.trim();
  const ytId = extractYouTubeVideoId(url);
  if (ytId) return `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`;
  return '';
}

export function isDirectVideoFile(url?: string): boolean {
  if (!url) return false;
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(url.trim());
}

export function isSafeMediaUrl(url?: string): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  return /^https?:\/\//i.test(trimmed);
}

export function speakArabicOrText(text: string, lang: 'ar-SA' | 'en-US' = 'ar-SA', rate = 0.8): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
    if (preferred) utter.voice = preferred;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

function getCacheKey(colName: string, includeUnpublished: boolean): string {
  return `${colName}:${includeUnpublished ? 'all' : 'pub'}`;
}

export function invalidateKidsCache(colName?: string): void {
  if (!colName) {
    memoryCache.clear();
    return;
  }
  memoryCache.delete(getCacheKey(colName, true));
  memoryCache.delete(getCacheKey(colName, false));
}

async function fetchCollectionItems<T>(
  colName: string,
  includeUnpublished: boolean,
  forceRefresh = false,
  maxItems = 120
): Promise<T[]> {
  const key = getCacheKey(colName, includeUnpublished);
  if (!forceRefresh) {
    const cached = memoryCache.get(key);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return cached.data as T[];
    }
  }

  try {
    const ref = collection(db, colName);
    const q = includeUnpublished
      ? query(ref, limit(maxItems))
      : query(ref, where('isPublished', '==', true), limit(maxItems));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => {
      const data = d.data() as Record<string, any>;
      return {
        ...data,
        id: d.id,
        createdAt: toIsoString(data.createdAt),
        updatedAt: toIsoString(data.updatedAt),
      } as T;
    });
    items.sort((a: any, b: any) => {
      const ao = typeof a.order === 'number' ? a.order : typeof a.stepNumber === 'number' ? a.stepNumber : 999;
      const bo = typeof b.order === 'number' ? b.order : typeof b.stepNumber === 'number' ? b.stepNumber : 999;
      if (ao !== bo) return ao - bo;
      return String(a.title || a.name || '').localeCompare(String(b.title || b.name || ''));
    });
    memoryCache.set(key, { ts: Date.now(), data: items });
    return items;
  } catch (err) {
    console.warn(`[HabibiKids] Could not load ${colName}:`, err);
    return [];
  }
}

function getBuiltInDefaultGames(): KidsGameItem[] {
  return HABIBI_KIDS_40_GAMES.map((g) => ({
    ...g,
    id: g.id || 'game_default',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }));
}

export function isBuiltInDefaultGameId(id: string): boolean {
  return HABIBI_KIDS_40_GAMES.some((g) => g.id === id);
}

function getBuiltInDefaultArabic(): KidsArabicLessonItem[] {
  return HABIBI_KIDS_DEFAULT_ARABIC.map((a) => ({
    ...a,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }));
}

function getBuiltInDefaultQuran(): KidsQuranItem[] {
  return HABIBI_KIDS_DEFAULT_QURAN.map((q) => ({
    ...q,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }));
}

function getBuiltInDefaultSalah(): KidsSalahStepItem[] {
  return HABIBI_KIDS_DEFAULT_SALAH.map((s) => ({
    ...s,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }));
}

export const HabibiKidsService = {
  // === FETCHERS (Cached, Quota-Friendly) ===
  async getGames(includeUnpublished = false, forceRefresh = false): Promise<KidsGameItem[]> {
    const remoteItems = await fetchCollectionItems<KidsGameItem>(
      KIDS_COLLECTIONS.games,
      includeUnpublished,
      forceRefresh,
      200
    );
    // Start with all 40 built-in default games, then overlay any Admin Firestore edits/unpublishes/additions
    const merged = new Map<string, KidsGameItem>();
    for (const def of getBuiltInDefaultGames()) {
      merged.set(def.id, def);
    }
    for (const remote of remoteItems) {
      merged.set(remote.id, remote);
    }
    const list = Array.from(merged.values()).filter(
      (g) => includeUnpublished || g.isPublished !== false
    );
    list.sort((a, b) => {
      const ao = typeof a.order === 'number' ? a.order : 999;
      const bo = typeof b.order === 'number' ? b.order : 999;
      if (ao !== bo) return ao - bo;
      return a.title.localeCompare(b.title);
    });
    return list;
  },
  async getArabicLessons(includeUnpublished = false, forceRefresh = false): Promise<KidsArabicLessonItem[]> {
    const remoteItems = await fetchCollectionItems<KidsArabicLessonItem>(
      KIDS_COLLECTIONS.arabic,
      includeUnpublished,
      forceRefresh,
      120
    );
    const merged = new Map<string, KidsArabicLessonItem>();
    for (const def of getBuiltInDefaultArabic()) merged.set(def.id, def);
    for (const remote of remoteItems) merged.set(remote.id, remote);
    const list = Array.from(merged.values()).filter(
      (item) => includeUnpublished || item.isPublished !== false
    );
    list.sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.name.localeCompare(b.name));
    return list;
  },
  async getQuranItems(includeUnpublished = false, forceRefresh = false): Promise<KidsQuranItem[]> {
    const remoteItems = await fetchCollectionItems<KidsQuranItem>(
      KIDS_COLLECTIONS.quran,
      includeUnpublished,
      forceRefresh,
      120
    );
    const merged = new Map<string, KidsQuranItem>();
    for (const def of getBuiltInDefaultQuran()) merged.set(def.id, def);
    for (const remote of remoteItems) merged.set(remote.id, remote);
    const list = Array.from(merged.values()).filter(
      (item) => includeUnpublished || item.isPublished !== false
    );
    list.sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.surahNumber - b.surahNumber);
    return list;
  },
  async getSalahSteps(includeUnpublished = false, forceRefresh = false): Promise<KidsSalahStepItem[]> {
    const remoteItems = await fetchCollectionItems<KidsSalahStepItem>(
      KIDS_COLLECTIONS.salah,
      includeUnpublished,
      forceRefresh,
      120
    );
    const merged = new Map<string, KidsSalahStepItem>();
    for (const def of getBuiltInDefaultSalah()) merged.set(def.id, def);
    for (const remote of remoteItems) merged.set(remote.id, remote);
    const list = Array.from(merged.values()).filter(
      (item) => includeUnpublished || item.isPublished !== false
    );
    list.sort((a, b) => {
      if (a.group !== b.group) return a.group.localeCompare(b.group);
      return (a.stepNumber ?? 999) - (b.stepNumber ?? 999);
    });
    return list;
  },
  getNasheeds(includeUnpublished = false, forceRefresh = false) {
    return fetchCollectionItems<KidsNasheedItem>(KIDS_COLLECTIONS.nasheeds, includeUnpublished, forceRefresh, 120);
  },
  getVideos(includeUnpublished = false, forceRefresh = false) {
    return fetchCollectionItems<KidsVideoItem>(KIDS_COLLECTIONS.videos, includeUnpublished, forceRefresh, 120);
  },

  // === LIVE LISTENERS (Only for Videos & Comments so Likes/Comments Sync Real-Time) ===
  subscribeVideos(
    includeUnpublished: boolean,
    callback: (items: KidsVideoItem[]) => void
  ): () => void {
    const ref = collection(db, KIDS_COLLECTIONS.videos);
    const q = includeUnpublished
      ? query(ref, limit(120))
      : query(ref, where('isPublished', '==', true), limit(120));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data() as Record<string, any>;
          return {
            ...data,
            id: d.id,
            likes: Number(data.likesCount ?? data.likes ?? 0),
            likesCount: Number(data.likesCount ?? data.likes ?? 0),
            likedBy: Array.isArray(data.likedBy) ? data.likedBy : [],
            commentsCount: Number(data.commentsCount ?? 0),
            views: Number(data.views ?? 0),
            featured: Boolean(data.featured),
            isPublished: Boolean(data.isPublished),
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          } as KidsVideoItem;
        });
        list.sort((a, b) => {
          if (a.featured !== b.featured) return a.featured ? -1 : 1;
          const ao = typeof a.order === 'number' ? a.order : 999;
          const bo = typeof b.order === 'number' ? b.order : 999;
          if (ao !== bo) return ao - bo;
          return Date.parse(b.createdAt || '') - Date.parse(a.createdAt || '');
        });
        callback(list);
      },
      (err) => {
        console.warn('[HabibiKids] Video listener error:', err);
        callback([]);
      }
    );
  },

  subscribeVideoComments(
    videoId: string,
    callback: (comments: KidsVideoComment[]) => void
  ): () => void {
    const ref = collection(db, KIDS_COLLECTIONS.videos, videoId, 'comments');
    const q = query(ref, orderBy('createdAt', 'asc'), limit(150));
    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) => {
          const data = d.data() as Record<string, any>;
          return {
            id: d.id,
            videoId,
            userId: String(data.userId || ''),
            userName: String(data.userName || 'Sanctuary Family'),
            userPhoto: data.userPhoto || undefined,
            text: String(data.text || ''),
            parentCommentId: data.parentCommentId || undefined,
            replyToUser: data.replyToUser || undefined,
            likesCount: Number(data.likesCount ?? data.likes ?? 0),
            likedBy: Array.isArray(data.likedBy) ? data.likedBy : [],
            createdAt: toIsoString(data.createdAt),
          } as KidsVideoComment;
        });
        callback(items);
      },
      (err) => {
        console.warn('[HabibiKids] Comments listener error:', err);
        callback([]);
      }
    );
  },

  // === ADMIN CRUD ===
  async saveGame(item: Partial<KidsGameItem> & { title: string; type: KidsGameType; difficulty: KidsDifficulty; isPublished: boolean }, adminUid?: string): Promise<string> {
    const id = item.id && /^[a-zA-Z0-9_-]{1,128}$/.test(item.id) ? item.id : safeId('game');
    const payload = cleanObject({
      id,
      title: item.title.trim().slice(0, 160),
      description: (item.description || '').trim().slice(0, 800),
      type: item.type,
      difficulty: item.difficulty,
      ageRange: (item.ageRange || KIDS_DIFFICULTY_META[item.difficulty].ageHint).slice(0, 40),
      category: (item.category || 'Islamic Knowledge').trim().slice(0, 80),
      questions: Array.isArray(item.questions) ? item.questions.slice(0, 40) : [],
      starsReward: Number(item.starsReward ?? KIDS_DIFFICULTY_META[item.difficulty].stars * 5),
      badgeLabel: (item.badgeLabel || `${KIDS_DIFFICULTY_META[item.difficulty].label} Star`).trim().slice(0, 80),
      thumbnailUrl: (item.thumbnailUrl || '').trim().slice(0, 1500),
      isPublished: Boolean(item.isPublished),
      order: Number(item.order ?? 10),
      createdBy: item.createdBy || adminUid || undefined,
      updatedAt: new Date().toISOString(),
      createdAt: item.createdAt || new Date().toISOString(),
    });
    await setDoc(doc(db, KIDS_COLLECTIONS.games, id), payload, { merge: false });
    invalidateKidsCache(KIDS_COLLECTIONS.games);
    return id;
  },

  async saveArabicLesson(item: Partial<KidsArabicLessonItem> & { letter: string; name: string; isPublished: boolean }): Promise<string> {
    const id = item.id && /^[a-zA-Z0-9_-]{1,128}$/.test(item.id) ? item.id : safeId('arabic');
    const payload = cleanObject({
      id,
      letter: item.letter.trim().slice(0, 16),
      name: item.name.trim().slice(0, 80),
      transliteration: (item.transliteration || '').trim().slice(0, 80),
      soundGuide: (item.soundGuide || '').trim().slice(0, 400),
      vowelForms: Array.isArray(item.vowelForms) ? item.vowelForms.slice(0, 10) : [],
      exampleWord: (item.exampleWord || '').trim().slice(0, 80),
      exampleTransliteration: (item.exampleTransliteration || '').trim().slice(0, 120),
      exampleMeaning: (item.exampleMeaning || '').trim().slice(0, 160),
      audioUrl: (item.audioUrl || '').trim().slice(0, 1500),
      illustrationUrl: (item.illustrationUrl || '').trim().slice(0, 1500),
      category: (item.category || 'Alphabet').trim().slice(0, 60),
      difficulty: item.difficulty || 'beginner',
      starsReward: Number(item.starsReward ?? 5),
      order: Number(item.order ?? 1),
      isPublished: Boolean(item.isPublished),
      updatedAt: new Date().toISOString(),
      createdAt: item.createdAt || new Date().toISOString(),
    });
    await setDoc(doc(db, KIDS_COLLECTIONS.arabic, id), payload, { merge: false });
    invalidateKidsCache(KIDS_COLLECTIONS.arabic);
    return id;
  },

  async saveQuranItem(item: Partial<KidsQuranItem> & { title: string; isPublished: boolean }): Promise<string> {
    const id = item.id && /^[a-zA-Z0-9_-]{1,128}$/.test(item.id) ? item.id : safeId('quran');
    const payload = cleanObject({
      id,
      surahNumber: Number(item.surahNumber ?? 1),
      title: item.title.trim().slice(0, 160),
      arabicTitle: (item.arabicTitle || '').trim().slice(0, 160),
      ayahRange: (item.ayahRange || '').trim().slice(0, 60),
      verses: Array.isArray(item.verses) ? item.verses.slice(0, 30) : [],
      translation: (item.translation || '').trim().slice(0, 4000),
      audioUrl: (item.audioUrl || '').trim().slice(0, 1500),
      reciter: (item.reciter || 'Alafasy').trim().slice(0, 120),
      difficulty: item.difficulty || 'beginner',
      memorisationTip: (item.memorisationTip || '').trim().slice(0, 600),
      starsReward: Number(item.starsReward ?? 15),
      thumbnailUrl: (item.thumbnailUrl || '').trim().slice(0, 1500),
      order: Number(item.order ?? 1),
      isPublished: Boolean(item.isPublished),
      updatedAt: new Date().toISOString(),
      createdAt: item.createdAt || new Date().toISOString(),
    });
    await setDoc(doc(db, KIDS_COLLECTIONS.quran, id), payload, { merge: false });
    invalidateKidsCache(KIDS_COLLECTIONS.quran);
    return id;
  },

  async saveSalahStep(item: Partial<KidsSalahStepItem> & { group: KidsSalahGroup; stepNumber: number; title: string; isPublished: boolean }): Promise<string> {
    const id = item.id && /^[a-zA-Z0-9_-]{1,128}$/.test(item.id) ? item.id : safeId('salah');
    const payload = cleanObject({
      id,
      group: item.group,
      prayerType: (item.prayerType || 'All Prayers').trim().slice(0, 60),
      stepNumber: Number(item.stepNumber),
      title: item.title.trim().slice(0, 160),
      arabicText: (item.arabicText || '').trim().slice(0, 1000),
      transliteration: (item.transliteration || '').trim().slice(0, 1000),
      meaning: (item.meaning || '').trim().slice(0, 1000),
      instruction: (item.instruction || '').trim().slice(0, 1200),
      illustrationUrl: (item.illustrationUrl || '').trim().slice(0, 1500),
      audioUrl: (item.audioUrl || '').trim().slice(0, 1500),
      starsReward: Number(item.starsReward ?? 5),
      isPublished: Boolean(item.isPublished),
      updatedAt: new Date().toISOString(),
      createdAt: item.createdAt || new Date().toISOString(),
    });
    await setDoc(doc(db, KIDS_COLLECTIONS.salah, id), payload, { merge: false });
    invalidateKidsCache(KIDS_COLLECTIONS.salah);
    return id;
  },

  async saveNasheed(item: Partial<KidsNasheedItem> & { title: string; category: KidsNasheedCategory; audioUrl: string; isPublished: boolean }): Promise<string> {
    const id = item.id && /^[a-zA-Z0-9_-]{1,128}$/.test(item.id) ? item.id : safeId('nasheed');
    const payload = cleanObject({
      id,
      title: item.title.trim().slice(0, 180),
      artist: (item.artist || 'Habibi Kids Audio').trim().slice(0, 120),
      category: item.category,
      playlist: (item.playlist || 'General Favorites').trim().slice(0, 100),
      duration: (item.duration || '3:00').trim().slice(0, 40),
      ageRange: (item.ageRange || '4–12').trim().slice(0, 40),
      audioUrl: item.audioUrl.trim().slice(0, 1500),
      coverUrl: (item.coverUrl || '').trim().slice(0, 1500),
      description: (item.description || '').trim().slice(0, 1200),
      lyrics: (item.lyrics || '').trim().slice(0, 6000),
      likes: Number(item.likes ?? item.likesCount ?? 0),
      likesCount: Number(item.likesCount ?? item.likes ?? 0),
      likedBy: Array.isArray(item.likedBy) ? item.likedBy.slice(0, 5000) : [],
      order: Number(item.order ?? 10),
      isPublished: Boolean(item.isPublished),
      updatedAt: new Date().toISOString(),
      createdAt: item.createdAt || new Date().toISOString(),
    });
    await setDoc(doc(db, KIDS_COLLECTIONS.nasheeds, id), payload, { merge: false });
    invalidateKidsCache(KIDS_COLLECTIONS.nasheeds);
    return id;
  },

  async saveVideo(item: Partial<KidsVideoItem> & { title: string; videoUrl: string; isPublished: boolean }): Promise<string> {
    const id = item.id && /^[a-zA-Z0-9_-]{1,128}$/.test(item.id) ? item.id : safeId('kvid');
    const ytId = extractYouTubeVideoId(item.videoUrl) || item.youtubeId || '';
    const thumb = getVideoThumbnail(item.videoUrl, item.thumbnailUrl);
    const payload = cleanObject({
      id,
      title: item.title.trim().slice(0, 200),
      description: (item.description || '').trim().slice(0, 2000),
      speaker: (item.speaker || 'Habibi Kids Educator').trim().slice(0, 120),
      category: (item.category || 'Islamic Lessons').trim().slice(0, 80),
      videoUrl: item.videoUrl.trim().slice(0, 1500),
      youtubeId: ytId.slice(0, 64),
      thumbnailUrl: thumb.slice(0, 1500),
      duration: (item.duration || '5:00').trim().slice(0, 40),
      ageRange: (item.ageRange || '4–12').trim().slice(0, 40),
      likes: Number(item.likes ?? item.likesCount ?? 0),
      likesCount: Number(item.likesCount ?? item.likes ?? 0),
      likedBy: Array.isArray(item.likedBy) ? item.likedBy.slice(0, 5000) : [],
      commentsCount: Number(item.commentsCount ?? 0),
      views: Number(item.views ?? 0),
      featured: Boolean(item.featured),
      order: Number(item.order ?? 10),
      isPublished: Boolean(item.isPublished),
      updatedAt: new Date().toISOString(),
      createdAt: item.createdAt || new Date().toISOString(),
    });
    await setDoc(doc(db, KIDS_COLLECTIONS.videos, id), payload, { merge: false });
    invalidateKidsCache(KIDS_COLLECTIONS.videos);
    return id;
  },

  async togglePublished(colName: string, id: string, nextPublished: boolean): Promise<void> {
    const now = new Date().toISOString();
    let defaultDoc: Record<string, any> | undefined;
    if (colName === KIDS_COLLECTIONS.games && isBuiltInDefaultGameId(id)) {
      defaultDoc = getBuiltInDefaultGames().find((g) => g.id === id);
    } else if (colName === KIDS_COLLECTIONS.arabic && isBuiltInDefaultArabicId(id)) {
      defaultDoc = getBuiltInDefaultArabic().find((a) => a.id === id);
    } else if (colName === KIDS_COLLECTIONS.quran && isBuiltInDefaultQuranId(id)) {
      defaultDoc = getBuiltInDefaultQuran().find((q) => q.id === id);
    } else if (colName === KIDS_COLLECTIONS.salah && isBuiltInDefaultSalahId(id)) {
      defaultDoc = getBuiltInDefaultSalah().find((s) => s.id === id);
    }
    if (defaultDoc) {
      await setDoc(
        doc(db, colName, id),
        {
          ...defaultDoc,
          isPublished: nextPublished,
          updatedAt: now,
        },
        { merge: true }
      );
      invalidateKidsCache(colName);
      return;
    }
    await updateDoc(doc(db, colName, id), {
      isPublished: nextPublished,
      updatedAt: now,
    });
    invalidateKidsCache(colName);
  },

  async deleteItem(colName: string, id: string): Promise<void> {
    await deleteDoc(doc(db, colName, id));
    invalidateKidsCache(colName);
  },

  // === USER ENGAGEMENT (LIKES, VIEWS, COMMENTS) ===
  async toggleVideoLike(videoId: string, uid: string, shouldLike: boolean): Promise<void> {
    await updateDoc(doc(db, KIDS_COLLECTIONS.videos, videoId), {
      likesCount: increment(shouldLike ? 1 : -1),
      likes: increment(shouldLike ? 1 : -1),
      likedBy: shouldLike ? arrayUnion(uid) : arrayRemove(uid),
      updatedAt: new Date().toISOString(),
    });
  },

  async toggleNasheedLike(nasheedId: string, uid: string, shouldLike: boolean): Promise<void> {
    await updateDoc(doc(db, KIDS_COLLECTIONS.nasheeds, nasheedId), {
      likesCount: increment(shouldLike ? 1 : -1),
      likes: increment(shouldLike ? 1 : -1),
      likedBy: shouldLike ? arrayUnion(uid) : arrayRemove(uid),
      updatedAt: new Date().toISOString(),
    });
    invalidateKidsCache(KIDS_COLLECTIONS.nasheeds);
  },

  async incrementVideoViews(videoId: string): Promise<void> {
    try {
      await updateDoc(doc(db, KIDS_COLLECTIONS.videos, videoId), {
        views: increment(1),
        updatedAt: new Date().toISOString(),
      });
    } catch {
      // Non-critical view counter
    }
  },

  async addVideoComment(
    videoId: string,
    payload: {
      userId: string;
      userName: string;
      userPhoto?: string;
      text: string;
      parentCommentId?: string;
      replyToUser?: string;
    }
  ): Promise<string> {
    const colRef = collection(db, KIDS_COLLECTIONS.videos, videoId, 'comments');
    const docRef = await addDoc(
      colRef,
      cleanObject({
        videoId,
        userId: payload.userId,
        userName: (payload.userName || 'Sanctuary Family').slice(0, 120),
        userPhoto: payload.userPhoto || undefined,
        text: payload.text.trim().slice(0, 2000),
        parentCommentId: payload.parentCommentId || undefined,
        replyToUser: payload.replyToUser || undefined,
        likesCount: 0,
        likedBy: [],
        createdAt: serverTimestamp(),
      })
    );
    try {
      await updateDoc(doc(db, KIDS_COLLECTIONS.videos, videoId), {
        commentsCount: increment(1),
        updatedAt: new Date().toISOString(),
      });
    } catch {
      // Count sync fallback
    }
    return docRef.id;
  },

  async deleteVideoComment(videoId: string, commentId: string): Promise<void> {
    await deleteDoc(doc(db, KIDS_COLLECTIONS.videos, videoId, 'comments', commentId));
    try {
      await updateDoc(doc(db, KIDS_COLLECTIONS.videos, videoId), {
        commentsCount: increment(-1),
        updatedAt: new Date().toISOString(),
      });
    } catch {
      // Count sync fallback
    }
  },

  async getAllCommentsForVideo(videoId: string): Promise<KidsVideoComment[]> {
    try {
      const ref = collection(db, KIDS_COLLECTIONS.videos, videoId, 'comments');
      const snap = await getDocs(query(ref, orderBy('createdAt', 'desc'), limit(100)));
      return snap.docs.map((d) => {
        const data = d.data() as Record<string, any>;
        return {
          id: d.id,
          videoId,
          userId: String(data.userId || ''),
          userName: String(data.userName || 'Sanctuary Family'),
          userPhoto: data.userPhoto || undefined,
          text: String(data.text || ''),
          parentCommentId: data.parentCommentId || undefined,
          replyToUser: data.replyToUser || undefined,
          createdAt: toIsoString(data.createdAt),
        };
      });
    } catch {
      return [];
    }
  },
};

// === LOCAL KIDS PROGRESS, STARS, BADGES, FAVOURITES & PLAYLISTS ===
const DEFAULT_PROGRESS: KidsProgressState = {
  stars: 0,
  completedGames: [],
  gameHighScores: {},
  completedArabic: [],
  completedQuran: [],
  completedSalahSteps: [],
  earnedBadges: [],
  favouriteNasheeds: [],
  customPlaylists: {},
  streakDays: 1,
  lastActiveDate: new Date().toISOString().slice(0, 10),
};

function progressKey(uid?: string | null): string {
  return `habibi_kids_progress_${uid || 'guest'}`;
}

export function loadKidsProgress(uid?: string | null): KidsProgressState {
  try {
    const raw = localStorage.getItem(progressKey(uid));
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      completedGames: Array.isArray(parsed.completedGames) ? parsed.completedGames : [],
      gameHighScores: parsed.gameHighScores && typeof parsed.gameHighScores === 'object' ? parsed.gameHighScores : {},
      completedArabic: Array.isArray(parsed.completedArabic) ? parsed.completedArabic : [],
      completedQuran: Array.isArray(parsed.completedQuran) ? parsed.completedQuran : [],
      completedSalahSteps: Array.isArray(parsed.completedSalahSteps) ? parsed.completedSalahSteps : [],
      earnedBadges: Array.isArray(parsed.earnedBadges) ? parsed.earnedBadges : [],
      favouriteNasheeds: Array.isArray(parsed.favouriteNasheeds) ? parsed.favouriteNasheeds : [],
      customPlaylists: parsed.customPlaylists && typeof parsed.customPlaylists === 'object' ? parsed.customPlaylists : {},
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveKidsProgress(uid: string | null | undefined, next: KidsProgressState): KidsProgressState {
  const today = new Date().toISOString().slice(0, 10);
  let streakDays = next.streakDays || 1;
  if (next.lastActiveDate && next.lastActiveDate !== today) {
    const prev = Date.parse(next.lastActiveDate);
    const now = Date.parse(today);
    const diffDays = Math.round((now - prev) / (1000 * 60 * 60 * 24));
    streakDays = diffDays === 1 ? streakDays + 1 : 1;
  }
  const updated: KidsProgressState = { ...next, streakDays, lastActiveDate: today };
  try {
    localStorage.setItem(progressKey(uid), JSON.stringify(updated));
  } catch {
    // Ignore storage quota errors
  }
  return updated;
}

export function awardStarsAndBadge(
  uid: string | null | undefined,
  current: KidsProgressState,
  deltaStars: number,
  badge?: string
): KidsProgressState {
  const earnedBadges = badge && !current.earnedBadges.includes(badge)
    ? [...current.earnedBadges, badge]
    : current.earnedBadges;
  return saveKidsProgress(uid, {
    ...current,
    stars: Math.max(0, current.stars + deltaStars),
    earnedBadges,
  });
}
