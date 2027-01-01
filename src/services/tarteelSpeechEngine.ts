// High-Speed Arabic Orthography Normalizer & Pre-Indexed Speech Matcher for Quran Recitation

// Common Quranic Uthmani -> Standard Arabic (ASR ar-SA) orthographic equivalences
const UTHMANI_EQUIVALENCES: Record<string, string[]> = {
  'الرحمن': ['الرحمان'],
  'الرحمان': ['الرحمن'],
  'الصلوه': ['الصلاه'],
  'الصلاه': ['الصلوه'],
  'الزكوه': ['الزكاه'],
  'الزكاه': ['الزكوه'],
  'الحيوه': ['الحياه'],
  'الحياه': ['الحيوه'],
  'السموت': ['السماوات', 'السموات'],
  'السماوات': ['السموت', 'السموات'],
  'سموت': ['سماوات', 'سموات'],
  'سماوات': ['سموت', 'سموات'],
  'ذلك': ['ذالك'],
  'ذالك': ['ذلك'],
  'هذا': ['هاذا'],
  'هاذا': ['هذا'],
  'هذه': ['هاذه'],
  'هولاء': ['هاولاء'],
  'اوليك': ['اولائك', 'اولئك'],
  'اولئك': ['اوليك', 'اولائك'],
  'لكن': ['لاكن'],
  'اله': ['الاه'],
  'الاه': ['اله'],
  'العلمين': ['العالمين'],
  'العالمين': ['العلمين'],
  'الكتب': ['الكتاب'],
  'الكتاب': ['الكتب'],
  'ملك': ['مالك'],
  'مالك': ['ملك'],
  'الصراط': ['السراط'],
  'صراط': ['سراط'],
  'يايها': ['ياايها'],
  'ياايها': ['يايها'],
  'يابني': ['ياابني'],
  'ياقوم': ['يااقوم'],
  'ابرهيم': ['ابراهيم', 'ابراهم'],
  'ابراهيم': ['ابرهيم', 'ابراهم'],
  'اسمعيل': ['اسماعيل'],
  'اسماعيل': ['اسمعيل'],
  'اسحق': ['اسحاق'],
  'اسحاق': ['اسحق'],
  'هرون': ['هارون'],
  'هارون': ['هرون'],
  'سليمن': ['سليمان'],
  'سليمان': ['سليمن'],
  'لقمن': ['لقمان'],
  'لقمان': ['لقمن'],
  'قرءان': ['قران'],
  'قران': ['قرءان'],
  'القرءان': ['القران'],
  'القران': ['القرءان'],
  'شيء': ['شي', 'شيا'],
  'شي': ['شيء'],
  'مومنون': ['مؤمنون'],
  'مؤمنون': ['مومنون'],
  'مومنين': ['مؤمنين'],
  'مؤمنين': ['مومنين'],
  'يومنون': ['يؤمنون'],
  'يؤمنون': ['يومنون'],
  'داود': ['داوود'],
  'داوود': ['داود'],
  'سبحن': ['سبحان'],
  'سبحان': ['سبحن'],
  'شيطن': ['شيطان'],
  'شيطان': ['شيطن'],
  'الشيطن': ['الشيطان'],
  'الشيطان': ['الشيطن'],
  'ايت': ['ايات'],
  'ايات': ['ايت'],
  'جنت': ['جنات'],
  'جنات': ['جنت'],
  'صلحت': ['صالحات'],
  'صالحات': ['صلحت'],
  'ظلمين': ['ظالمين'],
  'ظالمين': ['ظلمين'],
  'قيمه': ['قيامه'],
  'القيامه': ['القيمه'],
  'القيمه': ['القيامه'],
  'الم': ['الف لام ميم'],
  'يس': ['ياسين'],
  'طه': ['طاها'],
  'حم': ['حاميم', 'حا ميم'],
  'ق': ['قاف'],
  'ن': ['نون'],
  'ص': ['صاد'],
  'هكذا': ['هاكذا'],
  'هاكذا': ['هكذا'],
  'ثلاث': ['ثلث'],
  'ثلث': ['ثلاث'],
  'موسى': ['موسي'],
  'موسي': ['موسى'],
  'عيسى': ['عيسي'],
  'عيسي': ['عيسى'],
  'يحيى': ['يحيي'],
  'يحيي': ['يحيى'],
  'توريه': ['توراه', 'التوراه'],
  'التوريه': ['التوراه'],
  'مشكوه': ['مشكاه'],
  'غدوه': ['غداه'],
  'نجوه': ['نجاه'],
  'منوه': ['مناه'],
};

