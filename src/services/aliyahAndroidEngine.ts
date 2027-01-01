/**
 * Continuous recitation engine bridge for the Android-first Aliyah Memorise page.
 *
 * - On Android APK / AAB: bridges to SanctuaryAliyahEngine.java using structured
 *   session/turn/confidence JSON envelopes and lifecycle-safe pause/resume.
 * - On Web / PWA browsers: runs a continuous Web SpeechRecognition session with
 *   visibilitychange auto-suspend/resume, turn IDs, and confidence forwarding.
 */

import { logAliyahDiag } from './aliyahDiagnostics.ts';

export type AliyahEngineState = 'idle' | 'listening' | 'reciting' | 'breathing' | 'paused' | 'stopped';

export interface AliyahTranscriptMeta {
  sessionId: string;
  turnId: number;
  seq: number;
  confidences?: number[];
  ts: number;
}

export interface AliyahEngineHandlers {
  onState?: (state: AliyahEngineState) => void;
  onPartial?: (alternatives: string[], meta?: AliyahTranscriptMeta) => void;
  onFinal?: (alternatives: string[], meta?: AliyahTranscriptMeta) => void;
  onRms?: (level0to100: number) => void;
  onError?: (code: string) => void;
}

interface AliyahBridgeMethods {
  hasAliyahEngine?: () => boolean;
  startAliyahSession?: (lang: string) => boolean;
  getAliyahSessionId?: () => string;
  pauseAliyahSession?: () => void;
  resumeAliyahSession?: () => void;
  stopAliyahSession?: () => void;
  hasMicPermission?: () => boolean;
  requestMicPermission?: () => void;
}

function getBridge(): AliyahBridgeMethods | null {
  if (typeof window === 'undefined') return null;
  const b = (window as any).AndroidAudioBridge;
  return b ? (b as AliyahBridgeMethods) : null;
}

interface ParsedEnvelope {
  alternatives: string[];
  meta: AliyahTranscriptMeta;
}

function parseEnvelope(raw: any, fallbackSessionId: string, fallbackTurnId: number): ParsedEnvelope | null {
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (Array.isArray(parsed)) {
      const alts = parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
      if (alts.length === 0) return null;
      return {
        alternatives: alts,
        meta: {
          sessionId: fallbackSessionId,
          turnId: fallbackTurnId,
          seq: 0,
          ts: Date.now(),
        },
      };
    }
    if (parsed && typeof parsed === 'object' && Array.isArray(parsed.alternatives)) {
      const alts: string[] = [];
      const confs: number[] = [];
      const rawConfs = Array.isArray(parsed.confidences) ? parsed.confidences : [];
      for (let i = 0; i < parsed.alternatives.length; i++) {
        const item = parsed.alternatives[i];
        if (typeof item === 'string' && item.trim().length > 0) {
          alts.push(item.trim());
          const c = Number(rawConfs[i]);
          confs.push(Number.isFinite(c) && c >= 0 && c <= 1 ? c : -1);
        }
      }
      if (alts.length === 0) return null;
      const hasValidConf = confs.some((c) => c >= 0);
      return {
        alternatives: alts,
        meta: {
          sessionId: typeof parsed.sessionId === 'string' && parsed.sessionId ? parsed.sessionId : fallbackSessionId,
          turnId: typeof parsed.turnId === 'number' ? parsed.turnId : fallbackTurnId,
          seq: typeof parsed.seq === 'number' ? parsed.seq : 0,
          confidences: hasValidConf ? confs.map((c) => (c >= 0 ? c : NaN)) : undefined,
          ts: typeof parsed.ts === 'number' ? parsed.ts : Date.now(),
        },
      };
    }
  } catch {}
  return null;
}

