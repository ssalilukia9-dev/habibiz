import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import {
  Volume2,
  CheckCircle2,
  Star,
  Languages,
  Sparkles,
  Play,
  Pause,
  RotateCcw,
  Rewind,
  FastForward,
  ExternalLink,
  Music2,
  Square,
} from 'lucide-react';
import arabicArt from '../../assets/images/kids_arabic_art_1798704737172.jpg';
import {
  KidsArabicLessonItem,
  KIDS_DIFFICULTY_META,
} from '../../services/habibiKidsService.ts';
import { VoiceService } from '../../services/voiceService.ts';
import {
  YoutubeKidsArabicService,
  YoutubeKidsArabicState,
  YOUTUBE_KIDS_ARABIC_URL,
} from '../../services/youtubeKidsArabicService.ts';

interface KidsArabicSectionProps {
  lessons: KidsArabicLessonItem[];
  loading: boolean;
  completedIds: string[];
  onMarkPracticed: (lesson: KidsArabicLessonItem) => void;
  hasAccess: boolean;
  onRequireAccess: () => void;
}

// Vocalized Arabic letter names so Aliyah's Arabic voice engine speaks each letter clearly
const ARABIC_LETTER_TTS_NAMES: Record<string, string> = {
  'أ': 'أَلِف',
  'ا': 'أَلِف',
  'ب': 'بَاء',
  'ت': 'تَاء',
  'ث': 'ثَاء',
  'ج': 'جِيم',
  'ح': 'حَاء',
  'خ': 'خَاء',
  'د': 'دَال',
  'ذ': 'ذَال',
  'ر': 'رَاء',
  'ز': 'زَاي',
  'س': 'سِين',
  'ش': 'شِين',
  'ص': 'صَاد',
  'ض': 'ضَاد',
  'ط': 'طَاء',
  'ظ': 'ظَاء',
  'ع': 'عَيْن',
  'غ': 'غَيْن',
  'ف': 'فَاء',
  'ق': 'قَاف',
  'ك': 'كَاف',
  'ل': 'لَام',
  'م': 'مِيم',
  'ن': 'نُون',
  'ه': 'هَاء',
  'هـ': 'هَاء',
  'و': 'وَاو',
  'ي': 'يَاء',
};

const formatSecs = (sec: number) => {
  const safe = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
};

