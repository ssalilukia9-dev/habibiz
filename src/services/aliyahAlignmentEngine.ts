/**
 * Bidirectional, confidence-aware Quran recitation alignment engine for Aliyah Memorise.
 *
 * Pure TypeScript module (zero React or DOM dependencies) so every alignment invariant
 * can be verified deterministically:
 *  - Session / generation / turn token isolation (zero stale-callback corruption)
 *  - Duplicate transcript & turn-overlap suppression
 *  - Multi-alternative ASR hypothesis selection weighted by CONFIDENCE_SCORES
 *  - Word, phrase, and full-Ayah repetition tolerance (zero false mistakes)
 *  - Bidirectional navigation: backward revision (lookback) & deliberate forward skip
 *  - Self-correction of previously flagged mistakes & uncertain words
 *  - Strict verified Ayah completion (partial recognition NEVER advances an Ayah!)
 */

import {
  diagnoseTajweedDiscrepancy,
  isLikelyDuplicateTranscript,
  isOpeningDevotionalWord,
  normalizeArabicText,
  prepareWordMatcher,
  scorePreparedWordMatch,
  type PreparedWord,
  type ScoredWordMatch,
} from './tarteelSpeechEngine.ts';
import type { AliyahDiagEventType } from './aliyahDiagnostics.ts';

export type AliyahWordStatus = 'unrecited' | 'active' | 'correct' | 'uncertain' | 'mistake';

export interface AlignmentWord {
  id: string;
  index: number;
  arabic: string;
  normalized: string;
  firstLetter: string;
  prepared?: PreparedWord;
  status: AliyahWordStatus;
  detectedSpoken?: string;
  problemReason?: string;
  tajweedTip?: string;
}

export interface AlignmentAyah {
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
  words: AlignmentWord[];
}

