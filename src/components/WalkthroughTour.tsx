import React, { useState, useEffect, useRef, useCallback, useLayoutEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { doc, setDoc, db } from '../lib/sanctuaryStore.ts';
import { setUserScopedItem, userScopedKey } from '../lib/userStorage.ts';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  Compass,
  Flame,
  HeartHandshake,
  Home,
  MessageCircle,
  Mic,
  Moon,
  Newspaper,
  Settings,
  ShoppingBag,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';

interface WalkthroughTourProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: string, extra?: any) => void;
  addHasanat?: (amount: number) => void;
  onOpenDrawer?: (open: boolean) => void;
  isDrawerOpen?: boolean;
  userId?: string;
  canAccessPremium?: boolean;
}

export interface TourStep {
  id: string;
  category: string;
  title: string;
  description: string;
  tip: string;
  targetTab: string;
  extraNav?: any;
  targetIds: string[];
  icon: React.ComponentType<{ size?: number; className?: string }>;
  requiresDrawer?: boolean;
  revealHomeSection?: 'athkar' | 'more';
  scrollBlock?: ScrollLogicalPosition;
}

const TOUR_STEPS: TourStep[] = [
  {
    id: 'navigation',
    category: 'Orientation',
    title: 'Simple 5-Tab Navigation',
    description:
      'Move between Home, Quran, Library, Ummah, and Profile from this bar. Open the top menu anytime for Aliyah, Market, Settings, and the Offline App Guide.',
    tip: 'Desktop pins the navigation rail on the left; mobile keeps your 5 essentials along the bottom.',
    targetTab: 'home',
    targetIds: ['tour-mobile-dock', 'tour-desktop-rail'],
    icon: Home,
    scrollBlock: 'nearest',
  },
  {
    id: 'prayer-console',
    category: 'Home',
    title: 'Live Prayer & Clock',
    description:
      'See your current prayer window, Hijri date, and next Adhan countdown at a glance. Activate Ramadan Mode in Settings to transform this clock into the twilight lantern design.',
    tip: 'Tap your location label whenever traveling to refresh local prayer timings.',
    targetTab: 'home',
    targetIds: ['tour-prayer-console'],
    icon: Clock,
    scrollBlock: 'center',
  },
  {
    id: 'home-athkar-checkins',
    category: 'Home',
    title: 'Daily Athkar, Reflections & Check-ins',
    description:
      'Morning and evening remembrance, Ayah/Hadith reflections, and daily prayer check-ins stay tucked inside closed dropdowns below the clock so Home stays calm.',
    tip: 'Open only the section you want — dropdowns stay closed until you tap them.',
    targetTab: 'home',
    targetIds: ['tour-daily-athkar', 'tour-daily-vigor'],
    revealHomeSection: 'athkar',
    icon: Sparkles,
    scrollBlock: 'center',
  },
  {
    id: 'resources-library',
    category: 'Library',
    title: '6 Daily Essentials & Extra Guides',
    description:
      'Your six daily tools — Quran, Memorise, Prayer Times, Qibla, Daily Duas, and Nearby Mosques — stay pinned open at the top. Extra learning, Hajj & Umrah, 99 Names, and Marriage Duas sit inside closed dropdowns below.',
    tip: 'Use the search bar at the top of Library to reveal matching guides instantly.',
    targetTab: 'resources',
    extraNav: { resetRes: true },
    targetIds: ['tour-resource-quran', 'tour-resources-container'],
    icon: BookOpen,
    scrollBlock: 'start',
  },
  {
    id: 'quran-reader',
    category: 'Quran',
    title: 'Quran Reader & Audio',
    description:
      'Read all 114 Surahs with translations, bookmarks, and smooth auto-scrolling recitation audio you can keep listening to while reflecting.',
    tip: 'Jump right back to any Surah from the bottom Quran tab on mobile.',
    targetTab: 'resources',
    extraNav: { resId: 'quran' },
    targetIds: ['tour-resources-container'],
    icon: BookOpen,
    scrollBlock: 'start',
  },
  {
    id: 'aliyah-memorise',
    category: 'Hifz Studio',
    title: 'Aliyah Memorise (Voice Hifz)',
    description:
      'Recite Quran pages aloud with live word-level feedback, automatic page progress, and gentle grading when you complete a Surah.',
    tip: 'Tap any word or ayah to jump directly to it and start reciting.',
    targetTab: 'memorise',
    targetIds: ['tour-memorise-container'],
    icon: Mic,
    scrollBlock: 'start',
  },
  {
    id: 'qibla-compass',
    category: 'Tools',
    title: 'Qibla Compass & Direction Map',
    description:
      'Align straight toward the Holy Kaaba using your phone compass or the focused Kaaba direction map.',
    tip: 'Hold your phone flat away from magnets; move in a figure-8 if calibration is needed.',
    targetTab: 'qibla',
    targetIds: ['tour-qibla-container'],
    icon: Compass,
    scrollBlock: 'start',
  },
  {
    id: 'nearby-mosques',
    category: 'Tools',
    title: 'Nearby Mosques Map',
    description:
      'Nearby Mosques now has its own dedicated page inside Library so you can locate local masjids separately from Qibla and Hajj & Umrah guides.',
    tip: 'Open Library → Nearby Mosques whenever you are in a new neighborhood.',
    targetTab: 'resources',
    extraNav: { resId: 'mosques' },
    targetIds: ['tour-resources-container'],
    icon: Compass,
    scrollBlock: 'start',
  },
  {
    id: 'kids-section',
    category: 'Family',
    title: 'Kids AND Learn',
    description:
      'Watch curated, child-safe Islamic stories, daily duas, and Quran lessons together with your children. Includes a 7-day free trial and twice-daily reminders.',
    tip: 'Start your 7-day free trial right inside Kids AND Learn and turn on daily reminders for your family.',
    targetTab: 'kids',
    targetIds: ['tour-kids-container'],
    icon: Award,
    scrollBlock: 'start',
  },
  {
    id: 'calendar-ramadan',
    category: 'Seasonal',
    title: 'Hijri Calendar & Ramadan Mode',
    description:
      'Explore lunar dates, fasting details, and holy occasions with closed dropdowns. When Ramadan Mode is turned on, both the Prayer Clock and Hijri Calendar shift into the twilight theme.',
    tip: 'Turn on Ramadan Mode in Settings whenever you want the twilight sanctuary look.',
    targetTab: 'ramadan',
    targetIds: ['tour-ramadan-container'],
    icon: Moon,
    scrollBlock: 'start',
  },
  {
    id: 'ummah-hub',
    category: 'Community',
    title: 'NoorTalk Feed & Habibi Chat (Separate Sections)',
    description:
      'NoorTalk Feed is your public reflection stream and stories, while Habibi Chat is your dedicated messaging space with separate Private Inboxes and Group Circles.',
    tip: 'Open NoorTalk Feed or Habibi Chat directly from the navigation menu anytime.',
    targetTab: 'ummah',
    targetIds: ['tour-ummah-container'],
    icon: HeartHandshake,
    scrollBlock: 'start',
  },
  {
    id: 'halal-market',
    category: 'Marketplace',
    title: 'Halal Market & Seller Hub',
    description:
      'Browse and buy Halal goods, books, fragrances, and digital resources for free. Ready to sell? Start a 7-day free seller trial to list items, launch seasonal bundles, share WhatsApp cards, and pledge sales to Firdaus Charity.',
    tip: 'Browsing and buying are always free — open Seller Hub anytime from Market or the menu.',
    targetTab: 'market',
    targetIds: ['tour-market-container'],
    icon: ShoppingBag,
    scrollBlock: 'start',
  },
  {
    id: 'firdaus-charity-hub',
    category: 'Charity',
    title: 'Firdaus Charity Hub',
    description:
      'Move easily between Overview, Active Drives, Donate, Field Updates, and Community Chat. Give via PayTrust, Mobile Money, Bank Transfer, or Noor Coins — and stay updated with daily reminders and group chat alerts.',
    tip: 'Tap the bell icon at the top of Firdaus Hub to manage your daily check-in reminder.',
    targetTab: 'firdaus-charity',
    targetIds: ['tour-firdaus-container'],
    icon: HeartHandshake,
    scrollBlock: 'start',
  },
  {
    id: 'profile-settings',
    category: 'Personalize',
    title: 'Profile, Adhan Alerts & iPhone App Setup',
    description:
      'View your Hasanat, coins, and rank inside Profile. In Settings, toggle Adhan alerts only if you want them — and open the Offline App Guide anytime for iPhone Safari “Add to Home Screen” setup.',
    tip: 'On iPhone, tap Share → Add to Home Screen in Safari so Habibi Sanctuary opens full-screen and keeps you signed in.',
    targetTab: 'settings',
    targetIds: ['tour-settings-container', 'tour-profile-container'],
    icon: Settings,
    scrollBlock: 'start',
  },
];

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
  isRail: boolean;
  isClampedTall: boolean;
}

