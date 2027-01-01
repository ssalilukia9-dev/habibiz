import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mic,
  MicOff,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  BookOpen,
  Search,
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  Brain,
  Crown,
  X,
  Award,
  Sparkles,
  Eye,
  EyeOff,
  BarChart3,
  Sliders,
  Volume2,
  VolumeX,
  Share2,
  Repeat,
  Languages,
  Minus,
  Plus,
  SkipForward,
  Check,
  Smartphone,
  Wind,
  AlertCircle,
  BookMarked,
  AlignRight,
} from 'lucide-react';
import { SURAH_LIST, JUZ_LIST } from '../constants.ts';
import {
  normalizeArabicText,
  prepareWordMatcher,
  diagnoseTajweedDiscrepancy,
  toArabicDigits,
} from '../services/tarteelSpeechEngine.ts';
import { RECITER_PROFILES, getReciterProfileAudioUrls } from '../services/tarteelAudioEngine.ts';
import { FALLBACK_PAGES } from '../data/quranFallbackData.ts';
import { NativeAudioBridge } from '../services/nativeAudioService.ts';
import {
  aliyahAndroidEngine,
  type AliyahEngineState,
  type AliyahTranscriptMeta,
} from '../services/aliyahAndroidEngine.ts';
import {
  alignRecitationTranscript,
  createInitialAlignmentCursorState,
  type AlignmentCursorState,
  type AliyahWordStatus,
} from '../services/aliyahAlignmentEngine.ts';
import { logAliyahDiag } from '../services/aliyahDiagnostics.ts';
import { copyTextWithDownloadLink } from '../services/shareService.ts';
import { VoiceService } from '../services/voiceService.ts';
import {
  type AliyahProgressStore,
  type AliyahVoiceSettings,
  clearAliyahProgress,
  loadAliyahProgress,
  loadAliyahVoiceSettings,
  recordAliyahRevisionSession,
  saveAliyahVoiceSettings,
} from '../services/aliyahMemoriseProgressService.ts';
import AliyahProgressChartPanel from './AliyahProgressChartPanel.tsx';
import AliyahVoiceSettingsModal from './AliyahVoiceSettingsModal.tsx';

// ---------------------------------------------------------------------------
// Public Exports (100% compatible with App.tsx, ResourcesView & Hifz)
// ---------------------------------------------------------------------------

export interface AyahWord {
  id: string;
  index: number;
  arabic: string;
  normalized: string;
  firstLetter: string;
  prepared?: import('../services/tarteelSpeechEngine.ts').PreparedWord;
  status: AliyahWordStatus;
  detectedSpoken?: string;
  problemReason?: string;
  tajweedTip?: string;
}

export interface PageAyah {
  number: number;
  numberInSurah: number;
  surahNumber: number;
  surahName: string;
  surahEnglishName: string;
  text: string;
  translation: string;
  audioUrl?: string;
  fallbackUrls?: string[];
  juz: number;
  page: number;
  isRecited: boolean;
  isActive: boolean;
  words: AyahWord[];
}

export interface MistakeLogItem {
  id: string;
  wordIndex: number;
  ayahIdx: number;
  expectedWord: string;
  spokenWord: string;
  problemReason: string;
  tajweedTip: string;
  ayahNumberInSurah: number;
  surahNumber: number;
  surahName: string;
  pageNumber: number;
  timestamp: number;
}

export type TarteelHifzMode = 'case2_correction' | 'first_letters';
export type MushafTheme = 'parchment' | 'emerald' | 'night';

export interface PageVerdictInfo {
  title: string;
  subtitle: string;
  bandLabel: string;
  tone: 'emerald' | 'amber' | 'rose';
}

export function getPageMistakeVerdict(mistakesAttained: number): PageVerdictInfo {
  if (mistakesAttained <= 15) {
    return {
      title: 'Excellent, MashaAllah!',
      subtitle:
        mistakesAttained === 0
          ? '0 mistakes attained — fluent, clear recitation.'
          : `${mistakesAttained} mistake${mistakesAttained === 1 ? '' : 's'} attained — strong accuracy across this page.`,
      bandLabel: '0–15 Mistakes',
      tone: 'emerald',
    };
  }
  if (mistakesAttained <= 30) {
    return {
      title: 'Promising',
      subtitle: `${mistakesAttained} mistakes attained — good effort, continue refining the red words.`,
      bandLabel: '16–30 Mistakes',
      tone: 'amber',
    };
  }
  return {
    title: 'Please try again — improvement needed',
    subtitle: `${mistakesAttained} mistakes attained — listen to the Qari slowly and recite the page once more.`,
    bandLabel: 'Above 30 Mistakes',
    tone: 'rose',
  };
}

interface AliyahMemoriseViewProps {
  onBack?: () => void;
  addHasanat?: (amount: number) => void;
  isPremium?: boolean;
  onShowPremium?: () => void;
  currentUser?: any;
}

// ---------------------------------------------------------------------------
// Madani 604-Page Start Tables & Quick Passages
// ---------------------------------------------------------------------------

const SURAH_START_PAGES: number[] = [
  1, 2, 50, 77, 106, 128, 151, 177, 187, 208,
  221, 235, 249, 255, 262, 267, 282, 293, 305, 312,
  322, 332, 342, 350, 359, 367, 377, 385, 396, 404,
  411, 415, 418, 428, 434, 440, 446, 453, 458, 467,
  477, 483, 489, 496, 499, 502, 507, 511, 515, 518,
  520, 523, 526, 528, 531, 534, 537, 542, 545, 549,
  551, 553, 554, 556, 558, 560, 562, 564, 566, 568,
  570, 572, 574, 575, 577, 578, 580, 582, 583, 585,
  586, 587, 587, 589, 590, 591, 591, 592, 593, 594,
  595, 595, 596, 596, 597, 597, 598, 598, 599, 599,
  600, 600, 601, 601, 601, 602, 602, 602, 603, 603,
  603, 604, 604, 604,
];

const JUZ_START_PAGES: number[] = [
  1, 22, 42, 62, 82, 102, 121, 142, 162, 182,
  201, 222, 242, 262, 282, 302, 322, 342, 362, 382,
  402, 422, 442, 462, 482, 502, 522, 542, 562, 582,
];

const FAMOUS_PASSAGES = [
  { name: 'Surah Al-Fatihah', surah: 1, page: 1, desc: 'The Opening • Mother of the Book' },
  { name: 'Ayat Al-Kursi', surah: 2, page: 42, desc: 'The Throne Verse (Al-Baqarah 255)' },
  { name: 'Surah Al-Kahf', surah: 18, page: 293, desc: 'Protection against trials • Friday Light' },
  { name: 'Surah Maryam', surah: 19, page: 305, desc: 'Mercy, Miracles & Supplications' },
  { name: 'Surah Ya-Sin', surah: 36, page: 440, desc: 'The Heart of the Holy Quran' },
  { name: 'Surah Ar-Rahman', surah: 55, page: 531, desc: 'The Divine Favors & Beauty' },
  { name: 'Surah Al-Waqi’ah', surah: 56, page: 534, desc: 'The Inevitable Day & Barakah' },
  { name: 'Surah Al-Mulk', surah: 67, page: 562, desc: 'The Dominion • Intercessor of the Grave' },
  { name: 'Surah Al-Insan', surah: 76, page: 578, desc: 'The Servants of the Most Merciful' },
  { name: 'Surah Al-Ikhlas', surah: 112, page: 604, desc: 'Dedicated Page • Sincerity' },
  { name: 'Surah Al-Falaq', surah: 113, page: 604, desc: 'Dedicated Page • The Daybreak' },
  { name: 'Surah An-Nas', surah: 114, page: 604, desc: 'Dedicated Page • Mankind' },
];

// Find which Surah owns a given global Mushaf page #1–604
function getPrimarySurahForMushafPage(mushafPage: number): number {
  let result = 1;
  for (let i = 0; i < SURAH_START_PAGES.length; i++) {
    if (SURAH_START_PAGES[i] <= mushafPage) {
      result = i + 1;
    } else {
      break;
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Bounded Surah Cache (Every Surah loads cleanly and splits into its own pages)
// ---------------------------------------------------------------------------

const ALIYAH_SURAH_CACHE_PREFIX = 'aliyah_surah_cache_v1_';
const ALIYAH_SURAH_CACHE_INDEX_KEY = 'aliyah_surah_cache_index_v1';
const ALIYAH_THEME_KEY = 'aliyah_memorise_theme';
const ALIYAH_LAYOUT_KEY = 'aliyah_layout_mode_v1';
const ALIYAH_LAST_LOC_KEY = 'aliyah_last_location_v1';
const ALIYAH_RECITER_SPEED_KEY = 'aliyah_reciter_speed_v1';
const ALIYAH_AYAH_LOOP_KEY = 'aliyah_ayah_loop_v1';
const RECITER_SPEED_OPTIONS = [0.75, 1, 1.25, 1.5] as const;
const AYAH_LOOP_OPTIONS = [1, 2, 3, 5, 0] as const; // 0 = infinite loop
const MAX_LOCAL_CACHED_SURAHS = 18;
const MAX_MEMORY_CACHED_SURAHS = 32;

interface RawSurahData {
  arabic: any[];
  trans: any[];
  name: string;
  englishName: string;
}

const SURAH_DATA_CACHE = new Map<number, RawSurahData>();
const INFLIGHT_SURAH_FETCHES = new Map<number, Promise<RawSurahData | null>>();

function setMemoryCachedSurah(surahNum: number, data: RawSurahData) {
  if (SURAH_DATA_CACHE.has(surahNum)) SURAH_DATA_CACHE.delete(surahNum);
  SURAH_DATA_CACHE.set(surahNum, data);
  while (SURAH_DATA_CACHE.size > MAX_MEMORY_CACHED_SURAHS) {
    const oldestKey = SURAH_DATA_CACHE.keys().next().value;
    if (oldestKey === undefined) break;
    SURAH_DATA_CACHE.delete(oldestKey);
  }
}

function readCachedSurah(surahNum: number): RawSurahData | null {
  const mem = SURAH_DATA_CACHE.get(surahNum);
  if (mem && mem.arabic.length > 0) return mem;
  try {
    const raw = localStorage.getItem(`${ALIYAH_SURAH_CACHE_PREFIX}${surahNum}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.arabic) && parsed.arabic.length > 0) {
      const data: RawSurahData = {
        arabic: parsed.arabic,
        trans: Array.isArray(parsed.trans) ? parsed.trans : [],
        name: String(parsed.name || ''),
        englishName: String(parsed.englishName || ''),
      };
      setMemoryCachedSurah(surahNum, data);
      return data;
    }
  } catch {}
  return null;
}

function writeCachedSurah(surahNum: number, data: RawSurahData) {
  if (!data.arabic || data.arabic.length === 0) return;
  setMemoryCachedSurah(surahNum, data);
  try {
    localStorage.setItem(`${ALIYAH_SURAH_CACHE_PREFIX}${surahNum}`, JSON.stringify(data));
    const rawIndex = localStorage.getItem(ALIYAH_SURAH_CACHE_INDEX_KEY);
    const index: number[] = rawIndex ? JSON.parse(rawIndex) : [];
    const filtered = Array.isArray(index) ? index.filter((n) => n !== surahNum) : [];
    filtered.push(surahNum);
    while (filtered.length > MAX_LOCAL_CACHED_SURAHS) {
      const evicted = filtered.shift();
      if (typeof evicted === 'number') {
        localStorage.removeItem(`${ALIYAH_SURAH_CACHE_PREFIX}${evicted}`);
      }
    }
    localStorage.setItem(ALIYAH_SURAH_CACHE_INDEX_KEY, JSON.stringify(filtered));
  } catch {}
}

async function fetchSurahJson(url: string, timeoutMs = 6500): Promise<{ ayahs: any[]; name?: string; englishName?: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return null;
    const json = await res.json();
    const ayahs = json?.data?.ayahs;
    if (Array.isArray(ayahs) && ayahs.length > 0) {
      return {
        ayahs,
        name: json?.data?.name,
        englishName: json?.data?.englishName,
      };
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function fetchSurahData(surahNum: number): Promise<RawSurahData | null> {
  const cached = readCachedSurah(surahNum);
  if (cached) return Promise.resolve(cached);
  const existing = INFLIGHT_SURAH_FETCHES.get(surahNum);
  if (existing) return existing;

  const task = (async (): Promise<RawSurahData | null> => {
    try {
      const [directAr, directEn] = await Promise.all([
        fetchSurahJson(`https://api.alquran.cloud/v1/surah/${surahNum}/quran-uthmani`, 6500),
        fetchSurahJson(`https://api.alquran.cloud/v1/surah/${surahNum}/en.sahih`, 6500),
      ]);
      let ar = directAr;
      let en = directEn;

      if (!ar || !en) {
        const [proxyAr, proxyEn] = await Promise.all([
          ar ? Promise.resolve(ar) : fetchSurahJson(`/api/proxy/alquran/surah/${surahNum}/quran-uthmani`, 5000),
          en ? Promise.resolve(en) : fetchSurahJson(`/api/proxy/alquran/surah/${surahNum}/en.sahih`, 5000),
        ]);
        ar = proxyAr;
        en = proxyEn;
      }

      if (ar && ar.ayahs.length > 0) {
        const meta = SURAH_LIST.find((s) => s.number === surahNum);
        const result: RawSurahData = {
          arabic: ar.ayahs,
          trans: en?.ayahs || [],
          name: ar.name || meta?.name || '',
          englishName: ar.englishName || meta?.englishName || `Surah ${surahNum}`,
        };
        writeCachedSurah(surahNum, result);
        return result;
      }
      return null;
    } finally {
      INFLIGHT_SURAH_FETCHES.delete(surahNum);
    }
  })();

  INFLIGHT_SURAH_FETCHES.set(surahNum, task);
  return task;
}

function getFallbackSurahData(surahNum: number): RawSurahData | null {
  const collected: any[] = [];
  for (const key of Object.keys(FALLBACK_PAGES)) {
    const list = FALLBACK_PAGES[Number(key)] || [];
    for (const item of list) {
      if (item.surahNumber === surahNum) collected.push(item);
    }
  }
  if (collected.length === 0) return null;
  collected.sort((a, b) => a.numberInSurah - b.numberInSurah);
  const meta = SURAH_LIST.find((s) => s.number === surahNum);
  return {
    arabic: collected,
    trans: collected.map((a) => ({ text: a.translation || '' })),
    name: collected[0]?.surahName || meta?.name || '',
    englishName: collected[0]?.surahEnglishName || meta?.englishName || `Surah ${surahNum}`,
  };
}

// ---------------------------------------------------------------------------
// Word & Bismillah Helpers
// ---------------------------------------------------------------------------

const BISMILLAH_REGEX = /^\uFEFF?بِسْمِ\s+ٱ?للَّ?هِ\s+ٱ?لرَّحْمَٰ?نِ\s+ٱ?لرَّحِيمِ\s*/;