const NORM_CACHE = new Map<string, string>();
const VARIANT_CACHE = new Map<string, string[]>();
const PREPARED_CACHE = new Map<string, PreparedWord>();
const MAX_CACHE_SIZE = 2500;

function setBounded<K, V>(map: Map<K, V>, key: K, val: V) {
  if (map.size >= MAX_CACHE_SIZE) {
    const firstKey = map.keys().next().value;
    if (firstKey !== undefined) map.delete(firstKey);
  }
  map.set(key, val);
}

function normalizeBaseArabic(text: string): string {
  return text
    // Remove Quranic annotation signs & Stop Marks, Sajdah, Small high letters, and Tajweed symbols
    .replace(/[\u0610-\u061A\u06D6-\u06ED\u06DF\u06E0\u06E2\u06E3\u06E5\u06E6\u06E8\u06EA-\u06ED]/g, '')
    // Remove all Tashkeel / Harakat (Fatha, Damma, Kasra, Sukun, Shaddah, Tanween, Dagger Alif)
    .replace(/[\u064B-\u065F\u0670]/g, '')
    // Standardize all forms of Alif (Wasl, Maddah, Hamza above/below) -> Bare Alif
    .replace(/[\u0622\u0623\u0625\u0671\u0672\u0673\u0675]/g, 'ا')
    // Standardize Alif Maqsura, Farsi Yeh, and dotted Ya -> Bare Ya
    .replace(/[\u0649\u064A\u06CC\u06D0]/g, 'ي')
    // Standardize Hamza on Ya / Waw -> Base letter
    .replace(/[\u0626]/g, 'ي')
    .replace(/[\u0624]/g, 'و')
    // Standardize Ta Marbuta -> Ha
    .replace(/[\u0629]/g, 'ه')
    // Remove tatweel (kashida)
    .replace(/\u0640/g, '')
    // Remove punctuation, numbers, braces, brackets
    .replace(/[٠-٩0-9\(\)\[\]\{\}«»\.,;:\?!_"\-—۝۞۩،؛؟]/g, '')
    // Collapse multiple spaces
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips all Quranic diacritics, harakat, tanween, tajweed markers,
 * waqf symbols, small letters, and normalizes various orthographic glyphs
 * (Alif variations, Ta Marbuta, Ya/Alif Maqsura). Memoized for O(1) repeated lookups.
 */
export function normalizeArabicText(text: string): string {
  if (!text) return '';
  const cached = NORM_CACHE.get(text);
  if (cached !== undefined) return cached;
  const result = normalizeBaseArabic(text);
  setBounded(NORM_CACHE, text, result);
  return result;
}

/**
 * Consonant-leaning phonetic skeleton for tolerant comparison of Arabic words.
 */
function toPhoneticSkeleton(normalizedWord: string): string {
  return normalizedWord
    .replace(/ء/g, '')
    .replace(/(.)\1+/g, '$1');
}

/**
 * Drops medial bare Alif in longer words (>= 5 chars) to bridge Uthmani vs Imla'i long-a spelling
 * (e.g. سُبْحَٰنَ / سبحن vs سبحان, صَٰلِحَٰتِ / صلحت vs صالحات).
 */
function toMedialAlifDroppedSkeleton(normalizedWord: string): string {
  if (normalizedWord.length < 4) return normalizedWord;
  const first = normalizedWord[0];
  const rest = normalizedWord.slice(1).replace(/ا/g, '');
  return (first + rest).replace(/ء/g, '').replace(/(.)\1+/g, '$1');
}

/**
 * Returns accepted normalized orthographic variants for a Quranic word.
 */
export function expandUthmaniVariants(word: string): string[] {
  if (!word) return [];
  const cached = VARIANT_CACHE.get(word);
  if (cached) return cached;

  const norm = normalizeArabicText(word);
  if (!norm) return [];
  const variants = new Set<string>([norm]);

  // Automatically expand Uthmani Dagger Alif (\u0670) -> full Alif ('ا') when present in raw word
  if (word.includes('\u0670')) {
    const withAlif = normalizeBaseArabic(word.replace(/\u0670/g, 'ا'));
    if (withAlif) variants.add(withAlif);
    // Also handle و + dagger alif (صلوة -> صلاة -> الصلاه)
    const wawAsAlif = normalizeBaseArabic(word.replace(/و\u0670/g, 'ا').replace(/\u0670/g, 'ا'));
    if (wawAsAlif) variants.add(wawAsAlif);
  }

  const direct = UTHMANI_EQUIVALENCES[norm];
  if (direct) {
    for (let i = 0; i < direct.length; i++) variants.add(direct[i]);
  }

  // Handle "و" / "ف" / "ب" / "ل" / "ك" prefix followed by a word in UTHMANI_EQUIVALENCES
  const prefixMatch = norm.match(/^([وفبلك])(.{3,})$/);
  if (prefixMatch) {
    const [, pfx, stem] = prefixMatch;
    const stemEquiv = UTHMANI_EQUIVALENCES[stem];
    if (stemEquiv) {
      for (let i = 0; i < stemEquiv.length; i++) variants.add(pfx + stemEquiv[i]);
    }
  }

  // Handle plural verb silent Alif al-Fariqah (e.g. قالوا <-> قالو, آمنوا <-> امنو)
  if (norm.length >= 4 && norm.endsWith('وا')) {
    variants.add(norm.slice(0, -1));
  } else if (norm.length >= 3 && norm.endsWith('و')) {
    variants.add(norm + 'ا');
  }

  // Handle standalone hamza variants
  if (norm.includes('ء')) {
    variants.add(norm.replace(/ء/g, ''));
    variants.add(norm.replace(/ء/g, 'ا'));
  }

  const result = Array.from(variants);
  setBounded(VARIANT_CACHE, word, result);
  return result;
}

// Reusable 1D DP buffer to eliminate array allocations on hot paths
let dpRow = new Int32Array(128);

/**
 * Computes Levenshtein Distance using a single rolling 1D buffer (zero per-call 2D allocations).
 */
export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  if (a === b) return 0;

  // Keep shorter string as columns so buffer stays tiny
  if (m < n) {
    return levenshteinDistance(b, a);
  }

  if (dpRow.length <= n) {
    dpRow = new Int32Array(n + 32);
  }

  for (let j = 0; j <= n; j++) dpRow[j] = j;

  for (let i = 1; i <= m; i++) {
    let prevDiag = dpRow[0];
    dpRow[0] = i;
    const ai = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const temp = dpRow[j];
      if (ai === b.charCodeAt(j - 1)) {
        dpRow[j] = prevDiag;
      } else {
        const del = dpRow[j];
        const ins = dpRow[j - 1];
        const sub = prevDiag;
        dpRow[j] = 1 + (del < ins ? (del < sub ? del : sub) : (ins < sub ? ins : sub));
      }
      prevDiag = temp;
    }
  }
  return dpRow[n];
}

export interface PreparedWord {
  raw: string;
  normalized: string;
  variants: string[];
  variantSet: Set<string>;
  skeleton: string;
  alifDroppedSkeleton: string;
  stem: string;
}

const stripSinglePrefix = (w: string) => w.replace(/^(و|ف|ب|ل|ك)(?=.{3,})/, '');

/**
 * Pre-indexes an expected Mushaf word once at page-load time for microsecond live matching.
 */
export function prepareWordMatcher(arabicWord: string): PreparedWord {
  const cached = PREPARED_CACHE.get(arabicWord);
  if (cached) return cached;

  const normalized = normalizeArabicText(arabicWord);
  const variants = expandUthmaniVariants(arabicWord);
  const variantSet = new Set(variants);
  const skeleton = toPhoneticSkeleton(normalized);
  const alifDroppedSkeleton = toMedialAlifDroppedSkeleton(normalized);
  const stem = stripSinglePrefix(normalized);

  const prepared: PreparedWord = {
    raw: arabicWord,
    normalized,
    variants,
    variantSet,
    skeleton,
    alifDroppedSkeleton,
    stem
  };
  setBounded(PREPARED_CACHE, arabicWord, prepared);
  return prepared;
}

/**
 * Calculates similarity coefficient (0.0 to 1.0) between two Arabic strings
 */
export function calculateArabicSimilarity(s1: string, s2: string): number {
  const n1 = normalizeArabicText(s1);
  const n2 = normalizeArabicText(s2);
  if (!n1 || !n2) return 0;
  if (n1 === n2) return 1.0;

  const p1 = prepareWordMatcher(s1);
  const p2 = prepareWordMatcher(s2);
  for (let i = 0; i < p2.variants.length; i++) {
    if (p1.variantSet.has(p2.variants[i])) return 1.0;
  }

  let bestSim = 0;
  for (let i = 0; i < p1.variants.length; i++) {
    const v1 = p1.variants[i];
    for (let j = 0; j < p2.variants.length; j++) {
      const v2 = p2.variants[j];
      const maxLen = v1.length > v2.length ? v1.length : v2.length;
      if (maxLen === 0) continue;
      const dist = levenshteinDistance(v1, v2);
      const levSim = 1 - dist / maxLen;
      if (levSim > bestSim) bestSim = levSim;

      const sk1 = toPhoneticSkeleton(v1);
      const sk2 = toPhoneticSkeleton(v2);
      if (sk1 && sk2) {
        const skMax = sk1.length > sk2.length ? sk1.length : sk2.length;
        const skSim = 1 - levenshteinDistance(sk1, sk2) / skMax;
        if (skSim > bestSim) bestSim = skSim;
      }
    }
  }

  return Math.min(1.0, Math.max(0, bestSim));
}

export interface WordMatchOptions {
  /** Use stricter verification (e.g. when checking if a reciter self-corrected a red mistake word). */
  strict?: boolean;
}

/**
 * Ultra-fast pre-indexed Arabic word match using O(1) hash/skeleton/stem checks before fuzzy fallback.
 */
export function isPreparedWordMatch(
  exp: PreparedWord,
  spokenNorm: string,
  strict = false
): boolean {
  const normExp = exp.normalized;
  if (!normExp || !spokenNorm) return false;

  // 1. O(1) Exact & Variant Set lookup
  if (normExp === spokenNorm || exp.variantSet.has(spokenNorm)) return true;

  // Fast O(1) check for silent trailing Alif al-Fariqah (قالوا <-> قالو, امنوا <-> امنو)
  if (spokenNorm.length >= 3 && spokenNorm.endsWith('و') && exp.variantSet.has(spokenNorm + 'ا')) return true;
  if (spokenNorm.length >= 4 && spokenNorm.endsWith('وا') && exp.variantSet.has(spokenNorm.slice(0, -1))) return true;

  // Only allocate/expand variants for spokenNorm when it has equivalence entries or special chars
  if (
    UTHMANI_EQUIVALENCES[spokenNorm] ||
    spokenNorm.includes('ء') ||
    (spokenNorm.length >= 4 && /^([وفبلك])/.test(spokenNorm))
  ) {
    const spkVariants = expandUthmaniVariants(spokenNorm);
    for (let i = 0; i < spkVariants.length; i++) {
      if (exp.variantSet.has(spkVariants[i])) return true;
    }
  }

  // 2. O(1) Phonetic skeleton match (hamza/doubled letters)
  const skSpk = toPhoneticSkeleton(spokenNorm);
  if (exp.skeleton && exp.skeleton === skSpk) return true;

  // 3. O(1) Dagger-Alif / Medial-Alif bridge for >= 4 char words (سبحن <-> سبحان, جنت <-> جنات)
  if (normExp.length >= 4 && spokenNorm.length >= 4) {
    const alifDroppedSpk = toMedialAlifDroppedSkeleton(spokenNorm);
    if (exp.alifDroppedSkeleton && exp.alifDroppedSkeleton === alifDroppedSpk) {
      return true;
    }
  }

  // Short words (1-2 chars like و، في، من، عن، قد، قل، هم، ما، لا): require exact or variant match only
  if (normExp.length <= 2 || spokenNorm.length <= 2) {
    return false;
  }

  // 4. Single conjunction/preposition prefix tolerance when remaining stem >= 3 chars
  const spkStem = stripSinglePrefix(spokenNorm);
  if (exp.stem.length >= 3 && spkStem.length >= 3 && exp.stem === spkStem) {
    return true;
  }

  // 5. Length-difference fast rejection before Levenshtein
  const lenDiff = Math.abs(normExp.length - spokenNorm.length);
  const maxAllowedDiff = strict
    ? Math.max(1, Math.floor(normExp.length * 0.25))
    : Math.max(2, Math.floor(normExp.length * 0.38));
  if (lenDiff > maxAllowedDiff) {
    return false;
  }

  // 6. Fast 1D Levenshtein similarity across primary & variants
  const spkPrepared = prepareWordMatcher(spokenNorm);
  let bestSim = 0;
  for (let i = 0; i < exp.variants.length; i++) {
    const v1 = exp.variants[i];
    for (let j = 0; j < spkPrepared.variants.length; j++) {
      const v2 = spkPrepared.variants[j];
      const maxLen = v1.length > v2.length ? v1.length : v2.length;
      if (maxLen === 0) continue;
      const dist = levenshteinDistance(v1, v2);
      const sim = 1 - dist / maxLen;
      if (sim > bestSim) bestSim = sim;
      if (bestSim >= 0.85) return true;
    }
  }

  if (strict) {
    return normExp.length >= 5 ? bestSim >= 0.78 : bestSim >= 0.85;
  }

  if (normExp.length === 3) {
    return bestSim >= 0.75 || (exp.skeleton.length === 3 && levenshteinDistance(exp.skeleton, skSpk) === 0);
  }

  if (bestSim >= 0.68) return true;

  const dist = levenshteinDistance(normExp, spokenNorm);
  if (normExp.length >= 6 && dist <= 2) return true;
  if (normExp.length >= 4 && dist <= 1) return true;

  return false;
}

/**
 * Checks if a spoken token matches an expected Quranic word with Arabic ASR tolerance.
 */
export function isWordMatch(expected: string, spoken: string, options?: WordMatchOptions): boolean {
  const normSpk = normalizeArabicText(spoken);
  if (!normSpk) return false;
  const prepared = prepareWordMatcher(expected);
  return isPreparedWordMatch(prepared, normSpk, Boolean(options?.strict));
}

const OPENING_DEVOTIONAL_WORDS = new Set([
  'اعوذ',
  'بالله',
  'من',
  'الشيطان',
  'الرجيم',
  'بسم',
  'الله',
  'الرحمن',
  'الرحمان',
  'الرحيم',
]);

/**
 * Checks whether spoken tokens represent a standard Isti'adha or Basmala opening
 * so reciters starting a page with "A'udhu billah" or "Bismillah" aren't penalized on Ayah 1.
 */
export function isOpeningDevotionalWord(token: string): boolean {
  const norm = normalizeArabicText(token);
  return OPENING_DEVOTIONAL_WORDS.has(norm);
}

/**
 * Analyzes pronunciation discrepancies to generate actionable Tajweed tips
 */
export function diagnoseTajweedDiscrepancy(expected: string, spoken: string): { reason: string; tip: string } {
  const exp = normalizeArabicText(expected);
  const spk = normalizeArabicText(spoken);

  if (!spk || spk === '(Skipped)') {
    return {
      reason: 'Word Skipped or Missed',
      tip: `Recite "${expected}" clearly in its verse order.`
    };
  }

  if (/[عحغخ]/.test(exp) && !/[عحغخ]/.test(spk)) {
    return {
      reason: 'Throat Articulation (Makhraj Al-Halq)',
      tip: 'Focus on clear articulation from the throat for letters like ع and ح.'
    };
  }

  if (/[صضطظق]/.test(exp) && !/[صضطظق]/.test(spk)) {
    return {
      reason: 'Heavy Letter Resonance (Tafkheem)',
      tip: 'Elevate the back of the tongue for deep Tafkheem resonance.'
    };
  }

  if (/[قطبجد]/.test(exp)) {
    return {
      reason: 'Qalqalah & Letter Clarity',
      tip: `Enunciate "${expected}" with crisp articulation and balanced vowel length.`
    };
  }

  if (/[نم]/.test(exp)) {
    return {
      reason: 'Nasalization (Ghunnah Timing)',
      tip: 'Hold Ghunnah with steady nasal resonance (2 counts) on Noon and Meem.'
    };
  }

  return {
    reason: 'Word Mismatch',
    tip: `Expected "${expected}". Re-read this word to turn it green.`
  };
}

export function toArabicDigits(num: number | string): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/[0-9]/g, (d) => digits[parseInt(d, 10)]);
}