class AliyahAndroidEngineController {
  private handlers: AliyahEngineHandlers | null = null;
  private mode: 'native' | 'web' | 'none' = 'none';
  private active = false;
  private paused = false; // Manual Waqf pause (or Qari pause)
  private pausedByVisibility = false; // Web tab hidden auto-pause
  private activeSessionId = '';
  private webTurnCounter = 0;
  private webRec: any = null;
  private webRestartTimer: any = null;
  private webLang = 'ar-SA';
  private webErrorStreak = 0;
  private webPulseTimer: any = null;
  private lastNativeRms = -1;
  private lastNativeState: AliyahEngineState = 'idle';
  private startSequence = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      (window as any).__onAliyahEngineState = (st: string) => {
        if (this.mode !== 'native') return;
        const normalized = (st || 'listening') as AliyahEngineState;
        if (normalized === 'breathing' && this.lastNativeState !== 'breathing') {
          logAliyahDiag('breathing_pause', 'native breathing/waqf turn transition', {
            sessionId: this.activeSessionId,
          });
        }
        if (normalized === 'paused' && !this.paused) {
          logAliyahDiag('lifecycle_pause', 'native activity paused session cleanly', {
            sessionId: this.activeSessionId,
          });
        }
        if (normalized === 'listening' && this.lastNativeState === 'paused' && !this.paused) {
          logAliyahDiag('lifecycle_resume', 'native activity resumed session cleanly', {
            sessionId: this.activeSessionId,
          });
        }
        this.lastNativeState = normalized;
        this.handlers?.onState?.(normalized);
      };

      (window as any).__onAliyahEnginePartial = (raw: string) => {
        if (this.mode !== 'native' || !this.active) return;
        const env = parseEnvelope(raw, this.activeSessionId, 0);
        if (!env) return;
        if (this.activeSessionId && env.meta.sessionId && env.meta.sessionId !== this.activeSessionId) {
          logAliyahDiag('stale_callback_rejected', `native partial from ${env.meta.sessionId}`, {
            sessionId: this.activeSessionId,
            turnId: env.meta.turnId,
          });
          return;
        }
        this.handlers?.onPartial?.(env.alternatives, env.meta);
      };

      (window as any).__onAliyahEngineFinal = (raw: string) => {
        if (this.mode !== 'native' || !this.active) return;
        const env = parseEnvelope(raw, this.activeSessionId, 0);
        if (!env) return;
        if (this.activeSessionId && env.meta.sessionId && env.meta.sessionId !== this.activeSessionId) {
          logAliyahDiag('stale_callback_rejected', `native final from ${env.meta.sessionId}`, {
            sessionId: this.activeSessionId,
            turnId: env.meta.turnId,
          });
          return;
        }
        this.handlers?.onFinal?.(env.alternatives, env.meta);
      };

      (window as any).__onAliyahEngineRms = (raw: string | number) => {
        if (this.mode !== 'native' || !this.active) return;
        const num = Math.max(0, Math.min(100, Math.round(Number(raw) || 0)));
        if (Math.abs(num - this.lastNativeRms) < 8 && num !== 0) return;
        this.lastNativeRms = num;
        this.handlers?.onRms?.(num);
      };

      (window as any).__onAliyahEngineError = (code: string) => {
        if (this.mode !== 'native') return;
        const errCode = String(code || 'error');
        logAliyahDiag('error', `native error=${errCode}`, { sessionId: this.activeSessionId });
        this.handlers?.onError?.(errCode);
      };

