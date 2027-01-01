import React, { useEffect, useMemo, useState } from 'react';
import { Sliders, Volume2, Square, RefreshCw, RotateCcw, X, Sparkles } from 'lucide-react';
import { VoiceService } from '../services/voiceService.ts';
import {
  type AliyahVoiceSettings,
  DEFAULT_ALIYAH_VOICE_SETTINGS,
} from '../services/aliyahMemoriseProgressService.ts';

interface AliyahVoiceSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AliyahVoiceSettings;
  onChange: (next: AliyahVoiceSettings) => void;
  isLightTheme: boolean;
}

const PITCH_PRESETS = [
  { label: 'Deep', value: 0.85 },
  { label: 'Warm', value: 0.95 },
  { label: 'Natural', value: 1.0 },
  { label: 'Bright', value: 1.15 },
];

const RATE_PRESETS = [
  { label: 'Calm', value: 0.85 },
  { label: 'Normal', value: 1.0 },
  { label: 'Brisk', value: 1.2 },
];

const STUDIO_VOICES = [
  { id: 'Charon', label: 'Charon — Storyteller (Default · Warm, calm, cinematic)' },
  { id: 'Kore', label: 'Kore — Clear & Gentle' },
  { id: 'Puck', label: 'Puck — Friendly & Expressive' },
  { id: 'Fenrir', label: 'Fenrir — Deep & Steady' },
  { id: 'Zephyr', label: 'Zephyr — Bright & Calm' },
];

