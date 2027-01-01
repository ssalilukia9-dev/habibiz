import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Gamepad2,
  Languages,
  BookOpen,
  Hand,
  Music,
  Video,
  Star,
  Award,
  Flame,
  Bell,
  BellOff,
  Crown,
  Sparkles,
  Clock,
  Settings,
  CheckCircle2,
  AlertCircle,
  Lock,
  Unlock,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Target,
} from 'lucide-react';
import heroBanner from '../assets/images/kids_hero_banner_1798704735251.jpg';
import gamesArt from '../assets/images/kids_games_art_1798704735633.jpg';
import arabicArt from '../assets/images/kids_arabic_art_1798704737172.jpg';
import quranArt from '../assets/images/kids_quran_art_1798704736499.jpg';
import salahArt from '../assets/images/kids_salah_art_1798704737382.jpg';
import nasheedsArt from '../assets/images/kids_nasheeds_art_1798704737100.jpg';
import { AdminConfigService } from '../services/adminConfigService.ts';
import {
  KIDS_TRIAL_DAYS,
  getKidsTrialState,
  startKidsTrial,
  ensureKidsTrialStartedOnEntry,
  isKidsDailyRemindersEnabled,
  setKidsDailyRemindersEnabled,
} from '../services/kidsTrialService.ts';
import { notificationService } from '../services/notificationService.ts';
import {
  HabibiKidsService,
  KidsGameItem,
  KidsArabicLessonItem,
  KidsQuranItem,
  KidsSalahStepItem,
  KidsNasheedItem,
  KidsVideoItem,
  KidsProgressState,
  loadKidsProgress,
  saveKidsProgress,
  awardStarsAndBadge,
} from '../services/habibiKidsService.ts';
import KidsGamesSection from './kids/KidsGamesSection.tsx';
import KidsArabicSection from './kids/KidsArabicSection.tsx';
import KidsQuranSection from './kids/KidsQuranSection.tsx';
import KidsSalahSection from './kids/KidsSalahSection.tsx';
import KidsNasheedsSection from './kids/KidsNasheedsSection.tsx';
import KidsVideosSection from './kids/KidsVideosSection.tsx';
import ParentLockModal from './kids/ParentLockModal.tsx';
import { parentKidsLockService } from '../services/parentKidsLockService.ts';

export type HabibiKidsTab =
  | 'games'
  | 'arabic'
  | 'quran'
  | 'salah'
  | 'nasheeds'
  | 'videos';

type KidsView = 'home' | HabibiKidsTab;

export interface KidsSectionViewProps {
  currentUser?: any;
  isPremium?: boolean;
  onShowPremium?: () => void;
  onNavigate?: (path: string) => void;
  onBack?: () => void;
}

const SECTION_TABS: Array<{
  id: HabibiKidsTab;
  label: string;
  shortLabel: string;
  subtitle: string;
  image: string;
  icon: any;
  accentScrim: string;
}> = [
  {
    id: 'games',
    label: 'Islamic Games',
    shortLabel: 'Games',
    subtitle: 'Fun quizzes, matching & puzzles',
    image: gamesArt,
    icon: Gamepad2,
    accentScrim: 'from-[#092C23]/95 via-[#092C23]/65 to-[#092C23]/15',
  },
  {
    id: 'arabic',
    label: 'Learn Arabic',
    shortLabel: 'Arabic',
    subtitle: 'Letters, vowels & Aliyah voice',
    image: arabicArt,
    icon: Languages,
    accentScrim: 'from-[#0B302C]/95 via-[#0B302C]/65 to-[#0B302C]/15',
  },
  {
    id: 'quran',
    label: 'Quran for Kids',
    shortLabel: 'Quran',
    subtitle: 'Short surahs made easy',
    image: quranArt,
    icon: BookOpen,
    accentScrim: 'from-[#0A2B22]/95 via-[#0A2B22]/65 to-[#0A2B22]/15',
  },
  {
    id: 'salah',
    label: 'Learn Salah',
    shortLabel: 'Salah',
    subtitle: 'Step-by-step Wudu & prayer',
    image: salahArt,
    icon: Hand,
    accentScrim: 'from-[#0D2E29]/95 via-[#0D2E29]/65 to-[#0D2E29]/15',
  },
  {
    id: 'nasheeds',
    label: 'Nasheeds & Audio',
    shortLabel: 'Nasheeds',
    subtitle: 'Calm songs & bedtime stories',
    image: nasheedsArt,
    icon: Music,
    accentScrim: 'from-[#102B26]/95 via-[#102B26]/65 to-[#102B26]/15',
  },
  {
    id: 'videos',
    label: 'Kids Videos',
    shortLabel: 'Videos',
    subtitle: 'Wholesome prophet & faith stories',
    image: heroBanner,
    icon: Video,
    accentScrim: 'from-[#17281F]/95 via-[#17281F]/65 to-[#17281F]/15',
  },
];

