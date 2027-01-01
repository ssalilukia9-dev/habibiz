import { getApiBaseUrl, getProductionApiBaseUrl, getAudioStreamUrl, fetchAliyahTtsAudio, AliyahTtsError } from '../lib/api';
import { DuaAudioService } from './duaAudioService';
import { NativeAudioBridge } from './nativeAudioService';

export const DEFAULT_GEMINI_TTS_VOICE = 'Charon';
export const DEFAULT_GEMINI_TTS_STYLE = 'Warm, calm, cinematic storyteller pacing';

export type VoiceLanguage = 'ar' | 'en';

export interface VoicePlaybackState {
  isPlaying: boolean;
  isPaused: boolean;
  activeId: string | number | null;
  mode: 'arabic' | 'english' | 'both' | null;
  rate: number;
  // Continuous Playlist support
  isContinuous: boolean;
  currentIndex: number;
  totalItems: number;
  currentTitle?: string;
}

export interface ContinuousPlayItem {
  id: string | number;
  arabic: string;
  english?: string;
  transliteration?: string;
  title?: string;
  audioUrl?: string;
  repetitionCount?: number;
}

export interface ContinuousPlayOptions {
  mode: 'arabic' | 'english' | 'both';
  intervalMs?: number;
  loop?: boolean;
  onItemChange?: (index: number, item: ContinuousPlayItem) => void;
  onFinished?: () => void;
}

type StateListener = (state: VoicePlaybackState) => void;

export class VoiceService {
  private static synth: SpeechSynthesis | null = typeof window !== 'undefined' ? window.speechSynthesis : null;
  private static audio: HTMLAudioElement | null = null;
  private static activeId: string | number | null = null;
  private static currentMode: 'arabic' | 'english' | 'both' | null = null;
  private static playbackRate: number = 1.0;
  private static voicePitch: number = 1.0;
  private static preferredVoiceURI: string = '';
  private static preferredGeminiVoice: string = DEFAULT_GEMINI_TTS_VOICE;
  private static isPausedState: boolean = false;
  private static onEndCallback: (() => void) | null = null;
  private static listeners: Set<StateListener> = new Set();
  private static cachedVoices: SpeechSynthesisVoice[] = [];
  private static audioUnlocked: boolean = false;
  private static isInitialized: boolean = false;
  private static sessionCounter: number = 0;
  private static activeSessionId: number = 0;
  private static pauseTimeout: any = null;
  private static isNativeSpeaking: boolean = false;
  private static isNativeUrlPlaying: boolean = false;

  // Continuous Queue state
  private static isContinuousActive: boolean = false;
  private static continuousQueue: ContinuousPlayItem[] = [];
  private static continuousIndex: number = 0;
  private static continuousOptions: ContinuousPlayOptions | null = null;
  private static continuousDelayTimeout: any = null;

  // Strict Charon streaming queue state (for Aliyah AI)
  private static activeStreamAbort: AbortController | null = null;
  private static activeBlobUrls: Set<string> = new Set();
  private static lastVoiceError: string | null = null;
  private static ttsClipCache: Map<string, { blob: Blob; contentType: string; voice: string; provider: string; endpoint: string }> = new Map();
  private static ttsRateLimitUntil: number = 0;
  private static ttsRateLimitMessage: string | null = null;

  static init() {
    if (this.isInitialized || typeof window === 'undefined') return;
    this.isInitialized = true;

    // Pre-populate SpeechSynthesis voices
    if (this.synth) {
      const loadVoices = () => {
        try {
          this.cachedVoices = this.synth?.getVoices() || [];
        } catch {
          // ignore
        }
      };

      loadVoices();
      if (typeof this.synth.onvoiceschanged !== 'undefined') {
        this.synth.onvoiceschanged = loadVoices;
      }
    }

    // Restore saved Aliyah voice, pitch & pace preferences
    try {
      const raw = localStorage.getItem('aliyah_voice_settings_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed?.voiceURI === 'string') this.preferredVoiceURI = parsed.voiceURI;
        if (typeof parsed?.geminiVoice === 'string' && parsed.geminiVoice.trim()) {
          this.preferredGeminiVoice = parsed.geminiVoice.trim();
        }
        if (Number.isFinite(Number(parsed?.pitch))) {
          this.voicePitch = Math.max(0.5, Math.min(1.5, Number(parsed.pitch)));
        }
        if (Number.isFinite(Number(parsed?.rate))) {
          this.playbackRate = Math.max(0.75, Math.min(1.75, Number(parsed.rate)));
        }
      }
    } catch {
      // ignore
    }

    // Unlock audio context on first user interaction for Mobile Browsers, WebViews, Netlify & PWA
    const unlockAudio = () => {
      if (this.audioUnlocked) return;
      this.audioUnlocked = true;

      try {
        NativeAudioBridge.getSharedAudioContext();
        const dummyAudio = new Audio();
        dummyAudio.setAttribute('playsinline', 'true');
        dummyAudio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
        dummyAudio.volume = 0.01;
        dummyAudio.play().catch(() => {});
      } catch {
        // ignore
      }

      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };

    window.addEventListener('click', unlockAudio, { once: true, passive: true });
    window.addEventListener('touchstart', unlockAudio, { once: true, passive: true });
  }