function isElementVisible(el: Element): el is HTMLElement {
  if (!(el instanceof HTMLElement)) return false;
  const style = window.getComputedStyle(el);
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width >= 8 && rect.height >= 8;
}

function findVisibleTarget(ids: string[]): HTMLElement | null {
  for (const id of ids) {
    const matches = document.querySelectorAll(`[id="${id}"]`);
    for (let i = 0; i < matches.length; i += 1) {
      const candidate = matches[i];
      if (isElementVisible(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

function measureSpotlight(el: HTMLElement): SpotlightRect {
  const raw = el.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pad = 6;

  // For full-page containers, highlight the top visible showcase band so the card fits comfortably
  const maxHighlightH = Math.round(vh * 0.44);
  const isRail = raw.width < 110 && raw.height > vh * 0.45 && raw.left < 120;
  const isBottomDock = raw.top > vh * 0.65 && raw.height < 130 && raw.width > vw * 0.6;
  const isClampedTall = !isRail && !isBottomDock && raw.height > maxHighlightH + 80;

  let top = Math.max(8, raw.top - pad);
  let left = Math.max(8, raw.left - pad);
  let right = Math.min(vw - 8, raw.right + pad);
  let bottom = Math.min(vh - 8, (isClampedTall ? raw.top + maxHighlightH : raw.bottom) + pad);

  if (isRail) {
    top = Math.max(6, raw.top);
    bottom = Math.min(vh - 6, raw.bottom);
    left = Math.max(4, raw.left);
    right = Math.min(vw - 8, raw.right + 4);
  } else if (isBottomDock) {
    top = Math.max(8, raw.top - 4);
    bottom = Math.min(vh - 4, raw.bottom + 2);
  }

  return {
    top,
    left,
    width: Math.max(36, right - left),
    height: Math.max(36, bottom - top),
    isRail,
    isClampedTall,
  };
}

export default function WalkthroughTour({
  isOpen,
  onClose,
  onNavigate,
  addHasanat,
  onOpenDrawer,
  userId,
}: WalkthroughTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlight, setSpotlight] = useState<SpotlightRect | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [showJumpMenu, setShowJumpMenu] = useState(false);
  const [cardSize, setCardSize] = useState({ width: 340, height: 220 });

  const targetElRef = useRef<HTMLElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const hasAwardedRef = useRef(false);
  const onNavigateRef = useRef(onNavigate);
  const onOpenDrawerRef = useRef(onOpenDrawer);
  onNavigateRef.current = onNavigate;
  onOpenDrawerRef.current = onOpenDrawer;

  const totalSteps = TOUR_STEPS.length;
  const currentStep = TOUR_STEPS[stepIndex] || TOUR_STEPS[0];
  const StepIcon = currentStep.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;

  const persistCompletion = useCallback(
    (awardReward: boolean) => {
      try {
        const key = userId ? `sanctuary_tour_completed_${userId}` : userScopedKey('sanctuary_tour_completed');
        localStorage.setItem(key, 'true');
        if (userId) {
          localStorage.removeItem(`sanctuary_tour_pending_${userId}`);
          localStorage.removeItem(`sanctuary_is_new_user_${userId}`);
        } else {
          setUserScopedItem('sanctuary_tour_completed', 'true');
        }
      } catch {}

      if (
        userId &&
        !userId.startsWith('local_') &&
        !userId.startsWith('guest_') &&
        !userId.startsWith('rest_') &&
        !userId.startsWith('usr_')
      ) {
        setDoc(doc(db, 'users', userId), { tourCompleted: true }, { merge: true }).catch(() => {});
      }

      if (awardReward && !hasAwardedRef.current) {
        hasAwardedRef.current = true;
        addHasanat?.(10);
      }
    },
    [userId, addHasanat]
  );

  const handleSkipOrClose = useCallback(() => {
    window.dispatchEvent(new CustomEvent('sanctuary_tour_reveal_home_section', { detail: { section: 'none' } }));
    persistCompletion(false);
    setShowJumpMenu(false);
    onOpenDrawer?.(false);
    onClose();
  }, [persistCompletion, onOpenDrawer, onClose]);

  const handleFinish = useCallback(() => {
    window.dispatchEvent(new CustomEvent('sanctuary_tour_reveal_home_section', { detail: { section: 'none' } }));
    persistCompletion(true);
    setShowJumpMenu(false);
    onOpenDrawer?.(false);
    onNavigate('home');
    onClose();
  }, [persistCompletion, onOpenDrawer, onNavigate, onClose]);

  const goToStep = useCallback((nextIdx: number) => {
    const clamped = Math.max(0, Math.min(totalSteps - 1, nextIdx));
    setShowJumpMenu(false);
    setStepIndex(clamped);
  }, [totalSteps]);

  // Reset to step 0 when opened
  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
      setShowJumpMenu(false);
      hasAwardedRef.current = false;
    }
  }, [isOpen]);

  // Navigate to step's route and locate its exact visible DOM target
  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    let pollTimer: number | null = null;
    let scrollFollowTimer: number | null = null;
    let settleTimer: number | null = null;
    targetElRef.current = null;
    setIsLocating(true);
    setSpotlight(null);

    if (currentStep.requiresDrawer) {
      onOpenDrawerRef.current?.(true);
    } else {
      onOpenDrawerRef.current?.(false);
    }

    onNavigateRef.current(currentStep.targetTab, currentStep.extraNav);

    // Temporarily open collapsed Home dropdowns strictly for tour steps that need them
    const revealTimer = window.setTimeout(() => {
      if (cancelled) return;
      window.dispatchEvent(
        new CustomEvent('sanctuary_tour_reveal_home_section', {
          detail: { section: currentStep.revealHomeSection || 'none' },
        })
      );
    }, 80);

    const startedAt = Date.now();
    const maxWaitMs = 2600;
    const initialDelay = currentStep.revealHomeSection ? 320 : 140;

    const locateAndMeasure = () => {
      if (cancelled) return;
      const found = findVisibleTarget(currentStep.targetIds);

      if (found) {
        targetElRef.current = found;

        // Scroll target smoothly into view unless it's fixed nav chrome
        const pos = window.getComputedStyle(found).position;
        if (pos !== 'fixed' && pos !== 'sticky') {
          try {
            found.scrollIntoView({
              behavior: 'smooth',
              block: currentStep.scrollBlock || 'center',
              inline: 'nearest',
            });
          } catch {}
        }

        // Measure after initial mount, then refine twice as dropdown/smooth-scroll finishes
        setSpotlight(measureSpotlight(found));
        setIsLocating(false);

        scrollFollowTimer = window.setTimeout(() => {
          if (!cancelled && targetElRef.current) {
            setSpotlight(measureSpotlight(targetElRef.current));
          }
        }, 360);

        settleTimer = window.setTimeout(() => {
          if (!cancelled && targetElRef.current) {
            setSpotlight(measureSpotlight(targetElRef.current));
          }
        }, 720);
        return;
      }

      if (Date.now() - startedAt < maxWaitMs) {
        pollTimer = window.setTimeout(locateAndMeasure, 80);
      } else {
        setIsLocating(false);
        setSpotlight(null);
      }
    };

    pollTimer = window.setTimeout(locateAndMeasure, initialDelay);

    return () => {
      cancelled = true;
      window.clearTimeout(revealTimer);
      if (pollTimer) window.clearTimeout(pollTimer);
      if (scrollFollowTimer) window.clearTimeout(scrollFollowTimer);
      if (settleTimer) window.clearTimeout(settleTimer);
    };
  }, [isOpen, stepIndex, currentStep]);

  // Keep spotlight aligned on scroll / resize / orientation change
  useEffect(() => {
    if (!isOpen) return;

    let rafId = 0;
    const syncRect = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        const el = targetElRef.current;
        if (el && el.isConnected && isElementVisible(el)) {
          setSpotlight(measureSpotlight(el));
        }
      });
    };

    window.addEventListener('scroll', syncRect, true);
    window.addEventListener('resize', syncRect);
    window.addEventListener('orientationchange', syncRect);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', syncRect, true);
      window.removeEventListener('resize', syncRect);
      window.removeEventListener('orientationchange', syncRect);
    };
  }, [isOpen]);

  // Track rendered card size for smart viewport clamping
  useLayoutEffect(() => {
    if (!isOpen || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setCardSize((prev) =>
        Math.abs(prev.width - rect.width) > 4 || Math.abs(prev.height - rect.height) > 4
          ? { width: rect.width, height: rect.height }
          : prev
      );
    }
  }, [isOpen, stepIndex, showJumpMenu, spotlight]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSkipOrClose();
      } else if (e.key === 'ArrowRight') {
        if (isLast) handleFinish();
        else goToStep(stepIndex + 1);
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        goToStep(stepIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isFirst, isLast, stepIndex, goToStep, handleFinish, handleSkipOrClose]);

  if (!isOpen) return null;

  const vw = typeof window !== 'undefined' ? window.innerWidth : 390;
  const vh =
    typeof window !== 'undefined'
      ? Math.round(window.visualViewport?.height || window.innerHeight)
      : 844;
  const margin = 14;
  const maxCardW = Math.min(368, vw - margin * 2);
  const estCardH = Math.min(cardSize.height || 235, vh - margin * 2);

  // Compute anchored tooltip coordinates clamped safely inside the viewport (iPhone safe-area aware)
  let cardStyle: React.CSSProperties;
  let pointerPlacement: 'top' | 'bottom' | 'left' | 'none' = 'none';

  if (!spotlight) {
    cardStyle = {
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      width: maxCardW,
    };
  } else if (spotlight.isRail && vw >= 768) {
    const left = Math.min(vw - maxCardW - margin, spotlight.left + spotlight.width + 18);
    const top = Math.max(margin, Math.min(vh - estCardH - margin, vh * 0.28));
    cardStyle = { top, left, width: maxCardW };
    pointerPlacement = 'left';
  } else {
    const spotCenterX = spotlight.left + spotlight.width / 2;
    const clampedLeft = Math.max(
      margin,
      Math.min(vw - maxCardW - margin, spotCenterX - maxCardW / 2)
    );
    const spaceBelow = vh - (spotlight.top + spotlight.height) - margin;
    const spaceAbove = spotlight.top - margin;

    if (spaceBelow >= estCardH + 14) {
      cardStyle = {
        top: Math.min(vh - estCardH - margin, spotlight.top + spotlight.height + 14),
        left: clampedLeft,
        width: maxCardW,
      };
      pointerPlacement = 'top';
    } else if (spaceAbove >= estCardH + 14) {
      cardStyle = {
        top: Math.max(margin, spotlight.top - estCardH - 14),
        left: clampedLeft,
        width: maxCardW,
      };
      pointerPlacement = 'bottom';
    } else {
      // Target fills viewport height (e.g. mobile full container): dock cleanly above iPhone home indicator
      cardStyle = {
        bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
        left: clampedLeft,
        width: maxCardW,
      };
      pointerPlacement = 'none';
    }
  }

  const progressPct = ((stepIndex + 1) / totalSteps) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Sanctuary guided tour step ${stepIndex + 1} of ${totalSteps}`}
      className="fixed inset-0 z-[190]"
    >
      {/* Dim backdrop fallback when target isn't spotlighted yet */}
      {!spotlight && (
        <div
          className="fixed inset-0 bg-slate-950/78 backdrop-blur-[2px] transition-opacity duration-200"
          onClick={handleSkipOrClose}
        />
      )}

      {/* Exact DOM Spotlight Cutout with crisp emerald highlight ring */}
      {spotlight && (
        <>
          {/* Click-blocker overlay so tapping outside closes cleanly */}
          <div
            className="fixed inset-0 cursor-default"
            onClick={(e) => {
              // Keep tour steady on accidental backdrop taps; user uses Skip or X to exit
              e.stopPropagation();
            }}
          />
          <motion.div
            aria-hidden="true"
            initial={false}
            animate={{
              top: spotlight.top,
              left: spotlight.left,
              width: spotlight.width,
              height: spotlight.height,
            }}
            transition={{ type: 'spring', stiffness: 360, damping: 32, mass: 0.65 }}
            className="fixed rounded-2xl pointer-events-none"
            style={{
              boxShadow:
                '0 0 0 9999px rgba(2, 6, 23, 0.74), 0 0 0 2px rgba(255, 255, 255, 0.7)',
            }}
          >
            <div className="absolute -inset-[1px] rounded-2xl border border-white/30" />
          </motion.div>
        </>
      )}

      {/* Anchored Compact Spotlight Tooltip Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep.id}
          ref={cardRef}
          initial={{ opacity: 0, y: 10, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.97 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          style={cardStyle}
          className="fixed z-[195] max-h-[50dvh] overflow-y-auto rounded-2xl bg-[#0F172A]/98 border border-white/15 shadow-2xl text-slate-100"
        >
          {/* Top thin progress bar */}
          <div className="h-[2px] w-full bg-white/10">
            <div
              className="h-full bg-white/80 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="p-4 space-y-3">
            {/* Header row: icon + category + jump selector + close */}
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-white/[0.08] border border-white/15 flex items-center justify-center shrink-0 text-slate-100">
                  <StepIcon size={15} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                      {currentStep.category}
                    </span>
                    <span className="text-[10px] text-white/25">•</span>
                    <button
                      type="button"
                      onClick={() => setShowJumpMenu((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
                      aria-expanded={showJumpMenu}
                      title="Jump to any step"
                    >
                      <span>
                        {stepIndex + 1} / {totalSteps}
                      </span>
                      <ChevronDown
                        size={11}
                        className={`transition-transform duration-150 ${showJumpMenu ? 'rotate-180' : ''}`}
                      />
                    </button>
                  </div>
                  <h3 className="text-sm sm:text-[15px] font-semibold text-white leading-snug">
                    {currentStep.title}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSkipOrClose}
                aria-label="Close guided tour"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            {/* Closed-by-default step jump dropdown */}
            <AnimatePresence initial={false}>
              {showJumpMenu && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.16 }}
                  className="overflow-hidden"
                >
                  <div className="max-h-44 overflow-y-auto rounded-xl border border-white/10 bg-black/30 p-1.5 space-y-0.5">
                    {TOUR_STEPS.map((st, idx) => {
                      const active = idx === stepIndex;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => goToStep(idx)}
                          className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-white/15 text-white font-semibold'
                              : 'text-slate-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <span className="truncate">
                            <span className="font-mono text-[10px] opacity-60 mr-1.5">
                              {idx + 1}
                            </span>
                            {st.title}
                          </span>
                          {active && <Check size={12} className="shrink-0 text-white" />}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Description & practical tip */}
            <div className="space-y-2">
              <p className="text-[12.5px] leading-relaxed text-slate-200">
                {currentStep.description}
              </p>
              <p className="text-[11px] leading-relaxed text-slate-300 bg-white/[0.05] border border-white/10 rounded-xl px-2.5 py-1.5">
                {currentStep.tip}
              </p>
              {isLocating && (
                <p className="text-[10.5px] text-slate-400">
                  Highlighting section…
                </p>
              )}
            </div>

            {/* Footer actions */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/10">
              <button
                type="button"
                onClick={handleSkipOrClose}
                className="text-[11px] font-medium text-slate-400 hover:text-white px-2 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                Skip tour
              </button>

              <div className="flex items-center gap-2">
                {!isFirst && (
                  <button
                    type="button"
                    onClick={() => goToStep(stepIndex - 1)}
                    className="h-9 px-3 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-slate-200 inline-flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <ArrowLeft size={13} />
                    <span>Back</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => (isLast ? handleFinish() : goToStep(stepIndex + 1))}
                  className="h-9 px-4 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>{isLast ? 'Finish (+10)' : 'Next'}</span>
                  {isLast ? <Check size={13} /> : <ArrowRight size={13} />}
                </button>
              </div>
            </div>
          </div>

          {/* Subtle directional pointer dot on desktop rail */}
          {pointerPlacement === 'left' && (
            <span
              aria-hidden="true"
              className="hidden md:block absolute -left-1.5 top-10 w-3 h-3 rotate-45 bg-[#0F172A] border-l border-b border-white/15"
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