export default function AliyahVoiceSettingsModal({
  isOpen,
  onClose,
  settings,
  onChange,
  isLightTheme,
}: AliyahVoiceSettingsModalProps) {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [previewLang, setPreviewLang] = useState<'en' | 'ar'>('en');
  const [isSpeakingPreview, setIsSpeakingPreview] = useState(false);

  const loadVoices = () => {
    setVoices(VoiceService.getAvailableVoices('all'));
  };

  useEffect(() => {
    if (!isOpen) return;
    loadVoices();
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    if (synth) {
      const handler = () => loadVoices();
      synth.addEventListener?.('voiceschanged', handler);
      const t = window.setTimeout(loadVoices, 350);
      return () => {
        synth.removeEventListener?.('voiceschanged', handler);
        window.clearTimeout(t);
      };
    }
  }, [isOpen]);

  useEffect(() => {
    const unsub = VoiceService.subscribe((st) => {
      setIsSpeakingPreview(st.isPlaying && st.activeId === 'aliyah-voice-preview');
    });
    return unsub;
  }, []);

  const englishVoices = useMemo(
    () => voices.filter((v) => v.lang.toLowerCase().startsWith('en')),
    [voices]
  );
  const arabicVoices = useMemo(
    () => voices.filter((v) => v.lang.toLowerCase().startsWith('ar')),
    [voices]
  );
  const otherVoices = useMemo(
    () =>
      voices.filter(
        (v) =>
          !v.lang.toLowerCase().startsWith('en') &&
          !v.lang.toLowerCase().startsWith('ar')
      ),
    [voices]
  );

  if (!isOpen) return null;

  const surface = isLightTheme
    ? 'bg-[#FBF7EF] text-[#1F170C] border-[#DFD4C1]'
    : 'bg-slate-900 text-white border-white/15';
  const cardBg = isLightTheme
    ? 'bg-[#F2E9D9] border-[#DFD4C1]'
    : 'bg-white/[0.04] border-white/10';
  const muted = isLightTheme ? 'text-[#6E5D48]' : 'text-slate-400';

  const handleTestVoice = () => {
    if (isSpeakingPreview) {
      VoiceService.stop();
      return;
    }
    const sample =
      previewLang === 'ar'
        ? 'السلام عليكم، قراءتك طيبة، حافظ على مد الحروف بهدوء.'
        : 'Assalamu Alaikum. Your recitation flow is steady — keep lengthening each madd calmly for two counts.';
    VoiceService.previewVoice(sample, previewLang, {
      voiceURI: settings.voiceURI,
      geminiVoice: settings.geminiVoice || 'Charon',
      pitch: settings.pitch,
      rate: settings.rate,
    });
  };

  const update = (patch: Partial<AliyahVoiceSettings>) => {
    const next = { ...settings, ...patch };
    onChange(next);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Aliyah AI Voice and Pitch Settings"
    >
      <div className={`w-full max-w-lg max-h-[90vh] rounded-3xl border shadow-2xl overflow-hidden flex flex-col ${surface}`}>
        {/* Header */}
        <div className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${isLightTheme ? 'border-[#DFD4C1]' : 'border-white/10'}`}>
          <div>
            <div className={`text-[10px] font-extrabold uppercase tracking-widest flex items-center gap-1.5 ${isLightTheme ? 'text-emerald-800' : 'text-emerald-400'}`}>
              <Sliders size={13} />
              <span>Aliyah AI Assistant</span>
            </div>
            <h2 className="text-lg font-black tracking-tight">Voice Selection &amp; Pitch Tuning</h2>
          </div>

          <button
            type="button"
            onClick={() => {
              VoiceService.stop();
              onClose();
            }}
            aria-label="Close voice settings"
            className={`min-w-[38px] min-h-[38px] rounded-xl border flex items-center justify-center cursor-pointer ${cardBg}`}
          >
            <X size={17} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-5">
          {/* Voice selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="aliyah-voice-select" className="text-xs font-extrabold uppercase tracking-wider">
                Assistant Voice
              </label>
              <button
                type="button"
                onClick={loadVoices}
                className={`text-[11px] font-semibold flex items-center gap-1 hover:opacity-100 cursor-pointer ${muted}`}
              >
                <RefreshCw size={12} />
                <span>Refresh ({voices.length})</span>
              </button>
            </div>

            <select
              id="aliyah-voice-select"
              value={settings.voiceURI ? `device:${settings.voiceURI}` : `studio:${settings.geminiVoice || 'Charon'}`}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw.startsWith('studio:')) {
                  update({ voiceURI: '', geminiVoice: raw.slice('studio:'.length) || 'Charon' });
                } else if (raw.startsWith('device:')) {
                  update({ voiceURI: raw.slice('device:'.length) });
                } else {
                  update({ voiceURI: '', geminiVoice: 'Charon' });
                }
              }}
              className={`w-full min-h-[44px] px-3 py-2 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                isLightTheme
                  ? 'bg-white border-[#D4C5AE] text-[#1F170C]'
                  : 'bg-slate-950 border-white/15 text-white'
              }`}
            >
              <optgroup label="Studio Storyteller Voices (Web & Android)">
                {STUDIO_VOICES.map((sv) => (
                  <option key={sv.id} value={`studio:${sv.id}`}>
                    {sv.label}
                  </option>
                ))}
              </optgroup>
              {englishVoices.length > 0 && (
                <optgroup label={`Device English Voices (${englishVoices.length})`}>
                  {englishVoices.map((v) => (
                    <option key={v.voiceURI} value={`device:${v.voiceURI}`}>
                      {v.name} ({v.lang}){v.localService ? ' · Local' : ' · Cloud'}
                    </option>
                  ))}
                </optgroup>
              )}
              {arabicVoices.length > 0 && (
                <optgroup label={`Device Arabic Voices (${arabicVoices.length})`}>
                  {arabicVoices.map((v) => (
                    <option key={v.voiceURI} value={`device:${v.voiceURI}`}>
                      {v.name} ({v.lang}){v.localService ? ' · Local' : ' · Cloud'}
                    </option>
                  ))}
                </optgroup>
              )}
              {otherVoices.length > 0 && (
                <optgroup label={`Other Device Voices (${otherVoices.length})`}>
                  {otherVoices.map((v) => (
                    <option key={v.voiceURI} value={`device:${v.voiceURI}`}>
                      {v.name} ({v.lang})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            <p className={`text-[11px] ${muted}`}>
              Uses <strong className={isLightTheme ? 'text-emerald-800' : 'text-emerald-400'}>Charon</strong> (warm, calm, cinematic Storyteller pacing) by default across Web and Android, with automatic offline device fallback.
            </p>
          </div>

          {/* Pitch Tuning */}
          <div className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="aliyah-pitch-slider" className="text-xs font-extrabold uppercase tracking-wider">
                Pitch Tuning
              </label>
              <span className="text-sm font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {settings.pitch.toFixed(2)}x
              </span>
            </div>

            <input
              id="aliyah-pitch-slider"
              type="range"
              min={0.5}
              max={1.5}
              step={0.05}
              value={settings.pitch}
              onChange={(e) => update({ pitch: parseFloat(e.target.value) })}
              className="w-full accent-emerald-500 cursor-pointer"
            />

            <div className="flex items-center justify-between text-[10px] font-semibold">
              <span className={muted}>Deeper (0.5x)</span>
              <span className={muted}>Natural (1.0x)</span>
              <span className={muted}>Brighter (1.5x)</span>
            </div>

            <div className="grid grid-cols-4 gap-2 pt-1">
              {PITCH_PRESETS.map((p) => {
                const active = Math.abs(settings.pitch - p.value) < 0.02;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => update({ pitch: p.value })}
                    className={`min-h-[34px] rounded-xl border text-[11px] font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-emerald-600 border-emerald-500 text-white'
                        : isLightTheme
                        ? 'bg-white/60 border-[#D4C5AE] text-[#1F170C] hover:bg-white'
                        : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Speaking Pace */}
          <div className={`p-4 rounded-2xl border space-y-3 ${cardBg}`}>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="aliyah-rate-slider" className="text-xs font-extrabold uppercase tracking-wider">
                Speaking Pace
              </label>
              <span className="text-sm font-black font-mono tabular-nums text-amber-600 dark:text-amber-400">
                {settings.rate.toFixed(2)}x
              </span>
            </div>

            <input
              id="aliyah-rate-slider"
              type="range"
              min={0.75}
              max={1.5}
              step={0.05}
              value={settings.rate}
              onChange={(e) => update({ rate: parseFloat(e.target.value) })}
              className="w-full accent-amber-500 cursor-pointer"
            />

            <div className="grid grid-cols-3 gap-2">
              {RATE_PRESETS.map((p) => {
                const active = Math.abs(settings.rate - p.value) < 0.02;
                return (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => update({ rate: p.value })}
                    className={`min-h-[34px] rounded-xl border text-[11px] font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-amber-500 border-amber-400 text-slate-950'
                        : isLightTheme
                        ? 'bg-white/60 border-[#D4C5AE] text-[#1F170C] hover:bg-white'
                        : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {p.label} ({p.value}x)
                  </button>
                );
              })}
            </div>
          </div>

          {/* Auto-speak Tajweed Audit toggle */}
          <button
            type="button"
            role="switch"
            aria-checked={settings.speakFeedback}
            onClick={() => update({ speakFeedback: !settings.speakFeedback })}
            className={`w-full p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${cardBg}`}
          >
            <div>
              <div className="text-xs font-extrabold flex items-center gap-1.5">
                <Sparkles size={13} className="text-amber-500" />
                <span>Speak Tajweed Audit Summary</span>
              </div>
              <p className={`text-[11px] mt-0.5 ${muted}`}>
                Automatically read Aliyah&rsquo;s Tajweed coaching feedback aloud using this voice and pitch.
              </p>
            </div>
            <span
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase shrink-0 ${
                settings.speakFeedback
                  ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300'
                  : isLightTheme
                  ? 'bg-[#DDD1BC] text-[#6E5D48]'
                  : 'bg-white/10 text-slate-400'
              }`}
            >
              {settings.speakFeedback ? 'On' : 'Off'}
            </span>
          </button>

          {/* Live Preview Controls */}
          <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${cardBg}`}>
            <div className="flex items-center gap-1.5">
              {(['en', 'ar'] as const).map((lng) => (
                <button
                  key={lng}
                  type="button"
                  onClick={() => setPreviewLang(lng)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    previewLang === lng
                      ? isLightTheme
                        ? 'bg-[#1F170C] text-[#FBF7EF]'
                        : 'bg-white/15 text-white'
                      : muted
                  }`}
                >
                  {lng === 'en' ? 'English Sample' : 'Arabic Sample'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleTestVoice}
              className={`min-h-[40px] px-4 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                isSpeakingPreview
                  ? 'bg-rose-500 text-white hover:bg-rose-400'
                  : 'bg-emerald-600 text-white hover:bg-emerald-500'
              }`}
            >
              {isSpeakingPreview ? <Square size={13} /> : <Volume2 size={14} />}
              <span>{isSpeakingPreview ? 'Stop Preview' : 'Test Aliyah Voice'}</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className={`px-5 py-3 border-t flex items-center justify-between gap-2 ${isLightTheme ? 'border-[#DFD4C1] bg-[#F2E9D9]/60' : 'border-white/10 bg-black/25'}`}>
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_ALIYAH_VOICE_SETTINGS })}
            className={`text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:opacity-100 ${muted}`}
          >
            <RotateCcw size={13} />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={() => {
              VoiceService.stop();
              onClose();
            }}
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
          >
            Save &amp; Close
          </button>
        </div>
      </div>
    </div>
  );
}