      // Lifecycle recovery for Web Speech mode (mirrors Android onActivityPause/Resume)
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (this.mode !== 'web' || !this.active) return;
          if (document.hidden) {
            if (!this.paused && !this.pausedByVisibility) {
              this.pausedByVisibility = true;
              logAliyahDiag('lifecycle_pause', 'web tab hidden — suspending recognition turn', {
                sessionId: this.activeSessionId,
              });
              this.cancelWebRecognition();
              this.handlers?.onState?.('paused');
            }
          } else if (this.pausedByVisibility && !this.paused) {
            this.pausedByVisibility = false;
            logAliyahDiag('lifecycle_resume', 'web tab visible — resuming recognition cleanly', {
              sessionId: this.activeSessionId,
            });
            this.startWebRecognition();
            this.handlers?.onState?.('listening');
          }
        });
      }
    }
  }

  public getActiveSessionId(): string {
    return this.activeSessionId;
  }

  public isAndroidNativeAvailable(): boolean {
    const b = getBridge();
    try {
      return Boolean(b?.hasAliyahEngine && b.hasAliyahEngine());
    } catch {
      return false;
    }
  }

  public isWebSpeechAvailable(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
  }

  public getActiveBackend(): 'android-native' | 'web-continuous' | 'unavailable' {
    if (this.isAndroidNativeAvailable()) return 'android-native';
    if (this.isWebSpeechAvailable()) return 'web-continuous';
    return 'unavailable';
  }

  public async ensureMicPermission(): Promise<boolean> {
    const b = getBridge();
    if (b?.hasMicPermission && b.requestMicPermission) {
      if (b.hasMicPermission()) return true;
      return new Promise<boolean>((resolve) => {
        const prev = (window as any).__onAndroidMicPermission;
        const timer = setTimeout(() => {
          (window as any).__onAndroidMicPermission = prev;
          resolve(Boolean(b.hasMicPermission?.()));
        }, 15000);
        (window as any).__onAndroidMicPermission = (status: string) => {
          clearTimeout(timer);
          if (typeof prev === 'function') prev(status);
          (window as any).__onAndroidMicPermission = prev;
          resolve(status === 'granted');
        };
        try {
          b.requestMicPermission?.();
        } catch {
          clearTimeout(timer);
          (window as any).__onAndroidMicPermission = prev;
          resolve(false);
        }
      });
    }
    return true;
  }

  public async start(lang: string, handlers: AliyahEngineHandlers): Promise<boolean> {
    const myStartSeq = ++this.startSequence;
    // Stop any prior session silently so we don't flash a fake 'stopped' state into the UI
    this.stopInternal(false);

    this.handlers = handlers;
    this.webLang = lang || 'ar-SA';
    this.paused = false;
    this.pausedByVisibility = false;

    const okPerm = await this.ensureMicPermission();
    // Bail out if another start()/stop() fired while permission dialog was open
    if (myStartSeq !== this.startSequence) return false;
    if (!okPerm) {
      logAliyahDiag('error', 'mic permission denied');
      handlers.onError?.('not-allowed');
      return false;
    }

    const b = getBridge();
    if (this.isAndroidNativeAvailable() && b?.startAliyahSession) {
      this.mode = 'native';
      this.active = true;
      this.lastNativeState = 'listening';
      const started = Boolean(b.startAliyahSession(this.webLang));
      if (!started) {
        this.mode = 'none';
        this.active = false;
        this.activeSessionId = '';
        logAliyahDiag('error', 'native startAliyahSession returned false');
        handlers.onError?.('start_failed');
        return false;
      }
      let nativeSessionId = '';
      try {
        nativeSessionId = b.getAliyahSessionId?.() || '';
      } catch {}
      this.activeSessionId = nativeSessionId || `aliyah_native_${Date.now()}`;
      logAliyahDiag('mic_start', `backend=android-native lang=${this.webLang}`, {
        sessionId: this.activeSessionId,
      });
      handlers.onState?.('listening');
      return true;
    }

    if (this.isWebSpeechAvailable()) {
      this.mode = 'web';
      this.active = true;
      this.webErrorStreak = 0;
      this.webTurnCounter = 0;
      this.activeSessionId = `aliyah_web_${Date.now()}`;
      logAliyahDiag('mic_start', `backend=web-continuous lang=${this.webLang}`, {
        sessionId: this.activeSessionId,
      });
      this.startWebRecognition();
      return true;
    }

    this.mode = 'none';
    this.active = false;
    this.activeSessionId = '';
    logAliyahDiag('error', 'no speech recognition backend available');
    handlers.onError?.('unavailable');
    return false;
  }

  public pause(): void {
    if (!this.active || this.paused) return;
    this.paused = true;
    this.pausedByVisibility = false;
    logAliyahDiag('mic_pause', `mode=${this.mode}`, { sessionId: this.activeSessionId });

    if (this.mode === 'native') {
      try {
        getBridge()?.pauseAliyahSession?.();
      } catch {}
      this.lastNativeState = 'paused';
      this.handlers?.onState?.('paused');
      return;
    }
    if (this.mode === 'web') {
      this.cancelWebRecognition();
      this.handlers?.onState?.('paused');
    }
  }

  public resume(): void {
    if (!this.active) return;
    if (!this.paused && !this.pausedByVisibility) return;
    this.paused = false;
    this.pausedByVisibility = false;
    logAliyahDiag('mic_resume', `mode=${this.mode}`, { sessionId: this.activeSessionId });

    if (this.mode === 'native') {
      try {
        getBridge()?.resumeAliyahSession?.();
      } catch {}
      this.lastNativeState = 'listening';
      this.handlers?.onState?.('listening');
      return;
    }
    if (this.mode === 'web') {
      this.startWebRecognition();
      this.handlers?.onState?.('listening');
    }
  }

  public stop(): void {
    this.startSequence++;
    this.stopInternal(true);
  }

  private stopInternal(notifyState: boolean): void {
    const prevMode = this.mode;
    const prevSession = this.activeSessionId;
    this.active = false;
    this.paused = false;
    this.pausedByVisibility = false;
    this.mode = 'none';
    this.activeSessionId = '';
    this.lastNativeState = 'stopped';

    if (prevMode === 'native') {
      try {
        getBridge()?.stopAliyahSession?.();
      } catch {}
    }

    this.cancelWebRecognition();
    this.stopWebPulse();
    this.webErrorStreak = 0;
    this.lastNativeRms = -1;

    if (prevSession) {
      logAliyahDiag('mic_stop', `mode=${prevMode}`, { sessionId: prevSession });
    }
    if (notifyState) {
      this.handlers?.onState?.('stopped');
    }
    this.handlers = null;
  }

  private cancelWebRecognition(): void {
    if (this.webRestartTimer) {
      clearTimeout(this.webRestartTimer);
      this.webRestartTimer = null;
    }
    if (this.webRec) {
      try {
        this.webRec.onstart = null;
        this.webRec.onend = null;
        this.webRec.onerror = null;
        this.webRec.onresult = null;
        this.webRec.stop();
      } catch {}
      this.webRec = null;
    }
  }

  private stopWebPulse(): void {
    if (this.webPulseTimer) {
      clearTimeout(this.webPulseTimer);
      this.webPulseTimer = null;
    }
  }

  private emitWebPulse(level: number, revertTo = 18, revertMs = 550): void {
    this.stopWebPulse();
    this.handlers?.onRms?.(level);
    if (level > revertTo) {
      this.webPulseTimer = setTimeout(() => {
        this.webPulseTimer = null;
        if (this.active && !this.paused && !this.pausedByVisibility && this.mode === 'web') {
          this.handlers?.onRms?.(revertTo);
        }
      }, revertMs);
    }
  }

  private startWebRecognition(): void {
    if (!this.active || this.paused || this.pausedByVisibility || this.mode !== 'web') return;
    if (this.webRestartTimer) {
      clearTimeout(this.webRestartTimer);
      this.webRestartTimer = null;
    }
    if (this.webRec) {
      try {
        this.webRec.onstart = null;
        this.webRec.onend = null;
        this.webRec.onerror = null;
        this.webRec.onresult = null;
        this.webRec.abort();
      } catch {}
      this.webRec = null;
    }
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      this.handlers?.onError?.('unavailable');
      return;
    }

    const sessionId = this.activeSessionId;
    const turnId = ++this.webTurnCounter;
    logAliyahDiag('turn_start', 'web speech turn started', { sessionId, turnId });

    try {
      const rec = new SpeechRec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 4;
      rec.lang = this.webLang;

      rec.onstart = () => {
        if (!this.active || this.paused || this.pausedByVisibility || rec !== this.webRec) return;
        this.webErrorStreak = 0;
        this.handlers?.onState?.('listening');
        this.emitWebPulse(18, 18, 0);
      };

      rec.onresult = (event: any) => {
        if (!this.active || this.paused || this.pausedByVisibility || rec !== this.webRec) return;
        this.webErrorStreak = 0;
        const finals: string[] = [];
        const finalConfs: number[] = [];
        const partials: string[] = [];
        const partialConfs: number[] = [];

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const alts: string[] = [];
          const confs: number[] = [];
          for (let j = 0; j < Math.min(result.length, 4); j++) {
            const t = result[j]?.transcript?.trim();
            if (t) {
              alts.push(t);
              const c = Number(result[j]?.confidence);
              confs.push(Number.isFinite(c) && c > 0 && c <= 1 ? c : NaN);
            }
          }
          if (alts.length === 0) continue;
          if (result.isFinal) {
            finals.push(...alts);
            finalConfs.push(...confs);
          } else {
            partials.push(...alts);
            partialConfs.push(...confs);
          }
        }

        if (partials.length > 0) {
          this.handlers?.onState?.('reciting');
          this.emitWebPulse(62, 22, 480);
          this.handlers?.onPartial?.(partials, {
            sessionId,
            turnId,
            seq: 0,
            confidences: partialConfs.some((c) => Number.isFinite(c)) ? partialConfs : undefined,
            ts: Date.now(),
          });
        }
        if (finals.length > 0) {
          this.emitWebPulse(45, 18, 420);
          this.handlers?.onFinal?.(finals, {
            sessionId,
            turnId: ++this.webTurnCounter,
            seq: 0,
            confidences: finalConfs.some((c) => Number.isFinite(c)) ? finalConfs : undefined,
            ts: Date.now(),
          });
        }
      };

      rec.onerror = (ev: any) => {
        if (!this.active || this.paused || this.pausedByVisibility || rec !== this.webRec) return;
        const err = String(ev?.error || '');
        if (err === 'not-allowed' || err === 'service-not-allowed') {
          logAliyahDiag('error', `web fatal error=${err}`, { sessionId, turnId });
          this.handlers?.onError?.('not-allowed');
          this.stop();
          return;
        }
        if (err === 'no-speech') {
          logAliyahDiag('breathing_pause', 'web no-speech Waqf pause', { sessionId, turnId });
          this.handlers?.onState?.('breathing');
          this.emitWebPulse(0, 0, 0);
          return;
        }
        logAliyahDiag('error', `web transient error=${err}`, { sessionId, turnId });
        this.webErrorStreak = Math.min(8, this.webErrorStreak + 1);
        this.handlers?.onState?.('breathing');
        this.emitWebPulse(0, 0, 0);
      };

      rec.onend = () => {
        if (!this.active || this.paused || this.pausedByVisibility || this.mode !== 'web' || rec !== this.webRec) {
          return;
        }
        this.webRec = null;
        this.handlers?.onState?.('breathing');
        const delayMs =
          this.webErrorStreak === 0 ? 320 : Math.min(2000, 420 + this.webErrorStreak * 200);
        logAliyahDiag('rearm', `web rearm in ${delayMs}ms`, { sessionId, turnId });
        this.webRestartTimer = setTimeout(() => {
          this.webRestartTimer = null;
          this.startWebRecognition();
        }, delayMs);
      };

      this.webRec = rec;
      rec.start();
    } catch {
      this.webRec = null;
      this.webErrorStreak = Math.min(8, this.webErrorStreak + 1);
      const delayMs = Math.min(2000, 520 + this.webErrorStreak * 220);
      this.webRestartTimer = setTimeout(() => {
        this.webRestartTimer = null;
        this.startWebRecognition();
      }, delayMs);
    }
  }
}

export const aliyahAndroidEngine = new AliyahAndroidEngineController();