function stripLeadingBismillah(text: string, surahNumber: number, numberInSurah: number): string {
  if (!text) return '';
  if (surahNumber === 1 || surahNumber === 9 || numberInSurah !== 1) return text;
  const cleaned = text.replace(BISMILLAH_REGEX, '').trim();
  if (cleaned !== text.trim()) return cleaned;
  const rawTokens = text.trim().split(/\s+/);
  if (rawTokens.length > 4) {
    const first4Norm = rawTokens.slice(0, 4).map((t) => normalizeArabicText(t)).join(' ');
    if (first4Norm === 'بسم الله الرحمن الرحيم' || first4Norm === 'بسم الله الرحمان الرحيم') {
      return rawTokens.slice(4).join(' ');
    }
  }
  return text.trim();
}

function getFirstLetterCue(arabicWord: string): string {
  const clean = arabicWord
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .trim();
  return clean.charAt(0) || arabicWord.charAt(0) || '•';
}

function buildWordsForAyah(rawText: string, ayahGlobalNum: number): AyahWord[] {
  const tokens = rawText
    .replace(/۝/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && normalizeArabicText(t).length > 0);

  return tokens.map((arabic, idx) => {
    const prepared = prepareWordMatcher(arabic);
    return {
      id: `a${ayahGlobalNum}_w${idx}`,
      index: idx,
      arabic,
      normalized: prepared.normalized,
      firstLetter: getFirstLetterCue(arabic),
      prepared,
      status: 'unrecited',
    };
  });
}

// Split a Surah strictly into clean Mushaf-sized pages — NEVER mixing two Surahs on one page!
function buildSurahPages(raw: RawSurahData, surahNumber: number, qariId: string): PageAyah[][] {
  const meta = SURAH_LIST.find((s) => s.number === surahNumber);
  const allAyahs: PageAyah[] = raw.arabic.map((item, idx) => {
    const numberInSurah = Number(item?.numberInSurah ?? idx + 1);
    const globalNumber = Number(item?.number ?? idx + 1);
    const surahName = item?.surah?.name ?? item?.surahName ?? raw.name ?? meta?.name ?? '';
    const surahEnglishName =
      item?.surah?.englishName ?? item?.surahEnglishName ?? raw.englishName ?? meta?.englishName ?? `Surah ${surahNumber}`;
    const displayText = stripLeadingBismillah(String(item?.text || ''), surahNumber, numberInSurah);
    const translation = raw.trans[idx]?.text ?? item?.translation ?? '';
    const urls = getReciterProfileAudioUrls(qariId, surahNumber, numberInSurah, globalNumber);
    const mushafPage = Number(item?.page ?? SURAH_START_PAGES[surahNumber - 1] ?? 1);
    return {
      number: globalNumber,
      numberInSurah,
      surahNumber,
      surahName,
      surahEnglishName,
      text: displayText,
      translation: String(translation || ''),
      audioUrl: urls[0],
      fallbackUrls: urls,
      juz: Number(item?.juz ?? 1),
      page: mushafPage,
      isRecited: false,
      isActive: idx === 0,
      words: buildWordsForAyah(displayText, globalNumber),
    };
  });

  // Group ayahs by authentic Madani Mushaf page inside this Surah.
  // Because we only load one Surah at a time, every single Surah ALWAYS begins on its own Page 1!
  const grouped = new Map<number, PageAyah[]>();
  for (const ayah of allAyahs) {
    const arr = grouped.get(ayah.page) || [];
    arr.push(ayah);
    grouped.set(ayah.page, arr);
  }
  const pageKeys = Array.from(grouped.keys()).sort((a, b) => a - b);
  return pageKeys.map((pk) => {
    const slice = grouped.get(pk) || [];
    return slice.map((a, idx) => ({ ...a, isActive: idx === 0 }));
  });
}

// ---------------------------------------------------------------------------
// Theme Tokens (Parchment / Emerald / Night)
// ---------------------------------------------------------------------------

interface ThemePalette {
  id: MushafTheme;
  label: string;
  shellBg: string;
  surfaceBg: string;
  surfaceBorder: string;
  mushafBg: string;
  mushafOuterBorder: string;
  mushafInnerBorder: string;
  ornamentColor: string;
  textPrimary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  wordCorrect: string;
  wordUncertain: string;
  wordMistake: string;
  wordActive: string;
  wordHiddenBg: string;
  dockBg: string;
  ayahMarker: string;
  isLight: boolean;
}

const MUSHAF_THEMES: Record<MushafTheme, ThemePalette> = {
  parchment: {
    id: 'parchment',
    label: 'Paper',
    shellBg: 'bg-[#F4ECDC] text-[#2A1E12]',
    surfaceBg: 'bg-[#FFFDF7]/95',
    surfaceBorder: 'border-[#DFCBA7]',
    mushafBg: 'bg-[#FCF7EC]',
    mushafOuterBorder: 'border-[#C6A25E]',
    mushafInnerBorder: 'border-[#E3D0AC]',
    ornamentColor: 'text-[#B08335]',
    textPrimary: 'text-[#21170E]',
    textMuted: 'text-[#745F46]',
    accent: 'text-[#0D5C45]',
    accentSoft: 'bg-[#0D5C45]/10 text-[#0D5C45] border-[#0D5C45]/25',
    wordCorrect: 'text-[#047857] bg-[#10B981]/15 rounded-md px-0.5',
    wordUncertain: 'text-[#B45309] bg-[#F59E0B]/16 rounded-md px-0.5 underline decoration-dashed decoration-[#D97706]',
    wordMistake: 'text-[#BE123C] bg-[#F43F5E]/16 rounded-md px-0.5 underline decoration-wavy decoration-[#E11D48]',
    wordActive: 'text-[#0D5C45] bg-[#D97706]/22 ring-1 ring-[#D97706]/65 rounded-md px-1',
    wordHiddenBg: 'bg-[#EDE0C6] text-[#7D6649]',
    dockBg: 'bg-[#FFFBF2]/95 border-[#DFCBA7]',
    ayahMarker: 'text-[#0D5C45] border-[#C6A25E]/75 bg-[#F7EEDB]',
    isLight: true,
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    shellBg: 'bg-[#042119] text-[#F2F6F1]',
    surfaceBg: 'bg-[#083025]/95',
    surfaceBorder: 'border-[#1B5746]',
    mushafBg: 'bg-[#062C22]',
    mushafOuterBorder: 'border-[#C8A84B]',
    mushafInnerBorder: 'border-[#1D5A49]',
    ornamentColor: 'text-[#E5C562]',
    textPrimary: 'text-[#F6F8F3]',
    textMuted: 'text-[#A2C5B8]',
    accent: 'text-[#E5C562]',
    accentSoft: 'bg-[#D4AF37]/16 text-[#F0D475] border-[#D4AF37]/40',
    wordCorrect: 'text-[#6EE7B7] bg-[#10B981]/20 rounded-md px-0.5',
    wordUncertain: 'text-[#FCD34D] bg-[#F59E0B]/20 rounded-md px-0.5 underline decoration-dashed decoration-[#FBBF24]',
    wordMistake: 'text-[#FDA4AF] bg-[#F43F5E]/24 rounded-md px-0.5 underline decoration-wavy decoration-[#FB7185]',
    wordActive: 'text-[#FDE68A] bg-[#D4AF37]/26 ring-1 ring-[#E5C562]/75 rounded-md px-1',
    wordHiddenBg: 'bg-[#0E4335] text-[#8AC0AC]',
    dockBg: 'bg-[#06281F]/95 border-[#1B5746]',
    ayahMarker: 'text-[#F0D475] border-[#D4AF37]/60 bg-[#0B3B2E]',
    isLight: false,
  },
  night: {
    id: 'night',
    label: 'Night',
    shellBg: 'bg-[#0A0E13] text-[#ECEFF4]',
    surfaceBg: 'bg-[#111720]/95',
    surfaceBorder: 'border-[#25303E]',
    mushafBg: 'bg-[#0E131B]',
    mushafOuterBorder: 'border-[#2F4052]',
    mushafInnerBorder: 'border-[#202B38]',
    ornamentColor: 'text-[#34D399]',
    textPrimary: 'text-[#F1F5F9]',
    textMuted: 'text-[#94A3B8]',
    accent: 'text-[#34D399]',
    accentSoft: 'bg-[#10B981]/15 text-[#6EE7B7] border-[#10B981]/30',
    wordCorrect: 'text-[#6EE7B7] bg-[#10B981]/16 rounded-md px-0.5',
    wordUncertain: 'text-[#FCD34D] bg-[#F59E0B]/18 rounded-md px-0.5 underline decoration-dashed decoration-[#FBBF24]',
    wordMistake: 'text-[#FDA4AF] bg-[#F43F5E]/22 rounded-md px-0.5 underline decoration-wavy decoration-[#FB7185]',
    wordActive: 'text-[#A7F3D0] bg-[#10B981]/22 ring-1 ring-[#34D399]/70 rounded-md px-1',
    wordHiddenBg: 'bg-[#1B2431] text-[#8092A8]',
    dockBg: 'bg-[#0E131B]/95 border-[#25303E]',
    ayahMarker: 'text-[#6EE7B7] border-[#34D399]/40 bg-[#151F2B]',
    isLight: false,
  },
};

// Lightweight SVG Accuracy Gauge
const AccuracyRing: React.FC<{ percentage: number; size?: number; isLight: boolean }> = React.memo(
  ({ percentage, size = 36, isLight }) => {
    const clamped = Math.min(100, Math.max(0, percentage));
    const sw = 3.5;
    const r = (size - sw) / 2;
    const c = 2 * Math.PI * r;
    const offset = c - (clamped / 100) * c;
    const stroke = clamped >= 90 ? '#10B981' : clamped >= 75 ? '#F59E0B' : '#F43F5E';

    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="shrink-0">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.12)'}
          strokeWidth={sw}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth={sw}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 260ms ease' }}
        />
        <text
          x="50%"
          y="53%"
          textAnchor="middle"
          dominantBaseline="middle"
          className="text-[9.5px] font-bold"
          fill="currentColor"
        >
          {clamped}%
        </text>
      </svg>
    );
  }
);

// ---------------------------------------------------------------------------
// Load saved last position safely
// ---------------------------------------------------------------------------

function readSavedLocation(): { surah: number; pageIdx: number } {
  try {
    const raw = localStorage.getItem(ALIYAH_LAST_LOC_KEY);
    if (!raw) return { surah: 1, pageIdx: 0 };
    const parsed = JSON.parse(raw);
    const surah = Number(parsed?.surah);
    const pageIdx = Number(parsed?.pageIdx);
    if (surah >= 1 && surah <= 114) {
      return { surah, pageIdx: pageIdx >= 0 ? pageIdx : 0 };
    }
  } catch {}
  return { surah: 1, pageIdx: 0 };
}

function saveLastLocation(surah: number, pageIdx: number) {
  try {
    localStorage.setItem(ALIYAH_LAST_LOC_KEY, JSON.stringify({ surah, pageIdx }));
  } catch {}
}

// ---------------------------------------------------------------------------
// Main Brand-New Android-First AliyahMemoriseView Component
// ---------------------------------------------------------------------------

