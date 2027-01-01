import React, { useState, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Hand,
  Droplets,
  CheckCircle2,
  Star,
  Volume2,
  Square,
  Sparkles,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import salahArt from '../../assets/images/kids_salah_art_1798704737382.jpg';
import {
  KidsSalahGroup,
  KidsSalahStepItem,
} from '../../services/habibiKidsService.ts';
import { VoiceService } from '../../services/voiceService.ts';

interface KidsSalahSectionProps {
  steps: KidsSalahStepItem[];
  loading: boolean;
  completedStepIds: string[];
  onToggleStepDone: (step: KidsSalahStepItem) => void;
  hasAccess: boolean;
  onRequireAccess: () => void;
}

export default function KidsSalahSection({
  steps,
  loading,
  completedStepIds,
  onToggleStepDone,
  hasAccess,
  onRequireAccess,
}: KidsSalahSectionProps) {
  const [group, setGroup] = useState<KidsSalahGroup>('wudu');
  const [activeIdx, setActiveIdx] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeStepChipRef = useRef<HTMLButtonElement | null>(null);

  const filtered = useMemo(
    () =>
      steps
        .filter((s) => s.group === group)
        .sort((a, b) => (a.stepNumber || 0) - (b.stepNumber || 0)),
    [steps, group]
  );

  const safeIdx = Math.min(activeIdx, Math.max(0, filtered.length - 1));
  const currentStep = filtered[safeIdx] || null;
  const doneCount = filtered.filter((s) => completedStepIds.includes(s.id)).length;
  const progressPct = filtered.length > 0 ? Math.round((doneCount / filtered.length) * 100) : 0;

  useEffect(() => {
    const unsub = VoiceService.subscribe((state) => {
      if (!state.isPlaying && state.activeId === null) {
        setIsSpeaking(false);
      }
    });
    return () => {
      unsub();
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    VoiceService.stop();
    setIsSpeaking(false);
    activeStepChipRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [currentStep?.id, group]);

  useEffect(() => {
    return () => {
      if (audioRef.current) audioRef.current.pause();
      VoiceService.stop();
    };
  }, []);

  const playAudio = (step: KidsSalahStepItem) => {
    if (!hasAccess) {
      onRequireAccess();
      return;
    }
    if (isSpeaking) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      VoiceService.stop();
      setIsSpeaking(false);
      return;
    }

    const speakWithCharon = () => {
      const content = step.arabicText || step.transliteration || step.instruction;
      if (!content) return;
      setIsSpeaking(true);
      if (step.arabicText) {
        VoiceService.speakArabic(step.arabicText, `kids_salah_${step.id}`, () => {
          setIsSpeaking(false);
        });
      } else {
        VoiceService.speak(content, 'en', `kids_salah_${step.id}`, () => {
          setIsSpeaking(false);
        });
      }
    };

    if (step.audioUrl) {
      if (audioRef.current) audioRef.current.pause();
      const el = new Audio(step.audioUrl);
      audioRef.current = el;
      el.onended = () => setIsSpeaking(false);
      el.onerror = () => speakWithCharon();
      setIsSpeaking(true);
      void el.play().catch(() => speakWithCharon());
    } else {
      speakWithCharon();
    }
  };

  return (
    <div className="space-y-4">
      {/* Compact Hero Banner (always dark scrim for crisp text in light & dark mode) */}
      <div
        data-keep-dark="true"
        className="relative rounded-3xl overflow-hidden border border-[#144437]/25 dark:border-emerald-900/60 min-h-[126px] sm:min-h-[144px] flex items-end bg-[#0A2F26]"
      >
        <img
          src={salahArt}
          alt="Wudu and Salah illustration"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#082A21]/95 via-[#082A21]/68 to-[#082A21]/20" />
        <div className="relative p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2 w-full">
          <div className="space-y-0.5">
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-white">
              Learn Wudu &amp; Salah
            </h2>
            <p className="text-xs sm:text-sm text-emerald-50/90 max-w-xl">
              Tap any step number below and move right through — everything stays in one calm card.
            </p>
          </div>
          <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5 shrink-0 tabular-nums">
            <Sparkles size={14} /> {doneCount}/{filtered.length} Done
          </span>
        </div>
      </div>

      {/* Group Switcher + Progress Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'wudu' as KidsSalahGroup, label: 'Wudu', icon: Droplets },
            { id: 'salah' as KidsSalahGroup, label: 'Salah Steps', icon: Hand },
            { id: 'postures' as KidsSalahGroup, label: 'Postures & Adab', icon: Star },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = group === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setGroup(tab.id);
                  setActiveIdx(0);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all cursor-pointer ${
                  active
                    ? 'bg-brand-primary text-on-primary border-brand-primary shadow-sm'
                    : 'bg-brand-sidebar text-app-text-muted border-brand-border hover:text-app-text'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {filtered.length > 0 && (
          <div className="flex items-center gap-2.5 sm:w-48">
            <div className="flex-1 h-2 rounded-full bg-brand-sidebar border border-brand-border overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="text-[11px] font-bold text-app-text-muted tabular-nums shrink-0">
              {progressPct}%
            </span>
          </div>
        )}
      </div>

      {loading ? (
        <div className="h-64 rounded-3xl bg-brand-sidebar border border-brand-border animate-pulse" />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-brand-sidebar border border-brand-border p-10 text-center space-y-2">
          <Hand size={32} className="mx-auto text-brand-primary opacity-70" />
          <p className="text-sm font-semibold text-app-text">No tutorial steps published for this group yet.</p>
          <p className="text-xs text-app-text-muted">Admins can add illustrated Wudu & Salah steps in Habibi Kids Studio.</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {/* Compact Horizontal Step Strip (zero vertical list above card!) */}
          <div
            role="tablist"
            aria-label="Choose a step"
            className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-0.5 px-0.5 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {filtered.map((step, idx) => {
              const isSelected = idx === safeIdx;
              const isDone = completedStepIds.includes(step.id);
              return (
                <button
                  key={step.id}
                  ref={isSelected ? activeStepChipRef : undefined}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveIdx(idx)}
                  className={`snap-center shrink-0 rounded-2xl px-3 py-2 border-2 transition-all flex items-center gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-brand-primary text-on-primary border-brand-primary shadow-md'
                      : isDone
                      ? 'bg-emerald-500/10 border-emerald-500/40 text-app-text'
                      : 'bg-brand-sidebar border-brand-border text-app-text hover:border-brand-primary/50'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-white/20 text-on-primary'
                        : isDone
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : 'bg-brand-depth text-brand-primary'
                    }`}
                  >
                    {isDone && !isSelected ? <CheckCircle2 size={13} /> : step.stepNumber}
                  </span>
                  <span className="text-xs font-bold whitespace-nowrap max-w-[140px] truncate">
                    {step.title}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Single Focused Step Stage Card */}
          {currentStep && (
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep.id}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.16 }}
                className="rounded-3xl bg-brand-sidebar border border-brand-border overflow-hidden"
              >
                <div className="relative h-36 sm:h-48 bg-slate-900 overflow-hidden" data-keep-dark="true">
                  <img
                    src={currentStep.illustrationUrl || salahArt}
                    alt={currentStep.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-xl bg-slate-950/80 border border-white/15 text-xs font-bold text-amber-300">
                    Step {currentStep.stepNumber} of {filtered.length}
                  </span>
                  {completedStepIds.includes(currentStep.id) && (
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-xl bg-emerald-600 text-white text-[11px] font-bold flex items-center gap-1">
                      <CheckCircle2 size={12} /> Done
                    </span>
                  )}
                </div>

                <div className="p-4 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-xl sm:text-2xl font-extrabold font-display text-app-text">
                        {currentStep.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-app-text-muted mt-1 leading-relaxed">
                        {currentStep.instruction}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => playAudio(currentStep)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors ${
                        isSpeaking
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-brand-primary text-on-primary hover:opacity-90'
                      }`}
                    >
                      {isSpeaking ? (
                        <>
                          <Square size={12} className="fill-current" /> Stop
                        </>
                      ) : (
                        <>
                          <Volume2 size={14} /> Listen
                        </>
                      )}
                    </button>
                  </div>

                  {(currentStep.arabicText || currentStep.transliteration || currentStep.meaning) && (
                    <div className="rounded-2xl bg-brand-depth border border-brand-border p-4 text-center space-y-1">
                      {currentStep.arabicText && (
                        <p dir="rtl" className="font-arabic text-2xl sm:text-3xl text-brand-primary leading-relaxed">
                          {currentStep.arabicText}
                        </p>
                      )}
                      {currentStep.transliteration && (
                        <p className="text-xs sm:text-sm font-bold text-app-text">{currentStep.transliteration}</p>
                      )}
                      {currentStep.meaning && (
                        <p className="text-xs text-app-text-muted italic">"{currentStep.meaning}"</p>
                      )}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={safeIdx === 0}
                        onClick={() => setActiveIdx((p) => Math.max(0, p - 1))}
                        className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-brand-border bg-brand-depth text-xs font-bold text-app-text hover:border-brand-primary disabled:opacity-35 flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft size={15} /> Prev
                      </button>
                      <button
                        type="button"
                        disabled={safeIdx >= filtered.length - 1}
                        onClick={() => setActiveIdx((p) => Math.min(filtered.length - 1, p + 1))}
                        className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-brand-primary text-on-primary text-xs font-bold disabled:opacity-35 flex items-center justify-center gap-1 cursor-pointer hover:opacity-90"
                      >
                        Next <ChevronRight size={15} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!hasAccess) {
                          onRequireAccess();
                          return;
                        }
                        onToggleStepDone(currentStep);
                        if (!completedStepIds.includes(currentStep.id) && safeIdx < filtered.length - 1) {
                          setTimeout(() => setActiveIdx((p) => Math.min(filtered.length - 1, p + 1)), 450);
                        }
                      }}
                      className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                        completedStepIds.includes(currentStep.id)
                          ? 'bg-emerald-600/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      {completedStepIds.includes(currentStep.id) ? (
                        <>
                          <CheckCircle2 size={15} /> Completed
                        </>
                      ) : (
                        <>
                          <Star size={15} className="fill-amber-300 text-amber-300" />
                          Done (+{currentStep.starsReward || 5} ★)
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      )}
    </div>
  );
}