// ---------------------------------------------------------------------------
// Phonetic ASR Confusion Scoring & Transcript Reconciliation Helpers
// ---------------------------------------------------------------------------

/**
 * Collapses commonly confused Arabic consonant groups produced by generic
 * SpeechRecognizer (ar-SA) models on classical Quranic recitation.
 * IMPORTANT: Used strictly for *scored* fuzzy matching — NEVER alters displayed Quran text.
 */
export function buildPhoneticGroupKey(normalizedWord: string): string {
  if (!normalizedWord) return '';
  return normalizedWord
    // Sibilants & interdental voiceless: ص، س، ث -> س
    .replace(/[صث]/g, 'س')
    // Emphatic/interdental voiced: ض، ظ، ذ، ز -> د/ز
    .replace(/[ض]/g, 'د')
    .replace(/[ظذ]/g, 'ز')
    // Emphatic T: ط -> ت
    .replace(/ط/g, 'ت')
    // Uvular vs velar stop: ق -> ك
    .replace(/ق/g, 'ك')
    // Pharyngeal vs glottal fricative: ح -> ه
    .replace(/ح/g, 'ه')
    // Ghayn / Kha softening in noisy ASR: غ -> خ
    .replace(/غ/g, 'خ')
    // Pharyngeal stop vs Alif drop: ع -> ا
    .replace(/ع/g, 'ا')
    // Remove hamza & collapse doubles
    .replace(/ء/g, '')
    .replace(/(.)\1+/g, '$1');
}