function getFirstName(user: any): string {
  const raw = String(user?.displayName || user?.name || '').trim();
  if (!raw) return 'Little Explorer';
  const first = raw.split(/\s+/)[0];
  return first || 'Little Explorer';
}

function getDailyGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning, let’s learn something wonderful';
  if (hour < 17) return 'Ready for a joyful Islamic adventure?';
  return 'Calm evening stories, Quran & learning';
}

const DAILY_ACTIVITY_TARGET = 3;

export default function KidsSectionView({
  currentUser,
  isPremium = false,
  onShowPremium,
  onNavigate,
}: KidsSectionViewProps) {
  const isAdmin = AdminConfigService.isAdminUser(currentUser);
  const uid = currentUser?.uid || currentUser?.id || null;
  const topAnchorRef = useRef<HTMLDivElement | null>(null);
  const childName = useMemo(() => getFirstName(currentUser), [currentUser]);

  // Trial state (anchored to Firestore users/{uid}.kidsTrialStartedAt so sign-out never resets it)
  const [trialTick, setTrialTick] = useState(0);
  const trialState = useMemo(
    () =>
      getKidsTrialState({
        uid,
        isPremium,
        isAdmin,
        remoteStartedAt: currentUser?.kidsTrialStartedAt,
      }),
    [uid, isPremium, isAdmin, currentUser?.kidsTrialStartedAt, trialTick]
  );

  // Automatically start the 7-day Kids trial ONCE when entering the Kids section
  useEffect(() => {
    if (isAdmin || isPremium) return;
    let cancelled = false;
    void ensureKidsTrialStartedOnEntry({
      uid,
      currentUser,
      isPaidMember: isAdmin || isPremium,
    }).then(({ startedNow }) => {
      if (cancelled) return;
      setTrialTick((t) => t + 1);
      if (startedNow) {
        setKidsDailyRemindersEnabled(true);
        setRemindersEnabled(true);
        void notificationService.scheduleDailyKidsReminders(true).catch(() => {});
        setToast({
          text: `Welcome to Habibi Kids! Your ${KIDS_TRIAL_DAYS}-day free trial has started.`,
          type: 'success',
        });
        setTimeout(() => {
          setToast((prev) =>
            prev?.text.includes(`${KIDS_TRIAL_DAYS}-day free trial`) ? null : prev
          );
        }, 4200);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [uid, isAdmin, isPremium]);

  // Active view: welcoming Kids & Learn Home dashboard or one of the 6 activities
  const [activeView, setActiveView] = useState<KidsView>('home');

  const navigateToView = useCallback((view: KidsView) => {
    setActiveView(view);
    // Keep transitions calm and always land at the top of the selected activity
    requestAnimationFrame(() => {
      topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  // Reminders
  const [remindersEnabled, setRemindersEnabled] = useState<boolean>(() =>
    isKidsDailyRemindersEnabled()
  );

  // Parent Kids Lock
  const [kidsLockEnabled, setKidsLockEnabled] = useState<boolean>(() =>
    parentKidsLockService.isLocked(uid)
  );
  const [lockModalMode, setLockModalMode] = useState<'lock' | 'unlock' | null>(null);

  useEffect(() => {
    setKidsLockEnabled(parentKidsLockService.isLocked(uid));
    return parentKidsLockService.subscribe((next) => {
      setKidsLockEnabled(next.enabled);
    }, uid);
  }, [uid]);

  const [reminderBusy, setReminderBusy] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const showToast = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  }, []);

  // Local kid progress (stars, badges, streak, completed lessons, favourites)
  const [progress, setProgress] = useState<KidsProgressState>(() => loadKidsProgress(uid));
  useEffect(() => {
    setProgress(loadKidsProgress(uid));
  }, [uid]);

  // Firestore-backed content state
  const [games, setGames] = useState<KidsGameItem[]>([]);
  const [arabicLessons, setArabicLessons] = useState<KidsArabicLessonItem[]>([]);
  const [quranItems, setQuranItems] = useState<KidsQuranItem[]>([]);
  const [salahSteps, setSalahSteps] = useState<KidsSalahStepItem[]>([]);
  const [nasheeds, setNasheeds] = useState<KidsNasheedItem[]>([]);
  const [videos, setVideos] = useState<KidsVideoItem[]>([]);
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({
    games: true,
    arabic: true,
    quran: true,
    salah: true,
    nasheeds: true,
    videos: true,
  });

  // Load cached collections on mount
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      HabibiKidsService.getGames(isAdmin).then((d) => {
        if (!cancelled) {
          setGames(d);
          setLoadingMap((m) => ({ ...m, games: false }));
        }
      }),
      HabibiKidsService.getArabicLessons(isAdmin).then((d) => {
        if (!cancelled) {
          setArabicLessons(d);
          setLoadingMap((m) => ({ ...m, arabic: false }));
        }
      }),
      HabibiKidsService.getQuranItems(isAdmin).then((d) => {
        if (!cancelled) {
          setQuranItems(d);
          setLoadingMap((m) => ({ ...m, quran: false }));
        }
      }),
      HabibiKidsService.getSalahSteps(isAdmin).then((d) => {
        if (!cancelled) {
          setSalahSteps(d);
          setLoadingMap((m) => ({ ...m, salah: false }));
        }
      }),
      HabibiKidsService.getNasheeds(isAdmin).then((d) => {
        if (!cancelled) {
          setNasheeds(d);
          setLoadingMap((m) => ({ ...m, nasheeds: false }));
        }
      }),
    ]).catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  // Live listener strictly on Videos so likes & comments sync in real time across users
  useEffect(() => {
    const unsub = HabibiKidsService.subscribeVideos(isAdmin, (items) => {
      setVideos(items);
      setLoadingMap((m) => ({ ...m, videos: false }));
    });
    return () => unsub();
  }, [isAdmin]);

  // Trial & Reminder handlers
  const handleStartTrial = () => {
    startKidsTrial(uid, currentUser?.kidsTrialStartedAt);
    void ensureKidsTrialStartedOnEntry({
      uid,
      currentUser,
      isPaidMember: isAdmin || isPremium,
    }).then(() => setTrialTick((t) => t + 1));
    setTrialTick((t) => t + 1);
    setKidsDailyRemindersEnabled(true);
    setRemindersEnabled(true);
    void notificationService.scheduleDailyKidsReminders(true).catch(() => {});
    showToast(`Your ${KIDS_TRIAL_DAYS}-day free trial has started! Welcome to Habibi Kids.`);
  };

  const handleRequireAccess = () => {
    if (kidsLockEnabled) {
      showToast('Ask a parent to unlock this activity with the Parent PIN.', 'error');
      return;
    }
    if (trialState.trialExpired && onShowPremium) {
      onShowPremium();
    } else if (trialState.canStartTrial) {
      showToast(`Tap "Start Free Trial" above to unlock all Habibi Kids activities!`, 'error');
    } else if (onShowPremium) {
      onShowPremium();
    }
  };

  const handleToggleReminders = async () => {
    const next = !remindersEnabled;
    setReminderBusy(true);
    setKidsDailyRemindersEnabled(next);
    setRemindersEnabled(next);
    try {
      await notificationService.scheduleDailyKidsReminders(next);
      showToast(
        next ? 'Daily Kids reminders enabled (10:00 AM & 5:30 PM).' : 'Daily Kids reminders paused.'
      );
    } catch {
      showToast(next ? 'Daily reminders saved for this device.' : 'Daily reminders paused.');
    } finally {
      setReminderBusy(false);
    }
  };

  // Reward handlers
  const handleCompleteGame = (game: KidsGameItem, scorePct: number, starsEarned: number) => {
    const alreadyDone = progress.completedGames.includes(game.id);
    const prevBest = progress.gameHighScores[game.id] ?? 0;
    const earned = alreadyDone ? Math.max(1, Math.floor(starsEarned / 3)) : starsEarned;
    const nextProgress = awardStarsAndBadge(
      uid,
      {
        ...progress,
        completedGames: alreadyDone
          ? progress.completedGames
          : [...progress.completedGames, game.id],
        gameHighScores: {
          ...progress.gameHighScores,
          [game.id]: Math.max(prevBest, scorePct),
        },
      },
      earned,
      game.badgeLabel || undefined
    );
    setProgress(nextProgress);
    showToast(
      `MashaAllah! +${earned} stars earned${game.badgeLabel && !progress.earnedBadges.includes(game.badgeLabel) ? ` & "${game.badgeLabel}" badge unlocked!` : '!'}`
    );
  };

  const handleArabicPracticed = (lesson: KidsArabicLessonItem) => {
    if (progress.completedArabic.includes(lesson.id)) return;
    const reward = lesson.starsReward || 5;
    const nextList = [...progress.completedArabic, lesson.id];
    const badge = nextList.length >= 5 ? 'Arabic Explorer' : undefined;
    const updated = awardStarsAndBadge(
      uid,
      { ...progress, completedArabic: nextList },
      reward,
      badge
    );
    setProgress(updated);
    showToast(`Great job learning ${lesson.name}! +${reward} stars.`);
  };

  const handleQuranMemorised = (item: KidsQuranItem) => {
    if (progress.completedQuran.includes(item.id)) return;
    const reward = item.starsReward || 15;
    const updated = awardStarsAndBadge(
      uid,
      { ...progress, completedQuran: [...progress.completedQuran, item.id] },
      reward,
      'Quran Star'
    );
    setProgress(updated);
    showToast(`MashaAllah! You memorised ${item.title}! +${reward} stars.`);
  };

  const handleSalahStepDone = (step: KidsSalahStepItem) => {
    if (progress.completedSalahSteps.includes(step.id)) return;
    const reward = step.starsReward || 5;
    const nextSteps = [...progress.completedSalahSteps, step.id];
    const badge = nextSteps.length >= 5 ? 'Prayer Champion' : undefined;
    const updated = awardStarsAndBadge(
      uid,
      { ...progress, completedSalahSteps: nextSteps },
      reward,
      badge
    );
    setProgress(updated);
    showToast(`Step completed! +${reward} stars.`);
  };

  const handleToggleNasheedFav = (track: KidsNasheedItem) => {
    const hasFav = progress.favouriteNasheeds.includes(track.id);
    const nextFavs = hasFav
      ? progress.favouriteNasheeds.filter((id) => id !== track.id)
      : [...progress.favouriteNasheeds, track.id];
    const updated = saveKidsProgress(uid, { ...progress, favouriteNasheeds: nextFavs });
    setProgress(updated);
    if (uid) {
      void HabibiKidsService.toggleNasheedLike(track.id, uid, !hasFav).catch(() => {});
    }
    showToast(hasFav ? 'Removed from favourites.' : 'Saved to Favourites!');
  };

  // Real derived metrics for Kids & Learn Home Dashboard (zero fake numbers!)
  const metrics = useMemo(() => {
    const totalCompleted =
      progress.completedGames.length +
      progress.completedArabic.length +
      progress.completedQuran.length +
      progress.completedSalahSteps.length;
    const totalAvailable =
      games.length + arabicLessons.length + quranItems.length + salahSteps.length;
    const overallPct =
      totalAvailable > 0 ? Math.min(100, Math.round((totalCompleted / totalAvailable) * 100)) : 0;

    // Daily goal cycles nicely every 3 completed activities so kids always see real encouragement
    const dailyGoalDone = totalCompleted === 0 ? 0 : totalCompleted % DAILY_ACTIVITY_TARGET || DAILY_ACTIVITY_TARGET;
    const dailyGoalPct = Math.round((dailyGoalDone / DAILY_ACTIVITY_TARGET) * 100);

    // Recommend the next best category for the hero "Continue Learning" button
    let nextTab: HabibiKidsTab = 'games';
    if (progress.completedGames.length >= games.length && games.length > 0) {
      nextTab = progress.completedArabic.length < arabicLessons.length ? 'arabic' : 'quran';
    } else if (progress.completedArabic.length > 0 && progress.completedArabic.length < arabicLessons.length) {
      nextTab = 'arabic';
    } else if (progress.completedQuran.length > 0 && progress.completedQuran.length < quranItems.length) {
      nextTab = 'quran';
    } else if (progress.completedSalahSteps.length > 0 && progress.completedSalahSteps.length < salahSteps.length) {
      nextTab = 'salah';
    }

    const byTab: Record<HabibiKidsTab, { done: number; total: number; metaText: string; pct: number }> = {
      games: {
        done: progress.completedGames.length,
        total: games.length,
        metaText: games.length > 0 ? `${progress.completedGames.length}/${games.length} played` : 'Quizzes & puzzles',
        pct: games.length > 0 ? Math.round((progress.completedGames.length / games.length) * 100) : 0,
      },
      arabic: {
        done: progress.completedArabic.length,
        total: arabicLessons.length,
        metaText: arabicLessons.length > 0 ? `${progress.completedArabic.length}/${arabicLessons.length} letters` : 'Alphabet & vowels',
        pct: arabicLessons.length > 0 ? Math.round((progress.completedArabic.length / arabicLessons.length) * 100) : 0,
      },
      quran: {
        done: progress.completedQuran.length,
        total: quranItems.length,
        metaText: quranItems.length > 0 ? `${progress.completedQuran.length}/${quranItems.length} memorised` : 'Short surahs',
        pct: quranItems.length > 0 ? Math.round((progress.completedQuran.length / quranItems.length) * 100) : 0,
      },
      salah: {
        done: progress.completedSalahSteps.length,
        total: salahSteps.length,
        metaText: salahSteps.length > 0 ? `${progress.completedSalahSteps.length}/${salahSteps.length} steps` : 'Wudu & prayer',
        pct: salahSteps.length > 0 ? Math.round((progress.completedSalahSteps.length / salahSteps.length) * 100) : 0,
      },
      nasheeds: {
        done: progress.favouriteNasheeds.length,
        total: nasheeds.length,
        metaText: nasheeds.length > 0 ? `${nasheeds.length} audio tracks` : 'Audio-only calm',
        pct: nasheeds.length > 0 ? Math.min(100, Math.round((progress.favouriteNasheeds.length / Math.max(1, Math.min(nasheeds.length, 5))) * 100)) : 0,
      },
      videos: {
        done: 0,
        total: videos.length,
        metaText: videos.length > 0 ? `${videos.length} stories` : 'Animated lessons',
        pct: 0,
      },
    };

    return {
      totalCompleted,
      totalAvailable,
      overallPct,
      dailyGoalDone,
      dailyGoalPct,
      nextTab,
      byTab,
    };
  }, [progress, games.length, arabicLessons.length, quranItems.length, salahSteps.length, nasheeds.length, videos.length]);

  const activeTabMeta = SECTION_TABS.find((t) => t.id === activeView);
  const ringRadius = 26;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (metrics.overallPct / 100) * ringCirc;

  return (
    <div
      ref={topAnchorRef}
      className="w-full max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 pb-28 pt-3 sm:pt-5 space-y-5 overflow-x-hidden"
    >
      {/* Encouraging Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.18 }}
            className={`fixed top-20 left-1/2 -translate-x-1/2 z-[10080] px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold flex items-center gap-2 max-w-[92vw] shadow-2xl border ${
              toast.type === 'error'
                ? 'bg-rose-950/95 text-rose-50 border-rose-400/40'
                : 'bg-[#0C352A]/95 text-emerald-50 border-emerald-400/40'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle size={16} className="text-rose-300 shrink-0" />
            ) : (
              <CheckCircle2 size={16} className="text-amber-300 shrink-0" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Active Parent Kids Lock Shield Strip (Clear, calm, tamper-resistant) */}
      {kidsLockEnabled && (
        <div className="rounded-2xl bg-[#0A2F26] border border-emerald-400/35 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-emerald-50 min-w-0">
            <ShieldCheck size={18} className="text-amber-300 shrink-0" />
            <span className="leading-snug">
              <strong className="font-bold">Parent Lock Active</strong>
              <span className="text-emerald-100/85"> — Safe learning mode is on.</span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setLockModalMode('unlock')}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
          >
            <Unlock size={14} />
            <span>Parent Unlock</span>
          </button>
        </div>
      )}

      {/* Quiet Parent Utility Row (Separated from child exploration cards) */}
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="min-w-0">
          {activeView !== 'home' ? (
            <button
              type="button"
              onClick={() => navigateToView('home')}
              className="min-h-[44px] px-3.5 rounded-2xl bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] text-[#17332B] dark:text-emerald-50 text-xs sm:text-sm font-bold flex items-center gap-1.5 hover:border-emerald-600/50 transition-colors cursor-pointer"
            >
              <ChevronLeft size={16} className="text-emerald-700 dark:text-emerald-300" />
              <span>All Activities</span>
            </button>
          ) : (
            <p className="text-xs font-semibold text-emerald-800/85 dark:text-emerald-300/90 truncate">
              Habibi Kids · Ages 4–12
              <span className="mx-1.5 opacity-50" aria-hidden="true">·</span>
              {trialState.isPaidMember ? (
                <span>{isAdmin ? 'Admin Access' : 'Full Access'}</span>
              ) : trialState.trialActive ? (
                <span className="tabular-nums text-amber-800 dark:text-amber-300">
                  {trialState.daysRemaining}d trial left
                </span>
              ) : (
                <span>{trialState.trialExpired ? 'Trial ended' : `${KIDS_TRIAL_DAYS}d free trial`}</span>
              )}
            </p>
          )}
        </div>

        {/* Parent Zone Controls — calm, recognizable for parents, unobtrusive for kids */}
        <div className="flex items-center gap-2 shrink-0">
          {!kidsLockEnabled && (
            <button
              type="button"
              onClick={handleToggleReminders}
              disabled={reminderBusy}
              aria-label={remindersEnabled ? 'Pause daily reminders' : 'Enable daily reminders'}
              title={remindersEnabled ? 'Daily reminders On' : 'Enable daily reminders'}
              className={`min-h-[44px] min-w-[44px] px-3 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                remindersEnabled
                  ? 'bg-emerald-700/12 border-emerald-700/30 text-emerald-800 dark:bg-emerald-500/15 dark:border-emerald-400/35 dark:text-emerald-200'
                  : 'bg-[#FFFCF5] dark:bg-[#102420] border-[#E5DCC6] dark:border-[#1E3B34] text-[#566963] dark:text-slate-300'
              }`}
            >
              {remindersEnabled ? <Bell size={15} /> : <BellOff size={15} />}
              <span className="hidden sm:inline">{remindersEnabled ? 'Reminders' : 'Muted'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setLockModalMode(kidsLockEnabled ? 'unlock' : 'lock')}
            className={`min-h-[44px] px-3.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              kidsLockEnabled
                ? 'bg-amber-400/20 border-amber-500/45 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200'
                : 'bg-[#FFFCF5] dark:bg-[#102420] border-[#E5DCC6] dark:border-[#1E3B34] text-[#354E46] dark:text-slate-200 hover:border-emerald-700/40'
            }`}
            aria-label={kidsLockEnabled ? 'Unlock Parent Lock' : 'Turn on Parent Lock'}
          >
            {kidsLockEnabled ? <Unlock size={14} /> : <Lock size={14} />}
            <span>Parents</span>
          </button>

          {isAdmin && !kidsLockEnabled && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="min-h-[44px] px-3.5 rounded-2xl bg-[#B47B18] hover:bg-[#9D6A13] text-white text-xs font-bold hidden sm:flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Settings size={14} />
              <span>Manage</span>
            </button>
          )}
        </div>
      </div>

      {/* === HOME DASHBOARD VIEW === */}
      {activeView === 'home' ? (
        <div className="space-y-5">
          {/* Warm Welcoming Greeting Hero */}
          <header
            data-keep-dark="true"
            className="relative rounded-[28px] overflow-hidden border border-[#144437]/25 dark:border-emerald-900/60 bg-[#0A2F26] shadow-sm"
          >
            <img
              src={heroBanner}
              alt="Habibi Kids warm sunlit learning courtyard"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#07261E]/95 via-[#093228]/82 to-[#093228]/38" />

            <div className="relative p-5 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
              <div className="space-y-2 max-w-xl">
                <p className="text-xs font-semibold text-amber-200 tracking-wide">
                  Assalamu Alaikum
                </p>
                <h1 className="text-2xl sm:text-4xl font-extrabold font-display tracking-tight text-white leading-[1.12]">
                  Welcome, {childName}
                </h1>
                <p className="text-xs sm:text-sm text-emerald-50/90 leading-relaxed">
                  {getDailyGreeting()} — earn stars, practise Quran & Arabic, and grow with love.
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigateToView(metrics.nextTab)}
                className="min-h-[48px] px-5 py-3 rounded-2xl bg-[#D9A441] hover:bg-[#E4B254] active:scale-[0.98] text-[#10241E] text-sm font-extrabold flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-all shadow-md"
              >
                <Sparkles size={16} />
                <span>
                  {metrics.totalCompleted > 0 ? 'Continue Learning' : 'Start Learning'}
                </span>
                <ChevronRight size={16} />
              </button>
            </div>
          </header>

          {/* Trial Gate / Status (Hidden upgrade links while Parent Lock is active for child safety) */}
          {!trialState.hasAccess && (
            <div className="rounded-3xl bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                  <Lock size={19} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#143028] dark:text-emerald-50">
                    {trialState.canStartTrial
                      ? `Start your ${KIDS_TRIAL_DAYS}-day free family trial`
                      : 'Your 7-day Kids & Learn trial has ended'}
                  </h2>
                  <p className="text-xs text-[#546B64] dark:text-slate-300 mt-0.5 leading-relaxed">
                    {kidsLockEnabled
                      ? 'Ask a parent to unlock this section with their Parent PIN.'
                      : trialState.canStartTrial
                      ? 'Explore games, Arabic voices, Quran, Salah, nasheeds, and videos together.'
                      : 'Ask a parent to activate Sanctuary Pass to keep learning.'}
                  </p>
                </div>
              </div>
              {!kidsLockEnabled && (
                <div className="flex flex-wrap gap-2 shrink-0">
                  {trialState.canStartTrial && (
                    <button
                      type="button"
                      onClick={handleStartTrial}
                      className="min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles size={14} /> Start Free Trial
                    </button>
                  )}
                  {onShowPremium && (
                    <button
                      type="button"
                      onClick={onShowPremium}
                      className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#B47B18] hover:bg-[#9E6B14] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Crown size={14} /> {trialState.canStartTrial ? 'See Plans' : 'Upgrade'}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {trialState.trialActive && !kidsLockEnabled && (
            <div className="rounded-2xl bg-[#F5F0E2] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#24433A] dark:text-emerald-100 min-w-0">
                <Clock size={15} className="text-emerald-700 dark:text-emerald-300 shrink-0" />
                <span className="truncate">
                  <strong className="tabular-nums">{trialState.daysRemaining}</strong>{' '}
                  {trialState.daysRemaining === 1 ? 'day' : 'days'} left in your free family trial.
                </span>
              </div>
              {onShowPremium && (
                <button
                  type="button"
                  onClick={onShowPremium}
                  className="text-xs font-bold text-[#9B6610] dark:text-amber-300 hover:underline shrink-0 cursor-pointer"
                >
                  Plans
                </button>
              )}
            </div>
          )}

          {/* Learning Progress Dashboard Card */}
          <section
            aria-label="Your learning progress"
            className="rounded-[26px] bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] p-4 sm:p-6 space-y-4 shadow-[0_6px_24px_-16px_rgba(16,48,38,0.28)]"
          >
            <div className="flex items-center gap-4">
              {/* Progress Ring */}
              <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                  <circle
                    cx="32"
                    cy="32"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                    className="text-[#E7DFCA] dark:text-[#1D3932]"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    className="text-[#0F7656] dark:text-emerald-400 transition-all duration-500"
                  />
                </svg>
                <span className="absolute text-xs font-extrabold text-[#12332A] dark:text-emerald-50 tabular-nums">
                  {metrics.overallPct}%
                </span>
              </div>

              {/* Daily Goal & Encouraging Status */}
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm sm:text-base font-extrabold font-display text-[#143028] dark:text-emerald-50 flex items-center gap-1.5">
                    <Target size={16} className="text-[#0F7656] dark:text-emerald-300 shrink-0" />
                    <span className="truncate">Learning Journey</span>
                  </h2>
                  <span className="text-xs font-bold text-[#0F7656] dark:text-emerald-300 tabular-nums shrink-0">
                    {metrics.totalCompleted}/{metrics.totalAvailable || 0}
                  </span>
                </div>

                {/* Daily Goal Bar */}
                <div className="space-y-1">
                  <div className="w-full h-2.5 rounded-full bg-[#ECE5D2] dark:bg-[#1A342E] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#0F7656] via-[#0F766E] to-[#D9A441] transition-all duration-500"
                      style={{ width: `${metrics.dailyGoalPct}%` }}
                    />
                  </div>
                  <p className="text-[11px] sm:text-xs text-[#546B64] dark:text-slate-300 tabular-nums">
                    {metrics.dailyGoalDone === DAILY_ACTIVITY_TARGET
                      ? 'MashaAllah! Goal milestone reached — keep shining!'
                      : `${metrics.dailyGoalDone} of ${DAILY_ACTIVITY_TARGET} activities toward your next milestone`}
                  </p>
                </div>
              </div>
            </div>

            {/* Clean Unboxed Stats Row */}
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#ECE4CE] dark:border-[#1E3B34] text-center">
              <div className="space-y-0.5">
                <p className="inline-flex items-center justify-center gap-1 text-base sm:text-lg font-extrabold text-[#9A650D] dark:text-amber-300 tabular-nums">
                  <Star size={16} className="fill-[#D9A441] text-[#D9A441]" />
                  {progress.stars}
                </p>
                <p className="text-[11px] font-semibold text-[#5B7069] dark:text-slate-300">Stars</p>
              </div>
              <div className="space-y-0.5 border-x border-[#ECE4CE] dark:border-[#1E3B34]">
                <p className="inline-flex items-center justify-center gap-1 text-base sm:text-lg font-extrabold text-[#0F7656] dark:text-emerald-300 tabular-nums">
                  <Award size={16} />
                  {progress.earnedBadges.length}
                </p>
                <p className="text-[11px] font-semibold text-[#5B7069] dark:text-slate-300">Badges</p>
              </div>
              <div className="space-y-0.5">
                <p className="inline-flex items-center justify-center gap-1 text-base sm:text-lg font-extrabold text-[#0F766E] dark:text-teal-300 tabular-nums">
                  <Flame size={16} />
                  {progress.streakDays}
                </p>
                <p className="text-[11px] font-semibold text-[#5B7069] dark:text-slate-300">Day Streak</p>
              </div>
            </div>

            {/* Earned Achievements Shelf (shown only when real badges are earned) */}
            {progress.earnedBadges.length > 0 && (
              <div className="pt-2 border-t border-[#ECE4CE] dark:border-[#1E3B34] space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#5B7069] dark:text-slate-300">
                  Your Achievements
                </p>
                <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {progress.earnedBadges.map((badge) => (
                    <span
                      key={badge}
                      className="shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FDF4DE] dark:bg-amber-500/15 border border-[#EAD4A1] dark:border-amber-400/30 text-xs font-bold text-[#7F520B] dark:text-amber-200"
                    >
                      <Award size={13} className="text-[#C2861C] dark:text-amber-300" />
                      {badge}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* 6 Illustrated Learning Category Cards */}
          <section aria-label="Learning categories" className="space-y-3">
            <div className="flex items-baseline justify-between gap-2 px-0.5">
              <h2 className="text-lg sm:text-xl font-extrabold font-display text-[#143028] dark:text-emerald-50">
                Choose an Activity
              </h2>
              <span className="text-xs font-medium text-[#5B7069] dark:text-slate-300">
                6 learning worlds
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {SECTION_TABS.map((card, index) => {
                const Icon = card.icon;
                const stat = metrics.byTab[card.id];
                return (
                  <motion.button
                    key={card.id}
                    type="button"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(index * 0.03, 0.16) }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => navigateToView(card.id)}
                    data-keep-dark="true"
                    className="group relative aspect-[4/4.35] sm:aspect-[16/11] rounded-3xl overflow-hidden text-left border border-[#144437]/20 dark:border-emerald-900/60 bg-[#0A2F26] cursor-pointer shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D9A441]"
                  >
                    <img
                      src={card.image}
                      alt={card.label}
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <div className={`absolute inset-0 bg-gradient-to-t ${card.accentScrim}`} />

                    <div className="relative h-full p-3.5 sm:p-5 flex flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 text-white flex items-center justify-center shrink-0">
                          <Icon size={19} />
                        </div>
                        <span className="text-[11px] font-bold text-amber-200 tabular-nums drop-shadow-sm">
                          {stat.metaText}
                        </span>
                      </div>

                      <div className="space-y-1.5 min-w-0">
                        <h3 className="text-base sm:text-lg font-extrabold font-display text-white leading-tight drop-shadow-sm">
                          {card.shortLabel}
                        </h3>
                        <p className="text-[11px] sm:text-xs text-emerald-50/90 leading-snug line-clamp-2">
                          {card.subtitle}
                        </p>
                        {stat.total > 0 && card.id !== 'videos' && (
                          <div className="w-full h-1.5 rounded-full bg-white/25 overflow-hidden pt-0">
                            <div
                              className="h-full rounded-full bg-[#E6B85C] transition-all duration-500"
                              style={{ width: `${Math.max(stat.done > 0 ? 8 : 0, stat.pct)}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* Mobile Admin Manage Link (Only when admin AND NOT locked) */}
          {isAdmin && !kidsLockEnabled && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="w-full sm:hidden min-h-[48px] rounded-2xl bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] text-[#8E5E0E] dark:text-amber-300 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Settings size={15} />
              <span>Manage Kids Content (Admin)</span>
            </button>
          )}
        </div>
      ) : (
        /* === ACTIVE LEARNING SECTION VIEW === */
        <div className="space-y-4">
          {/* Compact Single-Line Horizontal Activity Switcher (Zero Vertical Stacking) */}
          <nav
            aria-label="Switch Habibi Kids activity"
            className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {SECTION_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigateToView(tab.id)}
                  className={`shrink-0 whitespace-nowrap min-h-[44px] px-3.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0F7656] text-white border-[#0F7656] shadow-sm dark:bg-emerald-500 dark:text-[#07261E] dark:border-emerald-400'
                      : 'bg-[#FFFCF5] dark:bg-[#102420] text-[#3B554D] dark:text-slate-200 border-[#E5DCC6] dark:border-[#1E3B34] hover:border-emerald-600/40'
                  }`}
                >
                  <Icon size={15} />
                  <span>{tab.shortLabel}</span>
                </button>
              );
            })}
          </nav>

          {/* Compact Current Activity Context Header */}
          {activeTabMeta && (
            <div className="flex items-center justify-between gap-2 px-0.5">
              <p className="text-xs font-semibold text-[#546B64] dark:text-slate-300 truncate">
                {activeTabMeta.label}
              </p>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9A650D] dark:text-amber-300 tabular-nums shrink-0">
                <Star size={13} className="fill-[#D9A441] text-[#D9A441]" />
                {progress.stars}
                <span className="text-[#546B64]/50 dark:text-slate-500" aria-hidden="true">·</span>
                <Flame size={13} className="text-[#0F766E] dark:text-teal-300" />
                {progress.streakDays}d
              </p>
            </div>
          )}

          {/* Active Section Content */}
          <AnimatePresence mode="wait">
            <motion.main
              key={activeView}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
            >
              {activeView === 'games' && (
                <KidsGamesSection
                  games={games}
                  loading={loadingMap.games}
                  completedGameIds={progress.completedGames}
                  highScores={progress.gameHighScores}
                  onCompleteGame={handleCompleteGame}
                  hasAccess={trialState.hasAccess}
                  onRequireAccess={handleRequireAccess}
                />
              )}

              {activeView === 'arabic' && (
                <KidsArabicSection
                  lessons={arabicLessons}
                  loading={loadingMap.arabic}
                  completedIds={progress.completedArabic}
                  onMarkPracticed={handleArabicPracticed}
                  hasAccess={trialState.hasAccess}
                  onRequireAccess={handleRequireAccess}
                />
              )}

              {activeView === 'quran' && (
                <KidsQuranSection
                  items={quranItems}
                  loading={loadingMap.quran}
                  memorisedIds={progress.completedQuran}
                  onMarkMemorised={handleQuranMemorised}
                  hasAccess={trialState.hasAccess}
                  onRequireAccess={handleRequireAccess}
                />
              )}

              {activeView === 'salah' && (
                <KidsSalahSection
                  steps={salahSteps}
                  loading={loadingMap.salah}
                  completedStepIds={progress.completedSalahSteps}
                  onToggleStepDone={handleSalahStepDone}
                  hasAccess={trialState.hasAccess}
                  onRequireAccess={handleRequireAccess}
                />
              )}

              {activeView === 'nasheeds' && (
                <KidsNasheedsSection
                  tracks={nasheeds}
                  loading={loadingMap.nasheeds}
                  favouriteIds={progress.favouriteNasheeds}
                  onToggleFavourite={handleToggleNasheedFav}
                  hasAccess={trialState.hasAccess}
                  onRequireAccess={handleRequireAccess}
                />
              )}

              {activeView === 'videos' && (
                <KidsVideosSection
                  videos={videos}
                  loading={loadingMap.videos}
                  currentUser={currentUser}
                  isAdmin={isAdmin}
                  hasAccess={trialState.hasAccess}
                  onRequireAccess={handleRequireAccess}
                  onToast={showToast}
                />
              )}
            </motion.main>
          </AnimatePresence>
        </div>
      )}

      <ParentLockModal
        isOpen={Boolean(lockModalMode)}
        mode={lockModalMode || 'lock'}
        uid={uid}
        onClose={() => setLockModalMode(null)}
        onSuccess={() => {
          const lockedNow = lockModalMode === 'lock';
          setKidsLockEnabled(lockedNow);
          showToast(
            lockedNow
              ? 'Parent Lock is ON! Only Kids & Learn is accessible.'
              : 'All sections unlocked!'
          );
        }}
      />
    </div>
  );
}
