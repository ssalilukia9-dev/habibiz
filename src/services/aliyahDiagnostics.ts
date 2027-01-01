/**
 * Structured, privacy-safe diagnostic logger for Aliyah Memorise.
 *
 * Logs recognition lifecycle, turns, breathing pauses, alignment decisions,
 * repetitions, self-corrections, backward/forward navigation, and stale
 * callback rejections into a bounded in-memory ring buffer.
 *
 * PRIVACY: Never pass raw audio buffers, API keys, emails, or PII into this logger.
 */

export type AliyahDiagEventType =
  | 'mic_start'
  | 'mic_stop'
  | 'mic_pause'
  | 'mic_resume'
  | 'lifecycle_pause'
  | 'lifecycle_resume'
  | 'turn_start'
  | 'turn_end'
  | 'rearm'
  | 'breathing_pause'
  | 'error'
  | 'partial_transcript'
  | 'final_transcript'
  | 'confidence'
  | 'alignment_decision'
  | 'backward_move'
  | 'forward_skip'
  | 'ayah_repeat'
  | 'word_repeat'
  | 'self_correction'
  | 'stale_callback_rejected'
  | 'duplicate_suppressed'
  | 'surah_change'
  | 'page_change'
  | 'ayah_verified_complete'
  | 'uncertain_word';

export interface AliyahDiagEntry {
  ts: number;
  type: AliyahDiagEventType;
  sessionId?: string;
  turnId?: number;
  gen?: number;
  ayah?: number;
  word?: number;
  confidence?: number | null;
  detail: string;
}

const MAX_DIAG_ENTRIES = 320;
const entries: AliyahDiagEntry[] = [];
let consoleMirrorEnabled = false;

function sanitizeDetail(detail: string): string {
  // Defensive cap to keep memory tiny on low-end Android devices
  if (detail.length <= 240) return detail;
  return detail.slice(0, 237) + '...';
}

export function logAliyahDiag(
  type: AliyahDiagEventType,
  detail: string,
  meta?: Omit<AliyahDiagEntry, 'ts' | 'type' | 'detail'>
): void {
  const entry: AliyahDiagEntry = {
    ts: Date.now(),
    type,
    detail: sanitizeDetail(detail),
    ...(meta || {}),
  };

  entries.push(entry);
  if (entries.length > MAX_DIAG_ENTRIES) {
    entries.splice(0, entries.length - MAX_DIAG_ENTRIES);
  }

  if (consoleMirrorEnabled && typeof console !== 'undefined' && typeof console.debug === 'function') {
    console.debug(
      `[AliyahDiag] ${type}${entry.sessionId ? ` s=${entry.sessionId}` : ''}${
        entry.turnId !== undefined ? ` t=${entry.turnId}` : ''
      }${entry.gen !== undefined ? ` g=${entry.gen}` : ''}${
        entry.ayah !== undefined ? ` a=${entry.ayah}` : ''
      }${entry.word !== undefined ? ` w=${entry.word}` : ''}: ${entry.detail}`
    );
  }
}

export function setAliyahDiagConsoleMirror(enabled: boolean): void {
  consoleMirrorEnabled = Boolean(enabled);
}

export function getAliyahDiagEvents(): AliyahDiagEntry[] {
  return entries.slice();
}

export function clearAliyahDiagEvents(): void {
  entries.length = 0;
}

export function formatAliyahDiagReport(limit = 80): string {
  const slice = entries.slice(-Math.max(1, Math.min(MAX_DIAG_ENTRIES, limit)));
  return slice
    .map((e) => {
      const iso = new Date(e.ts).toISOString().slice(11, 23);
      const tags: string[] = [];
      if (e.sessionId) tags.push(`s=${e.sessionId}`);
      if (e.turnId !== undefined) tags.push(`t=${e.turnId}`);
      if (e.gen !== undefined) tags.push(`g=${e.gen}`);
      if (e.ayah !== undefined) tags.push(`a=${e.ayah}`);
      if (e.word !== undefined) tags.push(`w=${e.word}`);
      if (typeof e.confidence === 'number') tags.push(`c=${e.confidence.toFixed(2)}`);
      return `${iso} [${e.type}]${tags.length ? ' (' + tags.join(' ') + ')' : ''} ${e.detail}`;
    })
    .join('\n');
}

// Expose read-only inspection hook on window for ADB / Chrome DevTools troubleshooting
if (typeof window !== 'undefined') {
  (window as any).__aliyahDiag = {
    getEvents: getAliyahDiagEvents,
    formatReport: formatAliyahDiagReport,
    clear: clearAliyahDiagEvents,
    setConsoleMirror: setAliyahDiagConsoleMirror,
  };
}