  static subscribe(listener: StateListener): () => void {
    this.init();
    this.listeners.add(listener);
    listener(this.getState());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private static notifyListeners() {
    const state = this.getState();
    this.listeners.forEach(fn => {
      try {
        fn(state);
      } catch (e) {
        console.warn("Error in VoiceService listener", e);
      }
    });
  }

  static getState(): VoicePlaybackState {
    const isAudioPlaying = Boolean(this.audio && !this.audio.paused && !this.audio.ended);
    const isSynthSpeaking = Boolean(this.synth && this.synth.speaking && !this.synth.paused);

    return {
      isPlaying: isAudioPlaying || isSynthSpeaking || this.isNativeSpeaking || this.isNativeUrlPlaying,
      isPaused: this.isPausedState,
      activeId: this.activeId,
      mode: this.currentMode,
      rate: this.playbackRate,
      isContinuous: this.isContinuousActive,
      currentIndex: this.continuousIndex,
      totalItems: this.continuousQueue.length,
      currentTitle: this.continuousQueue[this.continuousIndex]?.title || 
                    this.continuousQueue[this.continuousIndex]?.transliteration || 
                    undefined
    };
  }

  static setRate(rate: number) {
    this.playbackRate = Math.max(0.75, Math.min(1.75, rate));
    if (this.audio) {
      this.audio.playbackRate = this.playbackRate;
    }
    this.notifyListeners();
  }

  static getRate(): number {
    return this.playbackRate;
  }

  static setPitch(pitch: number) {
    this.voicePitch = Math.max(0.5, Math.min(1.5, pitch));
    this.notifyListeners();
  }

  static getPitch(): number {
    return this.voicePitch;
  }

  static setPreferredVoiceURI(uri: string) {
    this.preferredVoiceURI = uri || '';
    this.notifyListeners();
  }

  static setPreferredGeminiVoice(voice: string) {
    this.preferredGeminiVoice = (voice || '').trim() || DEFAULT_GEMINI_TTS_VOICE;
    this.notifyListeners();
  }

  static getPreferredGeminiVoice(): string {
    return this.preferredGeminiVoice || DEFAULT_GEMINI_TTS_VOICE;
  }

  static getVoicePreferences(): { voiceURI: string; geminiVoice: string; pitch: number; rate: number } {
    this.init();
    return {
      voiceURI: this.preferredVoiceURI,
      geminiVoice: this.preferredGeminiVoice || DEFAULT_GEMINI_TTS_VOICE,
      pitch: this.voicePitch,
      rate: this.playbackRate,
    };
  }

  static getAvailableVoices(lang: 'en' | 'ar' | 'all' = 'all'): SpeechSynthesisVoice[] {
    this.init();
    try {
      const live = this.synth?.getVoices() || [];
      if (live.length > 0) this.cachedVoices = live;
    } catch {
      // ignore
    }
    const list = this.cachedVoices;
    if (lang === 'all') return list;
    if (lang === 'ar') return list.filter(v => v.lang.toLowerCase().startsWith('ar'));
    return list.filter(v => v.lang.toLowerCase().startsWith('en'));
  }

  static previewVoice(
    sampleText: string,
    lang: VoiceLanguage = 'en',
    overrides?: { voiceURI?: string; geminiVoice?: string; pitch?: number; rate?: number }
  ) {
    this.init();
    this.stop();
    const targetURI = overrides?.voiceURI !== undefined ? overrides.voiceURI : this.preferredVoiceURI;
    const targetGeminiVoice = overrides?.geminiVoice !== undefined ? overrides.geminiVoice : this.preferredGeminiVoice;
    const targetPitch = Math.max(0.5, Math.min(1.5, overrides?.pitch ?? this.voicePitch));
    const targetRate = Math.max(0.75, Math.min(1.75, overrides?.rate ?? this.playbackRate));

    // When a studio Gemini voice (default: Charon Storyteller) is selected, preview it strictly on Web & Android
    if (!targetURI && targetGeminiVoice) {
      const prevVoice = this.preferredGeminiVoice;
      const prevRate = this.playbackRate;
      this.preferredGeminiVoice = targetGeminiVoice;
      this.playbackRate = targetRate;
      this.speakAliyahStrict(sampleText, {
        id: 'aliyah-voice-preview',
        lang,
        voice: targetGeminiVoice,
        onFinish: () => {
          this.preferredGeminiVoice = prevVoice;
          this.playbackRate = prevRate;
        },
        onError: () => {
          this.preferredGeminiVoice = prevVoice;
          this.playbackRate = prevRate;
        },
      });
      return;
    }

    if (this.synth && targetURI) {
      try {
        const voices = this.getAvailableVoices('all');
        const chosen = voices.find(v => v.voiceURI === targetURI);
        if (chosen) {
          const utterance = new SpeechSynthesisUtterance(sampleText);
          utterance.lang = chosen.lang || (lang === 'ar' ? 'ar-SA' : 'en-US');
          utterance.pitch = targetPitch;
          utterance.rate = lang === 'ar' ? Math.max(0.75, targetRate * 0.9) : targetRate;
          utterance.voice = chosen;
          this.activeId = 'aliyah-voice-preview';
          this.currentMode = lang === 'ar' ? 'arabic' : 'english';
          utterance.onend = () => this.handlePlaybackComplete();
          utterance.onerror = () => this.handlePlaybackComplete();
          this.synth.cancel();
          this.synth.speak(utterance);
          this.notifyListeners();
          return;
        }
      } catch {
        // fall back below
      }
    }

    // Play Charon Storyteller audio on Web & Android APK/AAB
    this.speak(sampleText, lang, 'aliyah-voice-preview');
  }

  static isPlaying(id?: string | number): boolean {
    if (id !== undefined) {
      return this.activeId === id && this.getState().isPlaying;
    }
    return this.getState().isPlaying;
  }

  /**
   * Helper to clean text for TTS
   */
  private static cleanText(text: string): string {
    return text
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/[\(\)\[\]\{\}\<\>]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Play high-clarity Arabic recitation text or dedicated studio audio recording
   */
  static speakArabic(text: string, id?: string | number, onEnd?: () => void, customAudioUrl?: string) {
    this.speak(text, 'ar', id, onEnd, 'arabic', customAudioUrl);
  }

  /**
   * Speak English translation or explanation
   */
  static speakEnglish(text: string, id?: string | number, onEnd?: () => void) {
    this.speak(text, 'en', id, onEnd, 'english');
  }

  /**
   * Seamless combo: Recites Arabic first (or authentic audio), followed by English explanation
   */
  static speakBoth(arabicText: string, englishText: string, id?: string | number, onEnd?: () => void, customAudioUrl?: string) {
    this.init();
    this.stopAudioInternal();
    const sessionId = ++this.sessionCounter;
    this.activeSessionId = sessionId;

    this.activeId = id || null;
    this.currentMode = 'both';
    this.isPausedState = false;
    this.onEndCallback = onEnd || null;
    this.notifyListeners();

    this.speakInternal(arabicText, 'ar', id, () => {
      if (this.activeSessionId !== sessionId || this.isPausedState) return;

      this.pauseTimeout = setTimeout(() => {
        if (this.activeSessionId !== sessionId || this.isPausedState) return;

        this.speakInternal(englishText, 'en', id, () => {
          if (this.activeSessionId !== sessionId) return;
          this.handlePlaybackComplete();
        }, 'both', sessionId);
      }, 400);
    }, 'both', sessionId, customAudioUrl);
  }

  /**
   * Core multi-engine audio playback method
   */
  static speak(
    text: string, 
    lang: VoiceLanguage = 'ar', 
    id?: string | number, 
    onEnd?: () => void,
    mode: 'arabic' | 'english' | 'both' = lang === 'ar' ? 'arabic' : 'english',
    customAudioUrl?: string
  ) {
    this.init();
    this.stopAudioInternal();
    const sessionId = ++this.sessionCounter;
    this.activeSessionId = sessionId;

    this.activeId = id || null;
    this.currentMode = mode;
    this.isPausedState = false;
    this.onEndCallback = onEnd || null;
    this.notifyListeners();

    // Only layer ambient soundscape if explicitly opted-in by user and not 'none'
    try {
      const prefs = DuaAudioService.getPreferences();
      if (prefs.isAmbientEnabled && prefs.ambientSoundId && prefs.ambientSoundId !== 'none') {
        DuaAudioService.playAmbient(prefs.ambientSoundId, prefs.ambientVolume);
      }
    } catch {}

    this.speakInternal(
      text,
      lang,
      id,
      () => {
        if (this.activeSessionId !== sessionId) return;
        this.handlePlaybackComplete();
      },
      mode,
      sessionId,
      customAudioUrl
    );
  }

  private static speakInternal(
    text: string,
    lang: VoiceLanguage,
    id: string | number | undefined,
    onEnd: (() => void) | undefined,
    mode: 'arabic' | 'english' | 'both',
    sessionId: number,
    customAudioUrl?: string
  ) {
    if (this.activeSessionId !== sessionId) return;

    // If a direct high-quality studio audio URL is provided, play it natively first on APK/AAB with clean fallbacks
    if (customAudioUrl) {
      const resolvedUrl = getAudioStreamUrl(customAudioUrl);
      const streamUrls = Array.from(
        new Set(
          [
            resolvedUrl,
            customAudioUrl,
            `${getApiBaseUrl()}/api/proxy/audio?url=${encodeURIComponent(customAudioUrl)}`,
          ].filter(Boolean)
        )
      );
      this.tryAudioStreams(
        streamUrls,
        0,
        text,
        lang,
        sessionId,
        () => {
          if (this.activeSessionId !== sessionId) return;
          if (onEnd) onEnd();
          else this.handlePlaybackComplete();
        }
      );
      return;
    }

    const cleaned = this.cleanText(text);
    if (!cleaned) {
      if (this.activeSessionId === sessionId) {
        if (onEnd) onEnd();
        else this.handlePlaybackComplete();
      }
      return;
    }

    const chunks = this.splitIntoPhrases(cleaned, 320);
    this.playAudioChunks(chunks, lang, 0, sessionId, onEnd);
  }

  /**
   * Split long text into manageable sentences/phrases for smooth audio streaming
   */
  private static splitIntoPhrases(text: string, maxLen: number): string[] {
    if (text.length <= maxLen) return [text];
    
    const parts = text.split(/(?<=[.،؛:!\?\n])/);
    const result: string[] = [];
    let current = '';

    for (const part of parts) {
      if ((current + ' ' + part).trim().length <= maxLen) {
        current = (current + ' ' + part).trim();
      } else {
        if (current) result.push(current);
        if (part.length > maxLen) {
          const words = part.split(' ');
          let wordChunk = '';
          for (const w of words) {
            if ((wordChunk + ' ' + w).trim().length <= maxLen) {
              wordChunk = (wordChunk + ' ' + w).trim();
            } else {
              if (wordChunk) result.push(wordChunk);
              wordChunk = w;
            }
          }
          if (wordChunk) current = wordChunk;
          else current = '';
        } else {
          current = part.trim();
        }
      }
    }
    if (current) result.push(current);
    return result.length > 0 ? result : [text.slice(0, maxLen)];
  }

  /**
   * Play sequential audio chunks cleanly without overlapping tracks
   */
  private static playAudioChunks(
    chunks: string[], 
    lang: VoiceLanguage, 
    chunkIndex: number, 
    sessionId: number,
    onFinish?: () => void
  ) {
    if (this.activeSessionId !== sessionId) return;

    if (chunkIndex >= chunks.length) {
      if (onFinish) {
        onFinish();
      } else {
        this.handlePlaybackComplete();
      }
      return;
    }

    const chunkText = chunks[chunkIndex];
    const encoded = encodeURIComponent(chunkText);
    const voiceParam = encodeURIComponent(this.preferredGeminiVoice || DEFAULT_GEMINI_TTS_VOICE);
    const styleParam = encodeURIComponent(DEFAULT_GEMINI_TTS_STYLE);
    const apiBase = getApiBaseUrl();
    const prodBase = getProductionApiBaseUrl();

    // Always try Aliyah's default Charon Storyteller voice FIRST on both Web and Android APK/AAB!
    // On Android APK/AAB, tryAudioStreams uses native MediaPlayer so Charon WAV streams reliably with zero WebView autoplay issues,
    // and gracefully falls back to Android native TextToSpeech only if offline/unreachable.
    const primaryTtsUrl = `${apiBase}/api/tts?text=${encoded}&lang=${lang}&voice=${voiceParam}&style=${styleParam}`;
    const prodTtsUrl = prodBase
      ? `${prodBase}/api/tts?text=${encoded}&lang=${lang}&voice=${voiceParam}&style=${styleParam}`
      : '';
    const googleShort = chunkText.length > 180 ? chunkText.slice(0, 180) : chunkText;
    const encodedShort = encodeURIComponent(googleShort);
    const googleTtsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${lang === 'ar' ? 'ar' : 'en'}&client=tw-ob&q=${encodedShort}`;
    const googleApisTtsUrl = `https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=${lang === 'ar' ? 'ar' : 'en'}&q=${encodedShort}`;

    // Skip remote URLs immediately if device explicitly reports offline
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      if (NativeAudioBridge.isAndroidNative()) {
        const effectiveRate = lang === 'ar' ? Math.max(0.75, this.playbackRate * 0.9) : this.playbackRate;
        const started = NativeAudioBridge.speakNative(chunkText, lang, effectiveRate, () => {
          if (this.activeSessionId !== sessionId) return;
          this.isNativeSpeaking = false;
          this.playAudioChunks(chunks, lang, chunkIndex + 1, sessionId, onFinish);
        });
        if (started) {
          this.isNativeSpeaking = true;
          this.notifyListeners();
          return;
        }
      }
      this.speakWithSynthesis(chunkText, lang, sessionId, () => {
        if (this.activeSessionId !== sessionId) return;
        this.playAudioChunks(chunks, lang, chunkIndex + 1, sessionId, onFinish);
      });
      return;
    }

    const streamUrls = Array.from(
      new Set([primaryTtsUrl, prodTtsUrl, googleTtsUrl, googleApisTtsUrl].filter(Boolean))
    );

    this.tryAudioStreams(streamUrls, 0, chunkText, lang, sessionId, () => {
      if (this.activeSessionId !== sessionId) return;
      this.playAudioChunks(chunks, lang, chunkIndex + 1, sessionId, onFinish);
    });
  }

  /**
   * Try stream URLs in strict sequence:
   * On Android APK/AAB: try ALL candidate URLs via native MediaPlayer first, then WebView <audio>, then TTS synthesis.
   * On Web/PWA: try candidate URLs via WebView <audio>, then SpeechSynthesis.
   */
  private static tryAudioStreams(
    urls: string[], 
    urlIndex: number, 
    chunkText: string, 
    lang: VoiceLanguage, 
    sessionId: number,
    onChunkDone: () => void,
    nativeStageDone: boolean = !NativeAudioBridge.isAndroidNative()
  ) {
    if (this.activeSessionId !== sessionId) return;

    if (!nativeStageDone && NativeAudioBridge.isAndroidNative()) {
      if (urlIndex >= urls.length) {
        // Native MediaPlayer failed on every URL -> try WebView <audio> chain
        this.tryAudioStreams(urls, 0, chunkText, lang, sessionId, onChunkDone, true);
        return;
      }
      const nativeUrl = urls[urlIndex];
      const started = NativeAudioBridge.playUrlNative(nativeUrl, {
        volume: 1.0,
        onEnd: () => {
          this.isNativeUrlPlaying = false;
          if (this.activeSessionId === sessionId) onChunkDone();
        },
        onError: () => {
          this.isNativeUrlPlaying = false;
          if (this.activeSessionId === sessionId) {
            this.tryAudioStreams(urls, urlIndex + 1, chunkText, lang, sessionId, onChunkDone, false);
          }
        },
      });
      if (started) {
        this.isNativeUrlPlaying = true;
        this.notifyListeners();
        return;
      }
      this.tryAudioStreams(urls, urlIndex + 1, chunkText, lang, sessionId, onChunkDone, false);
      return;
    }

    if (urlIndex >= urls.length) {
      // Offline / unreachable final fallback: Android native TextToSpeech first on APK/AAB, then Web SpeechSynthesis
      if (NativeAudioBridge.isAndroidNative()) {
        const effectiveRate = lang === 'ar' ? Math.max(0.75, this.playbackRate * 0.9) : this.playbackRate;
        const started = NativeAudioBridge.speakNative(chunkText, lang, effectiveRate, () => {
          if (this.activeSessionId !== sessionId) return;
          this.isNativeSpeaking = false;
          onChunkDone();
        });
        if (started) {
          this.isNativeSpeaking = true;
          this.notifyListeners();
          return;
        }
      }
      this.speakWithSynthesis(chunkText, lang, sessionId, onChunkDone);
      return;
    }

    const currentUrl = urls[urlIndex];
    let advanced = false;

    const nextAttempt = () => {
      if (advanced || this.activeSessionId !== sessionId) return;
      advanced = true;
      if (this.audio) {
        this.audio.onended = null;
        this.audio.onerror = null;
        this.audio.pause();
        this.audio.src = '';
        this.audio = null;
      }
      this.tryAudioStreams(urls, urlIndex + 1, chunkText, lang, sessionId, onChunkDone, true);
    };

    try {
      if (this.audio) {
        this.audio.pause();
        this.audio.onended = null;
        this.audio.onerror = null;
        this.audio.src = '';
        this.audio = null;
      }

      const audioObj = new Audio();
      audioObj.setAttribute('playsinline', 'true');
      audioObj.preload = 'auto';
      audioObj.src = currentUrl;
      audioObj.playbackRate = this.playbackRate;
      this.audio = audioObj;

      audioObj.onended = () => {
        if (advanced || this.activeSessionId !== sessionId) return;
        advanced = true;
        if (this.audio === audioObj) {
          this.audio = null;
        }
        onChunkDone();
      };

      audioObj.onerror = () => {
        nextAttempt();
      };

      const playPromise = audioObj.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            if (this.activeSessionId === sessionId) {
              this.notifyListeners();
            }
          })
          .catch(() => {
            nextAttempt();
          });
      }
    } catch {
      nextAttempt();
    }
  }

  /**
   * Fallback Engine: Web Speech Synthesis with non-interrupting stuck-webview watchdog
   */
  private static speakWithSynthesis(
    text: string, 
    lang: VoiceLanguage, 
    sessionId: number, 
    onChunkDone: () => void
  ) {
    if (this.activeSessionId !== sessionId) {
      return;
    }

    if (!this.synth) {
      onChunkDone();
      return;
    }

    try {
      this.synth.cancel();

      const voices = this.cachedVoices.length > 0 ? this.cachedVoices : this.synth.getVoices();
      let selectedVoice: SpeechSynthesisVoice | undefined;

      if (voices.length > 0) {
        const preferred = this.preferredVoiceURI
          ? voices.find(v => v.voiceURI === this.preferredVoiceURI)
          : undefined;
        const preferredMatchesLang = preferred
          ? lang === 'ar'
            ? preferred.lang.toLowerCase().startsWith('ar')
            : preferred.lang.toLowerCase().startsWith('en')
          : false;

        if (preferred && preferredMatchesLang) {
          selectedVoice = preferred;
        } else if (lang === 'ar') {
          selectedVoice = voices.find(v => 
            v.lang.startsWith('ar') || 
            v.lang.includes('AR') || 
            v.name.toLowerCase().includes('arabic') ||
            v.name.toLowerCase().includes('maged') ||
            v.name.toLowerCase().includes('tarik') ||
            v.name.toLowerCase().includes('laila') ||
            v.name.toLowerCase().includes('naayf')
          );
          // Avoid feeding Arabic script into an English voice (prevents garbled audio)
          if (!selectedVoice) {
            onChunkDone();
            return;
          }
        } else {
          selectedVoice = voices.find(v => 
            (v.lang.startsWith('en') || v.lang.includes('EN')) && 
            !v.name.toLowerCase().includes('compact')
          );
        }
      } else if (lang === 'ar') {
        onChunkDone();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = lang === 'ar' ? Math.max(0.75, this.playbackRate * 0.9) : this.playbackRate;
      utterance.pitch = this.voicePitch;
      utterance.lang = selectedVoice?.lang || (lang === 'ar' ? 'ar-SA' : 'en-US');
      if (selectedVoice) utterance.voice = selectedVoice;

      let ended = false;
      let watchdog: any = null;
      const onDone = () => {
        if (ended) return;
        ended = true;
        if (watchdog) clearInterval(watchdog);
        if (this.activeSessionId === sessionId) {
          onChunkDone();
        }
      };

      utterance.onend = onDone;
      utterance.onerror = (e) => {
        if (e.error !== 'interrupted' && e.error !== 'canceled') {
          console.warn("[VoiceService] SpeechSynthesis notice:", e.error);
        }
        onDone();
      };

      this.synth.speak(utterance);
      this.notifyListeners();

      // Gentle polling watchdog: waits for WebView to begin and only cleans up if deadlocked
      const startedAt = Date.now();
      let hasStarted = false;
      watchdog = setInterval(() => {
        if (ended || this.activeSessionId !== sessionId) {
          clearInterval(watchdog);
          return;
        }
        const elapsed = Date.now() - startedAt;
        if (this.synth?.speaking) {
          hasStarted = true;
        }
        const deadlocked =
          (hasStarted && !this.synth?.speaking && !this.synth?.pending && elapsed > 1200) ||
          (!hasStarted && !this.synth?.speaking && !this.synth?.pending && elapsed > 3500) ||
          elapsed > 45000;
        if (deadlocked) {
          onDone();
        }
      }, 600);
    } catch {
      onChunkDone();
    }
  }

  // ==========================================
  // CONTINUOUS PLAYLIST & APP-WIDE AUDIO QUEUE
  // ==========================================

  /**
   * Start continuous playback through a playlist (e.g. 99 Names of Allah, Adhkar Categories, Hadiths)
   */
  static startContinuousPlay(
    items: ContinuousPlayItem[],
    options: ContinuousPlayOptions,
    startIndex: number = 0
  ) {
    this.stop();
    if (!items || items.length === 0) return;

    this.isContinuousActive = true;
    this.continuousQueue = items;
    this.continuousIndex = Math.max(0, Math.min(items.length - 1, startIndex));
    this.continuousOptions = options;
    this.isPausedState = false;

    this.playContinuousItemAt(this.continuousIndex);
  }

  /**
   * Play specific index in continuous playlist
   */
  private static playContinuousItemAt(index: number) {
    if (!this.isContinuousActive || index >= this.continuousQueue.length) {
      if (this.continuousOptions?.loop && this.continuousQueue.length > 0) {
        this.playContinuousItemAt(0);
        return;
      }
      this.stopContinuousQueue();
      if (this.continuousOptions?.onFinished) {
        this.continuousOptions.onFinished();
      }
      return;
    }

    this.continuousIndex = index;
    const item = this.continuousQueue[index];
    const mode = this.continuousOptions?.mode || 'arabic';
    const interval = this.continuousOptions?.intervalMs ?? 700;

    if (this.continuousOptions?.onItemChange) {
      this.continuousOptions.onItemChange(index, item);
    }

    this.notifyListeners();

    const onFinishCurrent = () => {
      if (!this.isContinuousActive || this.isPausedState) return;

      this.continuousDelayTimeout = setTimeout(() => {
        if (this.isContinuousActive && !this.isPausedState) {
          this.playContinuousItemAt(index + 1);
        }
      }, interval);
    };

    if (mode === 'arabic') {
      this.speakArabic(item.arabic, `cont-${item.id}`, onFinishCurrent, item.audioUrl);
    } else if (mode === 'english') {
      const enText = item.english || item.transliteration || '';
      this.speakEnglish(enText, `cont-${item.id}`, onFinishCurrent);
    } else {
      // Both: Arabic recitation followed by English meaning
      const enText = `${item.transliteration ? item.transliteration + '. ' : ''}${item.english || ''}`;
      this.speakBoth(item.arabic, enText, `cont-${item.id}`, onFinishCurrent, item.audioUrl);
    }
  }

  /**
   * Skip to next item in continuous playlist
   */
  static nextInContinuous() {
    if (!this.isContinuousActive || this.continuousQueue.length === 0) return;
    if (this.continuousDelayTimeout) clearTimeout(this.continuousDelayTimeout);
    const nextIdx = (this.continuousIndex + 1) % this.continuousQueue.length;
    this.playContinuousItemAt(nextIdx);
  }

  /**
   * Skip to previous item in continuous playlist
   */
  static prevInContinuous() {
    if (!this.isContinuousActive || this.continuousQueue.length === 0) return;
    if (this.continuousDelayTimeout) clearTimeout(this.continuousDelayTimeout);
    const prevIdx = this.continuousIndex > 0 ? this.continuousIndex - 1 : this.continuousQueue.length - 1;
    this.playContinuousItemAt(prevIdx);
  }

  /**
   * Toggle Pause / Resume
   */
  static togglePauseContinuous() {
    if (!this.isContinuousActive) return;

    if (this.isPausedState) {
      this.isPausedState = false;
      this.playContinuousItemAt(this.continuousIndex);
    } else {
      this.isPausedState = true;
      if (this.continuousDelayTimeout) clearTimeout(this.continuousDelayTimeout);
      this.stopAudioInternal();
      this.notifyListeners();
    }
  }

  static stopContinuousQueue() {
    this.isContinuousActive = false;
    this.continuousQueue = [];
    this.continuousIndex = 0;
    this.continuousOptions = null;
    if (this.continuousDelayTimeout) clearTimeout(this.continuousDelayTimeout);
  }

  // ==========================================
  // ALIYAH STRICT CHARON STREAMING & PREFETCH
  // ==========================================

  static getLastVoiceError(): string | null {
    return this.lastVoiceError;
  }

  private static detectSpeechLang(text: string): VoiceLanguage {
    const arabicChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
    const latinChars = (text.match(/[A-Za-z]/g) || []).length;
    return arabicChars > 0 && arabicChars > latinChars * 0.65 ? 'ar' : 'en';
  }

  private static cleanForAliyahSpeech(text: string): string {
    return text
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[*_#`~>]+/g, '')
      .replace(/\[(.*?)\]\(.*?\)/g, '$1')
      .replace(/https?:\/\/\S+/g, '')
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private static trackBlobUrl(url: string): string {
    this.activeBlobUrls.add(url);
    return url;
  }

  private static revokeBlobUrl(url?: string | null) {
    if (!url) return;
    try {
      URL.revokeObjectURL(url);
    } catch {}
    this.activeBlobUrls.delete(url);
  }

  private static revokeAllBlobUrls() {
    this.activeBlobUrls.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {}
    });
    this.activeBlobUrls.clear();
  }

  /**
   * Starts a progressive Charon streaming TTS session that synthesizes and plays each sentence
   * while Gemini is still generating later sentences, prefetching up to 2 chunks ahead.
   * Never silently substitutes Google Translate TTS, Android TextToSpeech, or Web speechSynthesis.
   */
  static startAliyahStream(options?: {
    id?: string | number;
    lang?: VoiceLanguage;
    voice?: string;
    style?: string;
    bypassRateLimitCooldown?: boolean;
    onFinish?: () => void;
    onError?: (errorMessage: string) => void;
    onFirstAudio?: (elapsedMs: number) => void;
  }): {
    pushDelta: (delta: string) => void;
    finalize: (fullText?: string) => void;
    stop: () => void;
  } {
    this.init();
    this.stopAudioInternal();
    const sessionId = ++this.sessionCounter;
    this.activeSessionId = sessionId;
    this.activeId = options?.id ?? 'aliyah';
    this.currentMode = 'english';
    this.isPausedState = false;
    this.onEndCallback = options?.onFinish || null;
    this.lastVoiceError = null;

    const abortController = new AbortController();
    this.activeStreamAbort = abortController;
    const chosenVoice = (options?.voice || this.preferredGeminiVoice || DEFAULT_GEMINI_TTS_VOICE).trim();
    const chosenStyle = (options?.style || DEFAULT_GEMINI_TTS_STYLE).trim();
    const startedAt = Date.now();
    let firstAudioReported = false;

    interface QueuedChunk {
      text: string;
      lang: VoiceLanguage;
      promise: Promise<{ blob: Blob; contentType: string; voice: string; provider: string; endpoint: string }>;
      blobUrl: string | null;
    }

    const queue: QueuedChunk[] = [];
    let pendingRaw = '';
    let enqueuedAny = false;
    let streamFinalized = false;
    let isPlayingChunk = false;
    let hasErrored = false;
    let totalEnqueuedChars = 0;

    const isActive = () => this.activeSessionId === sessionId && !abortController.signal.aborted;

    const makeCacheKey = (text: string, lang: VoiceLanguage) =>
      `${chosenVoice}:${lang}:${chosenStyle.replace(/\s+/g, ' ').trim()}:${text.replace(/\s+/g, ' ').trim()}`;

    const fetchWithCache = (trimmed: string, lang: VoiceLanguage) => {
      const key = makeCacheKey(trimmed, lang);
      const cached = this.ttsClipCache.get(key);
      if (cached) {
        // Refresh LRU position so frequently replayed phrases stay cached with 0 quota usage
        this.ttsClipCache.delete(key);
        this.ttsClipCache.set(key, cached);
        return Promise.resolve(cached);
      }

      if (!options?.bypassRateLimitCooldown && this.ttsRateLimitUntil > Date.now()) {
        const msg =
          this.ttsRateLimitMessage ||
          `Aliyah's ${chosenVoice} voice has reached today's Gemini free-tier limit. Upgrade to a billing-enabled API key in Settings > Secrets for higher quota.`;
        return Promise.reject(new AliyahTtsError(msg, { status: 429, code: 'TTS_RATE_LIMITED' }));
      }

      return fetchAliyahTtsAudio({
        text: trimmed,
        lang,
        voice: chosenVoice,
        style: chosenStyle,
        signal: abortController.signal,
        timeoutMs: 22000,
      }).then((res) => {
        // Clear any prior rate-limit cooldown on a successful Charon synthesis
        this.ttsRateLimitUntil = 0;
        this.ttsRateLimitMessage = null;
        if (this.ttsClipCache.size >= 50) {
          const oldestKey = this.ttsClipCache.keys().next().value;
          if (oldestKey) this.ttsClipCache.delete(oldestKey);
        }
        this.ttsClipCache.set(key, res);
        return res;
      }).catch((err: any) => {
        if (err instanceof AliyahTtsError && (err.status === 429 || err.code === 'TTS_RATE_LIMITED')) {
          const cooldownSec = Math.min(Math.max(err.retryAfterSeconds ?? 60, 60), 900);
          this.ttsRateLimitUntil = Date.now() + cooldownSec * 1000;
          this.ttsRateLimitMessage = err.message;
        }
        throw err;
      });
    };

    const enqueueChunk = (rawPiece: string) => {
      if (!isActive() || hasErrored) return;
      const cleaned = this.cleanForAliyahSpeech(rawPiece);
      if (!cleaned) return;
      // Pack up to 560 chars per /api/tts request (server max is 600) to dramatically cut daily TTS quota usage
      const pieces = this.splitIntoPhrases(cleaned, 560);
      for (const piece of pieces) {
        const trimmed = piece.trim();
        if (!trimmed) continue;
        // Skip bare punctuation chunks
        if (!/[\p{L}\p{N}]/u.test(trimmed)) continue;
        const lang = options?.lang || this.detectSpeechLang(trimmed);
        totalEnqueuedChars += trimmed.length;
        enqueuedAny = true;

        const promise = fetchWithCache(trimmed, lang);

        queue.push({ text: trimmed, lang, promise, blobUrl: null });
        // Catch unhandled rejections eagerly when chunks are prefetched ahead
        promise.catch(() => {});
      }
      pumpQueue();
    };

    const failStream = (message: string) => {
      if (hasErrored || !isActive()) return;
      hasErrored = true;
      this.lastVoiceError = message;
      try {
        abortController.abort();
      } catch {}
      this.stopAudioInternal();
      this.activeId = null;
      this.currentMode = null;
      this.onEndCallback = null;
      this.notifyListeners();
      options?.onError?.(message);
    };

    const finishStreamIfDone = () => {
      if (!isActive() || hasErrored || isPlayingChunk) return;
      if (streamFinalized && queue.length === 0) {
        if (this.activeStreamAbort === abortController) {
          this.activeStreamAbort = null;
        }
        this.handlePlaybackComplete();
      }
    };

    const pumpQueue = () => {
      if (!isActive() || hasErrored || isPlayingChunk) return;
      const next = queue.shift();
      if (!next) {
        finishStreamIfDone();
        return;
      }

      isPlayingChunk = true;
      this.currentMode = next.lang === 'ar' ? 'arabic' : 'english';
      this.notifyListeners();

      next.promise
        .then((audioRes) => {
          if (!isActive() || hasErrored) {
            isPlayingChunk = false;
            return;
          }
          if (audioRes.provider !== 'gemini-tts') {
            failStream(`Voice provider returned ${audioRes.provider} instead of ${chosenVoice}.`);
            isPlayingChunk = false;
            return;
          }

          const blobUrl = this.trackBlobUrl(URL.createObjectURL(audioRes.blob));
          next.blobUrl = blobUrl;

          if (this.audio) {
            try {
              this.audio.onended = null;
              this.audio.onerror = null;
              this.audio.pause();
              this.audio.src = '';
            } catch {}
            this.audio = null;
          }

          const audioObj = new Audio();
          audioObj.setAttribute('playsinline', 'true');
          audioObj.preload = 'auto';
          audioObj.playbackRate = this.playbackRate;
          audioObj.src = blobUrl;
          this.audio = audioObj;

          let completed = false;
          const onChunkDone = () => {
            if (completed) return;
            completed = true;
            this.revokeBlobUrl(blobUrl);
            if (this.audio === audioObj) {
              this.audio = null;
            }
            isPlayingChunk = false;
            if (isActive() && !hasErrored) {
              pumpQueue();
            }
          };

          audioObj.onended = onChunkDone;
          audioObj.onerror = () => {
            if (completed) return;
            completed = true;
            this.revokeBlobUrl(blobUrl);
            if (this.audio === audioObj) {
              this.audio = null;
            }
            isPlayingChunk = false;
            failStream(`Audio playback failed for Aliyah's ${chosenVoice} voice.`);
          };

          const playPromise = audioObj.play();
          if (playPromise !== undefined) {
            playPromise
              .then(() => {
                if (!isActive()) return;
                if (!firstAudioReported) {
                  firstAudioReported = true;
                  options?.onFirstAudio?.(Date.now() - startedAt);
                }
                this.notifyListeners();
              })
              .catch((playErr: any) => {
                if (!isActive()) return;
                this.revokeBlobUrl(blobUrl);
                if (this.audio === audioObj) {
                  this.audio = null;
                }
                isPlayingChunk = false;
                failStream(
                  playErr?.name === 'NotAllowedError'
                    ? 'Tap the speaker button to allow audio playback.'
                    : `Could not play Aliyah's ${chosenVoice} voice.`
                );
              });
          } else {
            if (!firstAudioReported) {
              firstAudioReported = true;
              options?.onFirstAudio?.(Date.now() - startedAt);
            }
            this.notifyListeners();
          }
        })
        .catch((err: any) => {
          if (!isActive() || err?.name === 'AbortError') {
            isPlayingChunk = false;
            return;
          }
          isPlayingChunk = false;
          failStream(err?.message || `Could not load Aliyah's ${chosenVoice} voice.`);
        });
    };

    const extractCompletedSentences = (flushAll: boolean) => {
      if (!isActive() || hasErrored) return;
      if (flushAll) {
        if (pendingRaw.trim()) {
          const rest = pendingRaw;
          pendingRaw = '';
          enqueueChunk(rest);
        }
        return;
      }

      // Batch consecutive sentences so typical replies consume 1-2 TTS calls instead of 5-6,
      // while still starting audio before long responses finish streaming.
      const minLen = enqueuedAny ? 260 : 180;
      while (pendingRaw.length >= minLen) {
        // Match sentence terminator followed by whitespace/newline (avoids breaking 2.5 or 2:153)
        const match = /([.!?؟。؛\n]+)(\s+)/.exec(pendingRaw);
        if (!match) {
          // If buffer grows large without punctuation, split cleanly on a word boundary
          if (pendingRaw.length >= 480) {
            const cutAt = pendingRaw.lastIndexOf(' ', 420);
            if (cutAt > 120) {
              const chunk = pendingRaw.slice(0, cutAt);
              pendingRaw = pendingRaw.slice(cutAt + 1);
              enqueueChunk(chunk);
              continue;
            }
          }
          break;
        }
        const endIdx = match.index + match[1].length;
        const candidate = pendingRaw.slice(0, endIdx);
        const isParagraphBreak = match[1].includes('\n') && candidate.trim().length >= 120;
        if (candidate.trim().length < minLen && !isParagraphBreak) {
          // Look ahead for a later sentence boundary inside this buffer so we combine short sentences
          const rest = pendingRaw.slice(endIdx + match[2].length);
          const nextMatch = /([.!?؟。؛\n]+)(\s+)/.exec(rest);
          if (!nextMatch) break;
          const combinedEnd = endIdx + match[2].length + nextMatch.index + nextMatch[1].length;
          if (combinedEnd <= 540) {
            const combined = pendingRaw.slice(0, combinedEnd);
            if (combined.trim().length < minLen && !nextMatch[1].includes('\n')) break;
            pendingRaw = pendingRaw.slice(combinedEnd + nextMatch[2].length);
            enqueueChunk(combined);
            continue;
          }
          pendingRaw = rest;
          enqueueChunk(candidate);
          continue;
        }
        pendingRaw = pendingRaw.slice(endIdx + match[2].length);
        enqueueChunk(candidate);
      }
    };

    return {
      pushDelta: (delta: string) => {
        if (!isActive() || hasErrored || !delta) return;
        pendingRaw += delta;
        extractCompletedSentences(false);
      },
      finalize: (fullText?: string) => {
        if (!isActive() || hasErrored) return;
        if (!enqueuedAny && fullText && fullText.trim() && !pendingRaw.trim()) {
          pendingRaw = fullText;
        }
        streamFinalized = true;
        extractCompletedSentences(true);
        if (totalEnqueuedChars === 0) {
          finishStreamIfDone();
        }
      },
      stop: () => {
        if (this.activeSessionId === sessionId) {
          this.stop();
        } else {
          try {
            abortController.abort();
          } catch {}
        }
      },
    };
  }

  /**
   * Speaks a complete Aliyah response strictly using the selected Gemini studio voice (Charon default),
   * prefetching subsequent chunks in parallel for gapless playback.
   * Never silently substitutes a different voice.
   */
  static speakAliyahStrict(
    text: string,
    options?: {
      id?: string | number;
      lang?: VoiceLanguage;
      voice?: string;
      style?: string;
      bypassRateLimitCooldown?: boolean;
      onFinish?: () => void;
      onError?: (errorMessage: string) => void;
      onFirstAudio?: (elapsedMs: number) => void;
    }
  ) {
    // Manual replay/preview defaults to checking the server (bypasses auto-stream cooldown)
    // so an upgraded API key or recovered model takes effect immediately when tapped.
    const controller = this.startAliyahStream({
      ...options,
      bypassRateLimitCooldown: options?.bypassRateLimitCooldown ?? true,
    });
    controller.finalize(text);
    return controller;
  }

  private static handlePlaybackComplete() {
    const callback = this.onEndCallback;
    this.isNativeSpeaking = false;
    this.isNativeUrlPlaying = false;
    this.activeId = null;
    this.currentMode = null;
    this.audio = null;
    this.onEndCallback = null;
    this.notifyListeners();

    try {
      DuaAudioService.stopAmbient();
    } catch {}

    if (callback) {
      try {
        callback();
      } catch (e) {
        console.warn("[VoiceService] Error in onEnd callback:", e);
      }
    }
  }

  private static stopAudioInternal() {
    this.isNativeSpeaking = false;
    this.isNativeUrlPlaying = false;
    if (this.activeStreamAbort) {
      try {
        this.activeStreamAbort.abort();
      } catch {}
      this.activeStreamAbort = null;
    }
    NativeAudioBridge.stopNativeSpeak();
    NativeAudioBridge.stopUrlNative();
    if (this.pauseTimeout) {
      clearTimeout(this.pauseTimeout);
      this.pauseTimeout = null;
    }
    if (this.synth) {
      try {
        this.synth.cancel();
      } catch {}
    }
    if (this.audio) {
      try {
        this.audio.onended = null;
        this.audio.onerror = null;
        this.audio.pause();
        this.audio.src = '';
        this.audio.load();
      } catch {}
      this.audio = null;
    }
    this.revokeAllBlobUrls();
  }

  static stop() {
    this.activeSessionId = ++this.sessionCounter;
    if (this.continuousDelayTimeout) {
      clearTimeout(this.continuousDelayTimeout);
      this.continuousDelayTimeout = null;
    }
    if (this.pauseTimeout) {
      clearTimeout(this.pauseTimeout);
      this.pauseTimeout = null;
    }
    this.isContinuousActive = false;
    this.isPausedState = false;
    this.stopAudioInternal();
    try {
      DuaAudioService.stopAmbient();
    } catch {}
    this.activeId = null;
    this.currentMode = null;
    this.notifyListeners();
  }
}