export default function KidsArabicSection({
  lessons,
  loading,
  completedIds,
  onMarkPracticed,
  hasAccess,
  onRequireAccess,
}: KidsArabicSectionProps) {
  const [selected, setSelected] = useState<KidsArabicLessonItem | null>(null);
  const [playingToken, setPlayingToken] = useState<string | null>(null);
  const [ytState, setYtState] = useState<YoutubeKidsArabicState>(
    YoutubeKidsArabicService.getState()
  );
  const [isAutoVoicePlaying, setIsAutoVoicePlaying] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const autoVoiceRef = useRef<boolean>(false);
  const autoVoiceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playSeqRef = useRef<number>(0);

  const lessonsRef = useRef<KidsArabicLessonItem[]>(lessons);
  lessonsRef.current = lessons;

  useEffect(() => {
    YoutubeKidsArabicService.setTotalLetters(Math.max(1, lessons.length));
  }, [lessons.length]);

  const stopSingleAudio = useCallback(() => {
    playSeqRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (autoVoiceTimerRef.current) {
      clearTimeout(autoVoiceTimerRef.current);
      autoVoiceTimerRef.current = null;
    }
    VoiceService.stop();
    setPlayingToken(null);
  }, []);

  const stopAutoVoice = useCallback(() => {
    autoVoiceRef.current = false;
    setIsAutoVoicePlaying(false);
    if (autoVoiceTimerRef.current) {
      clearTimeout(autoVoiceTimerRef.current);
      autoVoiceTimerRef.current = null;
    }
    VoiceService.stop();
    setPlayingToken(null);
  }, []);

  // Subscribe to YouTube Arabic Alphabet & Vowels continuous song (just like 99 Names of Allah)
  useEffect(() => {
    const unsub = YoutubeKidsArabicService.subscribe((state) => {
      setYtState(state);
      const list = lessonsRef.current;
      if (state.isPlaying && list.length > 0) {
        const active = list[Math.max(0, Math.min(list.length - 1, state.activeLetterIndex))];
        if (active) {
          setSelected(active);
          cardRefs.current[active.id]?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
        }
      }
    });

    return () => {
      unsub();
      autoVoiceRef.current = false;
      if (autoVoiceTimerRef.current) clearTimeout(autoVoiceTimerRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      VoiceService.stop();
      YoutubeKidsArabicService.pause();
    };
  }, []);

  const getSpokenLetterPhrase = (lesson: KidsArabicLessonItem): string => {
    const clean = (lesson.letter || '').trim();
    return ARABIC_LETTER_TTS_NAMES[clean] || clean || lesson.name;
  };

  /**
   * Speaks any Arabic letter, vowel mark, or example word using Aliyah AI's VoiceService
   * (with custom uploaded audio taking priority when present).
   */
  const speakWithAliyahVoice = useCallback(
    (
      lesson: KidsArabicLessonItem,
      options?: {
        customText?: string;
        token?: string;
        onDone?: () => void;
        keepAutoVoice?: boolean;
      }
    ) => {
      if (!hasAccess) {
        onRequireAccess();
        return;
      }
      if (!options?.keepAutoVoice) {
        stopAutoVoice();
      }
      if (ytState.isPlaying) {
        YoutubeKidsArabicService.pause();
      }

      const seq = ++playSeqRef.current;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      VoiceService.stop();

      const token = options?.token || `letter:${lesson.id}`;
      setPlayingToken(token);

      const handleDone = () => {
        if (seq !== playSeqRef.current) return;
        setPlayingToken(null);
        options?.onDone?.();
      };

      const speakViaAliyah = () => {
        if (seq !== playSeqRef.current) return;
        const spokenText = options?.customText
          ? options.customText
          : getSpokenLetterPhrase(lesson);
        VoiceService.speakArabic(spokenText, `kids-arabic-${token}`, handleDone);
      };

      // Use admin-uploaded studio audio if available for the base letter
      if (!options?.customText && lesson.audioUrl) {
        const el = new Audio(lesson.audioUrl);
        el.setAttribute('playsinline', 'true');
        audioRef.current = el;
        el.onended = handleDone;
        el.onerror = speakViaAliyah;
        void el.play().catch(speakViaAliyah);
      } else {
        speakViaAliyah();
      }
    },
    [hasAccess, onRequireAccess, stopAutoVoice, ytState.isPlaying]
  );

  // Step through all letters + vowel sounds continuously using Aliyah AI's Arabic voice
  const startAutoVoiceAt = useCallback(
    (index: number) => {
      const list = lessonsRef.current;
      if (!autoVoiceRef.current || index >= list.length) {
        autoVoiceRef.current = false;
        setIsAutoVoicePlaying(false);
        setPlayingToken(null);
        return;
      }
      const lesson = list[index];
      setSelected(lesson);
      cardRefs.current[lesson.id]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });

      const vowelMarks = (lesson.vowelForms || []).map((v) => v.mark).filter(Boolean);
      const phrase =
        vowelMarks.length > 0
          ? `${getSpokenLetterPhrase(lesson)}، ${vowelMarks.join('، ')}`
          : getSpokenLetterPhrase(lesson);

      speakWithAliyahVoice(lesson, {
        customText: phrase,
        token: `letter:${lesson.id}`,
        keepAutoVoice: true,
        onDone: () => {
          if (!autoVoiceRef.current) return;
          autoVoiceTimerRef.current = setTimeout(() => {
            startAutoVoiceAt(index + 1);
          }, 550);
        },
      });
    },
    [speakWithAliyahVoice]
  );

  const handleToggleAutoVoice = () => {
    if (!hasAccess) {
      onRequireAccess();
      return;
    }
    if (isAutoVoicePlaying) {
      stopAutoVoice();
      return;
    }
    if (ytState.isPlaying) {
      YoutubeKidsArabicService.pause();
    }
    const activeLessonNow = selected || lessons[0];
    const startIdx = Math.max(
      0,
      lessons.findIndex((l) => l.id === activeLessonNow?.id)
    );
    autoVoiceRef.current = true;
    setIsAutoVoicePlaying(true);
    startAutoVoiceAt(startIdx);
  };

  const handleToggleYouTubePlay = () => {
    if (!hasAccess) {
      onRequireAccess();
      return;
    }
    stopAutoVoice();
    stopSingleAudio();
    YoutubeKidsArabicService.togglePlay();
  };

  const handleSpeedChange = (nextSpeed: number) => {
    YoutubeKidsArabicService.setSpeed(nextSpeed);
  };

  const activeLesson = selected || lessons[0] || null;
  const activeYtLesson =
    lessons[Math.max(0, Math.min(lessons.length - 1, ytState.activeLetterIndex))] || lessons[0];
  const ytProgressPct = Math.max(
    0,
    Math.min(100, ((ytState.currentTime || 0) / (ytState.duration || 176)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div
        data-keep-dark="true"
        className="relative rounded-3xl overflow-hidden border border-[#144437]/25 dark:border-emerald-900/60 min-h-[132px] sm:min-h-[152px] flex items-end bg-[#0A2F26]"
      >
        <img
          src={arabicArt}
          alt="Learn Arabic illustration"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#082A21]/95 via-[#082A21]/68 to-[#082A21]/20" />
        <div className="relative p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2 w-full">
          <div className="space-y-0.5">
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-white">
              Learn Arabic Alphabet
            </h2>
            <p className="text-xs sm:text-sm text-emerald-50/90 max-w-xl">
              Tap any letter to hear Aliyah&apos;s clear Arabic voice, explore vowel sounds (Fatha, Kasra, Damma), or auto-play the Arabic Alphabet &amp; Vowels song!
            </p>
          </div>
          <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5 shrink-0 tabular-nums">
            <Sparkles size={14} /> {completedIds.length}/{lessons.length} Learned
          </span>
        </div>
      </div>

      {/* Continuous Arabic Alphabet & Vowels Auto-Play Console (Just like 99 Names of Allah) */}
      {lessons.length > 0 && (
        <div className="p-4 sm:p-6 rounded-3xl bg-brand-sidebar border border-brand-border shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                  ytState.isPlaying || isAutoVoicePlaying
                    ? 'bg-brand-primary/15 text-brand-primary'
                    : 'bg-brand-depth border border-brand-border text-app-text-muted'
                }`}
              >
                <Music2 size={20} className={ytState.isPlaying || isAutoVoicePlaying ? 'animate-pulse' : ''} />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-app-text">
                    Auto-Play Arabic Alphabet &amp; Vowels
                  </span>
                  {ytState.isPlaying && (
                    <span className="text-[11px] font-bold text-brand-primary tabular-nums">
                      · Song Syncing ({ytState.speed}x)
                    </span>
                  )}
                  {isAutoVoicePlaying && (
                    <span className="text-[11px] font-bold text-brand-primary">
                      · Aliyah Voice Active
                    </span>
                  )}
                </div>
                {activeYtLesson && (
                  <p className="text-xs text-app-text-muted truncate tabular-nums">
                    Letter {Math.min(lessons.length, ytState.activeLetterIndex + 1)} of {lessons.length}:{' '}
                    <strong className="text-brand-primary font-bold">
                      {activeYtLesson.name} ({activeYtLesson.letter})
                    </strong>
                  </p>
                )}
              </div>
            </div>

            <a
              href={YOUTUBE_KIDS_ARABIC_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-primary hover:underline shrink-0 self-start sm:self-auto"
            >
              <span>Open Video</span>
              <ExternalLink size={12} />
            </a>
          </div>

          {/* Progress Scrubber */}
          <div className="space-y-1.5">
            <div
              role="slider"
              aria-label="Arabic Alphabet & Vowels song progress"
              aria-valuemin={0}
              aria-valuemax={Math.round(ytState.duration || 176)}
              aria-valuenow={Math.round(ytState.currentTime || 0)}
              tabIndex={0}
              className="relative w-full h-2.5 bg-brand-depth border border-brand-border rounded-full overflow-hidden cursor-pointer"
              onClick={(e) => {
                if (!hasAccess) {
                  onRequireAccess();
                  return;
                }
                const rect = e.currentTarget.getBoundingClientRect();
                const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                YoutubeKidsArabicService.seekToTime(pct * (ytState.duration || 176));
              }}
            >
              <div
                className="h-full bg-brand-primary transition-all duration-150"
                style={{ width: `${ytProgressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-app-text-dim tabular-nums">
              <span>{formatSecs(ytState.currentTime)}</span>
              <span className="font-sans font-semibold text-brand-primary">
                Song Auto-Play · Alif to Yaa
              </span>
              <span>{formatSecs(ytState.duration || 176)}</span>
            </div>
          </div>

          {/* Playback Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (!hasAccess) {
                    onRequireAccess();
                    return;
                  }
                  stopAutoVoice();
                  YoutubeKidsArabicService.prevLetter();
                }}
                className="min-h-[44px] min-w-[44px] px-2.5 rounded-2xl bg-brand-depth border border-brand-border text-app-text-muted hover:text-app-text cursor-pointer flex items-center justify-center"
                title="Previous Letter"
                aria-label="Previous letter"
              >
                <Rewind size={15} />
              </button>

              <button
                type="button"
                onClick={handleToggleYouTubePlay}
                className="min-h-[44px] px-5 rounded-2xl bg-[#0F7656] hover:bg-[#0C6046] text-white dark:bg-emerald-500 dark:text-[#07261E] font-bold text-xs flex items-center gap-2 cursor-pointer active:scale-[0.98] transition-all"
              >
                {ytState.isPlaying ? <Pause size={15} /> : <Play size={15} />}
                <span>{ytState.isPlaying ? 'Pause Song' : 'Play Song'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!hasAccess) {
                    onRequireAccess();
                    return;
                  }
                  stopAutoVoice();
                  YoutubeKidsArabicService.nextLetter();
                }}
                className="min-h-[44px] min-w-[44px] px-2.5 rounded-2xl bg-brand-depth border border-brand-border text-app-text-muted hover:text-app-text cursor-pointer flex items-center justify-center"
                title="Next Letter"
                aria-label="Next letter"
              >
                <FastForward size={15} />
              </button>

              <button
                type="button"
                onClick={() => {
                  stopAutoVoice();
                  YoutubeKidsArabicService.stop();
                }}
                className="min-h-[44px] min-w-[44px] px-2.5 rounded-2xl bg-brand-depth border border-brand-border text-app-text-muted hover:text-app-text cursor-pointer flex items-center justify-center"
                title="Restart Song"
                aria-label="Restart song"
              >
                <RotateCcw size={15} />
              </button>

              <button
                type="button"
                onClick={handleToggleAutoVoice}
                className={`min-h-[44px] px-4 rounded-2xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isAutoVoicePlaying
                    ? 'bg-rose-600 border-rose-600 text-white'
                    : 'bg-brand-depth border-brand-border text-app-text hover:border-[#0F7656]/60'
                }`}
              >
                {isAutoVoicePlaying ? <Square size={13} /> : <Volume2 size={14} className="text-[#0F7656] dark:text-emerald-300" />}
                <span>{isAutoVoicePlaying ? 'Stop Voices' : 'Auto-Play Voices'}</span>
              </button>
            </div>

            <div className="flex items-center gap-1 bg-brand-depth border border-brand-border rounded-2xl p-1">
              {[0.75, 1, 1.25].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => handleSpeedChange(s)}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer transition-colors tabular-nums ${
                    ytState.speed === s
                      ? 'bg-[#0F7656] text-white dark:bg-emerald-500 dark:text-[#07261E]'
                      : 'text-app-text-muted hover:text-app-text'
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-brand-sidebar border border-brand-border animate-pulse" />
          ))}
        </div>
      ) : lessons.length === 0 ? (
        <div className="rounded-2xl bg-brand-sidebar border border-brand-border p-10 text-center space-y-2">
          <Languages size={32} className="mx-auto text-brand-primary opacity-70" />
          <p className="text-sm font-semibold text-app-text">No Arabic lessons published yet.</p>
          <p className="text-xs text-app-text-muted">Admins can add Arabic letters and pronunciation audio in Habibi Kids Studio.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Interactive Letter Grid */}
          <div className="lg:col-span-7 grid grid-cols-3 sm:grid-cols-4 gap-3 content-start">
            {lessons.map((lesson, idx) => {
              const isSelected = activeLesson?.id === lesson.id;
              const isYtActive = ytState.isPlaying && ytState.activeLetterIndex === idx;
              const isLetterSpeaking = playingToken === `letter:${lesson.id}`;
              const isDone = completedIds.includes(lesson.id);
              return (
                <motion.button
                  key={lesson.id}
                  ref={(el) => {
                    cardRefs.current[lesson.id] = el;
                  }}
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    setSelected(lesson);
                    speakWithAliyahVoice(lesson, { token: `letter:${lesson.id}` });
                  }}
                  className={`relative rounded-2xl p-4 border-2 transition-all flex flex-col items-center justify-center gap-1 cursor-pointer min-h-[108px] ${
                    isSelected || isYtActive
                      ? 'bg-brand-primary/15 border-brand-primary shadow-md shadow-brand-primary/10'
                      : 'bg-brand-sidebar border-brand-border hover:border-brand-primary/40'
                  }`}
                >
                  <Volume2
                    size={13}
                    aria-hidden="true"
                    className={`absolute top-2.5 left-2.5 transition-colors ${
                      isLetterSpeaking || isYtActive
                        ? 'text-brand-primary animate-pulse'
                        : 'text-app-text-dim opacity-70'
                    }`}
                  />
                  {isDone && (
                    <CheckCircle2
                      size={15}
                      className="absolute top-2 right-2 text-emerald-500"
                    />
                  )}
                  <span className="font-arabic text-4xl font-bold text-app-text leading-none">
                    {lesson.letter}
                  </span>
                  <span className="text-xs font-bold text-brand-primary mt-1">
                    {lesson.name}
                  </span>
                  <span className="text-[11px] text-app-text-dim">
                    {lesson.transliteration}
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* Active Letter Spotlight Card */}
          {activeLesson && (
            <div className="lg:col-span-5 rounded-3xl bg-brand-sidebar border border-brand-border p-6 space-y-5 h-fit lg:sticky lg:top-24">
              <div className="flex items-start justify-between gap-3">
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${KIDS_DIFFICULTY_META[activeLesson.difficulty]?.badgeClass || ''}`}>
                  {KIDS_DIFFICULTY_META[activeLesson.difficulty]?.label || 'Beginner'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    speakWithAliyahVoice(activeLesson, {
                      token: `letter:${activeLesson.id}`,
                    })
                  }
                  className="px-4 py-2 rounded-xl bg-brand-primary text-on-primary text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:opacity-90"
                >
                  <Volume2
                    size={15}
                    className={playingToken === `letter:${activeLesson.id}` ? 'animate-pulse' : ''}
                  />
                  {playingToken === `letter:${activeLesson.id}` ? 'Speaking...' : 'Hear Voice'}
                </button>
              </div>

              <div className="text-center py-4 rounded-2xl bg-brand-depth border border-brand-border space-y-2">
                {activeLesson.illustrationUrl && (
                  <img
                    src={activeLesson.illustrationUrl}
                    alt={activeLesson.name}
                    className="w-24 h-24 mx-auto rounded-2xl object-cover border border-brand-border mb-2"
                  />
                )}
                <div className="font-arabic text-7xl text-brand-primary leading-tight">
                  {activeLesson.letter}
                </div>
                <h3 className="text-2xl font-extrabold font-display text-app-text">
                  {activeLesson.name}
                </h3>
                <p className="text-xs text-app-text-muted max-w-xs mx-auto leading-relaxed">
                  {activeLesson.soundGuide}
                </p>
              </div>

              {/* Vowel Marks (Harakat) */}
              {activeLesson.vowelForms && activeLesson.vowelForms.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-app-text-dim">
                    Tap a Vowel Sound (Aliyah Voice)
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {activeLesson.vowelForms.map((vf, idx) => {
                      const vToken = `vowel:${activeLesson.id}:${idx}`;
                      const isVowelSpeaking = playingToken === vToken;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            speakWithAliyahVoice(activeLesson, {
                              customText: vf.mark,
                              token: vToken,
                            })
                          }
                          className={`rounded-xl bg-brand-depth border p-3 text-center transition-colors cursor-pointer ${
                            isVowelSpeaking
                              ? 'border-brand-primary bg-brand-primary/10'
                              : 'border-brand-border hover:border-brand-primary'
                          }`}
                        >
                          <div className="font-arabic text-3xl text-app-text">{vf.mark}</div>
                          <div className="text-xs font-bold text-brand-primary">{vf.sound}</div>
                          <div className="text-[11px] text-app-text-dim flex items-center justify-center gap-1">
                            <Volume2 size={10} className={isVowelSpeaking ? 'animate-pulse text-brand-primary' : ''} />
                            {vf.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Example Word */}
              {activeLesson.exampleWord && (
                <button
                  type="button"
                  onClick={() =>
                    speakWithAliyahVoice(activeLesson, {
                      customText: activeLesson.exampleWord,
                      token: `word:${activeLesson.id}`,
                    })
                  }
                  className={`w-full rounded-2xl bg-brand-depth border p-4 flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                    playingToken === `word:${activeLesson.id}`
                      ? 'border-brand-primary bg-brand-primary/10'
                      : 'border-brand-border hover:border-brand-primary/50'
                  }`}
                >
                  <div className="text-left">
                    <p className="text-[11px] uppercase font-semibold text-app-text-dim flex items-center gap-1">
                      <Volume2
                        size={11}
                        className={playingToken === `word:${activeLesson.id}` ? 'text-brand-primary animate-pulse' : ''}
                      />
                      Example Word
                    </p>
                    <p className="text-sm font-bold text-app-text">
                      {activeLesson.exampleTransliteration} — {activeLesson.exampleMeaning}
                    </p>
                  </div>
                  <span className="font-arabic text-3xl text-brand-primary">{activeLesson.exampleWord}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (!hasAccess) {
                    onRequireAccess();
                    return;
                  }
                  onMarkPracticed(activeLesson);
                }}
                className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition-all ${
                  completedIds.includes(activeLesson.id)
                    ? 'bg-emerald-600/15 border border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-brand-primary hover:opacity-90 text-on-primary'
                }`}
              >
                {completedIds.includes(activeLesson.id) ? (
                  <>
                    <CheckCircle2 size={16} /> Practiced! Great Work
                  </>
                ) : (
                  <>
                    <Star size={16} className="fill-amber-300 text-amber-300" />
                    I Practiced This Letter (+{activeLesson.starsReward || 5} ★)
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