export type WordMatchType =
  | 'exact'
  | 'variant'
  | 'skeleton'
  | 'alif_dropped'
  | 'stem'
  | 'phonetic'
  | 'fuzzy'
  | 'none';

export interface ScoredWordMatch {
  matched: boolean;
  /** Confidence-adjusted match score in [0..1]. Exact matches always outrank phonetic/fuzzy matches. */
  score: number;
  matchType: WordMatchType;
  /** True when the match relied on phonetic/fuzzy fallback or very low ASR confidence. */
  isUncertain: boolean;
}

/**
 * Scores a normalized spoken token against a pre-indexed Quran word, incorporating
 * optional ASR confidence (0..1) from Android SpeechRecognizer.CONFIDENCE_SCORES.
 */
export function scorePreparedWordMatch(
  exp: PreparedWord,
  spokenNorm: string,
  options?: { strict?: boolean; asrConfidence?: number | null }
): ScoredWordMatch {
  const normExp = exp.normalized;
  if (!normExp || !spokenNorm) {
    return { matched: false, score: 0, matchType: 'none', isUncertain: false };
  }

  const strict = Boolean(options?.strict);
  const rawConf = options?.asrConfidence;
  const hasConf = typeof rawConf === 'number' && Number.isFinite(rawConf) && rawConf >= 0 && rawConf <= 1;
  // Blend ASR confidence gently so high-confidence words stay crisp, low-confidence stay cautious
  const confFactor = hasConf ? 0.65 + 0.35 * rawConf : 0.92;
  const veryLowConf = hasConf && rawConf < 0.42;

  // 1. Exact normalized match
  if (normExp === spokenNorm) {
    return {
      matched: true,
      score: Math.min(1, 1.0 * confFactor + (hasConf ? 0 : 0.08)),
      matchType: 'exact',
      isUncertain: veryLowConf && !strict,
    };
  }

  // 2. Known Uthmani / Imla'i / Alif al-Fariqah variant
  if (
    exp.variantSet.has(spokenNorm) ||
    (spokenNorm.length >= 3 && spokenNorm.endsWith('و') && exp.variantSet.has(spokenNorm + 'ا')) ||
    (spokenNorm.length >= 4 && spokenNorm.endsWith('وا') && exp.variantSet.has(spokenNorm.slice(0, -1)))
  ) {
    return {
      matched: true,
      score: 0.96 * confFactor,
      matchType: 'variant',
      isUncertain: veryLowConf && !strict,
    };
  }

  if (
    UTHMANI_EQUIVALENCES[spokenNorm] ||
    spokenNorm.includes('ء') ||
    (spokenNorm.length >= 4 && /^([وفبلك])/.test(spokenNorm))
  ) {
    const spkVariants = expandUthmaniVariants(spokenNorm);
    for (let i = 0; i < spkVariants.length; i++) {
      if (exp.variantSet.has(spkVariants[i])) {
        return {
          matched: true,
          score: 0.94 * confFactor,
          matchType: 'variant',
          isUncertain: veryLowConf && !strict,
        };
      }
    }
  }

  // 3. Hamza/gemination skeleton
  const skSpk = toPhoneticSkeleton(spokenNorm);
  if (exp.skeleton && exp.skeleton === skSpk) {
    return {
      matched: true,
      score: 0.9 * confFactor,
      matchType: 'skeleton',
      isUncertain: veryLowConf,
    };
  }

  // 4. Medial/Dagger Alif bridge (>= 4 chars)
  if (normExp.length >= 4 && spokenNorm.length >= 4) {
    const alifDroppedSpk = toMedialAlifDroppedSkeleton(spokenNorm);
    if (exp.alifDroppedSkeleton && exp.alifDroppedSkeleton === alifDroppedSpk) {
      return {
        matched: true,
        score: 0.88 * confFactor,
        matchType: 'alif_dropped',
        isUncertain: veryLowConf,
      };
    }
  }

  // Short words (1-2 chars): disallow fuzzy/phonetic matching to avoid false positives on من/في/ما/لا
  if (normExp.length <= 2 || spokenNorm.length <= 2) {
    return { matched: false, score: 0, matchType: 'none', isUncertain: false };
  }

  // 5. Prefix-stripped stem match (>= 3 chars)
  const spkStem = stripSinglePrefix(spokenNorm);
  if (exp.stem.length >= 3 && spkStem.length >= 3 && exp.stem === spkStem) {
    return {
      matched: true,
      score: 0.84 * confFactor,
      matchType: 'stem',
      isUncertain: veryLowConf || (strict && normExp.length === 3),
    };
  }

  // 6. Phonetic ASR confusion-group match (only >= 4 chars or exact 3-char skeleton)
  if (!strict && normExp.length >= 4 && spokenNorm.length >= 4) {
    const expPhon = buildPhoneticGroupKey(normExp);
    const spkPhon = buildPhoneticGroupKey(spokenNorm);
    if (expPhon && expPhon === spkPhon) {
      return {
        matched: true,
        score: 0.78 * confFactor,
        matchType: 'phonetic',
        // Phonetic substitution is accepted gently as uncertain so Tajweed articulation can still be improved
        isUncertain: hasConf ? rawConf < 0.72 : true,
      };
    }
  }

  // 7. Length-bounded Levenshtein similarity fallback
  const lenDiff = Math.abs(normExp.length - spokenNorm.length);
  const maxAllowedDiff = strict
    ? Math.max(1, Math.floor(normExp.length * 0.25))
    : Math.max(2, Math.floor(normExp.length * 0.38));
  if (lenDiff > maxAllowedDiff) {
    return { matched: false, score: 0, matchType: 'none', isUncertain: false };
  }

  const spkPrepared = prepareWordMatcher(spokenNorm);
  let bestSim = 0;
  for (let i = 0; i < exp.variants.length; i++) {
    const v1 = exp.variants[i];
    for (let j = 0; j < spkPrepared.variants.length; j++) {
      const v2 = spkPrepared.variants[j];
      const maxLen = v1.length > v2.length ? v1.length : v2.length;
      if (maxLen === 0) continue;
      const dist = levenshteinDistance(v1, v2);
      const sim = 1 - dist / maxLen;
      if (sim > bestSim) bestSim = sim;
      if (bestSim >= 0.85) break;
    }
  }

  if (strict) {
    const ok = normExp.length >= 5 ? bestSim >= 0.78 : bestSim >= 0.85;
    return ok
      ? { matched: true, score: bestSim * confFactor * 0.9, matchType: 'fuzzy', isUncertain: veryLowConf }
      : { matched: false, score: 0, matchType: 'none', isUncertain: false };
  }

  if (normExp.length === 3) {
    if (bestSim >= 0.75 || (exp.skeleton.length === 3 && levenshteinDistance(exp.skeleton, skSpk) === 0)) {
      return {
        matched: true,
        score: Math.max(0.68, bestSim) * confFactor * 0.88,
        matchType: 'fuzzy',
        isUncertain: true,
      };
    }
    return { matched: false, score: 0, matchType: 'none', isUncertain: false };
  }

  if (bestSim >= 0.68) {
    return {
      matched: true,
      score: bestSim * confFactor * 0.88,
      matchType: 'fuzzy',
      isUncertain: bestSim < 0.82 || veryLowConf,
    };
  }

  const dist = levenshteinDistance(normExp, spokenNorm);
  if ((normExp.length >= 6 && dist <= 2) || (normExp.length >= 4 && dist <= 1)) {
    const sim = 1 - dist / normExp.length;
    return {
      matched: true,
      score: Math.max(0.65, sim) * confFactor * 0.85,
      matchType: 'fuzzy',
      isUncertain: true,
    };
  }

  return { matched: false, score: 0, matchType: 'none', isUncertain: false };
}