export default function AliyahMemoriseView({
  onBack,
  addHasanat,
  isPremium = false,
  onShowPremium,
}: AliyahMemoriseViewProps) {
  // Surah & Page state (EVERY Surah starts cleanly on its own new page!)
  const initialLoc = useMemo(() => readSavedLocation(), []);
  const [surahNumber, setSurahNumber] = useState<number>(initialLoc.surah);
  const [surahPages, setSurahPages] = useState<PageAyah[][]>([]);
  const [surahPageIdx, setSurahPageIdx] = useState<number>(initialLoc.pageIdx);
  const [pageTurnDir, setPageTurnDir] = useState<1 | -1>(1);
  const [ayahs, setAyahs] = useState<PageAyah[]>([]);
  const [loadingPage, setLoadingPage] = useState<boolean>(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [isOfflineFallback, setIsOfflineFallback] = useState<boolean>(false);

  // Visual preferences
  const [theme, setTheme] = useState<MushafTheme>(() => {
    try {
      const saved = localStorage.getItem(ALIYAH_THEME_KEY) as MushafTheme | null;
      if (saved && MUSHAF_THEMES[saved]) return saved;
    } catch {}
    return 'parchment';
  });
  const [layoutMode, setLayoutMode] = useState<'mushaf' | 'verses'>(() => {
    try {
      const saved = localStorage.getItem(ALIYAH_LAYOUT_KEY);
      if (saved === 'verses' || saved === 'mushaf') return saved;
    } catch {}
    return 'mushaf';
  });
  const [hifzMode, setHifzMode] = useState<TarteelHifzMode>('case2_correction');
  const [hideAyahs, setHideAyahs] = useState<boolean>(false);
  const [showTranslation, setShowTranslation] = useState<boolean>(false);
  const [arabicFontSize, setArabicFontSize] = useState<number>(28);
  const [selectedQariId, setSelectedQariId] = useState<string>('alafasy');

  // Recitation session state (Android-native continuous engine)
  const [engineBackend] = useState<'android-native' | 'web-continuous' | 'unavailable'>(() =>
    aliyahAndroidEngine.getActiveBackend()
  );
  const [sessionActive, setSessionActive] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [engineState, setEngineState] = useState<AliyahEngineState>('idle');
  const [rmsLevel, setRmsLevel] = useState<number>(0);
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [engineError, setEngineError] = useState<string | null>(null);
  const [hasanatAwardedThisPage, setHasanatAwardedThisPage] = useState<boolean>(false);

  // Cursors
  const [activeAyahIdx, setActiveAyahIdx] = useState<number>(0);
  const [activeWordIdx, setActiveWordIdx] = useState<number>(0);
  const [mistakes, setMistakes] = useState<MistakeLogItem[]>([]);
  const [revealedWordIds, setRevealedWordIds] = useState<Set<string>>(() => new Set());
  const [selectedWordModal, setSelectedWordModal] = useState<{
    ayahIdx: number;
    wordIdx: number;
    word: AyahWord;
  } | null>(null);

  // Qari playback
  const [isPlayingQari, setIsPlayingQari] = useState<boolean>(false);
  const [playingAyahIdx, setPlayingAyahIdx] = useState<number | null>(null);
  const [reciterSpeed, setReciterSpeed] = useState<number>(() => {
    if (typeof localStorage === 'undefined') return 1;
    const raw = Number(localStorage.getItem(ALIYAH_RECITER_SPEED_KEY));
    return (RECITER_SPEED_OPTIONS as readonly number[]).includes(raw) ? raw : 1;
  });
  const [ayahLoopCount, setAyahLoopCount] = useState<number>(() => {
    if (typeof localStorage === 'undefined') return 1;
    const raw = localStorage.getItem(ALIYAH_AYAH_LOOP_KEY);
    if (raw === null) return 1;
    const n = Number(raw);
    return (AYAH_LOOP_OPTIONS as readonly number[]).includes(n) ? n : 1;
  });
  const [currentLoopDisplay, setCurrentLoopDisplay] = useState<{ done: number; total: number } | null>(null);
  const webAudioRef = useRef<HTMLAudioElement | null>(null);
  const playPageQueueRef = useRef<boolean>(false);
  const resumeMicAfterQariRef = useRef<boolean>(false);
  const reciterSpeedRef = useRef<number>(reciterSpeed);
  reciterSpeedRef.current = reciterSpeed;
  const ayahLoopCountRef = useRef<number>(ayahLoopCount);
  ayahLoopCountRef.current = ayahLoopCount;
  const ayahLoopDoneRef = useRef<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(ALIYAH_RECITER_SPEED_KEY, String(reciterSpeed));
    } catch {}
    if (webAudioRef.current) {
      try {
        webAudioRef.current.playbackRate = reciterSpeed;
      } catch {}
    }
  }, [reciterSpeed]);

  useEffect(() => {
    try {
      localStorage.setItem(ALIYAH_AYAH_LOOP_KEY, String(ayahLoopCount));
    } catch {}
  }, [ayahLoopCount]);

  // Drawers & Modals
  const [showNavDrawer, setShowNavDrawer] = useState<boolean>(false);
  const [navTab, setNavTab] = useState<'surah' | 'juz' | 'passages'>('surah');
  const [navSearch, setNavSearch] = useState<string>('');
  const [jumpInput, setJumpInput] = useState<string>('');
  const [showMistakesDrawer, setShowMistakesDrawer] = useState<boolean>(false);
  const [showQariMenu, setShowQariMenu] = useState<boolean>(false);
  const [showVerdictModal, setShowVerdictModal] = useState<boolean>(false);
  const [showProgressPanel, setShowProgressPanel] = useState<boolean>(false);
  const [showVoiceSettings, setShowVoiceSettings] = useState<boolean>(false);
  const [showControlsMenu, setShowControlsMenu] = useState<boolean>(false);
  const [shareToast, setShareToast] = useState<string | null>(null);

  // Progress & Voice settings
  const [progressStore, setProgressStore] = useState<AliyahProgressStore>(() => loadAliyahProgress());
  const [voiceSettings, setVoiceSettings] = useState<AliyahVoiceSettings>(() => loadAliyahVoiceSettings());

  // Touch swipe page turning
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  // Mutable refs for strict non-leading matching (NEVER restart mic!)
  const ayahsRef = useRef<PageAyah[]>([]);
  const activeAyahIdxRef = useRef<number>(0);
  const activeWordIdxRef = useRef<number>(0);
  const hifzModeRef = useRef<TarteelHifzMode>(hifzMode);
  const surahNumberRef = useRef<number>(surahNumber);
  const mushafPageNumberRef = useRef<number>(1);
  const sessionActiveRef = useRef<boolean>(false);
  const isPausedRef = useRef<boolean>(false);
  const mistakesRef = useRef<MistakeLogItem[]>([]);
  const generationTokenRef = useRef<number>(1);
  const alignmentStateRef = useRef<AlignmentCursorState>(createInitialAlignmentCursorState('', 1));
  const surahPageScoresRef = useRef<Record<number, { totalWords: number; correctWords: number; mistakes: number }>>({});
  const surahPeeksCountRef = useRef<number>(0);
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const surahPageIdxRef = useRef<number>(surahPageIdx);
  const surahPagesRef = useRef<PageAyah[][]>(surahPages);
  const hideAyahsRef = useRef<boolean>(hideAyahs);
  const [surahMarksSummary, setSurahMarksSummary] = useState<{
    totalWords: number;
    correctWords: number;
    mistakes: number;
    accuracy: number;
    peeksUsed: number;
    pagesCompleted: number;
  } | null>(null);
  const loggedKeyRef = useRef<string | null>(null);
  const activeWordElRef = useRef<HTMLSpanElement | null>(null);

  const currentMushafPage = ayahs[0]?.page || SURAH_START_PAGES[surahNumber - 1] || 1;
  const totalPagesInSurah = Math.max(1, surahPages.length);
  const currentSurahMeta = useMemo(
    () => SURAH_LIST.find((s) => s.number === surahNumber) || SURAH_LIST[0],
    [surahNumber]
  );

  ayahsRef.current = ayahs;
  activeAyahIdxRef.current = activeAyahIdx;
  surahPageIdxRef.current = surahPageIdx;
  surahPagesRef.current = surahPages;
  hideAyahsRef.current = hideAyahs;
  activeWordIdxRef.current = activeWordIdx;
  hifzModeRef.current = hifzMode;
  surahNumberRef.current = surahNumber;
  mushafPageNumberRef.current = currentMushafPage;
  sessionActiveRef.current = sessionActive;
  isPausedRef.current = isPaused;
  mistakesRef.current = mistakes;

  const palette = MUSHAF_THEMES[theme];

  useEffect(() => {
    try {
      localStorage.setItem(ALIYAH_THEME_KEY, theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(ALIYAH_LAYOUT_KEY, layoutMode);
    } catch {}
  }, [layoutMode]);

  useEffect(() => {
    VoiceService.setPreferredVoiceURI(voiceSettings.voiceURI);
    VoiceService.setPreferredGeminiVoice(voiceSettings.geminiVoice || 'Charon');
    VoiceService.setPitch(voiceSettings.pitch);
    VoiceService.setRate(voiceSettings.rate);
  }, [voiceSettings]);

  const showToast = useCallback((msg: string) => {
    setShareToast(msg);
    setTimeout(() => {
      setShareToast((cur) => (cur === msg ? null : cur));
    }, 2600);
  }, []);

  // ---------------------------------------------------------------------------
  // Stop Qari Audio cleanly
  // ---------------------------------------------------------------------------
  const stopQariAudio = useCallback((restoreMic = false) => {
    playPageQueueRef.current = false;
    ayahLoopDoneRef.current = 0;
    setCurrentLoopDisplay(null);
    setIsPlayingQari(false);
    setPlayingAyahIdx(null);
    if (webAudioRef.current) {
      try {
        webAudioRef.current.pause();
        webAudioRef.current.src = '';
      } catch {}
      webAudioRef.current = null;
    }
    try {
      NativeAudioBridge.stopUrlNative();
    } catch {}

    if (restoreMic && resumeMicAfterQariRef.current && sessionActiveRef.current) {
      resumeMicAfterQariRef.current = false;
      setIsPaused(false);
      isPausedRef.current = false;
      aliyahAndroidEngine.resume();
    } else if (!restoreMic) {
      resumeMicAfterQariRef.current = false;
    }
  }, []);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
      aliyahAndroidEngine.stop();
      stopQariAudio(false);
    };
  }, [stopQariAudio]);

  // Helper to reset per-page recitation cursor cleanly (bumps generation token so stale callbacks are rejected!)
  const resetCursorState = useCallback(() => {
    generationTokenRef.current += 1;
    const nextGen = generationTokenRef.current;
    alignmentStateRef.current = createInitialAlignmentCursorState(
      aliyahAndroidEngine.getActiveSessionId(),
      nextGen
    );
    setActiveAyahIdx(0);
    setActiveWordIdx(0);
    activeAyahIdxRef.current = 0;
    activeWordIdxRef.current = 0;
    setMistakes([]);
    mistakesRef.current = [];
    setRevealedWordIds(new Set());
    setShowVerdictModal(false);
    setHasanatAwardedThisPage(false);
    loggedKeyRef.current = null;
    setLiveTranscript('');
  }, []);

  // ---------------------------------------------------------------------------
  // Load Surah (Every Surah ALWAYS starts cleanly on Page 1!)
  // ---------------------------------------------------------------------------
  const loadSurah = useCallback(
    async (
      targetSurah: number,
      options?: { startPageIdx?: number | 'last'; targetMushafPage?: number; dir?: 1 | -1 }
    ) => {
      const clampedSurah = Math.max(1, Math.min(114, targetSurah));
      setPageTurnDir(options?.dir ?? 1);
      setSurahNumber(clampedSurah);
      surahNumberRef.current = clampedSurah;
      setLoadingPage(true);
      setPageError(null);
      setIsOfflineFallback(false);
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
      surahPageScoresRef.current = {};
      surahPeeksCountRef.current = 0;
      setSurahMarksSummary(null);
      resetCursorState();
      logAliyahDiag('surah_change', `surah=${clampedSurah} targetPage=${options?.targetMushafPage ?? options?.startPageIdx ?? 0}`, {
        sessionId: aliyahAndroidEngine.getActiveSessionId(),
        gen: generationTokenRef.current,
      });
      stopQariAudio(false);

      // NOTE: Intentionally do NOT restart the continuous Android mic on Surah/page change!
      let raw = await fetchSurahData(clampedSurah);
      let usedFallback = false;
      if (!raw) {
        raw = getFallbackSurahData(clampedSurah);
        if (raw) usedFallback = true;
      }
      if (surahNumberRef.current !== clampedSurah) return;

      if (!raw || raw.arabic.length === 0) {
        setSurahPages([]);
        setAyahs([]);
        ayahsRef.current = [];
        setPageError('Could not load this Surah right now. Please check your internet connection.');
        setLoadingPage(false);
        return;
      }

      const pages = buildSurahPages(raw, clampedSurah, selectedQariId);
      let resolvedIdx = 0;
      if (options?.startPageIdx === 'last') {
        resolvedIdx = Math.max(0, pages.length - 1);
      } else if (typeof options?.targetMushafPage === 'number') {
        const matchIdx = pages.findIndex((p) => p[0]?.page >= options.targetMushafPage!);
        resolvedIdx = matchIdx >= 0 ? matchIdx : 0;
      } else if (typeof options?.startPageIdx === 'number') {
        resolvedIdx = Math.max(0, Math.min(pages.length - 1, options.startPageIdx));
      }

      setIsOfflineFallback(usedFallback);
      setSurahPages(pages);
      setSurahPageIdx(resolvedIdx);
      const activeSlice = pages[resolvedIdx] || [];
      setAyahs(activeSlice);
      ayahsRef.current = activeSlice;
      setLoadingPage(false);
      saveLastLocation(clampedSurah, resolvedIdx);

      // Quietly prefetch adjacent Surahs for instant page turning
      if (clampedSurah < 114) fetchSurahData(clampedSurah + 1).catch(() => {});
      if (clampedSurah > 1) fetchSurahData(clampedSurah - 1).catch(() => {});
    },
    [resetCursorState, selectedQariId, stopQariAudio]
  );

  // Switch page within the current Surah — or seamlessly move to next/previous Surah (always starting on a NEW page!)
  const goToPageInSurah = useCallback(
    (nextIdx: number) => {
      if (surahPages.length === 0) return;
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
      if (nextIdx >= 0 && nextIdx < surahPages.length) {
        setPageTurnDir(nextIdx > surahPageIdx ? 1 : -1);
        setSurahPageIdx(nextIdx);
        resetCursorState();
        logAliyahDiag('page_change', `surah=${surahNumber} pageIdx=${nextIdx}`, {
          sessionId: aliyahAndroidEngine.getActiveSessionId(),
          gen: generationTokenRef.current,
        });
        stopQariAudio(false);
        const freshSlice = surahPages[nextIdx].map((a, idx) => ({
          ...a,
          isRecited: false,
          isActive: idx === 0,
          words: a.words.map((w) => ({
            ...w,
            status: 'unrecited' as const,
            detectedSpoken: undefined,
            problemReason: undefined,
            tajweedTip: undefined,
          })),
        }));
        setAyahs(freshSlice);
        ayahsRef.current = freshSlice;
        saveLastLocation(surahNumber, nextIdx);
        return;
      }

      // Past the end of this Surah → open NEXT Surah cleanly on its own Page 1!
      if (nextIdx >= surahPages.length && surahNumber < 114) {
        loadSurah(surahNumber + 1, { startPageIdx: 0, dir: 1 });
        showToast(`Opened Surah ${SURAH_LIST[surahNumber]?.englishName || surahNumber + 1} • Page 1`);
        return;
      }

      // Before Page 1 of this Surah → open PREVIOUS Surah on its last page
      if (nextIdx < 0 && surahNumber > 1) {
        loadSurah(surahNumber - 1, { startPageIdx: 'last', dir: -1 });
      }
    },
    [loadSurah, resetCursorState, showToast, stopQariAudio, surahNumber, surahPageIdx, surahPages]
  );

  // Initial load on mount
  useEffect(() => {
    loadSurah(initialLoc.surah, { startPageIdx: initialLoc.pageIdx });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-attach audio URLs when reciter changes without losing recitation progress
  useEffect(() => {
    setAyahs((prev) =>
      prev.map((a) => {
        const urls = getReciterProfileAudioUrls(selectedQariId, a.surahNumber, a.numberInSurah, a.number);
        return { ...a, audioUrl: urls[0], fallbackUrls: urls };
      })
    );
  }, [selectedQariId]);

  // Smoothly keep active word scrolled comfortably inside view when reciting
  useEffect(() => {
    if (!sessionActive || isPaused) return;
    const el = activeWordElRef.current;
    if (el && typeof el.scrollIntoView === 'function') {
      try {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      } catch {}
    }
  }, [activeAyahIdx, activeWordIdx, sessionActive, isPaused]);

  // ---------------------------------------------------------------------------
  // Page Metrics & Completion Verdict
  // ---------------------------------------------------------------------------
  const stats = useMemo(() => {
    let totalWords = 0;
    let correctWords = 0;
    let mistakeWords = 0;
    for (const a of ayahs) {
      for (const w of a.words) {
        totalWords++;
        if (w.status === 'correct') correctWords++;
        else if (w.status === 'mistake') mistakeWords++;
      }
    }
    const attempted = correctWords + mistakeWords;
    const accuracy =
      attempted > 0 ? Math.max(0, Math.round((correctWords / attempted) * 100)) : 100;
    const progressPct = totalWords > 0 ? Math.round((attempted / totalWords) * 100) : 0;
    return { totalWords, correctWords, mistakeWords, attempted, accuracy, progressPct };
  }, [ayahs]);

  const currentSurahName = ayahs[0]?.surahEnglishName || currentSurahMeta.englishName;
  const currentSurahArabic = ayahs[0]?.surahName || currentSurahMeta.name;
  const currentJuz = ayahs[0]?.juz || 1;
  const isFirstPageOfSurah = surahPageIdx === 0;
  const isLastPageOfSurah = surahPageIdx >= totalPagesInSurah - 1;
  const verdict = useMemo(() => getPageMistakeVerdict(mistakes.length), [mistakes.length]);

  const completePage = useCallback(() => {
    const curAyahs = ayahsRef.current;
    let totalWords = 0;
    let correctWords = 0;
    for (const a of curAyahs) {
      for (const w of a.words) {
        totalWords++;
        if (w.status === 'correct') correctWords++;
      }
    }
    const pg = mushafPageNumberRef.current;
    const sNum = surahNumberRef.current;
    const mCount = mistakesRef.current.length;
    surahPageScoresRef.current[pg] = { totalWords, correctWords, mistakes: mCount };

    // Calculate cumulative marks across every completed page of this Surah
    const allScores = Object.values(surahPageScoresRef.current);
    const aggTotal = allScores.reduce((acc, s) => acc + s.totalWords, 0);
    const aggCorrect = allScores.reduce((acc, s) => acc + s.correctWords, 0);
    const aggMistakes = allScores.reduce((acc, s) => acc + s.mistakes, 0);
    const aggAccuracy = aggTotal > 0 ? Math.max(0, Math.round((aggCorrect / aggTotal) * 100)) : 100;
    const currentIdx = surahPageIdxRef.current;
    const totalPgs = Math.max(1, surahPagesRef.current.length);
    const isSurahEnd = currentIdx >= totalPgs - 1;

    setSurahMarksSummary({
      totalWords: aggTotal,
      correctWords: aggCorrect,
      mistakes: aggMistakes,
      accuracy: aggAccuracy,
      peeksUsed: surahPeeksCountRef.current,
      pagesCompleted: allScores.length,
    });

    const key = `${sNum}_${pg}`;
    if (loggedKeyRef.current !== key && totalWords > 0) {
      loggedKeyRef.current = key;
      const updated = recordAliyahRevisionSession({
        pageNumber: pg,
        surahNumber: sNum,
        surahName: curAyahs[0]?.surahEnglishName || `Surah ${sNum}`,
        mode: hifzModeRef.current,
        totalWords,
        correctWords,
        mistakeCount: mCount,
      });
      setProgressStore(updated);
      if (addHasanat && !hasanatAwardedThisPage) {
        const reward = Math.max(20, correctWords * 2);
        addHasanat(reward);
        setHasanatAwardedThisPage(true);
      }
    }

    // Marks are awarded at the END of the Surah. Intermediate pages automatically open the next page!
    if (isSurahEnd) {
      if (autoAdvanceTimerRef.current) {
        clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
      setShowVerdictModal(true);
      return;
    }

    showToast(`Page ${currentIdx + 1} complete! Opening Page ${currentIdx + 2}…`);
    if (autoAdvanceTimerRef.current) {
      clearTimeout(autoAdvanceTimerRef.current);
    }
    autoAdvanceTimerRef.current = setTimeout(() => {
      autoAdvanceTimerRef.current = null;
      goToPageInSurah(currentIdx + 1);
    }, 700);
  }, [addHasanat, goToPageInSurah, hasanatAwardedThisPage, showToast]);

  // ---------------------------------------------------------------------------
  // Bidirectional, Confidence-Aware Quran Alignment Handler
  // ---------------------------------------------------------------------------
  const processSpokenAlternatives = useCallback(
    (alternatives: string[], isFinal: boolean, meta?: AliyahTranscriptMeta) => {
      if (!sessionActiveRef.current || isPausedRef.current) return;
      const curAyahs = ayahsRef.current;
      if (curAyahs.length === 0) return;

      const activeGen = generationTokenRef.current;
      const activeSessionId = aliyahAndroidEngine.getActiveSessionId();
      const cbSessionId = meta?.sessionId || activeSessionId;
      const cbTurnId = typeof meta?.turnId === 'number' ? meta.turnId : -1;

      const result = alignRecitationTranscript({
        sessionId: cbSessionId,
        turnId: cbTurnId,
        generationToken: activeGen,
        activeGenerationToken: generationTokenRef.current,
        activeSessionId,
        ayahs: curAyahs,
        activeAyahIdx: activeAyahIdxRef.current,
        activeWordIdx: activeWordIdxRef.current,
        pageNumber: mushafPageNumberRef.current,
        alternatives,
        confidences: meta?.confidences,
        isFinal,
        state: alignmentStateRef.current,
      });

      for (const ev of result.events) {
        logAliyahDiag(ev.type, ev.detail, {
          sessionId: cbSessionId,
          turnId: cbTurnId,
          gen: activeGen,
          ayah: ev.ayah,
          word: ev.word,
          confidence: ev.confidence,
        });
      }

      if (result.rejected) return;
      if (result.chosenTranscript) {
        setLiveTranscript(result.chosenTranscript);
      }

      if (!result.mutated && result.correctedWordKeys.length === 0 && result.newMistakes.length === 0) {
        return;
      }

      // Sync mistake log: remove self-corrected words & merge newly confirmed mistakes
      if (result.correctedWordKeys.length > 0 || result.newMistakes.length > 0) {
        const correctedSet = new Set(result.correctedWordKeys);
        const dedupedMap = new Map<string, MistakeLogItem>();
        for (const existing of mistakesRef.current) {
          const key = `${existing.ayahIdx}_${existing.wordIndex}`;
          if (!correctedSet.has(key)) {
            dedupedMap.set(key, existing);
          }
        }
        for (const item of result.newMistakes) {
          dedupedMap.set(`${item.ayahIdx}_${item.wordIndex}`, item);
        }
        const finalMistakes = Array.from(dedupedMap.values());
        mistakesRef.current = finalMistakes;
        setMistakes(finalMistakes);
      }

      ayahsRef.current = result.ayahs;
      activeAyahIdxRef.current = result.nextAyahIdx;
      activeWordIdxRef.current = result.nextWordIdx;
      setAyahs(result.ayahs);
      setActiveAyahIdx(result.nextAyahIdx);
      setActiveWordIdx(result.nextWordIdx);

      if (result.pageCompleted) {
        completePage();
      }
    },
    [completePage]
  );

  // ---------------------------------------------------------------------------
  // Android Continuous Session Controls (Start / Waqf Pause / Resume / Stop)
  // ---------------------------------------------------------------------------
  const startRecitation = useCallback(async () => {
    setEngineError(null);
    stopQariAudio(false);

    if (ayahsRef.current.length === 0) {
      setEngineError('Select a Surah page first.');
      return;
    }

    if (activeAyahIdxRef.current >= ayahsRef.current.length) {
      const reset = ayahsRef.current.map((a, idx) => ({
        ...a,
        isRecited: false,
        isActive: idx === 0,
        words: a.words.map((w) => ({
          ...w,
          status: 'unrecited' as const,
          detectedSpoken: undefined,
          problemReason: undefined,
          tajweedTip: undefined,
        })),
      }));
      ayahsRef.current = reset;
      setAyahs(reset);
      resetCursorState();
    }

    generationTokenRef.current += 1;
    const sessionGen = generationTokenRef.current;
    alignmentStateRef.current = createInitialAlignmentCursorState('', sessionGen);
    setLiveTranscript('');
    setIsPaused(false);
    isPausedRef.current = false;

    const ok = await aliyahAndroidEngine.start('ar-SA', {
      onState: (st) => {
        if (generationTokenRef.current !== sessionGen && st !== 'stopped') return;
        setEngineState(st);
        if (st === 'paused') {
          setIsPaused(true);
          isPausedRef.current = true;
          setRmsLevel(0);
        } else if (st === 'listening' || st === 'reciting' || st === 'breathing') {
          // Automatic foreground resume from Activity pause clears paused indicator cleanly
          if (isPausedRef.current && sessionActiveRef.current) {
            setIsPaused(false);
            isPausedRef.current = false;
          }
        } else if (st === 'stopped') {
          setSessionActive(false);
          sessionActiveRef.current = false;
          setIsPaused(false);
          isPausedRef.current = false;
          setRmsLevel(0);
        }
      },
      onPartial: (alts, meta) => processSpokenAlternatives(alts, false, meta),
      onFinal: (alts, meta) => processSpokenAlternatives(alts, true, meta),
      onRms: (lvl) => {
        if (isPausedRef.current) return;
        setRmsLevel((prev) => (prev === lvl || (lvl !== 0 && Math.abs(prev - lvl) < 8) ? prev : lvl));
      },
      onError: (code) => {
        if (code === 'not-allowed') {
          setEngineError('Microphone permission is required for live recitation.');
          setSessionActive(false);
          sessionActiveRef.current = false;
        } else if (code === 'language-unavailable') {
          setEngineError('Arabic (ar-SA) speech pack is unavailable on this device. Install Arabic in Google Speech Services.');
          setSessionActive(false);
          sessionActiveRef.current = false;
        } else if (code === 'unavailable') {
          setEngineError('Speech recognition is unavailable on this device. Enable Google Speech Services on Android or use Chrome.');
          setSessionActive(false);
          sessionActiveRef.current = false;
        } else {
          setEngineState('breathing');
        }
      },
    });

    if (ok) {
      alignmentStateRef.current.sessionId = aliyahAndroidEngine.getActiveSessionId();
      setSessionActive(true);
      sessionActiveRef.current = true;
      setEngineState('listening');
    }
  }, [processSpokenAlternatives, resetCursorState, stopQariAudio]);

  const stopRecitation = useCallback(() => {
    generationTokenRef.current += 1;
    sessionActiveRef.current = false;
    isPausedRef.current = false;
    setSessionActive(false);
    setIsPaused(false);
    setRmsLevel(0);
    setEngineState('idle');
    setLiveTranscript('');
    alignmentStateRef.current = createInitialAlignmentCursorState('', generationTokenRef.current);
    aliyahAndroidEngine.stop();
  }, []);

  const toggleWaqfPause = useCallback(() => {
    if (!sessionActiveRef.current) return;
    if (isPausedRef.current) {
      isPausedRef.current = false;
      setIsPaused(false);
      alignmentStateRef.current.lastPartialNorm = '';
      alignmentStateRef.current.partialConsumedOffset = 0;
      aliyahAndroidEngine.resume();
    } else {
      isPausedRef.current = true;
      setIsPaused(true);
      setRmsLevel(0);
      aliyahAndroidEngine.pause();
    }
  }, []);

  // ---------------------------------------------------------------------------
  // Qari Audio Playback (auto-pauses mic so mic never hears Qari)
  // ---------------------------------------------------------------------------
  const playAyahAtIndex = useCallback(
    (idx: number, queueMode = false, isLoopReplay = false) => {
      const target = ayahsRef.current[idx];
      if (!target) {
        stopQariAudio(true);
        return;
      }

      if (!isLoopReplay) {
        ayahLoopDoneRef.current = 0;
      }
      const totalLoops = ayahLoopCountRef.current;
      if (totalLoops === 0 || totalLoops > 1) {
        setCurrentLoopDisplay({ done: ayahLoopDoneRef.current + 1, total: totalLoops });
      } else {
        setCurrentLoopDisplay(null);
      }

      if (sessionActiveRef.current && !isPausedRef.current) {
        resumeMicAfterQariRef.current = true;
        isPausedRef.current = true;
        setIsPaused(true);
        setRmsLevel(0);
        aliyahAndroidEngine.pause();
      }

      playPageQueueRef.current = queueMode;
      setIsPlayingQari(true);
      setPlayingAyahIdx(idx);

      const urls =
        target.fallbackUrls && target.fallbackUrls.length > 0
          ? target.fallbackUrls
          : getReciterProfileAudioUrls(selectedQariId, target.surahNumber, target.numberInSurah, target.number);

      const handleFinished = () => {
        const targetLoops = ayahLoopCountRef.current;
        if (targetLoops === 0 || ayahLoopDoneRef.current + 1 < targetLoops) {
          ayahLoopDoneRef.current += 1;
          playAyahAtIndex(idx, queueMode, true);
          return;
        }
        ayahLoopDoneRef.current = 0;
        setCurrentLoopDisplay(null);
        if (playPageQueueRef.current && idx + 1 < ayahsRef.current.length) {
          playAyahAtIndex(idx + 1, true, false);
        } else {
          stopQariAudio(true);
        }
      };

      const tryUrl = (urlIdx: number) => {
        if (urlIdx >= urls.length) {
          stopQariAudio(true);
          showToast('Qari audio unavailable right now.');
          return;
        }
        const url = urls[urlIdx];
        // Native bridge ignores playbackRate, so use HTML5 Audio whenever speed != 1x
        if (NativeAudioBridge.isAndroidNative() && reciterSpeedRef.current === 1) {
          const started = NativeAudioBridge.playUrlNative(url, {
            volume: 1.0,
            loop: false,
            onEnd: handleFinished,
            onError: () => tryUrl(urlIdx + 1),
          });
          if (started) return;
        }
        if (webAudioRef.current) {
          try {
            webAudioRef.current.pause();
          } catch {}
        }
        const audio = new Audio(url);
        audio.playbackRate = reciterSpeedRef.current;
        webAudioRef.current = audio;
        audio.onended = handleFinished;
        audio.onerror = () => tryUrl(urlIdx + 1);
        audio.play().catch(() => tryUrl(urlIdx + 1));
      };

      tryUrl(0);
    },
    [selectedQariId, showToast, stopQariAudio]
  );

  // ---------------------------------------------------------------------------
  // Utility Actions
  // ---------------------------------------------------------------------------
  const revealNextWord = useCallback(() => {
    const curAyahs = ayahsRef.current;
    if (curAyahs.length === 0) return;
    const maskingActive = hideAyahsRef.current || hifzModeRef.current === 'first_letters';

    // Find the next hidden/unrecited word starting at the current recitation cursor
    let targetWord: AyahWord | null = null;
    if (maskingActive) {
      for (let aIdx = activeAyahIdxRef.current; aIdx < curAyahs.length && !targetWord; aIdx++) {
        const ayah = curAyahs[aIdx];
        const startW = aIdx === activeAyahIdxRef.current ? activeWordIdxRef.current : 0;
        for (let wIdx = startW; wIdx < ayah.words.length; wIdx++) {
          const cand = ayah.words[wIdx];
          if (cand.status === 'unrecited' && !revealedWordIds.has(cand.id)) {
            targetWord = cand;
            break;
          }
        }
      }
      // Fallback: check from start of page in case cursor skipped past a hidden word
      if (!targetWord) {
        for (let aIdx = 0; aIdx < curAyahs.length && !targetWord; aIdx++) {
          for (const cand of curAyahs[aIdx].words) {
            if (cand.status === 'unrecited' && !revealedWordIds.has(cand.id)) {
              targetWord = cand;
              break;
            }
          }
        }
      }
    } else {
      const cur = curAyahs[activeAyahIdxRef.current];
      targetWord = cur?.words[activeWordIdxRef.current] || null;
      if (targetWord) {
        showToast('Tap Hide to conceal ayahs, then use Peek for hints.');
      }
    }

    if (!targetWord) {
      showToast('All words on this page are visible.');
      return;
    }

    if (maskingActive) {
      surahPeeksCountRef.current += 1;
      setRevealedWordIds((prev) => {
        const next = new Set(prev);
        next.add(targetWord!.id);
        return next;
      });
    }
    if (voiceSettings.speakFeedback) {
      VoiceService.speakArabic(targetWord.arabic);
    }
  }, [revealedWordIds, showToast, voiceSettings.speakFeedback]);

  const toggleHideAyahs = useCallback(() => {
    setHideAyahs((prev) => {
      const next = !prev;
      if (next) {
        // Re-hide any previously peeked words when activating Hide mode for a fresh test
        setRevealedWordIds(new Set());
        showToast('Ayahs hidden — recite to reveal or tap Peek for a hint.');
      } else {
        showToast('Ayahs revealed.');
      }
      return next;
    });
  }, [showToast]);

  const resetPageProgress = useCallback(() => {
    const reset = ayahsRef.current.map((a, idx) => ({
      ...a,
      isRecited: false,
      isActive: idx === 0,
      words: a.words.map((w) => ({
        ...w,
        status: 'unrecited' as const,
        detectedSpoken: undefined,
        problemReason: undefined,
        tajweedTip: undefined,
      })),
    }));
    ayahsRef.current = reset;
    setAyahs(reset);
    resetCursorState();
    showToast('Page reset. Ready to recite.');
  }, [resetCursorState, showToast]);

  const jumpToAyah = useCallback((ayahIdx: number) => {
    const cur = ayahsRef.current;
    if (ayahIdx < 0 || ayahIdx >= cur.length) return;
    activeAyahIdxRef.current = ayahIdx;
    activeWordIdxRef.current = 0;
    setActiveAyahIdx(ayahIdx);
    setActiveWordIdx(0);
    alignmentStateRef.current.lastPartialNorm = '';
    alignmentStateRef.current.partialConsumedOffset = 0;
    alignmentStateRef.current.lastMatchedWordNorm = '';
    logAliyahDiag('alignment_decision', `manual jump to Ayah ${cur[ayahIdx].numberInSurah}`, {
      sessionId: aliyahAndroidEngine.getActiveSessionId(),
      gen: generationTokenRef.current,
      ayah: ayahIdx,
      word: 0,
    });
  }, []);

  const markWordStatusManually = useCallback((ayahIdx: number, wordIdx: number, status: 'correct' | 'mistake' | 'unrecited') => {
    const cur = ayahsRef.current;
    if (!cur[ayahIdx]?.words[wordIdx]) return;
    const next = cur.slice();
    const mut = { ...cur[ayahIdx], words: cur[ayahIdx].words.slice() };
    const w = mut.words[wordIdx];
    mut.words[wordIdx] = { ...w, status };
    next[ayahIdx] = mut;
    ayahsRef.current = next;
    setAyahs(next);

    if (status === 'correct') {
      const filtered = mistakesRef.current.filter((m) => !(m.ayahIdx === ayahIdx && m.wordIndex === wordIdx));
      mistakesRef.current = filtered;
      setMistakes(filtered);
      if (ayahIdx === activeAyahIdxRef.current && wordIdx === activeWordIdxRef.current) {
        if (wordIdx + 1 < mut.words.length) {
          activeWordIdxRef.current = wordIdx + 1;
          setActiveWordIdx(wordIdx + 1);
        } else if (ayahIdx + 1 < next.length) {
          activeAyahIdxRef.current = ayahIdx + 1;
          activeWordIdxRef.current = 0;
          setActiveAyahIdx(ayahIdx + 1);
          setActiveWordIdx(0);
        }
      }
    } else if (status === 'mistake') {
      const diag = diagnoseTajweedDiscrepancy(w.arabic, '(Marked)');
      const item: MistakeLogItem = {
        id: `${w.id}_${Date.now()}`,
        wordIndex: wordIdx,
        ayahIdx,
        expectedWord: w.arabic,
        spokenWord: '(Marked)',
        problemReason: diag.reason,
        tajweedTip: diag.tip,
        ayahNumberInSurah: mut.numberInSurah,
        surahNumber: mut.surahNumber,
        surahName: mut.surahEnglishName,
        pageNumber: mushafPageNumberRef.current,
        timestamp: Date.now(),
      };
      const filtered = mistakesRef.current.filter((m) => !(m.ayahIdx === ayahIdx && m.wordIndex === wordIdx));
      filtered.push(item);
      mistakesRef.current = filtered;
      setMistakes(filtered);
    }
    setSelectedWordModal(null);
  }, []);

  const handleShareVerdict = useCallback(async () => {
    const shareMistakes = isLastPageOfSurah && surahMarksSummary ? surahMarksSummary.mistakes : mistakes.length;
    const shareAccuracy = isLastPageOfSurah && surahMarksSummary ? surahMarksSummary.accuracy : stats.accuracy;
    const shareVerdict = getPageMistakeVerdict(shareMistakes);
    const label = isLastPageOfSurah
      ? `${currentSurahName} (Full Surah)`
      : `${currentSurahName} (Page ${surahPageIdx + 1}/${totalPagesInSurah})`;
    const summary = `Aliyah Memorise • ${label}\nMarks: ${shareAccuracy}% • Mistakes: ${shareMistakes}\nVerdict: ${shareVerdict.title}`;
    const ok = await copyTextWithDownloadLink(summary, true);
    showToast(ok ? 'Copied with Download link!' : 'Could not copy right now.');
  }, [currentSurahName, isLastPageOfSurah, mistakes.length, showToast, stats.accuracy, surahMarksSummary, surahPageIdx, totalPagesInSurah]);

  const handleLogCurrentPage = useCallback(() => {
    const updated = recordAliyahRevisionSession({
      pageNumber: currentMushafPage,
      surahNumber,
      surahName: currentSurahName,
      mode: hifzMode,
      totalWords: Math.max(1, stats.totalWords),
      correctWords: stats.correctWords,
      mistakeCount: mistakes.length,
    });
    setProgressStore(updated);
    showToast(`Logged ${currentSurahName} P.${surahPageIdx + 1} (${stats.accuracy}%)`);
  }, [currentMushafPage, currentSurahName, hifzMode, mistakes.length, showToast, stats.accuracy, stats.correctWords, stats.totalWords, surahNumber, surahPageIdx]);

  const handleVoiceSettingsChange = useCallback((next: AliyahVoiceSettings) => {
    setVoiceSettings(next);
    saveAliyahVoiceSettings(next);
  }, []);

  // Touch swipe handlers for turning Mushaf pages smoothly on Android
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (touchStartXRef.current === null || touchStartYRef.current === null) return;
      const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
      const dy = (e.changedTouches[0]?.clientY ?? 0) - touchStartYRef.current;
      touchStartXRef.current = null;
      touchStartYRef.current = null;
      // Only turn page on deliberate horizontal swipe
      if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        if (dx < 0) goToPageInSurah(surahPageIdx + 1);
        else goToPageInSurah(surahPageIdx - 1);
      }
    },
    [goToPageInSurah, surahPageIdx]
  );

  // Filtered Surah list
  const filteredSurahs = useMemo(() => {
    const q = navSearch.trim().toLowerCase();
    if (!q) return SURAH_LIST;
    return SURAH_LIST.filter(
      (s) =>
        s.englishName.toLowerCase().includes(q) ||
        s.name.includes(q) ||
        String(s.number) === q
    );
  }, [navSearch]);

  const activeQari = useMemo(
    () => RECITER_PROFILES.find((r) => r.id === selectedQariId) || RECITER_PROFILES[0],
    [selectedQariId]
  );

  const statusInfo = useMemo(() => {
    if (!sessionActive) {
      return {
        label: 'Ready',
        dot: 'bg-slate-400',
        cls: palette.isLight ? 'bg-black/5 text-[#5A4B3C]' : 'bg-white/10 text-white/75',
      };
    }
    if (isPaused || engineState === 'paused') {
      return {
        label: 'Waqf (Paused)',
        dot: 'bg-amber-500',
        cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
      };
    }
    if (engineState === 'breathing') {
      return {
        label: 'Breathing • Waqf',
        dot: 'bg-teal-500 animate-pulse',
        cls: 'bg-teal-500/15 text-teal-600 dark:text-teal-300',
      };
    }
    if (engineState === 'reciting') {
      return {
        label: 'Reciting',
        dot: 'bg-emerald-500 animate-pulse',
        cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
      };
    }
    return {
      label: 'Listening',
      dot: 'bg-emerald-500 animate-ping',
      cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
    };
  }, [engineState, isPaused, palette.isLight, sessionActive]);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className={`fixed top-0 right-0 bottom-0 left-0 md:left-16 z-[45] h-[100dvh] max-h-[100dvh] flex flex-col overflow-hidden ${palette.mushafBg} ${palette.textPrimary} transition-colors duration-200`}>
      <div
        className="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden overscroll-contain pb-6"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Top Bar — flat, edge-to-edge, no card container */}
        <header className={`sticky top-0 z-20 border-b backdrop-blur-xl ${palette.mushafBg}/95 ${palette.surfaceBorder}`}>
          <div className="max-w-4xl mx-auto px-3 sm:px-6 py-2.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {onBack && (
                <button
                  type="button"
                  onClick={onBack}
                  className={`p-2 rounded-2xl border ${palette.surfaceBorder} active:scale-95 transition`}
                  aria-label="Back"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
              <div className="min-w-0">
                <div className="text-xs font-bold leading-tight truncate">Aliyah Memorise</div>
                <div className={`text-[10px] leading-tight truncate ${palette.textMuted}`}>
                  Ayah-by-ayah recitation
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowProgressPanel(true)}
                className={`p-2 rounded-2xl border ${palette.surfaceBorder} active:scale-95 transition`}
                aria-label="Progress & Charts"
              >
                <BarChart3 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowMistakesDrawer(true)}
                className={`relative p-2 rounded-2xl border ${palette.surfaceBorder} active:scale-95 transition`}
                aria-label="Mistake Log"
              >
                <AlertTriangle className={`w-4 h-4 ${mistakes.length > 0 ? 'text-rose-500' : ''}`} />
                {mistakes.length > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {mistakes.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowControlsMenu((v) => !v)}
                className={`p-2 rounded-2xl border ${palette.surfaceBorder} active:scale-95 transition`}
                aria-label="Display Settings"
              >
                <Sliders className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Unmistakable Full-Width Pick-a-Surah Button */}
          <button
            type="button"
            onClick={() => {
              setNavTab('surah');
              setShowNavDrawer(true);
            }}
            className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border ${palette.accentSoft} active:scale-[0.99] transition`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <BookOpen className="w-4 h-4 shrink-0" />
              <div className="text-left min-w-0">
                <div className="text-xs font-bold leading-tight truncate">
                  Surah {surahNumber}: {currentSurahName} • Page {surahPageIdx + 1}/{totalPagesInSurah}
                </div>
                <div className="text-[10px] opacity-85 leading-tight truncate">
                  Tap here to pick any Surah (1–114) — each starts on a new page
                </div>
              </div>
            </div>
            <ChevronDown className="w-4 h-4 shrink-0 opacity-80" />
          </button>

          {/* One-Tap Quick Surah Picker Row (scrollbar cleanly hidden) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {[
              { num: 1, label: 'Al-Fatihah' },
              { num: 2, label: 'Al-Baqarah' },
              { num: 18, label: 'Al-Kahf' },
              { num: 36, label: 'Ya-Sin' },
              { num: 67, label: 'Al-Mulk' },
              { num: 112, label: 'Al-Ikhlas' },
              { num: 113, label: 'Al-Falaq' },
              { num: 114, label: 'An-Nas' },
            ].map((item) => (
              <button
                key={item.num}
                type="button"
                onClick={() => loadSurah(item.num, { startPageIdx: 0, dir: item.num >= surahNumber ? 1 : -1 })}
                className={`px-2.5 py-1 rounded-xl border text-[10px] font-bold whitespace-nowrap shrink-0 transition ${
                  surahNumber === item.num
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : `${palette.surfaceBorder} ${palette.textMuted}`
                }`}
              >
                {item.num}. {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setNavTab('surah');
                setShowNavDrawer(true);
              }}
              className={`px-2.5 py-1 rounded-xl border text-[10px] font-bold whitespace-nowrap shrink-0 ${palette.accentSoft}`}
            >
              All 114 →
            </button>
          </div>

          {/* Collapsible Extra Settings inside Header Container */}
          <AnimatePresence>
            {showControlsMenu && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className={`overflow-hidden border-t pt-2.5 ${palette.surfaceBorder}`}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-semibold ${palette.textMuted}`}>Arabic Size</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setArabicFontSize((s) => Math.max(22, s - 2))}
                        className={`p-1 rounded-lg border ${palette.surfaceBorder}`}
                        aria-label="Decrease font size"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center font-bold tabular-nums">{arabicFontSize}</span>
                      <button
                        type="button"
                        onClick={() => setArabicFontSize((s) => Math.min(44, s + 2))}
                        className={`p-1 rounded-lg border ${palette.surfaceBorder}`}
                        aria-label="Increase font size"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowTranslation((v) => !v)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold ${
                        showTranslation ? palette.accentSoft : `${palette.surfaceBorder} ${palette.textMuted}`
                      }`}
                    >
                      <Languages className="w-3.5 h-3.5" />
                      Translation
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowControlsMenu(false);
                        setShowVoiceSettings(true);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border ${palette.surfaceBorder} text-[11px] font-semibold`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Voice
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          </div>
        </header>

        {/* Live Voice Detection Status Strip — flat, borderless */}
        <section className={`border-b ${palette.surfaceBorder}`}>
          <div className="max-w-4xl mx-auto px-3 sm:px-6 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold ${statusInfo.cls}`}>
                <span className={`w-2 h-2 rounded-full ${statusInfo.dot}`} />
                {statusInfo.label}
              </span>
              <span className={`text-[10px] font-semibold ${palette.textMuted}`}>
                Ayah {Math.min(ayahs.length || 1, activeAyahIdx + 1)}/{ayahs.length || 1}
              </span>
              <span className={`hidden sm:inline-flex items-center gap-1 text-[10px] font-medium ${palette.textMuted}`}>
                <Smartphone className="w-3 h-3" />
                {engineBackend === 'android-native'
                  ? 'Android Continuous Engine'
                  : engineBackend === 'web-continuous'
                  ? 'Web Continuous'
                  : 'Mic Unavailable'}
              </span>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              {sessionActive && (
                <div className="flex items-end gap-[3px] h-5" aria-label="Microphone level">
                  {[0.25, 0.45, 0.65, 0.85, 1.0].map((threshold, idx) => {
                    const active = !isPaused && rmsLevel >= threshold * 70;
                    return (
                      <span
                        key={idx}
                        className={`w-[3px] rounded-full transition-all duration-75 ${
                          active ? 'bg-emerald-500' : palette.isLight ? 'bg-black/15' : 'bg-white/15'
                        }`}
                        style={{ height: `${Math.max(4, Math.min(20, (idx + 1) * 3.5 + (active ? 3 : 0)))}px` }}
                      />
                    );
                  })}
                </div>
              )}
              <AccuracyRing percentage={stats.accuracy} size={38} isLight={palette.isLight} />
            </div>
          </div>

          <div className="flex items-center gap-3 text-[11px]">
            <div className={`flex-1 h-2 rounded-full overflow-hidden ${palette.isLight ? 'bg-black/10' : 'bg-white/10'}`}>
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                style={{ width: `${stats.progressPct}%` }}
              />
            </div>
            <span className={`font-semibold tabular-nums shrink-0 ${palette.textMuted}`}>
              {stats.correctWords}/{stats.totalWords} words • {mistakes.length} mistake{mistakes.length === 1 ? '' : 's'}
            </span>
          </div>

          {sessionActive && (liveTranscript || engineState === 'breathing') && (
            <div className={`px-3 py-2 rounded-2xl border ${palette.surfaceBorder} flex items-center justify-between gap-2 text-xs`}>
              <div className="min-w-0 flex-1">
                <span className={`text-[10px] font-bold uppercase tracking-wider block ${palette.textMuted}`}>
                  {isPaused
                    ? 'Paused for Waqf — tap Resume when ready'
                    : engineState === 'breathing'
                    ? 'Waqf pause — mic stays silently open'
                    : `Listening to Ayah ${ayahs[activeAyahIdx]?.numberInSurah ?? activeAyahIdx + 1}`}
                </span>
                {liveTranscript && (
                  <p dir="rtl" className="font-arabic text-base truncate leading-relaxed">
                    {liveTranscript}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={handleShareVerdict}
                className={`p-2 rounded-xl border ${palette.surfaceBorder} shrink-0`}
                aria-label="Share progress"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          </div>
        </section>

        {/* Page Colors (Paper / Emerald / Night) + Hifz Mode & Layout Strip — flat, borderless */}
        <section className={`border-b ${palette.surfaceBorder}`}>
          <div className="max-w-4xl mx-auto px-3 sm:px-6 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5">
              <span className={`text-[10px] font-bold uppercase tracking-wider mr-0.5 ${palette.textMuted}`}>
                Page Color
              </span>
              {([
                { id: 'parchment', label: 'Paper', swatch: 'bg-[#FCF7EC] border-[#C6A25E]' },
                { id: 'emerald', label: 'Emerald', swatch: 'bg-[#062C22] border-[#C8A84B]' },
                { id: 'night', label: 'Night', swatch: 'bg-[#0E131B] border-[#34D399]' },
              ] as Array<{ id: MushafTheme; label: string; swatch: string }>).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTheme(opt.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-bold transition ${
                    theme === opt.id
                      ? palette.accentSoft
                      : `${palette.surfaceBorder} ${palette.textMuted}`
                  }`}
                >
                  <span className={`w-3 h-3 rounded-full border ${opt.swatch}`} />
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setLayoutMode('mushaf')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-semibold border ${
                  layoutMode === 'mushaf' ? palette.accentSoft : `border-transparent ${palette.textMuted}`
                }`}
                title="Traditional Mushaf Page"
              >
                <BookMarked className="w-3.5 h-3.5" />
                <span>Page</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('verses')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-semibold border ${
                  layoutMode === 'verses' ? palette.accentSoft : `border-transparent ${palette.textMuted}`
                }`}
                title="Verse-by-Verse Study"
              >
                <AlignRight className="w-3.5 h-3.5" />
                <span>Verses</span>
              </button>
            </div>
          </div>

          <div className={`pt-2 border-t flex items-center justify-between gap-2 ${palette.surfaceBorder}`}>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setHifzMode('case2_correction')}
                className={`px-3 py-1 rounded-xl text-[11px] font-semibold transition border ${
                  hifzMode === 'case2_correction' ? palette.accentSoft : `border-transparent ${palette.textMuted}`
                }`}
              >
                Live Correction
              </button>
              <button
                type="button"
                onClick={() => setHifzMode('first_letters')}
                className={`px-3 py-1 rounded-xl text-[11px] font-semibold transition border ${
                  hifzMode === 'first_letters' ? palette.accentSoft : `border-transparent ${palette.textMuted}`
                }`}
              >
                First Letters
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              <button
                type="button"
                onClick={toggleHideAyahs}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-bold transition active:scale-95 ${
                  hideAyahs
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : `${palette.surfaceBorder} ${palette.textMuted}`
                }`}
                title="Hide ayahs to test your memorisation and reveal once recited"
              >
                {hideAyahs ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {hideAyahs ? 'Show' : 'Hide'}
              </button>
              <button
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border text-[11px] font-semibold ${
                  showTranslation ? palette.accentSoft : `${palette.surfaceBorder} ${palette.textMuted}`
                }`}
              >
                <Languages className="w-3.5 h-3.5" />
                Meaning
              </button>
            </div>
          </div>
          </div>
        </section>

        {engineError && (
          <div className="max-w-4xl mx-auto px-3 sm:px-6 py-2.5 border-b border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-200 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1">{engineError}</span>
            <button type="button" onClick={() => setEngineError(null)} aria-label="Dismiss error">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {isOfflineFallback && (
          <div className="max-w-4xl mx-auto px-3 sm:px-6 py-2 border-b border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[11px] flex items-center gap-2">
            <Wind className="w-3.5 h-3.5 shrink-0" />
            Loaded offline copy for {currentSurahName}. Reconnect anytime for all 114 Surahs & Qari audio.
          </div>
        )}

        {/* Open, Borderless Full-Page Mushaf Sheet (no cards or nested containers) */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${surahNumber}_${surahPageIdx}_${layoutMode}`}
            initial={{ opacity: 0, x: pageTurnDir * 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: pageTurnDir * -24 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="w-full"
          >
            <div className="max-w-4xl mx-auto px-4 sm:px-8 py-5 sm:py-7 min-h-[430px] flex flex-col">
              {/* Top Mushaf Running Header */}
              <div className={`flex items-center justify-between text-[11px] font-semibold pb-2.5 mb-4 border-b ${palette.mushafInnerBorder} ${palette.textMuted}`}>
                <span>Juz {toArabicDigits(currentJuz)} • {currentJuz}</span>
                <button
                  type="button"
                  onClick={() => {
                    setNavTab('surah');
                    setShowNavDrawer(true);
                  }}
                  className={`font-arabic text-base font-bold ${palette.accent} leading-none hover:opacity-80`}
                  dir="rtl"
                >
                  سُورَةُ {currentSurahArabic.replace(/^سُورَةُ\s*/, '')}
                </button>
                <span>
                  {surahPageIdx + 1}/{totalPagesInSurah}
                </span>
              </div>

              {loadingPage ? (
                <div className="flex-1 flex flex-col items-center justify-center gap-3 py-20">
                  <RefreshCw className={`w-6 h-6 animate-spin ${palette.accent}`} />
                  <p className={`text-xs font-medium ${palette.textMuted}`}>
                    Opening {currentSurahMeta.englishName}…
                  </p>
                </div>
              ) : pageError ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-16">
                  <AlertTriangle className="w-8 h-8 text-amber-500" />
                  <p className="text-sm font-semibold">{pageError}</p>
                  <button
                    type="button"
                    onClick={() => loadSurah(surahNumber, { startPageIdx: surahPageIdx })}
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    Retry Loading
                  </button>
                </div>
              ) : (
                <div className="flex-1 flex flex-col">
                  {/* Open Surah Title Header (no boxed card) */}
                  {isFirstPageOfSurah && (
                    <div className={`mb-4 pb-3 border-b text-center ${palette.mushafInnerBorder}`}>
                      <div className="flex items-center justify-center gap-3">
                        <span className={`text-sm ${palette.ornamentColor}`}>✦</span>
                        <p className={`font-arabic text-2xl sm:text-3xl font-bold leading-snug ${palette.accent}`} dir="rtl">
                          سُورَةُ {currentSurahArabic.replace(/^سُورَةُ\s*/, '')}
                        </p>
                        <span className={`text-sm ${palette.ornamentColor}`}>✦</span>
                      </div>
                      <p className={`text-[11px] font-semibold mt-0.5 ${palette.textMuted}`}>
                        {currentSurahName} • {currentSurahMeta.englishNameTranslation} • {currentSurahMeta.numberOfAyahs} Ayahs
                      </p>
                    </div>
                  )}

                  {/* Bismillah on Page 1 of every Surah except Al-Fatihah (1) and At-Tawbah (9) */}
                  {isFirstPageOfSurah && surahNumber !== 1 && surahNumber !== 9 && (
                    <p
                      dir="rtl"
                      className={`text-center font-arabic text-2xl sm:text-3xl mb-4 leading-relaxed ${palette.textPrimary}`}
                    >
                      بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                    </p>
                  )}

                  {/* LAYOUT 1: Authentic Flowing Mushaf Page */}
                  {layoutMode === 'mushaf' ? (
                    <div
                      dir="rtl"
                      className="flex-1 font-arabic text-justify leading-[2.45] sm:leading-[2.6]"
                      style={{
                        fontSize: `${arabicFontSize}px`,
                        textAlignLast: 'center',
                      }}
                    >
                      {ayahs.map((ayah, aIdx) => {
                        const isActiveAyah = aIdx === activeAyahIdx;
                        const isPlayingThis = playingAyahIdx === aIdx && isPlayingQari;

                        return (
                          <span
                            key={`${ayah.surahNumber}_${ayah.numberInSurah}_${ayah.number}`}
                            className={`transition-colors ${isPlayingThis ? 'bg-amber-500/12 rounded-md' : ''}`}
                          >
                            {ayah.words.map((word, wIdx) => {
                              const isCurrentCursor = isActiveAyah && wIdx === activeWordIdx && sessionActive;
                              const isRevealed = revealedWordIds.has(word.id);
                              const isFullHidden =
                                hideAyahs && word.status === 'unrecited' && !isRevealed;
                              const isFirstLetterHidden =
                                !hideAyahs &&
                                hifzMode === 'first_letters' &&
                                word.status === 'unrecited' &&
                                !isRevealed;
                              const isHidden = isFullHidden || isFirstLetterHidden;

                              let wordCls = `${palette.textPrimary} hover:opacity-75`;
                              if (word.status === 'correct') wordCls = palette.wordCorrect;
                              else if (word.status === 'mistake') wordCls = palette.wordMistake;
                              else if (word.status === 'uncertain') wordCls = palette.wordUncertain;
                              else if (isCurrentCursor) wordCls = palette.wordActive;

                              const maskWidthPx = Math.min(76, Math.max(28, word.arabic.length * 6.5));

                              return (
                                <React.Fragment key={word.id}>
                                  <span
                                    ref={isCurrentCursor ? activeWordElRef : null}
                                    onClick={() => setSelectedWordModal({ ayahIdx: aIdx, wordIdx: wIdx, word })}
                                    className={`inline cursor-pointer select-none transition-all duration-200 ${wordCls}`}
                                  >
                                    {isFullHidden ? (
                                      <span
                                        style={{ width: `${maskWidthPx}px` }}
                                        className={`inline-flex items-center justify-center align-middle h-[0.95em] rounded-lg mx-0.5 text-[0.5em] tracking-widest opacity-80 ${palette.wordHiddenBg}`}
                                        aria-label="Hidden word — recite to reveal"
                                      >
                                        •••
                                      </span>
                                    ) : isFirstLetterHidden ? (
                                      <span
                                        className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[0.75em] mx-0.5 ${palette.wordHiddenBg}`}
                                      >
                                        {word.firstLetter}…
                                      </span>
                                    ) : (
                                      word.arabic
                                    )}
                                  </span>{' '}
                                </React.Fragment>
                              );
                            })}

                            {/* Inline Mushaf Ayah Rosette Marker — tap to play ayah */}
                            <button
                              type="button"
                              onClick={() =>
                                isPlayingThis ? stopQariAudio(true) : playAyahAtIndex(aIdx, false)
                              }
                              className={`inline-flex items-center justify-center min-w-[1.55em] h-[1.55em] px-1 rounded-full border text-[0.55em] font-bold align-middle mx-1 leading-none transition ${
                                isPlayingThis
                                  ? 'bg-amber-500 text-white border-amber-500'
                                  : palette.ayahMarker
                              }`}
                              title={`Play Ayah ${ayah.numberInSurah}`}
                            >
                              {toArabicDigits(ayah.numberInSurah)}
                            </button>{' '}
                          </span>
                        );
                      })}
                    </div>
                  ) : (
                    /* LAYOUT 2: Open Verse-by-Verse Study View (flat hairline dividers, no boxes) */
                    <div className="flex-1">
                      {ayahs.map((ayah, aIdx) => {
                        const isActiveAyah = aIdx === activeAyahIdx;
                        const isPlayingThis = playingAyahIdx === aIdx && isPlayingQari;

                        return (
                          <div
                            key={`${ayah.surahNumber}_${ayah.numberInSurah}_${ayah.number}`}
                            className={`py-4 border-b last:border-b-0 transition-colors ${
                              isPlayingThis ? 'border-amber-500/50' : palette.mushafInnerBorder
                            }`}
                          >
                            <div
                              dir="rtl"
                              className="font-arabic leading-[2.25] text-right flex flex-wrap gap-x-2 gap-y-1.5 items-baseline"
                              style={{ fontSize: `${arabicFontSize}px` }}
                            >
                              {ayah.words.map((word, wIdx) => {
                                const isCurrentCursor = isActiveAyah && wIdx === activeWordIdx && sessionActive;
                                const isRevealed = revealedWordIds.has(word.id);
                                const isFullHidden =
                                  hideAyahs && word.status === 'unrecited' && !isRevealed;
                                const isFirstLetterHidden =
                                  !hideAyahs &&
                                  hifzMode === 'first_letters' &&
                                  word.status === 'unrecited' &&
                                  !isRevealed;
                                const isHidden = isFullHidden || isFirstLetterHidden;

                                let wordCls = `${palette.textPrimary} hover:opacity-80`;
                                if (word.status === 'correct') wordCls = palette.wordCorrect;
                                else if (word.status === 'mistake') wordCls = palette.wordMistake;
                                else if (word.status === 'uncertain') wordCls = palette.wordUncertain;
                                else if (isCurrentCursor) wordCls = palette.wordActive;

                                const maskWidthPx = Math.min(84, Math.max(30, word.arabic.length * 7));

                                return (
                                  <span
                                    key={word.id}
                                    ref={isCurrentCursor ? activeWordElRef : null}
                                    onClick={() => setSelectedWordModal({ ayahIdx: aIdx, wordIdx: wIdx, word })}
                                    className={`inline-block cursor-pointer select-none transition-all duration-200 ${wordCls}`}
                                  >
                                    {isFullHidden ? (
                                      <span
                                        style={{ width: `${maskWidthPx}px` }}
                                        className={`inline-flex items-center justify-center align-middle h-[0.95em] rounded-lg text-[0.52em] tracking-widest opacity-80 ${palette.wordHiddenBg}`}
                                        aria-label="Hidden word — recite to reveal"
                                      >
                                        •••
                                      </span>
                                    ) : isFirstLetterHidden ? (
                                      <span className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[0.78em] ${palette.wordHiddenBg}`}>
                                        {word.firstLetter}…
                                      </span>
                                    ) : (
                                      word.arabic
                                    )}
                                  </span>
                                );
                              })}

                              <button
                                type="button"
                                onClick={() =>
                                  isPlayingThis ? stopQariAudio(true) : playAyahAtIndex(aIdx, false)
                                }
                                className={`inline-flex items-center justify-center w-8 h-8 rounded-full border text-sm font-bold shrink-0 mx-1 transition ${
                                  isPlayingThis ? 'bg-amber-500 text-white border-amber-500' : palette.ayahMarker
                                }`}
                                title={`Play Ayah ${ayah.numberInSurah}`}
                              >
                                {toArabicDigits(ayah.numberInSurah)}
                              </button>
                            </div>

                            {showTranslation && ayah.translation && (
                              <p className={`mt-2 text-xs leading-relaxed ${palette.textMuted}`}>
                                <span className="font-bold mr-1">{ayah.numberInSurah}.</span>
                                {ayah.translation}
                              </p>
                            )}

                            {isActiveAyah && (
                              <div className="mt-2 pt-2 border-t border-dashed border-current/10 flex items-center justify-between text-[11px]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    isPlayingThis ? stopQariAudio(true) : playAyahAtIndex(aIdx, false)
                                  }
                                  className={`inline-flex items-center gap-1 font-semibold ${palette.accent}`}
                                >
                                  {isPlayingThis ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                                  {isPlayingThis ? 'Stop Qari' : `Listen Ayah ${ayah.numberInSurah}`}
                                </button>
                                {aIdx < ayahs.length - 1 && (
                                  <button
                                    type="button"
                                    onClick={() => jumpToAyah(aIdx + 1)}
                                    className={`inline-flex items-center gap-1 font-semibold ${palette.textMuted}`}
                                  >
                                    Next Ayah <SkipForward className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Centered Mushaf Page Number Footer + Turn Controls */}
                  <div className={`mt-6 pt-3 border-t flex items-center justify-between gap-2 text-xs ${palette.mushafInnerBorder}`}>
                    <button
                      type="button"
                      disabled={isFirstPageOfSurah && surahNumber <= 1}
                      onClick={() => goToPageInSurah(surahPageIdx - 1)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border ${palette.surfaceBorder} font-semibold disabled:opacity-30 active:scale-95 transition`}
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span className="text-[11px]">
                        {isFirstPageOfSurah && surahNumber > 1 ? 'Prev Surah' : 'Prev Page'}
                      </span>
                    </button>

                    <div className="text-center">
                      <div className={`inline-flex items-center justify-center px-3 py-0.5 rounded-full border text-[11px] font-bold tabular-nums ${palette.ayahMarker}`}>
                        {toArabicDigits(currentMushafPage)} • Mushaf {currentMushafPage}
                      </div>
                      <div className={`text-[10px] mt-0.5 ${palette.textMuted}`}>
                        {currentSurahName} • Page {surahPageIdx + 1}/{totalPagesInSurah}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isLastPageOfSurah && surahNumber >= 114}
                      onClick={() => goToPageInSurah(surahPageIdx + 1)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border ${palette.surfaceBorder} font-semibold disabled:opacity-30 active:scale-95 transition`}
                    >
                      <span className="text-[11px]">
                        {isLastPageOfSurah && surahNumber < 114 ? 'Next Surah' : 'Next Page'}
                      </span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Companion Translation Section — flat, borderless */}
        {layoutMode === 'mushaf' && showTranslation && ayahs.length > 0 && (
          <section className={`border-t ${palette.surfaceBorder}`}>
            <div className="max-w-4xl mx-auto px-4 sm:px-8 py-4 space-y-2.5">
            <div className={`text-[11px] font-bold uppercase tracking-wider flex items-center gap-1.5 ${palette.textMuted}`}>
              <Languages className="w-3.5 h-3.5" /> English Translation — {currentSurahName}
            </div>
            {ayahs.map((a) => (
              <p key={a.number} className="text-xs leading-relaxed">
                <span className={`font-bold mr-1.5 ${palette.accent}`}>[{a.numberInSurah}]</span>
                {a.translation}
              </p>
            ))}
            </div>
          </section>
        )}

        {/* Qari Audio Companion Bar — flat, borderless */}
        <section className={`border-t ${palette.surfaceBorder}`}>
          <div className="max-w-4xl mx-auto px-3 sm:px-6 py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowQariMenu(true)}
            className="flex items-center gap-2.5 min-w-0 text-left"
          >
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${palette.accentSoft}`}>
              <Volume2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold truncate flex items-center gap-1">
                <span>{activeQari.name}</span>
                {activeQari.premium && <Crown className="w-3 h-3 text-amber-500 shrink-0" />}
              </div>
              <div className={`text-[10px] truncate ${palette.textMuted}`}>
                {activeQari.style} • Tap to change Qari
              </div>
            </div>
          </button>

          <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                setReciterSpeed((curr) => {
                  const i = (RECITER_SPEED_OPTIONS as readonly number[]).indexOf(curr);
                  return RECITER_SPEED_OPTIONS[(i + 1) % RECITER_SPEED_OPTIONS.length];
                })
              }
              className={`px-2.5 py-2 rounded-2xl border text-[11px] font-bold tabular-nums transition ${
                reciterSpeed !== 1 ? palette.accentSoft : `${palette.surfaceBorder} ${palette.textMuted}`
              }`}
              aria-label={`Reciter speed ${reciterSpeed}x`}
              title="Tap to change reciter speed"
            >
              {reciterSpeed}x
            </button>
            <button
              type="button"
              onClick={() =>
                setAyahLoopCount((curr) => {
                  const i = (AYAH_LOOP_OPTIONS as readonly number[]).indexOf(curr);
                  return AYAH_LOOP_OPTIONS[(i + 1) % AYAH_LOOP_OPTIONS.length];
                })
              }
              className={`px-2.5 py-2 rounded-2xl border text-[11px] font-bold tabular-nums inline-flex items-center gap-1 transition ${
                ayahLoopCount !== 1 ? palette.accentSoft : `${palette.surfaceBorder} ${palette.textMuted}`
              }`}
              aria-label={`Ayah loop ${ayahLoopCount === 0 ? 'infinite' : `${ayahLoopCount} times`}`}
              title="Tap to change ayah loop count"
            >
              <Repeat className="w-3.5 h-3.5" />
              <span>
                {isPlayingQari && currentLoopDisplay
                  ? currentLoopDisplay.total === 0
                    ? `${currentLoopDisplay.done}/∞`
                    : `${currentLoopDisplay.done}/${currentLoopDisplay.total}`
                  : ayahLoopCount === 0
                  ? '∞'
                  : `${ayahLoopCount}x`}
              </span>
            </button>
            <button
              type="button"
              onClick={() =>
                isPlayingQari ? stopQariAudio(true) : playAyahAtIndex(activeAyahIdx, true)
              }
              className={`px-3.5 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-1.5 ${
                isPlayingQari ? 'bg-amber-500 text-white' : 'bg-emerald-600 text-white'
              }`}
            >
              {isPlayingQari ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlayingQari ? 'Stop' : 'Play Page'}
            </button>
          </div>
          </div>
        </section>
      </div>

      {/* Bottom Action Bar — true flex footer glued to visible viewport bottom on ALL screen sizes */}
      <footer
        className={`shrink-0 w-full z-30 border-t backdrop-blur-xl pt-2 pb-[max(0.875rem,env(safe-area-inset-bottom,0px))] ${palette.dockBg}`}
      >
        <div className="w-full max-w-xl mx-auto px-1.5 min-[360px]:px-2 sm:px-4 grid grid-cols-[auto_auto_minmax(0,1fr)_auto_auto] items-center gap-1 min-[360px]:gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleHideAyahs}
            className={`flex flex-col items-center justify-center gap-0.5 px-1.5 min-[360px]:px-2 sm:px-3 py-2 rounded-2xl border active:scale-95 transition min-w-[40px] sm:min-w-[54px] shrink-0 cursor-pointer ${
              hideAyahs ? 'bg-emerald-600 text-white border-emerald-600' : palette.surfaceBorder
            }`}
            title={hideAyahs ? 'Show all ayahs' : 'Hide ayahs to test your reading'}
          >
            {hideAyahs ? <Eye className="w-4 h-4 shrink-0" /> : <EyeOff className="w-4 h-4 shrink-0" />}
            <span className="text-[9px] sm:text-[10px] font-semibold leading-tight whitespace-nowrap">
              {hideAyahs ? 'Show' : 'Hide'}
            </span>
          </button>

          <button
            type="button"
            onClick={revealNextWord}
            className={`flex flex-col items-center justify-center gap-0.5 px-1.5 min-[360px]:px-2 sm:px-3 py-2 rounded-2xl border ${palette.surfaceBorder} active:scale-95 transition min-w-[40px] sm:min-w-[54px] shrink-0 cursor-pointer`}
            title="Peek the next hidden word"
          >
            <Eye className="w-4 h-4 shrink-0 text-amber-500" />
            <span className="text-[9px] sm:text-[10px] font-semibold leading-tight whitespace-nowrap">Peek</span>
          </button>

          <button
            type="button"
            onClick={sessionActive ? stopRecitation : startRecitation}
            className={`w-full min-w-0 max-w-[200px] justify-self-center py-2.5 sm:py-3 px-2 sm:px-4 rounded-2xl font-bold text-xs sm:text-sm text-white shadow-lg flex items-center justify-center gap-1.5 active:scale-[0.97] transition cursor-pointer ${
              sessionActive ? 'bg-rose-600 shadow-rose-600/25' : 'bg-emerald-600 shadow-emerald-600/25'
            }`}
          >
            {sessionActive ? <MicOff className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" /> : <Mic className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />}
            <span className="truncate whitespace-nowrap">
              {sessionActive ? 'Stop' : (
                <>
                  <span className="min-[390px]:hidden">Recite</span>
                  <span className="hidden min-[390px]:inline">Start Reciting</span>
                </>
              )}
            </span>
          </button>

          {sessionActive ? (
            <button
              type="button"
              onClick={toggleWaqfPause}
              className={`flex flex-col items-center justify-center gap-0.5 px-1.5 min-[360px]:px-2 sm:px-3 py-2 rounded-2xl border active:scale-95 transition min-w-[40px] sm:min-w-[54px] shrink-0 cursor-pointer ${
                isPaused ? 'bg-amber-500 text-white border-amber-500' : `${palette.surfaceBorder} ${palette.accent}`
              }`}
            >
              {isPaused ? <Play className="w-4 h-4 shrink-0" /> : <Pause className="w-4 h-4 shrink-0" />}
              <span className="text-[9px] sm:text-[10px] font-bold leading-tight whitespace-nowrap">{isPaused ? 'Resume' : 'Waqf'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                isPlayingQari ? stopQariAudio(true) : playAyahAtIndex(activeAyahIdx, false)
              }
              className={`flex flex-col items-center justify-center gap-0.5 px-1.5 min-[360px]:px-2 sm:px-3 py-2 rounded-2xl border ${palette.surfaceBorder} active:scale-95 transition min-w-[40px] sm:min-w-[54px] shrink-0 cursor-pointer`}
            >
              {isPlayingQari ? <VolumeX className="w-4 h-4 shrink-0 text-amber-500" /> : <Volume2 className="w-4 h-4 shrink-0" />}
              <span className="text-[9px] sm:text-[10px] font-semibold leading-tight whitespace-nowrap">{isPlayingQari ? 'Mute' : 'Qari'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={resetPageProgress}
            className={`flex flex-col items-center justify-center gap-0.5 px-1.5 min-[360px]:px-2 sm:px-3 py-2 rounded-2xl border ${palette.surfaceBorder} active:scale-95 transition min-w-[40px] sm:min-w-[54px] shrink-0 cursor-pointer`}
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span className="text-[9px] sm:text-[10px] font-semibold leading-tight whitespace-nowrap">Reset</span>
          </button>
        </div>
      </footer>

      {/* Word Details Modal */}
      <AnimatePresence>
        {selectedWordModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
            onClick={() => setSelectedWordModal(null)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-sm rounded-3xl border p-5 space-y-4 ${palette.surfaceBg} ${palette.surfaceBorder}`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold uppercase tracking-wider ${palette.textMuted}`}>
                  Word Details
                </span>
                <button type="button" onClick={() => setSelectedWordModal(null)} aria-label="Close">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {(hideAyahs || hifzMode === 'first_letters') &&
              selectedWordModal.word.status === 'unrecited' &&
              !revealedWordIds.has(selectedWordModal.word.id) ? (
                <div className="py-4 text-center space-y-3">
                  <p className={`text-xs ${palette.textMuted}`}>
                    This word is hidden to test your memorisation.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      surahPeeksCountRef.current += 1;
                      setRevealedWordIds((prev) => new Set(prev).add(selectedWordModal.word.id));
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 text-white text-xs font-bold active:scale-95 transition"
                  >
                    <Eye className="w-4 h-4" /> Peek Word
                  </button>
                </div>
              ) : (
                <p dir="rtl" className="font-arabic text-4xl text-center py-2 leading-relaxed">
                  {selectedWordModal.word.arabic}
                </p>
              )}
              {selectedWordModal.word.tajweedTip && (
                <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-xs space-y-1">
                  <div className="font-bold text-rose-500">{selectedWordModal.word.problemReason}</div>
                  <div>{selectedWordModal.word.tajweedTip}</div>
                  {selectedWordModal.word.detectedSpoken && (
                    <div className="opacity-80">Heard: {selectedWordModal.word.detectedSpoken}</div>
                  )}
                </div>
              )}
              {selectedWordModal.word.status === 'uncertain' && !selectedWordModal.word.tajweedTip && (
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-xs space-y-1">
                  <div className="font-bold text-amber-600 dark:text-amber-300">Pending Confirmation</div>
                  <div>Recognition confidence was uncertain. Re-read clearly or tap Mark Correct.</div>
                  {selectedWordModal.word.detectedSpoken && (
                    <div className="opacity-80">Heard: {selectedWordModal.word.detectedSpoken}</div>
                  )}
                </div>
              )}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    VoiceService.speakArabic(selectedWordModal.word.arabic);
                    setRevealedWordIds((prev) => new Set(prev).add(selectedWordModal.word.id));
                  }}
                  className={`py-2.5 rounded-xl border ${palette.surfaceBorder} text-xs font-bold flex items-center justify-center gap-1.5`}
                >
                  <Volume2 className="w-4 h-4" /> Pronounce
                </button>
                <button
                  type="button"
                  onClick={() =>
                    markWordStatusManually(selectedWordModal.ayahIdx, selectedWordModal.wordIdx, 'correct')
                  }
                  className="py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> Mark Correct
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    markWordStatusManually(selectedWordModal.ayahIdx, selectedWordModal.wordIdx, 'mistake')
                  }
                  className="py-2 rounded-xl border border-rose-500/40 text-rose-500 text-xs font-semibold"
                >
                  Flag Mistake
                </button>
                <button
                  type="button"
                  onClick={() => {
                    activeAyahIdxRef.current = selectedWordModal.ayahIdx;
                    activeWordIdxRef.current = selectedWordModal.wordIdx;
                    setActiveAyahIdx(selectedWordModal.ayahIdx);
                    setActiveWordIdx(selectedWordModal.wordIdx);
                    alignmentStateRef.current.partialConsumedOffset = 0;
                    alignmentStateRef.current.lastPartialNorm = '';
                    setSelectedWordModal(null);
                  }}
                  className={`py-2 rounded-xl border ${palette.surfaceBorder} text-xs font-semibold`}
                >
                  Start From Here
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Surah / Juz / Passages Navigator Drawer */}
      <AnimatePresence>
        {showNavDrawer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
            onClick={() => setShowNavDrawer(false)}
          >
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-lg max-h-[84vh] flex flex-col rounded-3xl border overflow-hidden ${palette.surfaceBg} ${palette.surfaceBorder}`}
            >
              <div className={`p-4 border-b ${palette.surfaceBorder} flex items-center justify-between gap-2`}>
                <div>
                  <h2 className="font-bold text-sm flex items-center gap-2">
                    <BookOpen className={`w-4 h-4 ${palette.accent}`} /> Pick a Surah
                  </h2>
                  <p className={`text-[10px] ${palette.textMuted}`}>
                    Every Surah opens cleanly on its own new page
                  </p>
                </div>
                <button type="button" onClick={() => setShowNavDrawer(false)} aria-label="Close navigator">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-3 space-y-2.5 border-b border-current/10">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const n = parseInt(jumpInput, 10);
                    if (n >= 1 && n <= 604) {
                      const owningSurah = getPrimarySurahForMushafPage(n);
                      loadSurah(owningSurah, { targetMushafPage: n });
                      setShowNavDrawer(false);
                      setJumpInput('');
                    }
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="number"
                    min={1}
                    max={604}
                    value={jumpInput}
                    onChange={(e) => setJumpInput(e.target.value)}
                    placeholder="Mushaf page 1 – 604"
                    className={`flex-1 px-3 py-2 rounded-xl border bg-transparent text-xs outline-none ${palette.surfaceBorder}`}
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold"
                  >
                    Go
                  </button>
                </form>

                <div className="flex gap-1">
                  {(['surah', 'juz', 'passages'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setNavTab(tab)}
                      className={`flex-1 py-1.5 rounded-xl text-xs font-semibold capitalize border ${
                        navTab === tab ? palette.accentSoft : `border-transparent ${palette.textMuted}`
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {navTab === 'surah' && (
                  <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${palette.surfaceBorder}`}>
                    <Search className={`w-3.5 h-3.5 ${palette.textMuted}`} />
                    <input
                      type="text"
                      value={navSearch}
                      onChange={(e) => setNavSearch(e.target.value)}
                      placeholder="Search surah name or number…"
                      className="flex-1 bg-transparent text-xs outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
                {navTab === 'surah' &&
                  filteredSurahs.map((s) => {
                    const isSelected = s.number === surahNumber;
                    return (
                      <button
                        key={s.number}
                        type="button"
                        onClick={() => {
                          loadSurah(s.number, { startPageIdx: 0, dir: s.number >= surahNumber ? 1 : -1 });
                          setShowNavDrawer(false);
                        }}
                        className={`w-full px-3 py-2.5 rounded-xl border flex items-center justify-between text-left active:scale-[0.99] transition ${
                          isSelected ? palette.accentSoft : palette.surfaceBorder
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${palette.accentSoft}`}>
                            {s.number}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{s.englishName}</div>
                            <div className={`text-[10px] truncate ${palette.textMuted}`}>
                              {s.englishNameTranslation} • {s.numberOfAyahs} ayahs • Own page
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0 ml-2">
                          <div dir="rtl" className="font-arabic text-base leading-none">
                            {s.name}
                          </div>
                          <div className={`text-[10px] mt-0.5 ${palette.textMuted}`}>
                            P.{SURAH_START_PAGES[s.number - 1] || 1}
                          </div>
                        </div>
                      </button>
                    );
                  })}

                {navTab === 'juz' &&
                  JUZ_LIST.map((j, idx) => {
                    const startPg = j.startPage || JUZ_START_PAGES[idx] || 1;
                    const startSurah = j.startSurah || getPrimarySurahForMushafPage(startPg);
                    return (
                      <button
                        key={j.index}
                        type="button"
                        onClick={() => {
                          loadSurah(startSurah, { targetMushafPage: startPg });
                          setShowNavDrawer(false);
                        }}
                        className={`w-full px-3 py-2.5 rounded-xl border ${palette.surfaceBorder} flex items-center justify-between text-left`}
                      >
                        <div>
                          <div className="text-xs font-bold">
                            Juz {j.index} • {j.nameTransliteration}
                          </div>
                          <div className={`text-[10px] ${palette.textMuted}`}>{j.nameTranslation}</div>
                        </div>
                        <div className="text-right">
                          <div dir="rtl" className="font-arabic text-base">{j.nameArabic}</div>
                          <div className={`text-[10px] ${palette.textMuted}`}>P.{startPg}</div>
                        </div>
                      </button>
                    );
                  })}

                {navTab === 'passages' &&
                  FAMOUS_PASSAGES.map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        loadSurah(p.surah, {
                          targetMushafPage: p.name === 'Ayat Al-Kursi' ? p.page : undefined,
                          startPageIdx: p.name === 'Ayat Al-Kursi' ? undefined : 0,
                        });
                        setShowNavDrawer(false);
                      }}
                      className={`w-full px-3 py-3 rounded-xl border ${palette.surfaceBorder} flex items-center justify-between text-left`}
                    >
                      <div>
                        <div className="text-xs font-bold">{p.name}</div>
                        <div className={`text-[10px] ${palette.textMuted}`}>{p.desc}</div>
                      </div>
                      <span className={`px-2 py-1 rounded-lg text-[10px] font-bold ${palette.accentSoft}`}>
                        Surah {p.surah}
                      </span>
                    </button>
                  ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Qari Picker Modal */}
      <AnimatePresence>
        {showQariMenu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
            onClick={() => setShowQariMenu(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md rounded-3xl border p-4 space-y-2.5 ${palette.surfaceBg} ${palette.surfaceBorder}`}
            >
              <div className="flex items-center justify-between pb-1">
                <h2 className="text-sm font-bold">Choose Reciter (Qari)</h2>
                <button type="button" onClick={() => setShowQariMenu(false)} aria-label="Close Qari picker">
                  <X className="w-5 h-5" />
                </button>
              </div>
              {RECITER_PROFILES.map((q) => {
                const locked = Boolean(q.premium && !isPremium);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      if (locked && onShowPremium) {
                        setShowQariMenu(false);
                        onShowPremium();
                        return;
                      }
                      setSelectedQariId(q.id);
                      setShowQariMenu(false);
                    }}
                    className={`w-full p-3 rounded-2xl border flex items-center justify-between text-left ${
                      selectedQariId === q.id ? palette.accentSoft : palette.surfaceBorder
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold flex items-center gap-1.5">
                        {q.name}
                        {q.premium && <Crown className="w-3.5 h-3.5 text-amber-500" />}
                      </div>
                      <div className={`text-[10px] ${palette.textMuted}`}>
                        {q.style} • {q.arabicName}
                      </div>
                    </div>
                    {selectedQariId === q.id && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                  </button>
                );
              })}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mistake Review Drawer */}
      <AnimatePresence>
        {showMistakesDrawer && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-3"
            onClick={() => setShowMistakesDrawer(false)}
          >
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className={`w-full max-w-md max-h-[78vh] flex flex-col rounded-3xl border overflow-hidden ${palette.surfaceBg} ${palette.surfaceBorder}`}
            >
              <div className={`p-4 border-b ${palette.surfaceBorder} flex items-center justify-between`}>
                <h2 className="text-sm font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500" />
                  Mistakes ({mistakes.length})
                </h2>
                <button type="button" onClick={() => setShowMistakesDrawer(false)} aria-label="Close mistakes">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {mistakes.length === 0 ? (
                  <div className="py-12 text-center space-y-2">
                    <Sparkles className="w-7 h-7 mx-auto text-emerald-500" />
                    <p className="text-xs font-semibold">No mistakes recorded on this page yet.</p>
                  </div>
                ) : (
                  mistakes.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3 rounded-2xl border ${palette.surfaceBorder} space-y-1.5 text-xs`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-rose-500">{m.problemReason}</span>
                        <span className={`text-[10px] ${palette.textMuted}`}>
                          Ayah {m.ayahNumberInSurah}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span dir="rtl" className="font-arabic text-xl">
                          {m.expectedWord}
                        </span>
                        <span className={`text-[11px] ${palette.textMuted}`}>
                          Heard: {m.spokenWord}
                        </span>
                      </div>
                      <p className={`text-[11px] ${palette.textMuted}`}>{m.tajweedTip}</p>
                      <button
                        type="button"
                        onClick={() => {
                          jumpToAyah(m.ayahIdx);
                          setShowMistakesDrawer(false);
                        }}
                        className={`text-[11px] font-bold ${palette.accent}`}
                      >
                        Jump to Ayah {m.ayahNumberInSurah} →
                      </button>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Page / End-of-Surah Marks & Grading Verdict Modal */}
      <AnimatePresence>
        {showVerdictModal && (() => {
          const effectiveMistakes = isLastPageOfSurah && surahMarksSummary ? surahMarksSummary.mistakes : mistakes.length;
          const effectiveAccuracy = isLastPageOfSurah && surahMarksSummary ? surahMarksSummary.accuracy : stats.accuracy;
          const effectiveVerdict = getPageMistakeVerdict(effectiveMistakes);
          return (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setShowVerdictModal(false)}
            >
              <motion.div
                initial={{ scale: 0.92, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.92, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-sm rounded-3xl border p-6 text-center space-y-4 ${palette.surfaceBg} ${palette.surfaceBorder}`}
              >
                <div
                  className={`w-14 h-14 mx-auto rounded-2xl flex items-center justify-center ${
                    effectiveVerdict.tone === 'emerald'
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : effectiveVerdict.tone === 'amber'
                      ? 'bg-amber-500/15 text-amber-500'
                      : 'bg-rose-500/15 text-rose-500'
                  }`}
                >
                  {effectiveVerdict.tone === 'emerald' ? <Award className="w-8 h-8" /> : <Brain className="w-8 h-8" />}
                </div>

                <div>
                  <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${palette.accentSoft}`}>
                    {isLastPageOfSurah ? `Surah Complete • ${currentSurahName}` : `${currentSurahName} • Page ${surahPageIdx + 1}/${totalPagesInSurah}`}
                  </span>
                  <h2 className="text-lg font-bold mt-2">{effectiveVerdict.title}</h2>
                  <p className={`text-xs mt-1 ${palette.textMuted}`}>{effectiveVerdict.subtitle}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className={`p-3 rounded-2xl border ${palette.surfaceBorder}`}>
                    <div className="text-xl font-bold text-emerald-500">{effectiveAccuracy}%</div>
                    <div className={palette.textMuted}>Surah Marks</div>
                  </div>
                  <div className={`p-3 rounded-2xl border ${palette.surfaceBorder}`}>
                    <div className="text-xl font-bold text-rose-500">{effectiveMistakes}</div>
                    <div className={palette.textMuted}>Total Mistakes</div>
                  </div>
                  {surahMarksSummary && (
                    <>
                      <div className={`p-2.5 rounded-2xl border ${palette.surfaceBorder}`}>
                        <div className="text-sm font-bold tabular-nums">
                          {surahMarksSummary.correctWords}/{surahMarksSummary.totalWords}
                        </div>
                        <div className={`text-[10px] ${palette.textMuted}`}>Words Recited</div>
                      </div>
                      <div className={`p-2.5 rounded-2xl border ${palette.surfaceBorder}`}>
                        <div className="text-sm font-bold tabular-nums text-amber-500">
                          {surahMarksSummary.peeksUsed}
                        </div>
                        <div className={`text-[10px] ${palette.textMuted}`}>Peeks Used</div>
                      </div>
                    </>
                  )}
                </div>

                {/* Grading Marks Band Reference */}
                <div className={`rounded-2xl border p-2.5 text-left space-y-1.5 text-[11px] ${palette.surfaceBorder}`}>
                  <div className={`text-[10px] font-bold uppercase tracking-wider px-1 ${palette.textMuted}`}>
                    Marks Guide
                  </div>
                  {[
                    { label: '0–15 Mistakes', desc: 'Excellent, MashaAllah!', tone: 'emerald' as const },
                    { label: '16–30 Mistakes', desc: 'Promising', tone: 'amber' as const },
                    { label: 'Above 30 Mistakes', desc: 'Try again — keep practicing', tone: 'rose' as const },
                  ].map((b) => {
                    const active = effectiveVerdict.tone === b.tone;
                    return (
                      <div
                        key={b.label}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border ${
                          active
                            ? b.tone === 'emerald'
                              ? 'border-emerald-500/50 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300 font-bold'
                              : b.tone === 'amber'
                              ? 'border-amber-500/50 bg-amber-500/12 text-amber-600 dark:text-amber-300 font-bold'
                              : 'border-rose-500/50 bg-rose-500/12 text-rose-600 dark:text-rose-300 font-bold'
                            : `border-transparent ${palette.textMuted}`
                        }`}
                      >
                        <span>{b.label}</span>
                        <span>{b.desc}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-col gap-2">
                  {!isLastPageOfSurah ? (
                    <button
                      type="button"
                      onClick={() => goToPageInSurah(surahPageIdx + 1)}
                      className="w-full py-3 rounded-2xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      Turn to Page {surahPageIdx + 2}
                    </button>
                  ) : surahNumber < 114 ? (
                    <button
                      type="button"
                      onClick={() => loadSurah(surahNumber + 1, { startPageIdx: 0, dir: 1 })}
                      className="w-full py-3 rounded-2xl bg-emerald-600 text-white text-xs font-bold"
                    >
                      Start {SURAH_LIST[surahNumber]?.englishName || `Surah ${surahNumber + 1}`} (New Page)
                    </button>
                  ) : null}
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleShareVerdict}
                      className={`py-2.5 rounded-xl border ${palette.surfaceBorder} text-xs font-bold inline-flex items-center justify-center gap-1.5`}
                    >
                      <Share2 className="w-3.5 h-3.5" /> Share Marks
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isLastPageOfSurah) {
                          loadSurah(surahNumber, { startPageIdx: 0, dir: -1 });
                        } else {
                          resetPageProgress();
                        }
                      }}
                      className={`py-2.5 rounded-xl border ${palette.surfaceBorder} text-xs font-bold inline-flex items-center justify-center gap-1.5`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> {isLastPageOfSurah ? 'Recite Surah' : 'Recite Again'}
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Progress & Retention Charts Modal */}
      <AliyahProgressChartPanel
        isOpen={showProgressPanel}
        onClose={() => setShowProgressPanel(false)}
        store={progressStore}
        isLightTheme={palette.isLight}
        currentPageNumber={currentMushafPage}
        currentPageSurahName={currentSurahName}
        currentPageAccuracy={stats.accuracy}
        currentPageMistakes={mistakes.length}
        onLogCurrentPage={handleLogCurrentPage}
        onClearHistory={() => {
          setProgressStore(clearAliyahProgress());
          showToast('Revision history cleared.');
        }}
        onJumpToPage={(pg) => {
          const owning = getPrimarySurahForMushafPage(pg);
          loadSurah(owning, { targetMushafPage: pg });
          setShowProgressPanel(false);
        }}
      />

      {/* Voice Settings Modal */}
      <AliyahVoiceSettingsModal
        isOpen={showVoiceSettings}
        onClose={() => setShowVoiceSettings(false)}
        settings={voiceSettings}
        onChange={handleVoiceSettingsChange}
        isLightTheme={palette.isLight}
      />

      {/* Lightweight Toast */}
      <AnimatePresence>
        {shareToast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-slate-900 text-white text-xs font-semibold shadow-xl whitespace-nowrap"
          >
            {shareToast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