export interface AlignmentMistake {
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

export interface AlignmentDiagEvent {
  type: AliyahDiagEventType;
  detail: string;
  ayah?: number;
  word?: number;
  confidence?: number | null;
}

/**
 * Mutable per-session tracking state owned by the caller (kept inside refs, never re-rendered).
 */
export interface AlignmentCursorState {
  sessionId: string;
  generationToken: number;
  lastAcceptedFinalTurnId: number;
  lastAcceptedFinalTurnKey: string;
  lastFinalNorm: string;
  lastFinalAtMs: number;
  lastFinalTokens: string[];
  lastPartialNorm: string;
  partialConsumedOffset: number;
  lastMatchedWordAtMs: number;
  lastMatchedWordNorm: string;
  lastMatchedAyahIdx: number;
  lastAyahAdvanceAtMs: number;
  lastCompletedAyahIdx: number;
  lastCompletedAyahTailTokens: string[];
  /** Set of ayah keys ("surah:ayahInSurah") already verified complete in this session. */
  completedAyahKeys: Set<string>;
}

export function createInitialAlignmentCursorState(
  sessionId = '',
  generationToken = 0
): AlignmentCursorState {
  return {
    sessionId,
    generationToken,
    lastAcceptedFinalTurnId: -1,
    lastAcceptedFinalTurnKey: '',
    lastFinalNorm: '',
    lastFinalAtMs: 0,
    lastFinalTokens: [],
    lastPartialNorm: '',
    partialConsumedOffset: 0,
    lastMatchedWordAtMs: 0,
    lastMatchedWordNorm: '',
    lastMatchedAyahIdx: -1,
    lastAyahAdvanceAtMs: 0,
    lastCompletedAyahIdx: -1,
    lastCompletedAyahTailTokens: [],
    completedAyahKeys: new Set<string>(),
  };
}

export interface AlignmentInput {
  sessionId: string;
  turnId: number;
  generationToken: number;
  activeGenerationToken: number;
  activeSessionId?: string;
  ayahs: AlignmentAyah[];
  activeAyahIdx: number;
  activeWordIdx: number;
  pageNumber: number;
  alternatives: string[];
  confidences?: number[];
  isFinal: boolean;
  nowMs?: number;
  state: AlignmentCursorState;
}

export type AlignmentDirection = 'stay' | 'advance' | 'backward' | 'forward_skip' | 'repeat_ayah';

export interface AlignmentResult {
  rejected: boolean;
  rejectionReason?: string;
  mutated: boolean;
  ayahs: AlignmentAyah[];
  nextAyahIdx: number;
  nextWordIdx: number;
  newMistakes: AlignmentMistake[];
  /** Keys formatted as `${ayahIdx}_${wordIndex}` removed because user self-corrected them. */
  correctedWordKeys: string[];
  verifiedCompletedAyahIdx: number | null;
  repeatedCompletedAyahIdx: number | null;
  pageCompleted: boolean;
  direction: AlignmentDirection;
  chosenTranscript: string;
  chosenConfidence: number | null;
  events: AlignmentDiagEvent[];
}

interface Token {
  raw: string;
  norm: string;
}

interface Hypothesis {
  raw: string;
  tokens: Token[];
  normJoin: string;
  confidence: number | null;
  index: number;
}

interface WindowMatchCandidate {
  ayahIdx: number;
  startWordIdx: number;
  matchedCount: number;
  endWordIdx: number;
  avgScore: number;
  totalScore: number;
  contiguous: boolean;
}

const MAX_LOOKBACK_AYAHS = 3;
const MAX_LOOKAHEAD_AYAHS = 2;

function getPrepared(w: AlignmentWord): PreparedWord {
  return w.prepared || prepareWordMatcher(w.arabic);
}

function tokenizeAlternative(alt: string): Token[] {
  return alt
    .split(/\s+/)
    .map((t) => ({ raw: t.trim(), norm: normalizeArabicText(t) }))
    .filter((t) => t.norm.length > 0);
}

function ayahKey(a: AlignmentAyah): string {
  return `${a.surahNumber}:${a.numberInSurah}`;
}

/**
 * Scores how well a sequence of spoken tokens aligns against a contiguous span of an ayah.
 */
function scoreSpanAgainstAyah(
  ayah: AlignmentAyah,
  ayahIdx: number,
  tokens: Token[],
  confidence: number | null,
  preferredStartWord = 0
): WindowMatchCandidate | null {
  if (!ayah || ayah.words.length === 0 || tokens.length === 0) return null;

  let best: WindowMatchCandidate | null = null;
  const maxStart = Math.max(0, ayah.words.length - 1);

  for (let start = 0; start <= maxStart; start++) {
    let wCursor = start;
    let matched = 0;
    let totalScore = 0;
    let misses = 0;
    let maxMisses = tokens.length <= 2 ? 0 : 1;

    for (let t = 0; t < tokens.length && wCursor < ayah.words.length; t++) {
      const m = scorePreparedWordMatch(getPrepared(ayah.words[wCursor]), tokens[t].norm, {
        strict: false,
        asrConfidence: confidence,
      });
      if (m.matched) {
        matched++;
        totalScore += m.score;
        wCursor++;
      } else if (
        wCursor + 1 < ayah.words.length &&
        t + 1 < tokens.length &&
        scorePreparedWordMatch(getPrepared(ayah.words[wCursor + 1]), tokens[t].norm, {
          strict: true,
          asrConfidence: confidence,
        }).matched
      ) {
        // Single skipped word inside phrase
        misses++;
        if (misses > maxMisses) break;
        matched++;
        totalScore += 0.65;
        wCursor += 2;
      } else {
        // Allow ignoring one stray filler token only after at least one match
        if (matched > 0 && misses < maxMisses) {
          misses++;
          continue;
        }
        break;
      }
    }

    if (matched === 0) continue;
    const avgScore = totalScore / matched;
    // Slight preference for starting at preferredStartWord or word 0 (restarting an ayah)
    const anchorBonus = start === preferredStartWord ? 0.14 : start === 0 ? 0.08 : 0;
    const effectiveTotal = totalScore + anchorBonus;

    if (!best || effectiveTotal > best.totalScore + 0.01) {
      best = {
        ayahIdx,
        startWordIdx: start,
        matchedCount: matched,
        endWordIdx: wCursor,
        avgScore,
        totalScore: effectiveTotal,
        contiguous: misses === 0,
      };
    }
  }

  return best;
}

/**
 * Picks the best hypothesis across ASR N-best alternatives using bidirectional alignment score + confidence.
 */
function selectBestHypothesis(
  hypotheses: Hypothesis[],
  ayahs: AlignmentAyah[],
  activeAyahIdx: number,
  activeWordIdx: number
): Hypothesis {
  if (hypotheses.length <= 1) return hypotheses[0];
  let bestHyp = hypotheses[0];
  let bestScore = -1;

  for (let i = 0; i < hypotheses.length; i++) {
    const h = hypotheses[i];
    const confWeight = typeof h.confidence === 'number' ? h.confidence : Math.max(0.45, 0.88 - i * 0.08);
    let alignScore = 0;
    const activeAyah = ayahs[activeAyahIdx];
    if (activeAyah) {
      const span = scoreSpanAgainstAyah(activeAyah, activeAyahIdx, h.tokens, h.confidence, activeWordIdx);
      if (span) alignScore = Math.max(alignScore, span.totalScore);
    }
    // Check lookback / lookahead slightly discounted so active ayah wins ties
    for (let d = 1; d <= 2; d++) {
      const prev = ayahs[activeAyahIdx - d];
      if (prev) {
        const s = scoreSpanAgainstAyah(prev, activeAyahIdx - d, h.tokens, h.confidence, 0);
        if (s && s.matchedCount >= 2) alignScore = Math.max(alignScore, s.totalScore * 0.92);
      }
      const next = ayahs[activeAyahIdx + d];
      if (next) {
        const s = scoreSpanAgainstAyah(next, activeAyahIdx + d, h.tokens, h.confidence, 0);
        if (s && s.matchedCount >= 2) alignScore = Math.max(alignScore, s.totalScore * 0.9);
      }
    }

    const combined = alignScore * 0.85 + confWeight * 0.35 + (i === 0 ? 0.05 : 0);
    if (combined > bestScore) {
      bestScore = combined;
      bestHyp = h;
    }
  }

  return bestHyp;
}

/**
 * Checks whether an ayah's word sequence is genuinely complete enough to advance.
 * This is the core guard against premature ayah advancement.
 */
function isAyahVerifiedComplete(ayah: AlignmentAyah): { complete: boolean; reason: string } {
  const n = ayah.words.length;
  if (n === 0) return { complete: true, reason: 'empty_ayah' };

  let matchedCount = 0;
  let resolvedCount = 0;
  for (const w of ayah.words) {
    if (w.status === 'correct' || w.status === 'uncertain') {
      matchedCount++;
      resolvedCount++;
    } else if (w.status === 'mistake') {
      resolvedCount++;
    }
  }

  // Must have attempted EVERY word through the end of the ayah (no trailing unrecited words!)
  const lastWord = ayah.words[n - 1];
  const lastWordResolved = lastWord.status !== 'unrecited' && lastWord.status !== 'active';
  if (!lastWordResolved) {
    return { complete: false, reason: 'final_word_not_yet_recited' };
  }

  // For very short ayahs (1-3 words), every word must be resolved and at least 1 matched (or >=2 for 3 words)
  if (n <= 3) {
    const minMatch = n === 1 ? 1 : n === 2 ? 1 : 2;
    if (resolvedCount === n && matchedCount >= minMatch) {
      return { complete: true, reason: 'short_ayah_verified' };
    }
    return { complete: false, reason: `short_ayah_insufficient_match_${matchedCount}/${n}` };
  }

  // For normal/long ayahs: all words resolved AND >= 65% genuinely matched/uncertain
  // AND the final word (or penultimate word) genuinely matched!
  const prevWord = ayah.words[n - 2];
  const endingVerified =
    lastWord.status === 'correct' ||
    lastWord.status === 'uncertain' ||
    prevWord.status === 'correct' ||
    prevWord.status === 'uncertain';
  const coverage = matchedCount / n;

  if (resolvedCount >= n && endingVerified && coverage >= 0.65) {
    return { complete: true, reason: `verified_${matchedCount}/${n}` };
  }

  return {
    complete: false,
    reason: `incomplete_resolved=${resolvedCount}/${n}_matched=${matchedCount}_ending=${endingVerified}`,
  };
}

/**
 * Checks if a spoken transcript starts with trailing words echoing the just-completed ayah.
 */
function stripCompletedAyahTailEcho(
  tokens: Token[],
  tailNorms: string[],
  elapsedMs: number
): { tokens: Token[]; dropped: number } {
  if (tailNorms.length === 0 || tokens.length === 0 || elapsedMs > 3200) {
    return { tokens, dropped: 0 };
  }
  const maxCheck = Math.min(tailNorms.length, tokens.length, 3);
  for (let len = maxCheck; len >= 1; len--) {
    const tailSlice = tailNorms.slice(tailNorms.length - len);
    let allMatch = true;
    for (let i = 0; i < len; i++) {
      if (tailSlice[i] !== tokens[i].norm) {
        allMatch = false;
        break;
      }
    }
    if (allMatch) {
      return { tokens: tokens.slice(len), dropped: len };
    }
  }
  return { tokens, dropped: 0 };
}

export function alignRecitationTranscript(input: AlignmentInput): AlignmentResult {
  const nowMs = input.nowMs ?? Date.now();
  const state = input.state;
  const events: AlignmentDiagEvent[] = [];

  const noop = (reason?: string, rejected = false): AlignmentResult => ({
    rejected,
    rejectionReason: reason,
    mutated: false,
    ayahs: input.ayahs,
    nextAyahIdx: input.activeAyahIdx,
    nextWordIdx: input.activeWordIdx,
    newMistakes: [],
    correctedWordKeys: [],
    verifiedCompletedAyahIdx: null,
    repeatedCompletedAyahIdx: null,
    pageCompleted: false,
    direction: 'stay',
    chosenTranscript: '',
    chosenConfidence: null,
    events,
  });

  // ---------------------------------------------------------------------------
  // 1. Stale generation / session / turn rejection
  // ---------------------------------------------------------------------------
  if (input.generationToken !== input.activeGenerationToken) {
    events.push({
      type: 'stale_callback_rejected',
      detail: `generation mismatch got=${input.generationToken} expected=${input.activeGenerationToken}`,
      ayah: input.activeAyahIdx,
      word: input.activeWordIdx,
    });
    return noop('stale_generation', true);
  }

  if (input.activeSessionId && input.sessionId && input.sessionId !== input.activeSessionId) {
    events.push({
      type: 'stale_callback_rejected',
      detail: `session mismatch got=${input.sessionId} expected=${input.activeSessionId}`,
      ayah: input.activeAyahIdx,
      word: input.activeWordIdx,
    });
    return noop('stale_session', true);
  }

  if (
    input.isFinal &&
    input.sessionId &&
    state.sessionId === input.sessionId &&
    input.turnId >= 0 &&
    input.turnId < state.lastAcceptedFinalTurnId
  ) {
    events.push({
      type: 'stale_callback_rejected',
      detail: `older turn final got=${input.turnId} last=${state.lastAcceptedFinalTurnId}`,
      ayah: input.activeAyahIdx,
      word: input.activeWordIdx,
    });
    return noop('stale_turn', true);
  }

  if (input.ayahs.length === 0 || input.activeAyahIdx >= input.ayahs.length) {
    return noop('no_active_ayah', false);
  }

  // Keep state metadata synchronized
  if (state.sessionId !== input.sessionId) {
    state.sessionId = input.sessionId;
    state.lastAcceptedFinalTurnId = -1;
    state.lastAcceptedFinalTurnKey = '';
  }
  state.generationToken = input.generationToken;

  // ---------------------------------------------------------------------------
  // 2. Build tokenized hypotheses with optional confidence scores
  // ---------------------------------------------------------------------------
  const hypotheses: Hypothesis[] = [];
  for (let i = 0; i < input.alternatives.length; i++) {
    const raw = (input.alternatives[i] || '').trim();
    if (!raw) continue;
    const tokens = tokenizeAlternative(raw);
    if (tokens.length === 0) continue;
    const conf =
      input.confidences && typeof input.confidences[i] === 'number' && Number.isFinite(input.confidences[i])
        ? Math.max(0, Math.min(1, input.confidences[i]))
        : null;
    hypotheses.push({
      raw,
      tokens,
      normJoin: tokens.map((t) => t.norm).join(' '),
      confidence: conf,
      index: i,
    });
  }

  if (hypotheses.length === 0) return noop('empty_transcript', false);

  const chosen = selectBestHypothesis(hypotheses, input.ayahs, input.activeAyahIdx, input.activeWordIdx);
  const confidence = chosen.confidence;

  // Log transcript receipt & confidence
  events.push({
    type: input.isFinal ? 'final_transcript' : 'partial_transcript',
    detail: `"${chosen.raw.slice(0, 80)}" (${chosen.tokens.length} tok, alt#${chosen.index})`,
    ayah: input.activeAyahIdx,
    word: input.activeWordIdx,
    confidence,
  });

  // ---------------------------------------------------------------------------
  // 3. Duplicate final / partial cursor deduplication
  // ---------------------------------------------------------------------------
  const finalTurnKey = `${input.sessionId}:${input.turnId}:${chosen.normJoin}`;
  if (input.isFinal) {
    if (
      state.lastAcceptedFinalTurnKey === finalTurnKey ||
      isLikelyDuplicateTranscript(state.lastFinalNorm, chosen.normJoin, nowMs - state.lastFinalAtMs)
    ) {
      events.push({
        type: 'duplicate_suppressed',
        detail: `suppressed duplicate final "${chosen.normJoin.slice(0, 60)}"`,
        ayah: input.activeAyahIdx,
        word: input.activeWordIdx,
      });
      return { ...noop('duplicate_final', false), chosenTranscript: chosen.raw, chosenConfidence: confidence };
    }
  } else {
    if (chosen.normJoin === state.lastPartialNorm) {
      return { ...noop('unchanged_partial', false), chosenTranscript: chosen.raw, chosenConfidence: confidence };
    }
  }

  // Build alt token lists so word-level matching can consult secondary hypotheses
  const altTokenLists = hypotheses.map((h) => h.tokens);

  // Determine start token index for incremental partial updates
  let startTokenIdx = 0;
  if (!input.isFinal) {
    if (
      state.lastPartialNorm &&
      chosen.normJoin.startsWith(state.lastPartialNorm) &&
      state.partialConsumedOffset < chosen.tokens.length
    ) {
      startTokenIdx = state.partialConsumedOffset;
    } else {
      state.partialConsumedOffset = 0;
    }
    state.lastPartialNorm = chosen.normJoin;
  }

  let tokensToProcess = chosen.tokens.slice(startTokenIdx);

  // Strip trailing echo of the just-completed ayah so it never bleeds into the next ayah
  if (input.activeWordIdx === 0 && input.activeAyahIdx > 0 && state.lastCompletedAyahIdx === input.activeAyahIdx - 1) {
    const stripped = stripCompletedAyahTailEcho(
      tokensToProcess,
      state.lastCompletedAyahTailTokens,
      nowMs - state.lastAyahAdvanceAtMs
    );
    if (stripped.dropped > 0) {
      events.push({
        type: 'duplicate_suppressed',
        detail: `dropped ${stripped.dropped} trailing echo token(s) from previous ayah`,
        ayah: input.activeAyahIdx,
        word: input.activeWordIdx,
      });
      tokensToProcess = stripped.tokens;
      startTokenIdx += stripped.dropped;
      if (tokensToProcess.length === 0) {
        if (input.isFinal) {
          state.lastAcceptedFinalTurnKey = finalTurnKey;
          state.lastFinalNorm = chosen.normJoin;
          state.lastFinalAtMs = nowMs;
        }
        return { ...noop('tail_echo_only', false), chosenTranscript: chosen.raw, chosenConfidence: confidence };
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Bidirectional Window Detection (Repeat / Backward Revision / Forward Skip)
  // ---------------------------------------------------------------------------
  let aIdx = input.activeAyahIdx;
  let wIdx = input.activeWordIdx;
  let direction: AlignmentDirection = 'stay';
  let mutated = false;
  let verifiedCompletedAyahIdx: number | null = null;
  let repeatedCompletedAyahIdx: number | null = null;
  const newMistakes: AlignmentMistake[] = [];
  const correctedWordKeys: string[] = [];

  const nextAyahs = input.ayahs.slice();
  const ensureMutable = (idx: number): AlignmentAyah => {
    if (nextAyahs[idx] === input.ayahs[idx]) {
      nextAyahs[idx] = { ...input.ayahs[idx], words: input.ayahs[idx].words.slice() };
    }
    return nextAyahs[idx];
  };

  const activeAyah = nextAyahs[aIdx];
  const activeSpan = activeAyah
    ? scoreSpanAgainstAyah(activeAyah, aIdx, tokensToProcess, confidence, wIdx)
    : null;
  const activeWordFirstMatch =
    activeAyah && activeAyah.words[wIdx] && tokensToProcess[0]
      ? scorePreparedWordMatch(getPrepared(activeAyah.words[wIdx]), tokensToProcess[0].norm, {
          strict: false,
          asrConfidence: confidence,
        })
      : { matched: false, score: 0, matchType: 'none' as const, isUncertain: false };

  // 4a. Check backward window (repeating / revising previous 1..3 ayahs)
  let bestBack: WindowMatchCandidate | null = null;
  const minLookback = Math.max(0, aIdx - MAX_LOOKBACK_AYAHS);
  for (let pIdx = aIdx - 1; pIdx >= minLookback; pIdx--) {
    const candidate = scoreSpanAgainstAyah(nextAyahs[pIdx], pIdx, tokensToProcess, confidence, 0);
    if (!candidate) continue;
    const minReq = nextAyahs[pIdx].words.length <= 3 ? Math.min(2, nextAyahs[pIdx].words.length) : 2;
    const strongEnough =
      candidate.matchedCount >= minReq &&
      candidate.avgScore >= 0.78 &&
      (!bestBack || candidate.totalScore > bestBack.totalScore);
    if (strongEnough) bestBack = candidate;
  }

  // Only jump backward if the previous ayah unmistakably beats the active ayah match
  const activeStrong =
    (activeWordFirstMatch.matched && activeWordFirstMatch.score >= 0.78) ||
    (activeSpan !== null && activeSpan.startWordIdx === wIdx && activeSpan.matchedCount >= 2);

  if (
    bestBack &&
    !activeStrong &&
    (!activeSpan || bestBack.totalScore > activeSpan.totalScore + 0.45) &&
    tokensToProcess.length >= 2
  ) {
    const prevAyah = nextAyahs[bestBack.ayahIdx];
    const wasCompleted = prevAyah.isRecited || state.completedAyahKeys.has(ayahKey(prevAyah));
    ensureMutable(aIdx).isActive = false;
    aIdx = bestBack.ayahIdx;
    wIdx = bestBack.startWordIdx;
    ensureMutable(aIdx).isActive = true;
    mutated = true;
    direction = wasCompleted ? 'repeat_ayah' : 'backward';
    if (wasCompleted) repeatedCompletedAyahIdx = aIdx;

    events.push({
      type: wasCompleted ? 'ayah_repeat' : 'backward_move',
      detail: `moved to Ayah ${prevAyah.numberInSurah} word ${wIdx + 1} (matched ${bestBack.matchedCount}, score=${bestBack.totalScore.toFixed(2)})`,
      ayah: aIdx,
      word: wIdx,
      confidence,
    });
  } else if (
    // 4b. Check intentional forward skip (lookahead 1..2 ayahs) — requires strong multi-word confirmation
    !activeStrong &&
    tokensToProcess.length >= 2 &&
    input.isFinal
  ) {
    let bestFwd: WindowMatchCandidate | null = null;
    const maxLookahead = Math.min(nextAyahs.length - 1, aIdx + MAX_LOOKAHEAD_AYAHS);
    for (let nIdx = aIdx + 1; nIdx <= maxLookahead; nIdx++) {
      const candidate = scoreSpanAgainstAyah(nextAyahs[nIdx], nIdx, tokensToProcess, confidence, 0);
      if (!candidate) continue;
      const isShort = nextAyahs[nIdx].words.length <= 3;
      const reqCount = isShort ? Math.min(2, nextAyahs[nIdx].words.length) : 2;
      if (
        candidate.matchedCount >= reqCount &&
        candidate.startWordIdx <= 1 &&
        candidate.avgScore >= 0.8 &&
        (!bestFwd || candidate.totalScore > bestFwd.totalScore)
      ) {
        bestFwd = candidate;
      }
    }

    if (bestFwd && (!activeSpan || bestFwd.totalScore > activeSpan.totalScore + 0.55)) {
      const targetAyah = nextAyahs[bestFwd.ayahIdx];
      ensureMutable(aIdx).isActive = false;
      aIdx = bestFwd.ayahIdx;
      wIdx = bestFwd.startWordIdx;
      ensureMutable(aIdx).isActive = true;
      mutated = true;
      direction = 'forward_skip';
      events.push({
        type: 'forward_skip',
        detail: `skipped forward to Ayah ${targetAyah.numberInSurah} word ${wIdx + 1} (matched ${bestFwd.matchedCount}, score=${bestFwd.totalScore.toFixed(2)})`,
        ayah: aIdx,
        word: wIdx,
        confidence,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 5. Intra-Ayah Phrase Restart / Word Repetition Detection
  // ---------------------------------------------------------------------------
  if (direction === 'stay' && wIdx > 0 && tokensToProcess.length >= 1) {
    const currentAyah = nextAyahs[aIdx];
    const notMatchingCurrent = !activeWordFirstMatch.matched;

    // 5a. Restarting current ayah from word 0 (or repeating a phrase of >= 2 words earlier in this ayah)
    if (notMatchingCurrent && tokensToProcess.length >= 2) {
      const restartSpan = scoreSpanAgainstAyah(currentAyah, aIdx, tokensToProcess, confidence, 0);
      if (
        restartSpan &&
        restartSpan.startWordIdx < wIdx &&
        restartSpan.matchedCount >= 2 &&
        restartSpan.avgScore >= 0.78
      ) {
        wIdx = restartSpan.startWordIdx;
        events.push({
          type: 'word_repeat',
          detail: `restarted/repeated phrase inside Ayah ${currentAyah.numberInSurah} from word ${wIdx + 1} (no penalty)`,
          ayah: aIdx,
          word: wIdx,
          confidence,
        });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 6. Token-by-Token Alignment inside the Resolved Active Ayah
  // ---------------------------------------------------------------------------
  const targetAyahIdx = aIdx;
  let highestLocalConsumed = 0;

  for (let tPos = 0; tPos < tokensToProcess.length; tPos++) {
    const ayah = nextAyahs[aIdx];
    if (!ayah || ayah.words.length === 0) break;

    const spokenPrimary = tokensToProcess[tPos];
    const globalTPos = startTokenIdx + tPos;

    // Build candidate list from all N-best hypotheses at matching offset
    const candidates: Array<{ raw: string; norm: string; conf: number | null }> = [
      { raw: spokenPrimary.raw, norm: spokenPrimary.norm, conf: confidence },
    ];
    for (let hIdx = 0; hIdx < altTokenLists.length; hIdx++) {
      const list = altTokenLists[hIdx];
      if (hIdx === chosen.index) continue;
      const altTok = list[globalTPos];
      if (altTok && altTok.norm !== spokenPrimary.norm) {
        candidates.push({
          raw: altTok.raw,
          norm: altTok.norm,
          conf:
            input.confidences && typeof input.confidences[hIdx] === 'number'
              ? input.confidences[hIdx]
              : null,
        });
      }
    }

    // 6a. Self-correction of ANY earlier mistake/uncertain word inside this ayah
    let selfCorrected = false;
    const lookbackStart = Math.max(0, wIdx - 4);
    for (let prevIdx = wIdx - 1; prevIdx >= lookbackStart; prevIdx--) {
      const prevWord = ayah.words[prevIdx];
      if (!prevWord || (prevWord.status !== 'mistake' && prevWord.status !== 'uncertain')) continue;
      const prepPrev = getPrepared(prevWord);
      let bestMatch: ScoredWordMatch | null = null;
      let matchedRaw = spokenPrimary.raw;
      for (const c of candidates) {
        const res = scorePreparedWordMatch(prepPrev, c.norm, {
          strict: prevWord.status === 'mistake',
          asrConfidence: c.conf,
        });
        if (res.matched && (!bestMatch || res.score > bestMatch.score)) {
          bestMatch = res;
          matchedRaw = c.raw;
        }
      }
      if (bestMatch && (!bestMatch.isUncertain || input.isFinal)) {
        const mut = ensureMutable(aIdx);
        mut.words[prevIdx] = {
          ...prevWord,
          status: bestMatch.isUncertain ? 'uncertain' : 'correct',
          detectedSpoken: matchedRaw,
          problemReason: undefined,
          tajweedTip: undefined,
        };
        if (mut.words[prevIdx].status === 'correct') {
          correctedWordKeys.push(`${aIdx}_${prevIdx}`);
          events.push({
            type: 'self_correction',
            detail: `corrected Ayah ${mut.numberInSurah} word ${prevIdx + 1} (${bestMatch.matchType})`,
            ayah: aIdx,
            word: prevIdx,
            confidence: bestMatch.score,
          });
        }
        state.lastMatchedWordAtMs = nowMs;
        state.lastMatchedWordNorm = prevWord.normalized;
        state.lastMatchedAyahIdx = aIdx;
        mutated = true;
        highestLocalConsumed = tPos + 1;
        selfCorrected = true;
        break;
      }
    }
    if (selfCorrected) continue;

    // 6b. If we're at the end of the ayah waiting for final verification, check if user repeated the final word
    if (wIdx >= ayah.words.length) {
      const lastWord = ayah.words[ayah.words.length - 1];
      const matchLast = candidates.some((c) =>
        scorePreparedWordMatch(getPrepared(lastWord), c.norm, { strict: false, asrConfidence: c.conf }).matched
      );
      if (matchLast) {
        highestLocalConsumed = tPos + 1;
        continue;
      }
      // Do NOT spill into the next ayah mid-utterance — break and let final verification handle it
      break;
    }

    const expectedWord = ayah.words[wIdx];
    const prepared = getPrepared(expectedWord);

    // 6c. Match against the current expected word across N-best hypotheses
    let bestCurrent: ScoredWordMatch | null = null;
    let bestCurrentRaw = spokenPrimary.raw;
    for (const c of candidates) {
      const m = scorePreparedWordMatch(prepared, c.norm, { strict: false, asrConfidence: c.conf });
      if (m.matched && (!bestCurrent || m.score > bestCurrent.score)) {
        bestCurrent = m;
        bestCurrentRaw = c.raw;
      }
    }

    if (bestCurrent) {
      const mut = ensureMutable(aIdx);
      // Partial low-confidence / phonetic matches stay 'uncertain' until confirmed
      // Final phonetic/fuzzy matches with very low confidence also stay 'uncertain' instead of false red!
      const newStatus: AliyahWordStatus = bestCurrent.isUncertain ? 'uncertain' : 'correct';
      mut.words[wIdx] = {
        ...expectedWord,
        status: newStatus,
        detectedSpoken: bestCurrentRaw,
        problemReason: undefined,
        tajweedTip: undefined,
      };
      if (expectedWord.status === 'mistake' && newStatus === 'correct') {
        correctedWordKeys.push(`${aIdx}_${wIdx}`);
        events.push({
          type: 'self_correction',
          detail: `corrected active Ayah ${mut.numberInSurah} word ${wIdx + 1}`,
          ayah: aIdx,
          word: wIdx,
          confidence: bestCurrent.score,
        });
      }
      if (newStatus === 'uncertain') {
        events.push({
          type: 'uncertain_word',
          detail: `Ayah ${mut.numberInSurah} word ${wIdx + 1} (${bestCurrent.matchType}, score=${bestCurrent.score.toFixed(2)})`,
          ayah: aIdx,
          word: wIdx,
          confidence: bestCurrent.score,
        });
      }
      state.lastMatchedWordAtMs = nowMs;
      state.lastMatchedWordNorm = expectedWord.normalized;
      state.lastMatchedAyahIdx = aIdx;
      mutated = true;
      highestLocalConsumed = tPos + 1;
      wIdx++;
      continue;
    }

    // 6d. Ignore opening Isti'adha / Basmala gracefully on Ayah 1
    const atOpening = (aIdx === 0 && wIdx === 0) || (wIdx === 0 && ayah.numberInSurah === 1);
    if (atOpening && isOpeningDevotionalWord(spokenPrimary.raw)) {
      highestLocalConsumed = tPos + 1;
      continue;
    }

    // 6e. Word repetition tolerance (repeating the previous 1–2 words never creates a mistake!)
    let isRepeat = false;
    for (let rBack = 1; rBack <= Math.min(2, wIdx); rBack++) {
      const rw = ayah.words[wIdx - rBack];
      if (!rw) continue;
      if (
        candidates.some((c) =>
          scorePreparedWordMatch(getPrepared(rw), c.norm, { strict: true, asrConfidence: c.conf }).matched
        )
      ) {
        isRepeat = true;
        events.push({
          type: 'word_repeat',
          detail: `repeated word ${wIdx - rBack + 1} in Ayah ${ayah.numberInSurah} (no penalty)`,
          ayah: aIdx,
          word: wIdx - rBack,
          confidence,
        });
        break;
      }
    }
    if (
      !isRepeat &&
      nowMs - state.lastMatchedWordAtMs < 4000 &&
      state.lastMatchedWordNorm &&
      candidates.some((c) => c.norm === state.lastMatchedWordNorm)
    ) {
      isRepeat = true;
    }
    if (isRepeat) {
      highestLocalConsumed = tPos + 1;
      continue;
    }

    // 6f. Single-word lookahead inside the SAME ayah (skipped word detection)
    if (wIdx + 1 < ayah.words.length) {
      const nextWord = ayah.words[wIdx + 1];
      const nextPrep = getPrepared(nextWord);
      let nextHit: ScoredWordMatch | null = null;
      let nextRaw = spokenPrimary.raw;
      for (const c of candidates) {
        const m = scorePreparedWordMatch(nextPrep, c.norm, { strict: true, asrConfidence: c.conf });
        if (m.matched && (!nextHit || m.score > nextHit.score)) {
          nextHit = m;
          nextRaw = c.raw;
        }
      }

      if (nextHit) {
        const mut = ensureMutable(aIdx);
        if (input.isFinal) {
          // Only commit a confirmed skipped/mistake word on finalized recognition
          const diag = diagnoseTajweedDiscrepancy(expectedWord.arabic, '(Skipped)');
          mut.words[wIdx] = {
            ...expectedWord,
            status: 'mistake',
            detectedSpoken: '(Skipped)',
            problemReason: diag.reason,
            tajweedTip: diag.tip,
          };
          newMistakes.push({
            id: `${expectedWord.id}_${nowMs}`,
            wordIndex: wIdx,
            ayahIdx: aIdx,
            expectedWord: expectedWord.arabic,
            spokenWord: '(Skipped)',
            problemReason: diag.reason,
            tajweedTip: diag.tip,
            ayahNumberInSurah: mut.numberInSurah,
            surahNumber: mut.surahNumber,
            surahName: mut.surahEnglishName,
            pageNumber: input.pageNumber,
            timestamp: nowMs,
          });
        } else {
          // On partial recognition, keep the skipped word 'uncertain' (never prematurely red!)
          mut.words[wIdx] = {
            ...expectedWord,
            status: 'uncertain',
            detectedSpoken: spokenPrimary.raw,
          };
        }

        mut.words[wIdx + 1] = {
          ...nextWord,
          status: nextHit.isUncertain ? 'uncertain' : 'correct',
          detectedSpoken: nextRaw,
          problemReason: undefined,
          tajweedTip: undefined,
        };
        state.lastMatchedWordAtMs = nowMs;
        state.lastMatchedWordNorm = nextWord.normalized;
        state.lastMatchedAyahIdx = aIdx;
        mutated = true;
        highestLocalConsumed = tPos + 1;
        wIdx += 2;
        events.push({
          type: 'alignment_decision',
          detail: `skipped word ${wIdx - 1} -> matched word ${wIdx} (${input.isFinal ? 'final' : 'provisional'})`,
          ayah: aIdx,
          word: wIdx - 1,
          confidence: nextHit.score,
        });
        continue;
      }
    }

    // 6g. Unmatched token: partial -> remain pending/uncertain; final -> flag mistake only if reliable
    if (!input.isFinal) {
      // Do NOT advance past an unmatched partial token — leave it pending so reciter can finish the word!
      if (expectedWord.status === 'unrecited') {
        const mut = ensureMutable(aIdx);
        mut.words[wIdx] = {
          ...expectedWord,
          status: 'uncertain',
          detectedSpoken: spokenPrimary.raw,
        };
        mutated = true;
      }
      break;
    }

    // Finalized mismatch with sufficient length & non-tiny confidence
    const hasReliableConf = confidence === null || confidence >= 0.45;
    if (spokenPrimary.norm.length >= 2) {
      const mut = ensureMutable(aIdx);
      if (hasReliableConf) {
        const diag = diagnoseTajweedDiscrepancy(expectedWord.arabic, spokenPrimary.raw);
        mut.words[wIdx] = {
          ...expectedWord,
          status: 'mistake',
          detectedSpoken: spokenPrimary.raw,
          problemReason: diag.reason,
          tajweedTip: diag.tip,
        };
        newMistakes.push({
          id: `${expectedWord.id}_${nowMs}`,
          wordIndex: wIdx,
          ayahIdx: aIdx,
          expectedWord: expectedWord.arabic,
          spokenWord: spokenPrimary.raw,
          problemReason: diag.reason,
          tajweedTip: diag.tip,
          ayahNumberInSurah: mut.numberInSurah,
          surahNumber: mut.surahNumber,
          surahName: mut.surahEnglishName,
          pageNumber: input.pageNumber,
          timestamp: nowMs,
        });
      } else {
        // Low ASR confidence mismatch stays 'uncertain' instead of penalizing the reciter!
        mut.words[wIdx] = {
          ...expectedWord,
          status: 'uncertain',
          detectedSpoken: spokenPrimary.raw,
        };
        events.push({
          type: 'uncertain_word',
          detail: `low-confidence mismatch kept uncertain at Ayah ${mut.numberInSurah} word ${wIdx + 1}`,
          ayah: aIdx,
          word: wIdx,
          confidence,
        });
      }
      mutated = true;
      highestLocalConsumed = tPos + 1;
      wIdx++;
    }
  }

  // ---------------------------------------------------------------------------
  // 7. Verified Ayah Completion (STRICT: FINAL results ONLY!)
  // ---------------------------------------------------------------------------
  let pageCompleted = false;
  const activeAfter = nextAyahs[targetAyahIdx];

  if (input.isFinal && activeAfter) {
    const check = isAyahVerifiedComplete(activeAfter);
    if (check.complete) {
      const key = ayahKey(activeAfter);
      const alreadyCompleted = state.completedAyahKeys.has(key);
      const mut = ensureMutable(targetAyahIdx);
      mut.isRecited = true;
      mut.isActive = false;

      state.completedAyahKeys.add(key);
      state.lastCompletedAyahIdx = targetAyahIdx;
      state.lastCompletedAyahTailTokens = mut.words
        .slice(-3)
        .map((w) => w.normalized)
        .filter((s) => s.length > 0);
      state.lastAyahAdvanceAtMs = nowMs;

      if (alreadyCompleted) {
        repeatedCompletedAyahIdx = targetAyahIdx;
        direction = 'repeat_ayah';
        events.push({
          type: 'ayah_repeat',
          detail: `completed repeat of Ayah ${mut.numberInSurah} without duplicating progress`,
          ayah: targetAyahIdx,
          confidence,
        });
      } else {
        verifiedCompletedAyahIdx = targetAyahIdx;
        direction = 'advance';
        events.push({
          type: 'ayah_verified_complete',
          detail: `Ayah ${mut.numberInSurah} verified (${check.reason})`,
          ayah: targetAyahIdx,
          confidence,
        });
      }

      aIdx = targetAyahIdx + 1;
      wIdx = 0;
      if (aIdx < nextAyahs.length) {
        ensureMutable(aIdx).isActive = true;
      } else {
        pageCompleted = true;
      }
      mutated = true;
    } else if (wIdx >= activeAfter.words.length) {
      // Keep cursor pinned on last word rather than silently advancing an unverified ayah!
      wIdx = Math.max(0, activeAfter.words.length - 1);
      events.push({
        type: 'alignment_decision',
        detail: `held Ayah ${activeAfter.numberInSurah} — not verified complete (${check.reason})`,
        ayah: targetAyahIdx,
        word: wIdx,
        confidence,
      });
    }
  } else if (!input.isFinal && activeAfter && wIdx >= activeAfter.words.length) {
    // CRITICAL FIX: Partial recognition NEVER advances the ayah! Pin cursor on last word.
    wIdx = Math.max(0, activeAfter.words.length - 1);
    events.push({
      type: 'alignment_decision',
      detail: `provisional end of Ayah ${activeAfter.numberInSurah} — awaiting final confirmation`,
      ayah: targetAyahIdx,
      word: wIdx,
      confidence,
    });
  }

  // ---------------------------------------------------------------------------
  // 8. Commit cursor tracking state
  // ---------------------------------------------------------------------------
  if (input.isFinal) {
    state.lastAcceptedFinalTurnId = Math.max(state.lastAcceptedFinalTurnId, input.turnId);
    state.lastAcceptedFinalTurnKey = finalTurnKey;
    state.lastFinalNorm = chosen.normJoin;
    state.lastFinalAtMs = nowMs;
    state.lastFinalTokens = chosen.tokens.map((t) => t.norm);
    state.partialConsumedOffset = 0;
    state.lastPartialNorm = '';
  } else {
    state.partialConsumedOffset = startTokenIdx + highestLocalConsumed;
  }

  return {
    rejected: false,
    mutated,
    ayahs: mutated ? nextAyahs : input.ayahs,
    nextAyahIdx: aIdx,
    nextWordIdx: wIdx,
    newMistakes,
    correctedWordKeys,
    verifiedCompletedAyahIdx,
    repeatedCompletedAyahIdx,
    pageCompleted,
    direction,
    chosenTranscript: chosen.raw,
    chosenConfidence: confidence,
    events,
  };
}
