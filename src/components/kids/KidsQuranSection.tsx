import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  BookOpen,
  Play,
  Pause,
  Eye,
  EyeOff,
  CheckCircle2,
  Star,
  Sparkles,
  Volume2,
  Square,
  ChevronLeft,
  ChevronRight,
  Layers,
  List,
} from 'lucide-react';
import quranArt from '../../assets/images/kids_quran_art_1798704736499.jpg';
import {
  KidsQuranItem,
  KIDS_DIFFICULTY_META,
} from '../../services/habibiKidsService.ts';
import { VoiceService } from '../../services/voiceService.ts';

interface KidsQuranSectionProps {
  items: KidsQuranItem[];
  loading: boolean;
  memorisedIds: string[];
  onMarkMemorised: (item: KidsQuranItem) => void;
  hasAccess: boolean;
  onRequireAccess: () => void;
}

export default function KidsQuranSection({
  items,
  loading,
  memorisedIds,
  onMarkMemorised,
  hasAccess,
  onRequireAccess,
}: KidsQuranSectionProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [verseIdx, setVerseIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
  const [hideArabic, setHideArabic] = useState(false);
  const [hideMeaning, setHideMeaning] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speakingVerseId, setSpeakingVerseId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeChipRef = useRef<HTMLButtonElement | null>(null);

  const safeIdx = Math.min(selectedIdx, Math.max(0, items.length - 1));
  const active = items[safeIdx] || null;
  const verses = active?.verses || [];
  const safeVerseIdx = Math.min(verseIdx, Math.max(0, verses.length - 1));
  const activeVerse = verses[safeVerseIdx] || null;

  useEffect(() => {
    const unsub = VoiceService.subscribe((state) => {
      if (!state.isPlaying) {
        setSpeakingVerseId(null);
      } else if (typeof state.activeId === 'string' && state.activeId.startsWith('kids_quran_')) {
        setSpeakingVerseId(state.activeId);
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
    setSpeakingVerseId(null);
    setIsPlaying(false);
    setVerseIdx(0);
    // Keep selected surah chip centered inside the horizontal strip
    activeChipRef.current?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [active?.id]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      VoiceService.stop();
    };
  }, []);

  const toggleRecitation = () => {
    if (!active) return;
    if (!hasAccess) {
      onRequireAccess();
      return;
    }
    if (!active.audioUrl) return;
    VoiceService.stop();
    setSpeakingVerseId(null);
    if (isPlaying && audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
      return;
    }
    const el = audioRef.current || new Audio(active.audioUrl);
    audioRef.current = el;
    el.onended = () => setIsPlaying(false);
    el.onerror = () => setIsPlaying(false);
    void el.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
  };

  const handleSpeakVerse = (arabic: string, verseKey: string) => {
    if (!hasAccess) {
      onRequireAccess();
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
    if (speakingVerseId === verseKey) {
      VoiceService.stop();
      setSpeakingVerseId(null);
      return;
    }
    setSpeakingVerseId(verseKey);
    VoiceService.speakArabic(arabic, verseKey, () => {
      setSpeakingVerseId((prev) => (prev === verseKey ? null : prev));
    });
  };

  const goToSurah = (idx: number) => {
    const clamped = Math.max(0, Math.min(items.length - 1, idx));
    setSelectedIdx(clamped);
  };

  return (
    <div className="space-y-4">
      {/* Compact Hero Banner (always dark scrim for crisp text in light & dark mode) */}
      <div
        data-keep-dark="true"
        className="relative rounded-3xl overflow-hidden border border-[#144437]/25 dark:border-emerald-900/60 min-h-[126px] sm:min-h-[144px] flex items-end bg-[#0A2F26]"
      >
        <img
          src={quranArt}
          alt="Quran for Kids illustration"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#082A21]/95 via-[#082A21]/68 to-[#082A21]/20" />
        <div className="relative p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2 w-full">
          <div className="space-y-0.5">
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-white">
              Quran for Kids
            </h2>
            <p className="text-xs sm:text-sm text-emerald-50/90 max-w-xl">
              Tap a surah below and swipe through verses easily — zero endless scrolling.
            </p>
          </div>
          <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5 shrink-0 tabular-nums">
            <Sparkles size={14} /> {memorisedIds.length}/{items.length} Memorised
          </span>
        </div>
      </div>

      {loading ? (
        <div className="h-56 rounded-3xl bg-brand-sidebar border border-brand-border animate-pulse" />
      ) : items.length === 0 ? (
        <div className="rounded-2xl bg-brand-sidebar border border-brand-border p-10 text-center space-y-2">
          <BookOpen size={32} className="mx-auto text-brand-primary opacity-70" />
          <p className="text-sm font-semibold text-app-text">No short surahs published yet.</p>
          <p className="text-xs text-app-text-muted">Admins can add Quran lessons, recitations, and verses in Habibi Kids Studio.</p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {/* Compact Horizontal Surah Strip (no vertical stacking above card!) */}
          <div
            role="tablist"
            aria-label="Choose a Surah"
            className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-0.5 px-0.5 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {items.map((item, idx) => {
              const isSelected = idx === safeIdx;
              const done = memorisedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  ref={isSelected ? activeChipRef : undefined}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => goToSurah(idx)}
                  className={`snap-center shrink-0 rounded-2xl px-3.5 py-2 border-2 transition-all flex items-center gap-2 cursor-pointer ${
                    isSelected
                      ? 'bg-brand-primary text-on-primary border-brand-primary shadow-md'
                      : 'bg-brand-sidebar text-app-text border-brand-border hover:border-brand-primary/50'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-lg text-[11px] font-bold flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-white/20 text-on-primary'
                        : done
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : 'bg-brand-depth text-brand-primary'
                    }`}
                  >
                    {done && !isSelected ? <CheckCircle2 size={13} /> : item.surahNumber}
                  </span>
                  <div className="text-left leading-tight">
                    <span className="block text-xs font-bold whitespace-nowrap">{item.title}</span>
                    <span
                      className={`block font-arabic text-xs leading-none mt-0.5 ${
                        isSelected ? 'text-on-primary/90' : 'text-brand-primary'
                      }`}
                    >
                      {item.arabicTitle}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Surah Stage Card */}
          {active && (
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className="rounded-3xl bg-brand-sidebar border border-brand-border p-4 sm:p-6 space-y-4"
            >
              {/* Card Header with Prev/Next Surah */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-border pb-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] mb-1">
                    <span className={`font-semibold px-2 py-0.5 rounded-lg border ${KIDS_DIFFICULTY_META[active.difficulty]?.badgeClass || ''}`}>
                      {KIDS_DIFFICULTY_META[active.difficulty]?.label || 'Beginner'}
                    </span>
                    <span className="text-app-text-dim font-medium">
                      Surah {safeIdx + 1} of {items.length}
                    </span>
                    {active.reciter && (
                      <span className="text-app-text-dim hidden sm:inline">· {active.reciter}</span>
                    )}
                  </div>
                  <h3 className="text-xl sm:text-2xl font-extrabold font-display text-app-text flex flex-wrap items-center gap-2">
                    <span>{active.title}</span>
                    <span className="font-arabic text-brand-primary font-normal">
                      {active.arabicTitle}
                    </span>
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={safeIdx === 0}
                    onClick={() => goToSurah(safeIdx - 1)}
                    aria-label="Previous Surah"
                    className="w-9 h-9 rounded-xl border border-brand-border bg-brand-depth text-app-text hover:border-brand-primary disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    type="button"
                    disabled={safeIdx >= items.length - 1}
                    onClick={() => goToSurah(safeIdx + 1)}
                    aria-label="Next Surah"
                    className="w-9 h-9 rounded-xl border border-brand-border bg-brand-depth text-app-text hover:border-brand-primary disabled:opacity-35 flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight size={16} />
                  </button>
                  {active.audioUrl && (
                    <button
                      type="button"
                      onClick={toggleRecitation}
                      className="px-3.5 py-2 rounded-xl bg-brand-primary text-on-primary font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90"
                    >
                      {isPlaying ? <Pause size={15} /> : <Play size={15} />}
                      <span className="hidden sm:inline">{isPlaying ? 'Pause' : 'Play Surah'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Controls Row: Card vs All + Hide Arabic/Meaning */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setHideArabic((p) => !p)}
                    className="px-3 py-1.5 rounded-xl border border-brand-border bg-brand-depth text-xs font-semibold text-app-text hover:border-brand-primary flex items-center gap-1.5 cursor-pointer"
                  >
                    {hideArabic ? <Eye size={13} /> : <EyeOff size={13} />}
                    {hideArabic ? 'Show Arabic' : 'Hide Arabic'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHideMeaning((p) => !p)}
                    className="px-3 py-1.5 rounded-xl border border-brand-border bg-brand-depth text-xs font-semibold text-app-text hover:border-brand-primary flex items-center gap-1.5 cursor-pointer"
                  >
                    {hideMeaning ? <Eye size={13} /> : <EyeOff size={13} />}
                    {hideMeaning ? 'Show Meaning' : 'Hide Meaning'}
                  </button>
                </div>

                <div className="inline-flex rounded-xl border border-brand-border bg-brand-depth p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode('card')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      viewMode === 'card'
                        ? 'bg-brand-primary text-on-primary'
                        : 'text-app-text-muted hover:text-app-text'
                    }`}
                  >
                    <Layers size={12} /> Card
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                      viewMode === 'list'
                        ? 'bg-brand-primary text-on-primary'
                        : 'text-app-text-muted hover:text-app-text'
                    }`}
                  >
                    <List size={12} /> All
                  </button>
                </div>
              </div>

              {active.memorisationTip && (
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
                  <strong>Tip:</strong> {active.memorisationTip}
                </div>
              )}

              {/* Verse Display: Focused Flashcard Mode OR Compact List */}
              {verses.length > 0 && viewMode === 'card' && activeVerse ? (
                <div className="space-y-3">
                  {/* Verse progress bar */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 rounded-full bg-brand-depth overflow-hidden border border-brand-border">
                      <div
                        className="h-full bg-brand-primary transition-all duration-300"
                        style={{
                          width: `${((safeVerseIdx + 1) / Math.max(1, verses.length)) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-app-text-muted tabular-nums shrink-0">
                      Ayah {safeVerseIdx + 1} / {verses.length}
                    </span>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${active.id}_v_${safeVerseIdx}`}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -12 }}
                      transition={{ duration: 0.16 }}
                      className="rounded-2xl bg-brand-depth border border-brand-border p-5 sm:p-7 space-y-4 text-center min-h-[190px] flex flex-col justify-center"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-brand-primary/15 text-brand-primary text-xs font-bold">
                          Verse {activeVerse.number || safeVerseIdx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleSpeakVerse(
                              activeVerse.arabic,
                              `kids_quran_${active.id}_${safeVerseIdx}`
                            )
                          }
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                            speakingVerseId === `kids_quran_${active.id}_${safeVerseIdx}`
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-brand-primary text-on-primary hover:opacity-90'
                          }`}
                        >
                          {speakingVerseId === `kids_quran_${active.id}_${safeVerseIdx}` ? (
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

                      <p
                        dir="rtl"
                        className={`font-arabic text-3xl sm:text-4xl text-app-text leading-loose transition-all ${
                          hideArabic ? 'blur-md select-none opacity-35' : ''
                        }`}
                      >
                        {activeVerse.arabic}
                      </p>

                      {!hideMeaning && (
                        <div className="space-y-1 max-w-xl mx-auto">
                          {activeVerse.transliteration && (
                            <p className="text-sm font-bold text-brand-primary">
                              {activeVerse.transliteration}
                            </p>
                          )}
                          {activeVerse.translation && (
                            <p className="text-xs sm:text-sm text-app-text-muted leading-relaxed">
                              {activeVerse.translation}
                            </p>
                          )}
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>

                  {/* Prev / Next Verse Controls Right Below Card */}
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={safeVerseIdx === 0}
                      onClick={() => setVerseIdx((p) => Math.max(0, p - 1))}
                      className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-brand-border bg-brand-depth text-xs font-bold text-app-text hover:border-brand-primary disabled:opacity-35 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ChevronLeft size={15} /> Prev Verse
                    </button>

                    <div className="hidden sm:flex items-center gap-1.5">
                      {verses.map((_, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setVerseIdx(i)}
                          aria-label={`Go to verse ${i + 1}`}
                          className={`h-2 rounded-full transition-all cursor-pointer ${
                            i === safeVerseIdx
                              ? 'w-6 bg-brand-primary'
                              : 'w-2 bg-brand-border hover:bg-brand-primary/50'
                          }`}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={safeVerseIdx >= verses.length - 1}
                      onClick={() => setVerseIdx((p) => Math.min(verses.length - 1, p + 1))}
                      className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-brand-primary text-on-primary text-xs font-bold disabled:opacity-35 flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-90"
                    >
                      Next Verse <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
                  {verses.map((v, idx) => {
                    const verseKey = `kids_quran_${active.id}_list_${idx}`;
                    const speakingThis = speakingVerseId === verseKey;
                    return (
                      <div
                        key={idx}
                        className="rounded-2xl bg-brand-depth border border-brand-border p-4 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span className="w-7 h-7 rounded-lg bg-brand-primary/15 text-brand-primary text-xs font-bold flex items-center justify-center shrink-0">
                            {v.number || idx + 1}
                          </span>
                          <p
                            dir="rtl"
                            className={`font-arabic text-2xl sm:text-3xl text-app-text leading-relaxed text-right flex-1 transition-all ${
                              hideArabic ? 'blur-md select-none opacity-40' : ''
                            }`}
                          >
                            {v.arabic}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleSpeakVerse(v.arabic, verseKey)}
                            className={`p-2 rounded-lg shrink-0 cursor-pointer transition-colors ${
                              speakingThis
                                ? 'bg-amber-500 text-slate-950'
                                : 'text-app-text-muted hover:text-brand-primary hover:bg-brand-primary/10'
                            }`}
                            title={speakingThis ? 'Stop voice' : 'Listen to verse'}
                          >
                            {speakingThis ? <Square size={15} className="fill-current" /> : <Volume2 size={16} />}
                          </button>
                        </div>
                        {!hideMeaning && (
                          <div className="pl-10 space-y-0.5">
                            {v.transliteration && (
                              <p className="text-xs font-semibold text-brand-primary">{v.transliteration}</p>
                            )}
                            {v.translation && (
                              <p className="text-xs sm:text-sm text-app-text-muted">{v.translation}</p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Bottom Action: Mark Memorised + Next Surah */}
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (!hasAccess) {
                      onRequireAccess();
                      return;
                    }
                    onMarkMemorised(active);
                  }}
                  className={`flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-all ${
                    memorisedIds.includes(active.id)
                      ? 'bg-emerald-600/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                  }`}
                >
                  {memorisedIds.includes(active.id) ? (
                    <>
                      <CheckCircle2 size={16} /> Surah Memorised! MashaAllah!
                    </>
                  ) : (
                    <>
                      <Star size={16} className="fill-amber-300 text-amber-300" />
                      I Memorised This Surah (+{active.starsReward || 15} ★)
                    </>
                  )}
                </button>
                {safeIdx < items.length - 1 && (
                  <button
                    type="button"
                    onClick={() => goToSurah(safeIdx + 1)}
                    className="sm:w-auto px-5 py-3 rounded-xl border border-brand-border bg-brand-depth text-app-text hover:border-brand-primary text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    Next Surah <ChevronRight size={15} />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}