/**
 * Detects whether a finalized transcript is a duplicate echo of the immediately preceding
 * finalized transcript (common during Android SpeechRecognizer turn overlap).
 */
export function isLikelyDuplicateTranscript(
  prevNorm: string,
  nextNorm: string,
  elapsedMs: number
): boolean {
  if (!prevNorm || !nextNorm) return false;
  if (prevNorm === nextNorm && elapsedMs < 2400) return true;
  if (elapsedMs < 1100 && prevNorm.length >= 8 && nextNorm.length >= 8) {
    if (prevNorm.endsWith(nextNorm) || nextNorm === prevNorm.slice(0, nextNorm.length)) {
      return true;
    }
  }
  return false;
}

/**
 * Strips an overlapping prefix of already-consumed words when a new recognition turn
 * replays the tail of the previous finalized transcript.
 */
export function stripLeadingOverlapTokens(
  prevFinalTokens: string[],
  nextTokens: string[],
  maxOverlap = 4
): { tokens: string[]; droppedCount: number } {
  if (prevFinalTokens.length === 0 || nextTokens.length === 0) {
    return { tokens: nextTokens, droppedCount: 0 };
  }
  const limit = Math.min(maxOverlap, prevFinalTokens.length, nextTokens.length);
  for (let len = limit; len >= 1; len--) {
    let matches = true;
    for (let i = 0; i < len; i++) {
      const a = prevFinalTokens[prevFinalTokens.length - len + i];
      const b = nextTokens[i];
      if (a !== b) {
        matches = false;
        break;
      }
    }
    if (matches) {
      // Only strip if there are genuinely new tokens remaining; otherwise leave for repetition check
      if (nextTokens.length > len) {
        return { tokens: nextTokens.slice(len), droppedCount: len };
      }
      return { tokens: nextTokens, droppedCount: 0 };
    }
  }
  return { tokens: nextTokens, droppedCount: 0 };
}

