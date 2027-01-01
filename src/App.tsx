import React, { Suspense, useState, useEffect, useRef, useMemo, useCallback, startTransition } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate, useLocation, Routes, Route, Navigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { 
  BookOpen, 
  Users, 
  Bookmark, 
  Settings as SettingsIcon, 
  Search, 
  Mic,
  ChevronRight, 
  Menu, 
  X,
  Moon,
  Sun,
  LayoutGrid,
  List,
  Home,
  MessageSquare,
  MessageCircle,
  Compass,
  ShoppingBag,
  LogOut,
  User as UserIcon,
  Sparkles,
  Bell,
  Trophy,
  Medal,
  Crown,
  Terminal,
  Volume2,
  Clock,
  HelpCircle,
  ShieldCheck,
  Heart,
  CheckCircle2,
  Ban,
  AlertTriangle,
  Phone,
} from 'lucide-react';
import { NAVIGATION_TABS, SURAH_LIST, JUZ_LIST, GLOBAL_ADHAN_LIST } from './constants.ts';
import { apiFetch, getAudioStreamUrl } from './lib/api.ts';
import { Surah, Ayah } from './types.ts';
import {
  auth,
  onAuthStateChanged,
  signOut,
  provisionUserInFirestore,
  testConnection,
  getRememberedUser,
  saveRememberedUser,
  updateRememberedProfile,
  wasExplicitlySignedOut,
  getAuthProviderKind,
  User as FirebaseUser,
} from './lib/sanctuaryAuth.ts';
import PhoneAuthModal from './components/PhoneAuthModal.tsx';
import { authStatePersistence } from './lib/authStatePersistence.ts';
import { parentKidsLockService } from './services/parentKidsLockService.ts';
import {
  db,
  doc,
  setDoc,
  serverTimestamp,
  getDoc,
  getDocs,
  updateDoc,
  collection,
  query,
  or,
  where,
  onSnapshot,
  orderBy,
  deleteDoc,
  increment,
  arrayUnion,
  addDoc,
  limit
} from './lib/sanctuaryStore.ts';
import { handleFirestoreError, OperationType } from './lib/utils.ts';
import { ensureMandatoryFollow } from './lib/mandatoryFollow.ts';
const UniversalShareModal = lazyWithRetry(() => import('./components/UniversalShareModal.tsx'), { optional: true });

// Eager Core Components (Boot, Auth & Shell Chrome only)
const HomeView = lazyWithRetry(() => import('./components/HomeView.tsx'));
import SplashScreen from './components/SplashScreen.tsx';
import HeadsUpNotification from './components/HeadsUpNotification.tsx';
import OfflineStatusIndicator from './components/OfflineStatusIndicator.tsx';
import GlobalQuranPlayerBar from './components/GlobalQuranPlayerBar.tsx';
import GlobalNavigationControls from './components/GlobalNavigationControls.tsx';
import SponsorsDrawerSection from './components/SponsorsDrawerSection.tsx';
import AdminRouteGuard from './components/AdminRouteGuard.tsx';
import ConfirmDialog from './components/ConfirmDialog.tsx';
import type { PremiumActivationDetails } from './components/PremiumGateway.tsx';
import { lazyWithRetry } from './lib/lazyWithRetry.ts';

const AuthView = lazyWithRetry(() => import('./components/AuthView.tsx'));
const OnboardingView = lazyWithRetry(() => import('./components/OnboardingView.tsx'));
const AdhanCallerModal = lazyWithRetry(() => import('./components/AdhanCallerModal.tsx'), { optional: true });
const TahajjudAlarmModal = lazyWithRetry(() => import('./components/TahajjudAlarmModal.tsx'), { optional: true });

// Lazy-loaded Routes & Conditional Modals with automatic retry & stale-chunk recovery
const BookmarksView = lazyWithRetry(() => import('./components/BookmarksView.tsx'));
const SettingsView = lazyWithRetry(() => import('./components/SettingsView.tsx'));
const CompanionView = lazyWithRetry(() => import('./components/CompanionView.tsx'));
const MarketView = lazyWithRetry(() => import('./components/MarketView.tsx'));
const ResourcesView = lazyWithRetry(() => import('./components/ResourcesView.tsx'));
const ChatView = lazyWithRetry(() => import('./components/ChatView.tsx'));
const PremiumGateway = lazyWithRetry(() => import('./components/PremiumGateway.tsx'));
const NotificationsView = lazyWithRetry(() => import('./components/NotificationsView.tsx'));
const PremiumView = lazyWithRetry(() => import('./components/PremiumView.tsx'));
const QiblaView = lazyWithRetry(() => import('./components/QiblaView.tsx'));
const LeaderboardView = lazyWithRetry(() => import('./components/LeaderboardView.tsx'));
const ProfileView = lazyWithRetry(() => import('./components/ProfileView.tsx'));
const UmmahHubView = lazyWithRetry(() => import('./components/UmmahHubView.tsx'));
const WalkthroughTour = lazyWithRetry(() => import('./components/WalkthroughTour.tsx'), { optional: true });
const AliyahAppGuideBot = lazyWithRetry(() => import('./components/AliyahAppGuideBot.tsx'), { optional: true });
const IphoneWebAppFloatingPrompt = lazyWithRetry(() =>
  import('./components/IphoneWebAppGuide.tsx').then((m) => ({ default: m.IphoneWebAppFloatingPrompt })),
  { optional: true }
);
const AdminView = lazyWithRetry(() => import('./components/AdminView.tsx'));
const UniversalSearchModal = lazyWithRetry(() => import('./components/UniversalSearchModal.tsx'), { optional: true });
const BabyNamesView = lazyWithRetry(() => import('./components/BabyNamesView.tsx'));
const ThemeCustomizerView = lazyWithRetry(() => import('./components/ThemeCustomizerView.tsx'));
const KidsSectionView = lazyWithRetry(() => import('./components/KidsSectionView.tsx'));
const IslamicWisdomView = lazyWithRetry(() => import('./components/IslamicWisdomView.tsx'));
const FeedView = lazyWithRetry(() => import('./components/FeedView.tsx'));
const AliyahMemoriseView = lazyWithRetry(() => import('./components/AliyahMemoriseView.tsx'));
const FiveDailyPrayersView = lazyWithRetry(() => import('./components/FiveDailyPrayersView.tsx'));
const FivePillarsView = lazyWithRetry(() => import('./components/FivePillarsView.tsx'));
const AboutCreatorsView = lazyWithRetry(() => import('./components/AboutCreatorsView.tsx'));
const CoinShopView = lazyWithRetry(() => import('./components/CoinShopView.tsx'));
const FirdausCharityView = lazyWithRetry(() => import('./components/FirdausCharityView.tsx'));
const FirdausManagerPage = lazyWithRetry(() => import('./components/FirdausManagerPage.tsx'));
const SellerOnboardingPage = lazyWithRetry(() => import('./components/SellerOnboardingPage.tsx'));
const SellerHubView = lazyWithRetry(() => import('./components/SellerHubView.tsx'));
const TrialExpiredPaywallModal = lazyWithRetry(() => import('./components/TrialExpiredPaywallModal.tsx'), { optional: true });
const RamadanHub = lazyWithRetry(() => import('./components/RamadanHub.tsx'));
const HabibiVoiceAssistantModal = lazyWithRetry(() => import('./components/HabibiVoiceAssistantModal.tsx'), { optional: true });

// On-demand single-module prefetch triggered only by user hover/touch-start on a nav button
const prefetchedRouteIds = new Set<string>();
const ROUTE_PREFETCHERS: Record<string, () => Promise<unknown>> = {
  home: () => import('./components/HomeView.tsx'),
  profile: () => import('./components/ProfileView.tsx'),
  resources: () => import('./components/ResourcesView.tsx'),
  market: () => import('./components/MarketView.tsx'),
  companion: () => import('./components/CompanionView.tsx'),
  ummah: () => import('./components/UmmahHubView.tsx'),
  feed: () => import('./components/FeedView.tsx'),
  settings: () => import('./components/SettingsView.tsx'),
  chat: () => import('./components/ChatView.tsx'),
  notifications: () => import('./components/NotificationsView.tsx'),
  bookmarks: () => import('./components/BookmarksView.tsx'),
  qibla: () => import('./components/QiblaView.tsx'),
  premium: () => import('./components/PremiumView.tsx'),
  memorise: () => import('./components/AliyahMemoriseView.tsx'),
  kids: () => import('./components/KidsSectionView.tsx'),
  babynames: () => import('./components/BabyNamesView.tsx'),
  'firdaus-charity': () => import('./components/FirdausCharityView.tsx'),
  'five-prayers': () => import('./components/FiveDailyPrayersView.tsx'),
  'five-pillars': () => import('./components/FivePillarsView.tsx'),
  ramadan: () => import('./components/RamadanHub.tsx'),
  'coin-shop': () => import('./components/CoinShopView.tsx'),
  leaderboard: () => import('./components/LeaderboardView.tsx'),
  wisdom: () => import('./components/IslamicWisdomView.tsx'),
  themes: () => import('./components/ThemeCustomizerView.tsx'),
  creators: () => import('./components/AboutCreatorsView.tsx'),
};
const IDLE_WARM_ROUTES = [
  'resources',
  'chat',
  'companion',
  'market',
  'feed',
  'profile',
  'qibla',
  'memorise',
  'kids',
  'ummah',
  'settings',
  'notifications',
  'bookmarks',
  'babynames',
  'five-prayers',
  'five-pillars',
  'ramadan',
  'coin-shop',
  'leaderboard',
  'wisdom',
  'firdaus-charity',
  'themes',
  'premium',
  'creators',
];
function shouldAllowIdlePrefetch(): boolean {
  try {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (conn?.saveData) return false;
    if (conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') return false;
  } catch {}
  return true;
}
function prefetchRoute(id: string) {
  if (prefetchedRouteIds.has(id)) return;
  const loader = ROUTE_PREFETCHERS[id];
  if (!loader) return;
  prefetchedRouteIds.add(id);
  loader().catch(() => {
    prefetchedRouteIds.delete(id);
  });
}

import {
  resolvePlanConfig,
  PENDING_CHECKOUT_KEY,
  PendingCheckoutMetadata,
  checkServerCheckoutStatus,
  verifyCheckoutWithReference,
  cancelPendingCheckoutSession,
} from './config/paymentLinks';
import { NativeAudioBridge } from './services/nativeAudioService.ts';
import { notificationService } from './services/notificationService.ts';
import { navigateToNotificationTarget } from './services/notificationNavigation.ts';
import { AdminConfigService } from './services/adminConfigService.ts';
import { SplashConfigService } from './services/splashConfigService.ts';
import { TahajjudAlarmService } from './services/tahajjudAlarmService.ts';
import { QuranAudioService } from './services/quranAudioService.ts';
import { ThemeService, ThemeColorMode, FONT_SIZE_OPTIONS } from './services/themeService.ts';
import { trialService, TrialStatus } from './services/trialService.ts';
import { getRamadanStatus, RamadanStatus, calculateFastingProgress, FastingProgress } from './services/islamicScheduleService.ts';
import { VoiceCommandService, ParsedVoiceCommand } from './services/voiceCommandService.ts';
import { getPrayerTimes as computeLocalPrayerTimes, PrayerTimeData } from './services/prayerService.ts';
import { getDuePrayerCheckIn } from './services/prayerCheckInService.ts';
import { resolveCurrentLocation } from './services/geolocationService.ts';
import {
  getUserScopedItem,
  removeUserScopedItem,
  resolveStorageUid,
  setUserScopedItem,
  clearCrossAccountSessionKeys,
} from './lib/userStorage.ts';
import kaabaDuaThemeBg from './assets/images/kaaba_dua_theme_bg_1786900551467.jpg';
import rawdahDaylightBg from './assets/images/rawdah_daylight_bg_1798713397502.jpg';

function RamadanFloatingStatusPill({
  prayerTimes,
  ramadanStatus,
  showRamadanPill,
  onDismiss,
  onOpen,
}: {
  prayerTimes: Record<string, string>;
  ramadanStatus: RamadanStatus;
  showRamadanPill: boolean;
  onDismiss: () => void;
  onOpen: () => void;
}) {
  const [fastingProgress, setFastingProgress] = useState<FastingProgress>(() =>
    calculateFastingProgress(prayerTimes)
  );
  const visible = (ramadanStatus.isRamadanActive || ramadanStatus.isEidAlFitr) && showRamadanPill;

  useEffect(() => {
    if (!visible) return;
    setFastingProgress(calculateFastingProgress(prayerTimes));
    const timer = setInterval(() => {
      setFastingProgress(calculateFastingProgress(prayerTimes));
    }, 3000);
    return () => clearInterval(timer);
  }, [prayerTimes, visible]);

  return (
    <div
      id="trial-info"
      data-keep-dark="true"
      className="fixed top-[4.35rem] md:top-4 left-1/2 -translate-x-1/2 z-40 md:z-50 pointer-events-none w-full max-w-lg flex flex-col items-center gap-2 px-3 select-none"
    >
      <AnimatePresence mode="sync">
        {visible && (
          <motion.div
            key="holy-ramadan-mode-pill"
            initial={{ opacity: 0, y: -16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            onClick={onOpen}
            className="pointer-events-auto cursor-pointer group bg-gradient-to-r from-[#111f18]/95 via-[#182e23]/95 to-[#111f18]/95 hover:from-[#162a20]/95 hover:to-[#1e382b]/95 text-white px-4 py-1.5 rounded-full shadow-2xl flex items-center gap-2.5 border border-amber-400/40 backdrop-blur-xl transition-all duration-200 hover:scale-[1.02] hover:border-amber-300/80 shadow-amber-950/40"
            title="Click to open Ramadan Sanctuary Hub & Fasting Clock"
          >
            <div className="w-5 h-5 bg-amber-500/20 border border-amber-400/30 rounded-full flex items-center justify-center text-amber-300 shrink-0 group-hover:rotate-12 transition-transform">
              <Moon size={11} className="fill-amber-400/30 text-amber-300" />
            </div>
            <div className="flex items-center gap-2 leading-none">
              <p className="text-[9px] font-black uppercase tracking-wider text-amber-300">
                {ramadanStatus.isEidAlFitr ? 'Eid al-Fitr Mubarak' : 'Holy Ramadan'}
              </p>
              <div className="w-[1px] h-2.5 bg-amber-400/30 shrink-0" />
              <p className="text-[9px] font-bold font-mono text-slate-200 shrink-0 tabular-nums">
                {ramadanStatus.isEidAlFitr ? `${ramadanStatus.shawwalDay} Shawwal` : `Day ${ramadanStatus.ramadanDay}/30`}
              </p>
              <div className="w-[1px] h-2.5 bg-amber-400/30 shrink-0" />
              <span className="text-[9px] font-bold font-mono text-amber-200 shrink-0 tabular-nums">
                {ramadanStatus.isEidAlFitr ? '6 Days of Shawwal' : fastingProgress.hoursText}
              </span>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDismiss();
              }}
              className="ml-1 text-amber-300/70 hover:text-white p-0.5 rounded-full hover:bg-amber-400/20 transition-colors"
              title="Dismiss status"
            >
              <X size={11} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function RamadanRouteView({
  prayerTimes,
  addHasanat,
  onExitRamadanMode
}: {
  prayerTimes: Record<string, string>;
  addHasanat: (amt: number) => void;
  onExitRamadanMode: () => void;
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const prayerData = useMemo<PrayerTimeData>(() => {
    const lat = Number(localStorage.getItem('prayer-lat') || '51.5074');
    const lng = Number(localStorage.getItem('prayer-lng') || '-0.1278');
    const methodId = localStorage.getItem('prayer-method') || 'MuslimWorldLeague';
    const base = computeLocalPrayerTimes(lat, lng, methodId, {}, now);

    const applyOverride = (fallback: Date, raw?: string): Date => {
      if (!raw) return fallback;
      const m = String(raw).match(/(\d{1,2}):(\d{2})/);
      if (!m) return fallback;
      const d = new Date(now);
      d.setHours(Number(m[1]), Number(m[2]), 0, 0);
      return d;
    };

    return {
      ...base,
      fajr: applyOverride(base.fajr, prayerTimes.Fajr || prayerTimes.fajr),
      maghrib: applyOverride(base.maghrib, prayerTimes.Maghrib || prayerTimes.maghrib),
      isha: applyOverride(base.isha, prayerTimes.Isha || prayerTimes.isha)
    };
  }, [prayerTimes, now.toDateString()]);

  return (
    <div className="py-2 md:py-4 max-w-7xl mx-auto">
      <RamadanHub
        currentTime={now}
        prayerData={prayerData}
        addHasanat={addHasanat}
        onExitRamadanMode={onExitRamadanMode}
      />
    </div>
  );
}

function RouteSkeletonFallback() {
  return (
    <div className="space-y-5 animate-pulse py-3" aria-label="Loading view">
      <div className="h-24 rounded-2xl bg-slate-200/70 dark:bg-white/[0.06]" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="h-32 rounded-2xl bg-slate-200/70 dark:bg-white/[0.06]" />
        <div className="h-32 rounded-2xl bg-slate-200/70 dark:bg-white/[0.06]" />
      </div>
      <div className="h-44 rounded-2xl bg-slate-200/70 dark:bg-white/[0.06]" />
    </div>
  );
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const activeTab = location.pathname.substring(1) || 'home';
  const isInAliyah = ['/companion', '/talk', '/memorise', '/aliyah', '/aliyah-memorise', '/hifz'].includes(location.pathname);
  const isInAliyahMemorise = ['/memorise', '/aliyah', '/aliyah-memorise', '/hifz'].includes(location.pathname);
  
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isDrawerMoreOpen, setIsDrawerMoreOpen] = useState(false);
  const [showUniversalSearch, setShowUniversalSearch] = useState(false);
  const [isFullscreenOverlayOpen, setIsFullscreenOverlayOpen] = useState(false);
  const [isKidsLocked, setIsKidsLocked] = useState<boolean>(() =>
    parentKidsLockService.isLocked()
  );

  useEffect(() => {
    setIsKidsLocked(parentKidsLockService.isLocked());
    return parentKidsLockService.subscribe((next) => {
      setIsKidsLocked(next.enabled);
      if (next.enabled) {
        setIsSidebarOpen(false);
      }
    });
  }, []);

  useEffect(() => {
    if (isKidsLocked && location.pathname !== '/kids') {
      navigate('/kids', { replace: true });
    }
  }, [isKidsLocked, location.pathname, navigate]);

  useEffect(() => {
    const syncOverlayState = () => {
      setIsFullscreenOverlayOpen(
        document.body.dataset.storyViewerOpen === '1' ||
        document.body.dataset.habibisFullscreen === '1'
      );
    };
    syncOverlayState();
    window.addEventListener('sanctuary_fullscreen_overlay_change', syncOverlayState);
    return () => window.removeEventListener('sanctuary_fullscreen_overlay_change', syncOverlayState);
  }, []);

  // Gently warm primary route bundles while idle so tab navigation feels instantaneous
  useEffect(() => {
    if (!shouldAllowIdlePrefetch()) return;
    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let idleId: number | null = null;
    let idx = 0;

    const ric = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number; cancelIdleCallback?: (id: number) => void }).requestIdleCallback;
    const cic = (window as Window & { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback;

    const warmNext = () => {
      if (cancelled || idx >= IDLE_WARM_ROUTES.length) return;
      const batch = IDLE_WARM_ROUTES.slice(idx, idx + 2);
      idx += batch.length;
      for (const routeId of batch) {
        prefetchRoute(routeId);
      }
      if (idx < IDLE_WARM_ROUTES.length) {
        timerId = setTimeout(() => {
          if (ric) {
            idleId = ric(warmNext, { timeout: 600 });
          } else {
            warmNext();
          }
        }, 85);
      }
    };

    timerId = setTimeout(() => {
      if (ric) {
        idleId = ric(warmNext, { timeout: 700 });
      } else {
        warmNext();
      }
    }, 350);

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
      if (idleId !== null && cic) cic(idleId);
    };
  }, []);
  const [showSplash, setShowSplash] = useState(() => {
    try {
      const qs = new URLSearchParams(window.location.search);
      const isPaymentReturn =
        qs.get('payment_callback') === '1' ||
        qs.has('checkout_token') ||
        qs.has('payment_id') ||
        qs.has('transaction_id') ||
        ['/payment-success', '/payment/success', '/paytrust/success'].includes(window.location.pathname);
      if (isPaymentReturn) return false;
    } catch {}
    return true;
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [activeAdhanAlert, setActiveAdhanAlert] = useState<{ prayerName: string; prayerTime?: string; preferredAdhanId?: string; previewOnly?: boolean } | null>(null);
  const [activeTahajjudAlert, setActiveTahajjudAlert] = useState<{ timeStr?: string; label?: string; message?: string } | null>(null);

  // Subscribe to Tahajjud Alarm Service and native/deep-link Tahajjud alarm triggers
  useEffect(() => {
    const unsubscribe = TahajjudAlarmService.subscribe((ringing, info) => {
      if (ringing) {
        setActiveTahajjudAlert(info || { timeStr: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
      } else {
        setActiveTahajjudAlert(null);
      }
    });
    const handleTriggerTahajjud = (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail || {};
      TahajjudAlarmService.triggerAlarm({
        timeStr: detail.timeStr || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        label: detail.label || 'Last 1/3 of the Night Vigil',
        message: detail.message || 'The gates of divine mercy are open. Answer the call to Qiyam.'
      });
    };
    const handleTourReady = () => setTourPendingTick((t) => t + 1);
    const prevAdhanStopped = (window as any).__onAndroidAdhanStopped;
    (window as any).__onAndroidAdhanStopped = () => {
      setActiveAdhanAlert(null);
      if (typeof prevAdhanStopped === 'function') prevAdhanStopped();
    };
    window.addEventListener('trigger_tahajjud_alarm', handleTriggerTahajjud);
    window.addEventListener('sanctuary_tour_ready', handleTourReady);

    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tahajjud') === 'ringing') {
        const timeParam = params.get('time') || undefined;
        TahajjudAlarmService.triggerAlarm({
          timeStr: timeParam || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          label: 'Last 1/3 of the Night Vigil',
          message: 'The gates of divine mercy are open. Answer the call to Qiyam.'
        });
      }
    } catch {}

    return () => {
      unsubscribe();
      (window as any).__onAndroidAdhanStopped = prevAdhanStopped;
      window.removeEventListener('trigger_tahajjud_alarm', handleTriggerTahajjud);
      window.removeEventListener('sanctuary_tour_ready', handleTourReady);
    };
  }, []);
  const [showTrial, setShowTrial] = useState(true);
  const [showRamadanPill, setShowRamadanPill] = useState(true);
  const [topUserId, setTopUserId] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<any | null>(() => getRememberedUser());
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [showIphoneGuidePopup, setShowIphoneGuidePopup] = useState(false);
  const [pendingTourAfterGuide, setPendingTourAfterGuide] = useState(false);
  const [showPhoneDrawerModal, setShowPhoneDrawerModal] = useState(false);
  const [tourPendingTick, setTourPendingTick] = useState(0);
  const [authLoading, setAuthLoading] = useState<boolean>(() => !getRememberedUser());
  const [accountRestriction, setAccountRestriction] = useState<{
    status: 'banned' | 'suspended';
    reason: string;
    suspendedUntil?: string | null;
  } | null>(null);
  const [appealMessage, setAppealMessage] = useState('');
  const [appealSending, setAppealSending] = useState(false);
  const [appealSubmitted, setAppealSubmitted] = useState(false);
  const [isPremium, setIsPremium] = useState<boolean>(() => Boolean(getRememberedUser()?.isPremium));
  const [isChatKeyboardOpen, setIsChatKeyboardOpen] = useState(false);
  const [isMarketCartOpen, setIsMarketCartOpen] = useState(false);
  const [premiumActivatedAt, setPremiumActivatedAt] = useState<Date | null>(null);
  const [subscriptionTier, setSubscriptionTier] = useState<string>(() => getRememberedUser()?.subscriptionTier || 'free');
  const [premiumExpiresAt, setPremiumExpiresAt] = useState<Date | null>(null);
  const [showPremiumGateway, setShowPremiumGateway] = useState(false);
  const [premiumGatewayFeature, setPremiumGatewayFeature] = useState<string | undefined>(undefined);
  const [userJoinedAt, setUserJoinedAt] = useState<Date | null>(null);
  const [trialState, setTrialState] = useState<TrialStatus>(() => trialService.getStatus(null));
  const [ramadanStatus, setRamadanStatus] = useState<RamadanStatus>(() => getRamadanStatus());
  const currentUserRef = useRef<any | null>(currentUser);
  currentUserRef.current = currentUser;
  const showSplashRef = useRef<boolean>(showSplash);
  showSplashRef.current = showSplash;
  const authLoadingRef = useRef<boolean>(authLoading);
  authLoadingRef.current = authLoading;
  const pendingDeepLinkRouteRef = useRef<string | null>(null);
  const isPremiumRef = useRef<boolean>(isPremium);
  isPremiumRef.current = isPremium;
  const handleCloseSplash = useCallback(() => setShowSplash(false), []);

  useEffect(() => {
    if (showSplash || authLoading || !currentUser?.uid) return;
    const queuedRoute = pendingDeepLinkRouteRef.current;
    if (!queuedRoute) return;
    pendingDeepLinkRouteRef.current = null;
    const timer = window.setTimeout(() => {
      navigateToNotificationTarget(navigate, { actionUrl: queuedRoute });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [showSplash, authLoading, currentUser?.uid, navigate]);

  // Reactive listener for trial & premium updates + strict end-of-period expiration lock
  useEffect(() => {
    const update = () => {
      const user = currentUserRef.current;
      const status = trialService.getStatus(user);
      setTrialState((prev) =>
        prev.isPremium === status.isPremium &&
        prev.isTrialExpired === status.isTrialExpired &&
        prev.subscriptionExpired === status.subscriptionExpired &&
        prev.tier === status.tier &&
        prev.premiumExpiresAtMs === status.premiumExpiresAtMs
          ? prev
          : status
      );
      if (user?.isPremium && !status.isPremium) {
        void trialService.syncExpiration(user);
        setCurrentUser((prev: any) =>
          prev
            ? {
                ...prev,
                isPremium: false,
                subscriptionTier: 'free',
                subscriptionExpired: true,
              }
            : prev
        );
      }
      if (status.isPremium !== isPremiumRef.current) {
        setIsPremium(status.isPremium);
      }

      if (status.isPremium) {
        const storedTier =
          getUserScopedItem('sanctuary_premium_tier', user?.uid) ||
          user?.subscriptionTier ||
          status.tier ||
          'standard_monthly';
        setSubscriptionTier((prev) => (prev === storedTier ? prev : storedTier));
        const storedExp = getUserScopedItem('sanctuary_premium_expires_at', user?.uid) || user?.premiumExpiresAt;
        const nextExpMs = storedExp ? new Date(storedExp).getTime() : status.premiumExpiresAtMs || null;
        if (nextExpMs) {
          setPremiumExpiresAt((prev) => (prev && prev.getTime() === nextExpMs ? prev : new Date(nextExpMs)));
        }
      } else {
        setSubscriptionTier((prev) => (prev === 'free' ? prev : 'free'));
        setPremiumExpiresAt((prev) => (prev === null ? prev : null));
      }
    };
    update();
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      update();
    }, 30000);
    const handleUserUpdated = (e: any) => {
      if (e.detail?.subscriptionTier && e.detail?.isPremium) {
        setSubscriptionTier(e.detail.subscriptionTier);
      }
      if (e.detail?.premiumExpiresAt && e.detail?.isPremium) {
        setPremiumExpiresAt(new Date(e.detail.premiumExpiresAt));
      }
      update();
      if (e.detail?.isPremium) {
        const checked = trialService.getStatus({ ...currentUserRef.current, ...e.detail }).isPremium;
        if (checked) setShowTrial(true);
      }
    };
    const handlePremiumActivated = (e: any) => {
      update();
      if (e.detail?.tier) setSubscriptionTier(e.detail.tier);
      if (e.detail?.expiresAt) setPremiumExpiresAt(new Date(e.detail.expiresAt));
      setPremiumActivatedAt(new Date());
      setShowTrial(true);
    };
    const handleGatePassRedeemed = () => {
      update();
      setShowTrial(true);
    };
    window.addEventListener('sanctuary_user_updated', handleUserUpdated);
    window.addEventListener('sanctuary_premium_activated', handlePremiumActivated);
    window.addEventListener('sanctuary_gatepass_redeemed', handleGatePassRedeemed);
    return () => {
      clearInterval(interval);
      window.removeEventListener('sanctuary_user_updated', handleUserUpdated);
      window.removeEventListener('sanctuary_premium_activated', handlePremiumActivated);
      window.removeEventListener('sanctuary_gatepass_redeemed', handleGatePassRedeemed);
    };
  }, [currentUser?.uid]);

  const wasRamadanActiveRef = useRef<boolean>(ramadanStatus.isRamadanActive);

  // Reactive listener for Ramadan status, whole-app DOM theme flag, & auto-welcome
  useEffect(() => {
    const syncDomFlag = (active: boolean) => {
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-ramadan', active ? 'true' : 'false');
        document.documentElement.classList.toggle('ramadan-active', active);
      }
    };

    const update = (fromManualEvent = false) => {
      const nextStatus = getRamadanStatus();
      setRamadanStatus(nextStatus);
      syncDomFlag(nextStatus.isRamadanActive);
      const justEntered = !wasRamadanActiveRef.current && nextStatus.isRamadanActive;
      wasRamadanActiveRef.current = nextStatus.isRamadanActive;

      void notificationService.triggerRamadanWelcomeIfDue(nextStatus, fromManualEvent && justEntered);
      if (fromManualEvent) {
        void notificationService.resyncNativeSchedules();
      }
    };
    update(false);
    const interval = setInterval(() => update(false), 60000);
    const onRamadanEvent = () => update(true);
    window.addEventListener('ramadan_mode_updated', onRamadanEvent);
    return () => {
      clearInterval(interval);
      window.removeEventListener('ramadan_mode_updated', onRamadanEvent);
    };
  }, []);

  const trialExpired =
    (trialState.isTrialExpired || trialState.subscriptionExpired) &&
    !isPremium &&
    !AdminConfigService.isAdminUser(currentUser);
  const isRamadanActive = ramadanStatus.isRamadanActive;
  const lifecycleMsg = useMemo(
    () => trialService.getLifecycleMessage(currentUser),
    [trialState, isPremium, subscriptionTier, premiumExpiresAt, currentUser]
  );

  // Keep showTrial reference valid while using notification delivery instead of floating Home banners
  void showTrial;

  // Trigger subscription & trial lifecycle alerts as real notifications (Pay Premium, Soon Getting Done, Half Used, Active Pass)
  useEffect(() => {
    if (!currentUser) return;
    if (lifecycleMsg.phase === 'lifetime') return;

    const todayKey = new Date().toDateString();
    const storageKey = `sanctuary_sub_notice_${lifecycleMsg.phase}_${todayKey}`;
    if (getUserScopedItem(storageKey, currentUser.uid)) return;

    const delayMs =
      lifecycleMsg.phase === 'expired' || lifecycleMsg.phase === 'soon_done'
        ? 1800
        : 3200;

    const timer = setTimeout(() => {
      notificationService.notify(
        lifecycleMsg.headline,
        lifecycleMsg.message,
        'premium',
        '/premium'
      );
      setUserScopedItem(storageKey, 'shown', currentUser.uid);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [currentUser, lifecycleMsg.phase, lifecycleMsg.headline, lifecycleMsg.message]);

  // Keep daily background & Android lock-screen Premium payment/renewal reminders synced with live pass state
  useEffect(() => {
    const expiresAt = premiumExpiresAt
      ? premiumExpiresAt.toISOString()
      : trialState.premiumExpiresAtMs
      ? new Date(trialState.premiumExpiresAtMs).toISOString()
      : null;
    void notificationService.updatePremiumReminderStatus({
      isPremium,
      trialExpired,
      trialDaysLeft: trialState.daysRemaining,
      expiresAt,
      isLifetime: lifecycleMsg.phase === 'lifetime',
    });
  }, [isPremium, trialExpired, trialState.daysRemaining, trialState.premiumExpiresAtMs, premiumExpiresAt, lifecycleMsg.phase]);

  const [pendingCheckoutPrompt, setPendingCheckoutPrompt] = useState<PendingCheckoutMetadata | null>(null);
  const [checkoutRefInput, setCheckoutRefInput] = useState('');
  const [checkoutCheckLoading, setCheckoutCheckLoading] = useState(false);
  const [checkoutFeedback, setCheckoutFeedback] = useState<string | null>(null);
  const [playBillingNotice, setPlayBillingNotice] = useState<{
    tone: 'success' | 'info' | 'error';
    message: string;
  } | null>(null);
  const [isShakingReceipt, setIsShakingReceipt] = useState(false);
  const receiptShakeTimerRef = useRef<number | null>(null);

  const triggerReceiptShake = useCallback(() => {
    NativeAudioBridge.playErrorSound();
    if (receiptShakeTimerRef.current) window.clearTimeout(receiptShakeTimerRef.current);
    setIsShakingReceipt(false);
    requestAnimationFrame(() => {
      setIsShakingReceipt(true);
      receiptShakeTimerRef.current = window.setTimeout(() => setIsShakingReceipt(false), 460);
    });
  }, []);

  const applyConfirmedPayment = useCallback(
    (params: {
      txRef: string;
      amount?: number | string | null;
      planId?: string | null;
      tier?: string | null;
      linkId?: string | null;
      expiresAt?: string | null;
      activatedAt?: string | null;
      gateway?: 'paytrust';
      expectedUid?: string | null;
    }) => {
      const activeUid = resolveStorageUid(auth.currentUser?.uid || currentUserRef.current?.uid);
      if (params.expectedUid && activeUid && params.expectedUid !== activeUid) {
        return false;
      }

      const planConfig = resolvePlanConfig({
        amount: params.amount,
        plan: params.planId,
        tier: params.tier,
        linkId: params.linkId,
        defaultPlan: 'standard',
      });

      let processedRefs: string[] = [];
      try {
        const rawRefs = getUserScopedItem('sanctuary_processed_payment_refs', activeUid);
        processedRefs = rawRefs ? JSON.parse(rawRefs) : [];
        if (Array.isArray(processedRefs) && processedRefs.includes(params.txRef)) {
          return false;
        }
      } catch {
        processedRefs = [];
      }

      const nextRefs = [...processedRefs.slice(-24), params.txRef];
      setUserScopedItem('sanctuary_processed_payment_refs', JSON.stringify(nextRefs), activeUid);

      const now = params.activatedAt ? new Date(params.activatedAt) : new Date();
      const nowIso = now.toISOString();
      const expiry = params.expiresAt
        ? new Date(params.expiresAt)
        : new Date(now.getTime() + planConfig.daysGranted * 86400000);
      const expiryIso = expiry.toISOString();

      setUserScopedItem(
        'sanctuary_confirmed_payment_sync',
        JSON.stringify({
          uid: activeUid || undefined,
          tier: planConfig.tier,
          planId: planConfig.id,
          paidAmount: planConfig.amount,
          hasanatBonus: planConfig.hasanatBonus,
          daysGranted: planConfig.daysGranted,
          expiresAt: expiryIso,
          transactionId: params.txRef,
          gateway: params.gateway || 'paytrust',
          activatedAt: nowIso,
        }),
        activeUid
      );
      localStorage.removeItem(PENDING_CHECKOUT_KEY);
      removeUserScopedItem(PENDING_CHECKOUT_KEY, activeUid);
      setPendingCheckoutPrompt(null);
      setCheckoutRefInput('');
      setCheckoutFeedback(null);

      const remainingDays = Math.max(
        1,
        Math.ceil((expiry.getTime() - Date.now()) / 86400000)
      );
      trialService.applyPremium(planConfig.tier, remainingDays, planConfig.amount, activeUid || undefined);

      if (auth.currentUser) {
        const uid = auth.currentUser.uid;
        const userDocRef = doc(db, 'users', uid);
        const premiumFields = {
          isPremium: true,
          subscriptionExpired: false,
          subscriptionTier: planConfig.tier,
          premiumActivatedAt: serverTimestamp(),
          premiumExpiresAt: expiryIso,
        };
        updateDoc(userDocRef, premiumFields).catch(() =>
          setDoc(
            userDocRef,
            {
              uid,
              displayName: auth.currentUser?.displayName || 'Sanctuary Member',
              ...premiumFields,
            },
            { merge: true }
          ).catch((err) => console.warn('Firestore PayTrust premium sync warning:', err))
        );
      }

      setIsPremium(true);
      setSubscriptionTier(planConfig.tier);
      setPremiumActivatedAt(now);
      setPremiumExpiresAt(expiry);
      setShowTrial(true);
      setShowPremiumGateway(false);
      setPremiumGatewayFeature(undefined);
      setCurrentUser((prev: any) =>
        prev
          ? {
              ...prev,
              isPremium: true,
              subscriptionExpired: false,
              subscriptionTier: planConfig.tier,
              paidAmount: planConfig.amount,
              premiumActivatedAt: nowIso,
              premiumExpiresAt: expiryIso,
            }
          : prev
      );

      addHasanat(planConfig.hasanatBonus);

      const activatedLabel =
        planConfig.id === 'vip'
          ? 'VIP All-Access Pass ($21.00 USD)'
          : 'Standard Sanctuary Pass ($3.00 USD)';
      notificationService.notify(
        `${activatedLabel} Activated!`,
        `Alhamdulillah! Your ${planConfig.title} is now active for ${remainingDays} day${remainingDays === 1 ? '' : 's'}. +${planConfig.hasanatBonus.toLocaleString()} Hasanat added.`,
        'system',
        '/premium'
      );
      return true;
    },
    []
  );

  const verifyPendingCheckoutSession = useCallback(
    async (token: string, opts?: { showPendingPrompt?: boolean }) => {
      if (!token) return;
      setCheckoutCheckLoading(true);
      try {
        const statusRes = await checkServerCheckoutStatus(token, {
          uid: auth.currentUser?.uid || currentUser?.uid,
          email: auth.currentUser?.email || currentUser?.email,
        });
        if (statusRes?.status === 'paid' && statusRes?.paid !== false && statusRes?.activated !== false) {
          applyConfirmedPayment({
            txRef: statusRes.transactionId || `PT-${token.slice(-10).toUpperCase()}`,
            amount: statusRes.amount,
            planId: statusRes.planId,
            tier: statusRes.tier,
            expiresAt: statusRes.expiresAt,
            activatedAt: statusRes.activatedAt,
            expectedUid: statusRes.uid || undefined,
          });
          return;
        } else if (statusRes?.status === 'cancelled' || statusRes?.status === 'failed') {
          localStorage.removeItem(PENDING_CHECKOUT_KEY);
          removeUserScopedItem(PENDING_CHECKOUT_KEY, auth.currentUser?.uid || currentUserRef.current?.uid);
          setPendingCheckoutPrompt(null);
          const denyReason =
            statusRes.rejectionReason ||
            statusRes.message ||
            'PayTrust did not confirm your payment. Your Premium package was not activated.';
          setPlayBillingNotice({
            tone: 'error',
            message: denyReason,
          });
          notificationService.notify(
            statusRes.status === 'cancelled' ? 'PayTrust Checkout Cancelled' : 'Payment Not Confirmed',
            denyReason,
            'system',
            '/premium'
          );
          return;
        } else if (opts?.showPendingPrompt) {
          try {
            const activeUid = auth.currentUser?.uid || currentUserRef.current?.uid;
            const raw = localStorage.getItem(PENDING_CHECKOUT_KEY);
            if (raw) {
              const parsed = JSON.parse(raw) as PendingCheckoutMetadata;
              if (parsed?.checkoutToken === token && (!parsed.uid || !activeUid || parsed.uid === activeUid)) {
                setPendingCheckoutPrompt(parsed);
                if (statusRes?.submittedTransactionId) {
                  setCheckoutFeedback(
                    `Receipt ${statusRes.submittedTransactionId} received — awaiting PayTrust confirmation. Premium will activate automatically once confirmed.`
                  );
                }
              }
            }
          } catch {}
        }
      } finally {
        setCheckoutCheckLoading(false);
      }
    },
    [applyConfirmedPayment]
  );

  // Single consolidated background poll lives below so pending PayTrust checkouts check every 5s without duplicate requests.

  // Automatic Web PayTrust redirect confirmation & backend session verification
  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      try {
        const searchParams = new URLSearchParams(location.search);
        const paymentParam = (searchParams.get('payment') || '').toLowerCase();
        const paytrustParam = (searchParams.get('paytrust') || '').toLowerCase();
        const statusParam = (searchParams.get('status') || '').toLowerCase();
        const paidParam = (searchParams.get('paid') || '').toLowerCase();
        const activatedParam = (searchParams.get('activated') || '').toLowerCase();
        const callbackFlag = searchParams.get('payment_callback') === '1';
        const checkoutTokenParam =
          searchParams.get('checkout_token') ||
          searchParams.get('reference') ||
          searchParams.get('tx_ref') ||
          searchParams.get('checkout_id') ||
          searchParams.get('session_id') ||
          '';

        const isPaymentSuccessRoute =
          location.pathname === '/payment-success' ||
          location.pathname === '/payment/success' ||
          location.pathname === '/paytrust/success';

        const isPendingCallback = statusParam === 'pending';
        const isCancelledOrFailed =
          paymentParam === 'cancelled' ||
          paymentParam === 'canceled' ||
          paymentParam === 'failed' ||
          statusParam === 'cancelled' ||
          statusParam === 'canceled' ||
          statusParam === 'failed' ||
          statusParam === 'declined' ||
          statusParam === 'rejected' ||
          statusParam === 'unpaid' ||
          statusParam === 'expired' ||
          statusParam === 'error' ||
          (paidParam === 'false' && !isPendingCallback) ||
          (activatedParam === 'false' && !isPendingCallback);

        const cleanParams = new URLSearchParams(location.search);
        [
          'payment_callback',
          'payment',
          'paytrust',
          'status',
          'paid',
          'activated',
          'callback_stage',
          'plan',
          'tier',
          'amount',
          'total',
          'link',
          'pay_link',
          'link_id',
          'payment_id',
          'reference',
          'tx_ref',
          'transaction_id',
          'checkout_token',
          'checkout_id',
          'session_id',
          'event',
        ].forEach((k) => cleanParams.delete(k));
        const cleanQuery = cleanParams.toString();
        const cleanDest = isPaymentSuccessRoute
          ? '/home'
          : `${location.pathname}${cleanQuery ? `?${cleanQuery}` : ''}`;

        // Explicit if/else: if PayTrust returned failed, cancelled, or unpaid -> complete return callback and DO NOT activate Premium
        if (isCancelledOrFailed) {
          localStorage.removeItem(PENDING_CHECKOUT_KEY);
          removeUserScopedItem(PENDING_CHECKOUT_KEY, auth.currentUser?.uid || currentUserRef.current?.uid);
          setPendingCheckoutPrompt(null);
          setPlayBillingNotice({
            tone: 'error',
            message:
              statusParam === 'cancelled' || statusParam === 'canceled'
                ? 'PayTrust checkout was cancelled. Your Premium package was not activated.'
                : 'PayTrust payment failed or was not completed. Your Premium package was not activated.',
          });
          notificationService.notify(
            'Payment Not Completed',
            'Your PayTrust payment failed or was not completed. Premium package was not activated.',
            'system',
            '/premium'
          );
          navigate('/premium', { replace: true });
          return;
        }

        const hasExplicitGatewayConfirm =
          callbackFlag ||
          isPaymentSuccessRoute ||
          paymentParam === 'success' ||
          paytrustParam === 'success' ||
          statusParam === 'success' ||
          statusParam === 'completed' ||
          statusParam === 'paid' ||
          statusParam === 'succeeded' ||
          statusParam === 'pending' ||
          paidParam === 'true' ||
          searchParams.has('payment_id') ||
          searchParams.has('transaction_id');

        if (!hasExplicitGatewayConfirm && !checkoutTokenParam) return;
        setShowSplash(false);

        let pendingObj: PendingCheckoutMetadata | null = null;
        try {
          const pendingRaw = localStorage.getItem(PENDING_CHECKOUT_KEY);
          if (pendingRaw) pendingObj = JSON.parse(pendingRaw);
        } catch {
          pendingObj = null;
        }

        const resolvedToken = checkoutTokenParam || pendingObj?.checkoutToken || '';

        // Always verify with backend checkout session first so unpaid or failed returns NEVER unlock Premium
        const activeSessionUid = auth.currentUser?.uid || currentUserRef.current?.uid;
        if (pendingObj?.uid && activeSessionUid && pendingObj.uid !== activeSessionUid) {
          pendingObj = null;
          localStorage.removeItem(PENDING_CHECKOUT_KEY);
        }

        if (resolvedToken || auth.currentUser?.uid || auth.currentUser?.email) {
          const serverStatus = await checkServerCheckoutStatus(resolvedToken, {
            uid: auth.currentUser?.uid || pendingObj?.uid,
            email: auth.currentUser?.email || pendingObj?.email,
          });
          if (cancelled) return;

          if (serverStatus?.status === 'paid' && serverStatus?.paid !== false && serverStatus?.activated !== false) {
            // Paid successfully through the app -> activate Premium package
            applyConfirmedPayment({
              txRef: serverStatus.transactionId || resolvedToken,
              amount: serverStatus.amount ?? searchParams.get('amount') ?? pendingObj?.amount,
              planId: serverStatus.planId ?? searchParams.get('plan') ?? pendingObj?.planId,
              tier: serverStatus.tier ?? searchParams.get('tier') ?? pendingObj?.tier,
              expiresAt: serverStatus.expiresAt,
              activatedAt: serverStatus.activatedAt,
              expectedUid: serverStatus.uid || pendingObj?.uid,
            });
            setPlayBillingNotice({
              tone: 'success',
              message: 'Payment confirmed via PayTrust! Your Premium package is now active.',
            });
            navigate(cleanDest, { replace: true });
            return;
          } else if (serverStatus?.status === 'cancelled' || serverStatus?.status === 'failed') {
            // Not paid or failed -> return callback complete, DO NOT activate Premium
            localStorage.removeItem(PENDING_CHECKOUT_KEY);
            removeUserScopedItem(PENDING_CHECKOUT_KEY, auth.currentUser?.uid || currentUserRef.current?.uid);
            setPendingCheckoutPrompt(null);
            setPlayBillingNotice({
              tone: 'error',
              message: 'PayTrust payment failed or was not paid. Your Premium package was not activated.',
            });
            notificationService.notify(
              'Payment Not Completed',
              'Your PayTrust payment failed or was not paid. Premium package was not activated.',
              'system',
              '/premium'
            );
            navigate('/premium', { replace: true });
            return;
          } else {
            // Still pending -> check if PayTrust included a gateway transaction reference for server verification
            const directGatewayTxn = searchParams.get('payment_id') || searchParams.get('transaction_id');
            if (directGatewayTxn && resolvedToken) {
              const confirmed = await verifyCheckoutWithReference(resolvedToken, directGatewayTxn);
              if (!cancelled && confirmed?.success && confirmed.status === 'paid' && confirmed.activated !== false) {
                applyConfirmedPayment({
                  txRef: confirmed.transactionId || directGatewayTxn,
                  amount: confirmed.amount,
                  planId: confirmed.planId,
                  tier: confirmed.tier,
                  expiresAt: confirmed.expiresAt,
                  activatedAt: confirmed.activatedAt,
                  expectedUid: confirmed.uid || pendingObj?.uid,
                });
                setPlayBillingNotice({
                  tone: 'success',
                  message: 'Payment confirmed via PayTrust! Your Premium package is now active.',
                });
                navigate(cleanDest, { replace: true });
                return;
              }
            }

            // Not confirmed paid -> DO NOT activate Premium
            if (pendingObj) {
              setPendingCheckoutPrompt(pendingObj);
            }
            setPlayBillingNotice({
              tone: 'info',
              message: 'PayTrust has not confirmed this payment yet. Premium will activate only after payment succeeds.',
            });
            navigate('/premium', { replace: true });
            return;
          }
        }

        // No verified checkout session -> return safely and DO NOT activate Premium
        setPlayBillingNotice({
          tone: 'error',
          message: 'Payment could not be verified. Your Premium package was not activated.',
        });
        navigate('/premium', { replace: true });
      } catch (err) {
        console.warn('Automatic payment confirmation error:', err);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [location.search, location.pathname, applyConfirmedPayment, navigate]);

  // Android APK Deep-Link (`sanctuary://payment-return?...`) & App-Resume Payment Verification
  useEffect(() => {
    const handleDeepLinkUrl = async (rawUrl: string) => {
      if (!rawUrl || !rawUrl.startsWith('sanctuary://')) return;
      try {
        const parsed = new URL(rawUrl.replace('sanctuary://', 'https://sanctuary.local/'));
        const isPaymentReturnLink =
          parsed.pathname === '/payment-return' || rawUrl.startsWith('sanctuary://payment-return');
        if (isPaymentReturnLink) {
          setShowSplash(false);
        }
        if (parsed.pathname === '/auth' || rawUrl.startsWith('sanctuary://auth')) {
          if (auth.currentUser) {
            navigate('/home');
          }
          return;
        }

        const status = (parsed.searchParams.get('status') || '').toLowerCase();
        const paidParam = (parsed.searchParams.get('paid') || '').toLowerCase();
        const activatedParam = (parsed.searchParams.get('activated') || '').toLowerCase();
        const checkoutToken = parsed.searchParams.get('checkout_token') || '';
        const plan = parsed.searchParams.get('plan') || undefined;
        const amount = parsed.searchParams.get('amount') || undefined;
        const txnId = parsed.searchParams.get('transaction_id') || '';

        if (isPaymentReturnLink) {
          const isFailedOrCancelled =
            status === 'cancelled' ||
            status === 'canceled' ||
            status === 'failed' ||
            status === 'declined' ||
            status === 'unpaid' ||
            (paidParam === 'false' && status !== 'pending') ||
            (activatedParam === 'false' && status !== 'pending');

          if (isFailedOrCancelled) {
            // Paid callback returned with NOT paid / failed / cancelled -> DO NOT activate Premium
            localStorage.removeItem(PENDING_CHECKOUT_KEY);
            removeUserScopedItem(PENDING_CHECKOUT_KEY, auth.currentUser?.uid || currentUserRef.current?.uid);
            setPendingCheckoutPrompt(null);
            setPlayBillingNotice({
              tone: 'error',
              message:
                status === 'cancelled' || status === 'canceled'
                  ? 'PayTrust checkout was cancelled. Your Premium package was not activated.'
                  : 'PayTrust payment failed or was not completed. Your Premium package was not activated.',
            });
            notificationService.notify(
              'Payment Not Completed',
              'Your PayTrust payment failed or was cancelled. Premium package was not activated.',
              'system',
              '/premium'
            );
            navigate('/premium');
            return;
          } else if (checkoutToken) {
            const serverStatus = await checkServerCheckoutStatus(checkoutToken, {
              uid: auth.currentUser?.uid,
              email: auth.currentUser?.email || undefined,
            });
            if (serverStatus?.status === 'paid' && serverStatus?.paid !== false && serverStatus?.activated !== false) {
              // Paid successfully through the app -> return and activate Premium package
              applyConfirmedPayment({
                txRef: serverStatus.transactionId || txnId || checkoutToken,
                amount: serverStatus.amount ?? amount,
                planId: serverStatus.planId ?? plan,
                tier: serverStatus.tier,
                expiresAt: serverStatus.expiresAt,
                activatedAt: serverStatus.activatedAt,
                expectedUid: serverStatus.uid,
              });
              setPlayBillingNotice({
                tone: 'success',
                message: 'Payment confirmed via PayTrust! Your Premium package is now active.',
              });
              navigate('/home');
              return;
            } else if (serverStatus?.status === 'failed' || serverStatus?.status === 'cancelled') {
              // Failed or cancelled on server -> DO NOT activate Premium
              localStorage.removeItem(PENDING_CHECKOUT_KEY);
              removeUserScopedItem(PENDING_CHECKOUT_KEY, auth.currentUser?.uid || currentUserRef.current?.uid);
              setPendingCheckoutPrompt(null);
              setPlayBillingNotice({
                tone: 'error',
                message: 'PayTrust payment was not completed. Your Premium package was not activated.',
              });
              navigate('/premium');
              return;
            } else {
              // Still pending -> DO NOT activate; show pending verification prompt
              await verifyPendingCheckoutSession(checkoutToken, { showPendingPrompt: true });
              navigate('/premium');
              return;
            }
          } else {
            // Payment return link without checkout token -> DO NOT activate
            setPlayBillingNotice({
              tone: 'error',
              message: 'Payment was not verified. Your Premium package was not activated.',
            });
            navigate('/premium');
            return;
          }
        }

        // Route native notification deep links (e.g. sanctuary://route/resources?resId=adhkar&category=morning&autoplay=true)
        let routeTarget = rawUrl
          .replace(/^sanctuary:\/\/route(?=\/|$|\?|#)/i, '')
          .replace(/^sanctuary:\/\//i, '/');
        if (!routeTarget || routeTarget === '/') {
          routeTarget = '/home';
        }
        if (!routeTarget.startsWith('/')) {
          routeTarget = '/' + routeTarget;
        }

        const routeSearch = parsed.searchParams;
        const athanParam = routeSearch.get('athan');
        if (athanParam || routeTarget.includes('#adhan')) {
          const preferredId = localStorage.getItem('preferred-adhan-id') || 'makkah';
          setActiveAdhanAlert({
            prayerName: athanParam || routeSearch.get('prayer') || 'Prayer',
            prayerTime: routeSearch.get('time') || prayerTimes[athanParam || ''] || '',
            preferredAdhanId: preferredId,
          });
        }

        if (showSplashRef.current || authLoadingRef.current || !currentUserRef.current?.uid) {
          pendingDeepLinkRouteRef.current = routeTarget;
        } else {
          navigateToNotificationTarget(navigate, { actionUrl: routeTarget });
        }
      } catch (e) {
        console.warn('Deep link parse error:', e);
      }
    };

    const unsubDeepLink = NativeAudioBridge.onDeepLink((url) => {
      void handleDeepLinkUrl(url);
    });

    const handleResumeCheck = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      try {
        const raw = localStorage.getItem(PENDING_CHECKOUT_KEY);
        if (!raw) return;
        const pending = JSON.parse(raw) as PendingCheckoutMetadata;
        if (!pending?.checkoutToken) return;
        const activeUid = auth.currentUser?.uid || currentUserRef.current?.uid;
        if (pending.uid && activeUid && pending.uid !== activeUid) {
          localStorage.removeItem(PENDING_CHECKOUT_KEY);
          setPendingCheckoutPrompt(null);
          return;
        }
        // Ignore stale checkouts older than 60 minutes
        if (Date.now() - pending.initiatedAt > 60 * 60 * 1000) {
          localStorage.removeItem(PENDING_CHECKOUT_KEY);
          setPendingCheckoutPrompt(null);
          return;
        }
        void verifyPendingCheckoutSession(pending.checkoutToken, { showPendingPrompt: true });
      } catch {}
    };

    const handleInitiated = (e: any) => {
      if (e?.detail?.checkoutToken) {
        setCheckoutFeedback(null);
        setPendingCheckoutPrompt(e.detail as PendingCheckoutMetadata);
      }
    };

    const unsubResume = NativeAudioBridge.onAppResume(handleResumeCheck);
    window.addEventListener('focus', handleResumeCheck);
    document.addEventListener('visibilitychange', handleResumeCheck);
    window.addEventListener('sanctuary_checkout_initiated', handleInitiated);

    return () => {
      unsubDeepLink();
      unsubResume();
      window.removeEventListener('focus', handleResumeCheck);
      document.removeEventListener('visibilitychange', handleResumeCheck);
      window.removeEventListener('sanctuary_checkout_initiated', handleInitiated);
    };
  }, [applyConfirmedPayment, navigate, verifyPendingCheckoutSession]);

  // (Removed duplicate idle prefetch loop — handled once by the throttled idle warmer above.)

  // Background poll while a PayTrust checkout is pending so webhook/API/admin confirmations activate Premium immediately
  useEffect(() => {
    const token = pendingCheckoutPrompt?.checkoutToken;
    if (!token || isPremium) return;
    let cancelled = false;
    let attempts = 0;
    const maxAttempts = 60; // 5 minutes at 5s intervals
    const timer = window.setInterval(async () => {
      if (cancelled || attempts >= maxAttempts) {
        window.clearInterval(timer);
        return;
      }
      attempts += 1;
      const statusRes = await checkServerCheckoutStatus(token, {
        uid: auth.currentUser?.uid || currentUserRef.current?.uid,
        email: auth.currentUser?.email || currentUserRef.current?.email,
      });
      if (cancelled || !statusRes) return;
      if (statusRes.status === 'paid' && statusRes.paid !== false && statusRes.activated !== false) {
        window.clearInterval(timer);
        applyConfirmedPayment({
          txRef: statusRes.transactionId || `PT-${token.slice(-10).toUpperCase()}`,
          amount: statusRes.amount ?? pendingCheckoutPrompt?.amount,
          planId: statusRes.planId ?? pendingCheckoutPrompt?.planId,
          tier: statusRes.tier ?? pendingCheckoutPrompt?.tier,
          expiresAt: statusRes.expiresAt,
          activatedAt: statusRes.activatedAt,
          expectedUid: statusRes.uid || pendingCheckoutPrompt?.uid,
        });
      } else if (statusRes.status === 'cancelled' || statusRes.status === 'failed') {
        window.clearInterval(timer);
        localStorage.removeItem(PENDING_CHECKOUT_KEY);
        removeUserScopedItem(PENDING_CHECKOUT_KEY, auth.currentUser?.uid || currentUserRef.current?.uid);
        setPendingCheckoutPrompt(null);
        setCheckoutFeedback(null);
        const denyReason =
          statusRes.rejectionReason ||
          statusRes.message ||
          'PayTrust did not confirm your payment. Your Premium package was not activated.';
        setPlayBillingNotice({
          tone: 'error',
          message: denyReason,
        });
        notificationService.notify(
          statusRes.status === 'cancelled' ? 'PayTrust Checkout Cancelled' : 'Payment Not Confirmed',
          denyReason,
          'system',
          '/premium'
        );
      }
    }, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [pendingCheckoutPrompt?.checkoutToken, pendingCheckoutPrompt?.amount, pendingCheckoutPrompt?.planId, pendingCheckoutPrompt?.tier, pendingCheckoutPrompt?.uid, isPremium, applyConfirmedPayment]);

  // Flush confirmed redirect payment to Firestore/local profile as soon as currentUser is ready
  useEffect(() => {
    if (!currentUser?.uid) return;
    try {
      const rawSync = getUserScopedItem('sanctuary_confirmed_payment_sync', currentUser.uid);
      if (!rawSync) return;
      const syncObj = JSON.parse(rawSync);
      const expMs = new Date(syncObj?.expiresAt).getTime();
      if (
        !syncObj ||
        (syncObj.uid && syncObj.uid !== currentUser.uid) ||
        !Number.isFinite(expMs) ||
        expMs <= Date.now()
      ) {
        removeUserScopedItem('sanctuary_confirmed_payment_sync', currentUser.uid);
        return;
      }

      const userRef = doc(db, 'users', currentUser.uid);
      const premiumPatch = {
        isPremium: true,
        subscriptionExpired: false,
        subscriptionTier: syncObj.tier,
        premiumActivatedAt: syncObj.activatedAt || serverTimestamp(),
        premiumExpiresAt: syncObj.expiresAt,
      };
      updateDoc(userRef, premiumPatch)
        .catch(() =>
          setDoc(
            userRef,
            {
              uid: currentUser.uid,
              displayName: currentUser.displayName || 'Sanctuary Member',
              ...premiumPatch,
            },
            { merge: true }
          )
        )
        .then(() => {
          removeUserScopedItem('sanctuary_confirmed_payment_sync', currentUser.uid);
        })
        .catch((err) => {
          console.warn('Confirmed payment Firestore sync retry pending:', err);
        });
    } catch {
      // ignore sync parse error
    }
  }, [currentUser?.uid]);
  const [hasanat, setHasanat] = useState(0);
  const [rank, setRank] = useState('Seeker');
  const [versesRead, setVersesRead] = useState(0);
  const [duaCount, setDuaCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [selectedSurah, setSelectedSurah] = useState<Surah | null>(null);
  const [isResourcesInQuran, setIsResourcesInQuran] = useState(false);
  const [bookmarks, setBookmarks] = useState<Ayah[]>([]);
  const [initialResId, setInitialResId] = useState<any>(null);
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('app-language') || 'en';
  });
  const [isListening, setIsListening] = useState(false);
  const [showHabibiVoiceModal, setShowHabibiVoiceModal] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Global Voice Command Executor
  const handleExecuteVoiceCommand = (command: ParsedVoiceCommand) => {
    if (command.type === 'NAVIGATE_QIBLA') {
      navigate('/qibla');
      notificationService.notify('🧭 Qibla Compass', 'Navigating to live Qibla direction.', 'system');
    } else if (command.type === 'NAVIGATE_TASBIH' || command.type === 'VOICE_TASBIH') {
      navigate('/resources', { state: { resId: 'tasbih', autoVoice: command.type === 'VOICE_TASBIH' } });
      setInitialResId('tasbih');
      notificationService.notify('📿 Electronic Tasbih', 'Opening Tasbih counter. Ready for dhikr.', 'system');
    } else if (command.type === 'NAVIGATE_SUPPLICATIONS') {
      navigate('/resources', { state: { resId: 'adhkar' } });
      setInitialResId('adhkar');
      notificationService.notify('🤲 Sacred Supplications', 'Opening daily duas and sacred adhkar.', 'system');
    } else if (command.type === 'EXIT_RAMADAN') {
      setUserScopedItem('force-ramadan-mode', 'false', currentUser);
      setUserScopedItem('sanctuary_user_exited_ramadan', 'true', currentUser);
      window.dispatchEvent(new CustomEvent('ramadan_mode_updated'));
      notificationService.notify('🌙 Exited Ramadan Mode', 'Standard dashboard has been restored.', 'system');
    } else if (command.type === 'NAVIGATE_QURAN') {
      navigate('/resources', { state: { resId: 'quran' } });
      setInitialResId('quran');
    } else if (command.type === 'NAVIGATE_PRAYER_TIMES') {
      navigate('/resources', { state: { resId: 'prayer_times' } });
      setInitialResId('prayer_times');
    } else if (command.type === 'NAVIGATE_COMPANION') {
      navigate('/companion');
    } else if (command.type === 'NAVIGATE_MARKET') {
      navigate('/market');
    } else if (command.type === 'NAVIGATE_NAMES_OF_ALLAH') {
      navigate('/resources', { state: { resId: 'names' } });
      setInitialResId('names');
    } else if (command.type === 'SEARCH') {
      setSearchQuery(command.query || '');
      setShowUniversalSearch(true);
    }
  };

  // Keyboard shortcut listener for Habibi Voice Assistant (Alt+V or Ctrl+Shift+V)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.altKey && (e.key === 'v' || e.key === 'V')) || (e.ctrlKey && e.shiftKey && (e.key === 'v' || e.key === 'V'))) {
        e.preventDefault();
        setShowHabibiVoiceModal(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const toggleListening = () => {
    setShowHabibiVoiceModal(true);
  };

  // Prayer Scheduler State
  const [prayerTimes, setPrayerTimes] = useState<Record<string, string>>({});
  const prayerTimesRef = useRef<Record<string, string>>({});
  prayerTimesRef.current = prayerTimes;

  // Sync Ramadan background alarm schedules when prayer times or Ramadan state update
  useEffect(() => {
    if (Object.keys(prayerTimes).length > 0) {
      void notificationService.scheduleRamadanNotifications(prayerTimes, ramadanStatus.isRamadanActive);
    }
  }, [prayerTimes, ramadanStatus.isRamadanActive]);

  // 20-minute post-prayer "Have you prayed?" standard notification (just like other prayer notifications)
  useEffect(() => {
    const checkDue = () => {
      if (Object.keys(prayerTimesRef.current).length === 0) return;
      const due = getDuePrayerCheckIn(prayerTimesRef.current);
      if (!due) return;
      const todayKey = new Date().toISOString().slice(0, 10);
      notificationService.notify(
        `Have you prayed ${due.prayerName}?`,
        `It has been ${due.minutesSince} minutes since ${due.prayerName}${due.prayerTimeStr ? ` (${due.prayerTimeStr})` : ''}. Take a calm moment to pray if you haven't yet.`,
        'prayer',
        '/#/prayers',
        {
          dedupeKey: `prayer-check20-${todayKey}-${due.prayerName.toLowerCase()}`,
          prayerName: due.prayerName,
          prayerTime: due.prayerTimeStr,
        }
      );
    };

    const initialTimer = setTimeout(checkDue, 5000);
    const interval = setInterval(checkDue, 60_000);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [prayerTimes]);

  const lastPlayedRef = useRef<string | null>(null);
  const audioUnlockedRef = useRef<boolean>(false);

  // Audio Unlocking helper for browser autoplay restrictions
  useEffect(() => {
    const unlockAudio = () => {
      if (audioUnlockedRef.current) return;
      try {
        const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContextClass) {
          const ctx = new AudioContextClass();
          if (ctx.state === 'suspended') {
            ctx.resume();
          }
        }
        // Play silent 0.1s audio to completely satisfy browser autoplay policy
        const silentAudio = new Audio('data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAAAAAAD');
        silentAudio.play().then(() => {
          audioUnlockedRef.current = true;
          console.log("Audio Context unlocked for Adhan notifications.");
          window.removeEventListener('click', unlockAudio);
          window.removeEventListener('touchstart', unlockAudio);
        }).catch(e => {
          console.warn("Silent play failed, waiting for direct gesture...", e);
        });
      } catch (err) {
        console.warn("Audio unlock failed", err);
      }
    };

    window.addEventListener('click', unlockAudio, { passive: true });
    window.addEventListener('touchstart', unlockAudio, { passive: true });

    return () => {
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('touchstart', unlockAudio);
    };
  }, []);

  useEffect(() => {
    const scheduleAll = (timings: Record<string, string>) => {
      setPrayerTimes(timings);
      try {
        localStorage.setItem('sanctuary_last_prayer_times', JSON.stringify(timings));
      } catch {}
      const currentRamadan = getRamadanStatus();
      if (currentUser?.uid) {
        void notificationService.resyncAllSchedules(timings, currentRamadan.isRamadanActive);
        void notificationService.triggerRamadanWelcomeIfDue(currentRamadan);
      }
    };

    const fetchTimings = async () => {
      const approxLngFromTz = Math.max(-180, Math.min(180, (-new Date().getTimezoneOffset() / 60) * 15));
      const initialLat = Number(localStorage.getItem('prayer-lat')) || 21.4225;
      const initialLng = Number(localStorage.getItem('prayer-lng')) || approxLngFromTz;
      const initialMethod = localStorage.getItem('prayer-method') || 'MuslimWorldLeague';

      // OFFLINE-FIRST: Immediately calculate and arm prayer + worship alarms locally
      // so users with no/poor internet ALWAYS receive prayer alerts without waiting on API calls.
      try {
        let savedOffsets: Record<string, number> = {};
        try {
          const rawOffsets = localStorage.getItem('prayer-offsets');
          if (rawOffsets) savedOffsets = JSON.parse(rawOffsets) || {};
        } catch {}
        const localData = computeLocalPrayerTimes(initialLat, initialLng, initialMethod, savedOffsets);
        const fmt = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        scheduleAll({
          Fajr: fmt(localData.fajr),
          Sunrise: fmt(localData.sunrise),
          Dhuhr: fmt(localData.dhuhr),
          Asr: fmt(localData.asr),
          Maghrib: fmt(localData.maghrib),
          Isha: fmt(localData.isha)
        });
      } catch {}

      // Skip network calls when clearly offline
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return;
      }

      if (!localStorage.getItem('prayer-lat') || !localStorage.getItem('prayer-lng')) {
        try {
          const detected = await resolveCurrentLocation({
            timeoutMs: 3000,
            enableHighAccuracy: false,
            allowCachedFallback: true,
            allowIpFallback: true,
            allowMakkahFallback: false,
            promptPermissionIfNeeded: false,
          });
          if (detected && Number.isFinite(detected.lat) && Number.isFinite(detected.lng)) {
            localStorage.setItem('prayer-lat', String(detected.lat));
            localStorage.setItem('prayer-lng', String(detected.lng));
            if (detected.city) localStorage.setItem('prayer-city', detected.city);
            if (detected.country) localStorage.setItem('prayer-country', detected.country);
          }
        } catch {}
      }

      try {
        const mode = localStorage.getItem('prayer-location-mode') || 'auto';
        let endpoint = '';
        const savedLat = localStorage.getItem('prayer-lat');
        const savedLng = localStorage.getItem('prayer-lng');
        const lat = savedLat ? Number(savedLat) : initialLat;
        const lng = savedLng ? Number(savedLng) : initialLng;

        const methodMap: Record<string, number> = {
          MuslimWorldLeague: 3,
          NorthAmerica: 2,
          Egyptian: 5,
          UmmAlQura: 4,
          Karachi: 1,
          Tehran: 7,
          Kuwait: 9,
          Qatar: 10,
          Singapore: 11,
          Turkey: 13,
          Dubai: 16,
          MoonsightingCommittee: 15,
          Jafari: 0,
        };
        const savedMethod = localStorage.getItem('prayer-method') || 'MuslimWorldLeague';
        const aladhanMethod = methodMap[savedMethod] ?? 3;

        if (mode === 'auto') {
          endpoint = `/api/proxy/aladhan/timings?latitude=${lat}&longitude=${lng}&method=${aladhanMethod}`;
        } else {
          const city = localStorage.getItem('prayer-city') || 'Makkah';
          const country = localStorage.getItem('prayer-country') || 'Saudi Arabia';
          endpoint = `/api/proxy/aladhan/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&method=${aladhanMethod}`;
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);
        try {
          const res = await apiFetch(endpoint, { signal: controller.signal });
          const data = await res.json();
          if (data?.data?.timings) {
            scheduleAll(data.data.timings);
          }
        } finally {
          clearTimeout(timeoutId);
        }
      } catch (e) {
        console.warn("Online prayer sync skipped (offline schedule already active):", e);
      }
    };

    const bootSyncTimer = window.setTimeout(() => {
      if (!currentUser?.uid) return;
      void notificationService.resyncNativeSchedules(false);
      fetchTimings();
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        void notificationService.ensurePushSubscription(currentUser.uid);
        void notificationService.syncPrayerProfileToServer(currentUser.uid);
      }
    }, 1200);

    const handleUpdate = (ev: Event) => {
      const detailTimings = (ev as CustomEvent)?.detail?.timings;
      if (detailTimings && typeof detailTimings === 'object' && detailTimings.Fajr) {
        scheduleAll(detailTimings);
      } else {
        fetchTimings();
      }
    };
    const handleVisibilityRefresh = () => {
      if (document.visibilityState === 'visible' && currentUser?.uid) {
        void notificationService.syncAndroidBackgroundPush(currentUser, false);
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          void notificationService.ensurePushSubscription(currentUser.uid);
          void notificationService.syncPrayerProfileToServer(currentUser.uid);
        }
      }
    };
    window.addEventListener('prayer_times_updated', handleUpdate);
    document.addEventListener('visibilitychange', handleVisibilityRefresh);

    const interval = setInterval(fetchTimings, 60 * 60 * 1000); // Refetch hourly
    return () => {
      window.clearTimeout(bootSyncTimer);
      clearInterval(interval);
      window.removeEventListener('prayer_times_updated', handleUpdate);
      document.removeEventListener('visibilitychange', handleVisibilityRefresh);
    };
  }, [currentUser?.uid]);

  useEffect(() => {
    const lastNextNotifiedRef = { key: '' };

    const checkPrayerTimes = () => {
      if (!currentUserRef.current?.uid && !auth.currentUser?.uid) return;
      const now = new Date();
      const currentTotalMinutes = now.getHours() * 60 + now.getMinutes();
      const prayersToCheck = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
      const savedReminders = localStorage.getItem('prayer-reminders');
      const settings = savedReminders ? JSON.parse(savedReminders) : { 
        Global: true, Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true 
      };

      if (settings.Global === false) return;

      for (const prayer of prayersToCheck) {
        if (settings[prayer] === false) continue;
        const rawTime = prayerTimesRef.current[prayer];
        const match = rawTime ? String(rawTime).match(/(\d{1,2}):(\d{2})/) : null;
        if (!match) continue;
        const pH = Number(match[1]);
        const pM = Number(match[2]);
        const prayerMinutes = pH * 60 + pM;
        const cleanTime = `${String(pH).padStart(2, '0')}:${String(pM).padStart(2, '0')}`;

        // Only trigger live in-app Adhan when prayer time just entered (no stale catch-up burst on app open)
        const athanDayKey = `${prayer}-${now.toDateString()}`;
        const activeAlertUid = currentUserRef.current?.uid || auth.currentUser?.uid;
        if (
          currentTotalMinutes >= prayerMinutes &&
          currentTotalMinutes <= prayerMinutes + 1 &&
          lastPlayedRef.current !== `${prayer}-${cleanTime}` &&
          !getUserScopedItem(`sanctuary_athan_fired_${athanDayKey}`, activeAlertUid)
        ) {
          lastPlayedRef.current = `${prayer}-${cleanTime}`;
          setUserScopedItem(`sanctuary_athan_fired_${athanDayKey}`, '1', activeAlertUid);
          triggerAdhan(prayer, cleanTime);
          break;
        }

        // Only trigger 15-minute upcoming alert right at 14–15 minutes before prayer (no late burst on reopen)
        const minsUntil = prayerMinutes - currentTotalMinutes;
        if (minsUntil === 15 || minsUntil === 14) {
          const nextKey = `${prayer}-${now.toDateString()}`;
          if (
            lastNextNotifiedRef.key !== nextKey &&
            !getUserScopedItem(`sanctuary_next_15_${nextKey}`, activeAlertUid)
          ) {
            lastNextNotifiedRef.key = nextKey;
            setUserScopedItem(`sanctuary_next_15_${nextKey}`, '1', activeAlertUid);
            notificationService.notify(
              `⏳ Next Prayer: ${prayer} in ${minsUntil} min (${cleanTime})`,
              `Prepare Wudu & serenity. ${prayer} enters at ${cleanTime}.`,
              'prayers',
              '/#/prayers'
            );
          }
        }
      }
    };

    const triggerAdhan = (prayer: string, cleanTime?: string) => {
      const preferredId = localStorage.getItem('preferred-adhan-id') || 'makkah';
      const resolvedTime = cleanTime || prayerTimesRef.current[prayer] || '';

      notificationService.notify(
        `🕌 Time for ${prayer} (${resolvedTime})`,
        `The call to prayer for ${prayer} has begun. Come to prayer, come to success.`,
        'prayer',
        `/?athan=${encodeURIComponent(prayer)}&time=${encodeURIComponent(resolvedTime)}&autoplay=true#/adhan`,
        { prayerName: prayer, prayerTime: resolvedTime },
        { immediate: true }
      );

      // Open rich interactive Adhan modal (plays full Adhan audio unless user explicitly disabled Adhan audio)
      const savedReminders = localStorage.getItem('prayer-reminders');
      const settings = savedReminders ? JSON.parse(savedReminders) : { Adhan: true };
      if (settings.Adhan !== false) {
        setActiveAdhanAlert({
          prayerName: prayer,
          prayerTime: resolvedTime,
          preferredAdhanId: preferredId
        });
      }
    };

    const handleTestAdhan = (e: any) => {
      const detail = e.detail || {};
      setActiveAdhanAlert({
        prayerName: detail.prayerName || 'Dhuhr',
        prayerTime: detail.prayerTime || '13:05',
        preferredAdhanId: detail.adhanId || localStorage.getItem('preferred-adhan-id') || 'makkah'
      });
    };

    window.addEventListener('trigger_test_adhan', handleTestAdhan);

    // Deep link and service worker message listener for closed-app notification clicks
    const checkUrlDeepLinks = () => {
      try {
        const searchParams = new URLSearchParams(window.location.search);
        const athanParam = searchParams.get('athan');
        const timeParam = searchParams.get('time');
        const claimedPrayer = searchParams.get('claimed_prayer');
        const hash = window.location.hash;

        if (athanParam || hash === '#adhan') {
          const prayer = athanParam || 'Adhan';
          const preferredId = localStorage.getItem('preferred-adhan-id') || 'makkah';
          setActiveAdhanAlert({
            prayerName: prayer,
            prayerTime: timeParam || prayerTimesRef.current[prayer] || '',
            preferredAdhanId: preferredId
          });
          window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
        }

        if (claimedPrayer) {
          addHasanatRef.current(5);
          notificationService.notify('Prayer Claimed', `Masha'Allah! You earned +50 Hasanat for completing ${claimedPrayer} prayer on time.`, 'system');
          window.history.replaceState({}, document.title, window.location.pathname + window.location.hash);
        }
      } catch (e) {
        console.warn("Deep link parse error:", e);
      }
    };

    checkUrlDeepLinks();

    // Listen for Service Worker postMessage when app is active/woken
    const handleSwMessage = (event: MessageEvent) => {
      if (event.data?.type === 'ATHAN_STOP') {
        setActiveAdhanAlert(null);
        return;
      }

      if (event.data?.type === 'ADHAN_DISABLE') {
        setActiveAdhanAlert(null);
        void notificationService.setCategoryReminderEnabled('prayers', false);
        return;
      }

      if (event.data?.type === 'ATHAN_AUTO_PLAY') {
        const { prayerName, prayerTime, adhanId } = event.data;
        try {
          const savedReminders = localStorage.getItem('prayer-reminders');
          const settings = savedReminders ? JSON.parse(savedReminders) : { Global: true, Adhan: true };
          if (settings.Global === false || settings.Adhan === false) return;
          const athanDayKey = `${prayerName || 'Prayer'}-${new Date().toDateString()}`;
          const activeAlertUid = currentUserRef.current?.uid || auth.currentUser?.uid;
          if (getUserScopedItem(`sanctuary_athan_fired_${athanDayKey}`, activeAlertUid)) return;
          setUserScopedItem(`sanctuary_athan_fired_${athanDayKey}`, '1', activeAlertUid);
        } catch {
          return;
        }
        const preferredId = adhanId || localStorage.getItem('preferred-adhan-id') || 'makkah';
        setActiveAdhanAlert({
          prayerName: prayerName || 'Prayer',
          prayerTime: prayerTime || prayerTimesRef.current[prayerName] || '',
          preferredAdhanId: preferredId,
          previewOnly: document.visibilityState === 'hidden'
        });
        return;
      }

      if (event.data?.type === 'ATHAN_NOTIFICATION_CLICKED') {
        const { prayerName, action, targetPath, data } = event.data;
        const preferredId = localStorage.getItem('preferred-adhan-id') || 'makkah';
        
        if (action === 'open_qibla') {
          navigate('/qibla');
        } else if (action === 'mark_prayed') {
          addHasanatRef.current(5);
          notificationService.notify('Prayer Claimed', `Masha'Allah! You earned +50 Hasanat for completing ${prayerName} prayer.`, 'system', '/prayers');
        } else if (action === 'listen_athan' || (targetPath && String(targetPath).includes('athan=')) || (targetPath && String(targetPath).includes('#adhan'))) {
          setActiveAdhanAlert({
            prayerName: prayerName || 'Prayer',
            prayerTime: prayerTimesRef.current[prayerName] || '',
            preferredAdhanId: preferredId
          });
          navigate('/prayers');
        } else {
          navigateToNotificationTarget(navigate, {
            ...(data || {}),
            actionUrl: targetPath || data?.actionUrl,
            prayerName,
          });
        }
      }
    };

    const handleNotificationClickEvent = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (!detail) return;
      navigateToNotificationTarget(navigate, detail);
    };

    const handleClaimPrayerEvent = (e: Event) => {
      const prayerName = (e as CustomEvent)?.detail?.prayerName || 'Prayer';
      addHasanatRef.current(5);
      notificationService.notify('Prayer Claimed', `Masha'Allah! You earned +50 Hasanat for completing ${prayerName} prayer on time.`, 'system', '/prayers');
    };

    window.addEventListener('sanctuary_notification_click', handleNotificationClickEvent);
    window.addEventListener('sanctuary_claim_prayer', handleClaimPrayerEvent);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    const handleWakeCatchup = () => {
      if (document.visibilityState === 'visible') {
        checkPrayerTimes();
        void notificationService.checkMissedOrDueNotifications();
      }
    };

    document.addEventListener('visibilitychange', handleWakeCatchup);
    window.addEventListener('focus', handleWakeCatchup);
    window.addEventListener('online', handleWakeCatchup);

    checkPrayerTimes();
    const interval = setInterval(checkPrayerTimes, 30000); // Check every 30s
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleWakeCatchup);
      window.removeEventListener('focus', handleWakeCatchup);
      window.removeEventListener('online', handleWakeCatchup);
      window.removeEventListener('trigger_test_adhan', handleTestAdhan);
      window.removeEventListener('sanctuary_notification_click', handleNotificationClickEvent);
      window.removeEventListener('sanctuary_claim_prayer', handleClaimPrayerEvent);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
  }, [navigate]);

  useEffect(() => {
    localStorage.setItem('app-language', language);
  }, [language]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    setIsSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    // Splash Screen safety fallback (matches dynamic admin-configured duration)
    const fallbackMs = Math.max(1800, (SplashConfigService.getConfig().durationMs || 1400) + 500);
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, fallbackMs);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('native-app', NativeAudioBridge.isCapacitorEnvironment());
    }
  }, []);

  useEffect(() => {
    // 5 mins visible, 30 mins hidden cycle
    let timeoutId: any;
    
    const startCycle = (visible: boolean) => {
      setShowTrial(visible);
      const duration = visible ? 5 * 60 * 1000 : 30 * 60 * 1000;
      timeoutId = setTimeout(() => {
        startCycle(!visible);
      }, duration);
    };

    startCycle(true); 

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, []);

  useEffect(() => {
    const uid = currentUser?.uid;
    if (!uid || uid.startsWith('local_') || uid.startsWith('rest_')) return;

    let unsubFirestore: (() => void) | null = null;
    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      if (unsubFirestore) {
        unsubFirestore();
        unsubFirestore = null;
      }
      if (!fbUser) return;
      void notificationService.syncAndroidBackgroundPush(fbUser);

      // Leaderboard listener to find the single #1 highest-Hasanat user (Habibi King)
      const q = query(
        collection(db, 'users'),
        where('hasanat', '>', 0),
        orderBy('hasanat', 'desc'),
        limit(10)
      );

      unsubFirestore = onSnapshot(q, (snapshot) => {
        const eligibleDocs = snapshot.docs.filter((d) => {
          const data = d.data();
          return Number(data.hasanat || 0) > 0 && !data.isBanned && data.status !== 'banned';
        });

        if (eligibleDocs.length === 0) {
          setTopUserId(null);
          return;
        }

        // Guarantee strict numeric descending sort so ONLY the single highest Hasanat user is Habibi King
        eligibleDocs.sort((a, b) => Number(b.data().hasanat || 0) - Number(a.data().hasanat || 0));
        const topUser = eligibleDocs[0];
        const topUserData = topUser.data();
        const topHasanat = Number(topUserData.hasanat || 0);

        if (topHasanat <= 0) {
          setTopUserId(null);
          return;
        }

        setTopUserId((prev) => (prev === topUser.id ? prev : topUser.id));

        // Habibi King Reward: ONLY the #1 highest-Hasanat user (> 0) gets 1 full month (30 days) of free Premium
        if (topUser.id === fbUser.uid) {
          const userRef = doc(db, 'users', fbUser.uid);
          const kingDurationMs = 30 * 24 * 60 * 60 * 1000;
          const lowerKingTier = String(topUserData.subscriptionTier || '').toLowerCase();
          const kingAwardStorageKey = `sanctuary_habibi_king_awarded_${fbUser.uid}`;
          const alreadyConsumedKingPass =
            lowerKingTier === 'habibi_king_expired' ||
            Boolean(localStorage.getItem(kingAwardStorageKey) && !topUserData.isPremium);

          if (!topUserData.isPremium && !alreadyConsumedKingPass) {
            const nowDate = new Date();
            const expiryDate = new Date(nowDate.getTime() + kingDurationMs);
            const expiryIso = expiryDate.toISOString();
            try {
              localStorage.setItem(kingAwardStorageKey, expiryIso);
            } catch {}
            updateDoc(userRef, {
              isPremium: true,
              subscriptionTier: 'habibi_king_monthly',
              subscriptionExpired: false,
              premiumActivatedAt: serverTimestamp(),
              premiumExpiresAt: expiryIso,
            }).then(() => {
              trialService.applyPremium('habibi_king_monthly', 30, undefined, fbUser.uid);
              setIsPremium(true);
              setSubscriptionTier('habibi_king_monthly');
              setPremiumActivatedAt(nowDate);
              setPremiumExpiresAt(expiryDate);
              notificationService.notify(
                'Habibi King Crowned',
                'You have the highest Hasanat and are now #1 Habibi King! Enjoy 1 full month (30 days) of free Premium Sanctuary access.',
                'system',
                '/leaderboard'
              );
            }).catch(e => {
              try {
                localStorage.removeItem(kingAwardStorageKey);
              } catch {}
              console.error("Failed to award Habibi King status", e);
            });
          } else if (
            topUserData.isPremium === true &&
            !topUserData.unlimitedVip &&
            !topUserData.premiumExpiresAt &&
            !Number(topUserData.paidAmount || 0) &&
            (!lowerKingTier || lowerKingTier === 'free' || lowerKingTier === 'habibi_king_monthly')
          ) {
            // Backfill strict 30-day expiration for legacy Habibi King awards without an expiry timestamp
            const baseMs = topUserData.premiumActivatedAt?.toDate
              ? topUserData.premiumActivatedAt.toDate().getTime()
              : Date.now();
            const cappedExpiry = new Date(baseMs + kingDurationMs);
            const isAlreadyDone = Date.now() >= cappedExpiry.getTime();
            updateDoc(userRef, isAlreadyDone
              ? {
                  isPremium: false,
                  subscriptionTier: 'habibi_king_expired',
                  subscriptionExpired: true,
                  premiumExpiresAt: cappedExpiry.toISOString(),
                }
              : {
                  subscriptionTier: 'habibi_king_monthly',
                  premiumExpiresAt: cappedExpiry.toISOString(),
                }
            ).catch(() => {});
          }
        }
      }, (e) => {
        console.warn('Top leaderboard listener warning:', e);
      });
    });

    return () => {
      unsubAuth();
      if (unsubFirestore) unsubFirestore();
    };
  }, [currentUser?.uid]);

  const lastSeenDirectAlertRef = useRef<string | null>(null);

  // Real-time Current User Profile Sync (Updates immediately when Admin modifies user)
  useEffect(() => {
    const uid = currentUser?.uid;
    if (!uid) return;

    let unsubFirestore: (() => void) | null = null;
    let unsubAuth: (() => void) | null = null;

    if (!uid.startsWith('local_') && !uid.startsWith('rest_')) {
      unsubAuth = onAuthStateChanged(auth, (fbUser) => {
        if (unsubFirestore) {
          unsubFirestore();
          unsubFirestore = null;
        }
        if (!fbUser) return;

        const userRef = doc(db, 'users', fbUser.uid);
        unsubFirestore = onSnapshot(userRef, (snap) => {
      if (currentUserRef.current?.uid && fbUser.uid !== currentUserRef.current.uid) return;
      if (snap.exists()) {
        const data = snap.data();
        const activeCur = currentUserRef.current;
        if (data.hasanat !== undefined) {
          const nextH = Number(data.hasanat) || 0;
          setHasanat((prev) => (prev === nextH ? prev : nextH));
        }
        if (data.coins !== undefined && Number.isFinite(Number(data.coins))) {
          const nextCoins = Math.max(0, Number(data.coins));
          setUserScopedItem('sanctuary_coins', String(nextCoins), fbUser.uid);
          window.dispatchEvent(new CustomEvent('sanctuary_coins_updated', { detail: { coins: nextCoins, uid: fbUser.uid } }));
        }
        if (data.streak !== undefined) {
          const nextS = Number(data.streak) || 0;
          setStreak((prev) => (prev === nextS ? prev : nextS));
        }
        if (data.versesRead !== undefined) {
          const nextV = Number(data.versesRead) || 0;
          setVersesRead((prev) => (prev === nextV ? prev : nextV));
        }
        if (data.duaCount !== undefined) {
          const nextD = Number(data.duaCount) || 0;
          setDuaCount((prev) => (prev === nextD ? prev : nextD));
        }
        if (data.isPremium !== undefined || data.premiumExpiresAt || data.premiumActivatedAt) {
          let pendingSync: any = null;
          try {
            const rawSync = getUserScopedItem('sanctuary_confirmed_payment_sync', fbUser.uid);
            if (rawSync) {
              const parsed = JSON.parse(rawSync);
              if (
                parsed?.expiresAt &&
                new Date(parsed.expiresAt).getTime() > Date.now() &&
                (!parsed.uid || parsed.uid === fbUser.uid)
              ) {
                pendingSync = parsed;
              }
            }
          } catch {}

          if (pendingSync) {
            setIsPremium(true);
            setSubscriptionTier(pendingSync.tier);
            setPremiumExpiresAt(new Date(pendingSync.expiresAt));
            setPremiumActivatedAt(pendingSync.activatedAt ? new Date(pendingSync.activatedAt) : new Date());
          } else {
            const snapStatus = trialService.getStatus({ ...activeCur, ...data, uid });
            if (data.isPremium && !snapStatus.isPremium) {
              const expiredTier = String(data.subscriptionTier || '').toLowerCase().includes('habibi_king')
                ? 'habibi_king_expired'
                : 'free';
              trialService.clearExpiredLocalPremium(uid);
              updateDoc(userRef, { isPremium: false, subscriptionTier: expiredTier, subscriptionExpired: true }).catch((err) => {
                console.warn('Firestore snapshot auto-expire warning:', err);
              });
              setIsPremium(false);
              setSubscriptionTier('free');
              setPremiumExpiresAt(null);
              setPremiumActivatedAt(null);
            } else {
              setIsPremium(snapStatus.isPremium);
              setSubscriptionTier(snapStatus.isPremium ? (data.subscriptionTier || snapStatus.tier || 'standard_monthly') : 'free');
              if (snapStatus.isPremium && data.premiumExpiresAt) setPremiumExpiresAt(new Date(data.premiumExpiresAt));
              else if (!snapStatus.isPremium) setPremiumExpiresAt(null);
              if (snapStatus.isPremium && data.premiumActivatedAt) {
                setPremiumActivatedAt(data.premiumActivatedAt.toDate ? data.premiumActivatedAt.toDate() : new Date(data.premiumActivatedAt));
              } else if (!snapStatus.isPremium) {
                setPremiumActivatedAt(null);
              }
            }
          }
        }
        if (data.rank) setRank((prev) => (prev === data.rank ? prev : data.rank));

        if (
          (typeof data.displayName === 'string' && data.displayName && data.displayName !== activeCur?.displayName) ||
          (typeof data.photoURL === 'string' && data.photoURL !== (activeCur?.photoURL || '')) ||
          (typeof data.bio === 'string' && data.bio !== (activeCur?.bio || '')) ||
          (data.kidsTrialStartedAt && data.kidsTrialStartedAt !== activeCur?.kidsTrialStartedAt) ||
          (data.trialStartedAt && data.trialStartedAt !== activeCur?.trialStartedAt) ||
          (data.promoCodeUsed && data.promoCodeUsed !== activeCur?.promoCodeUsed) ||
          (data.premiumExpiresAt && data.premiumExpiresAt !== activeCur?.premiumExpiresAt) ||
          (data.isPremium !== undefined && data.isPremium !== activeCur?.isPremium)
        ) {
          setCurrentUser((prev: any) => prev ? {
            ...prev,
            displayName: data.displayName || prev.displayName,
            photoURL: data.photoURL || prev.photoURL,
            bio: typeof data.bio === 'string' ? data.bio : prev.bio,
            ...(data.isPremium !== undefined ? { isPremium: data.isPremium } : {}),
            ...(data.subscriptionTier !== undefined ? { subscriptionTier: data.subscriptionTier } : {}),
            ...(data.subscriptionExpired !== undefined ? { subscriptionExpired: data.subscriptionExpired } : {}),
            ...(data.premiumExpiresAt !== undefined ? { premiumExpiresAt: data.premiumExpiresAt } : {}),
            ...(data.premiumActivatedAt !== undefined ? { premiumActivatedAt: data.premiumActivatedAt } : {}),
            ...(data.promoCodeUsed !== undefined ? { promoCodeUsed: data.promoCodeUsed } : {}),
            ...(Array.isArray(data.promoCodesRedeemed) ? { promoCodesRedeemed: data.promoCodesRedeemed } : {}),
            ...(Array.isArray(data.redeemedPasses) ? { redeemedPasses: data.redeemedPasses } : {}),
            ...(data.trialStartedAt !== undefined ? { trialStartedAt: data.trialStartedAt } : {}),
            ...(data.kidsTrialStartedAt !== undefined ? { kidsTrialStartedAt: data.kidsTrialStartedAt } : {}),
            ...(data.kidsTrialEndsAt !== undefined ? { kidsTrialEndsAt: data.kidsTrialEndsAt } : {}),
            ...(data.createdAt !== undefined ? { createdAt: data.createdAt } : {}),
          } : prev);
        }

        if (data.directAlert && data.directAlert !== lastSeenDirectAlertRef.current) {
          lastSeenDirectAlertRef.current = data.directAlert;
          notificationService.notify(
            'Message from Sanctuary Admin',
            data.directAlert,
            'system',
            '/home'
          );
        }

        const callerIsAdmin = AdminConfigService.isAdminUser(fbUser);
        if (!callerIsAdmin) {
          const rawUntil = data.suspendedUntil
            ? (data.suspendedUntil.toDate ? data.suspendedUntil.toDate().toISOString() : String(data.suspendedUntil))
            : null;
          const untilMs = rawUntil ? Date.parse(rawUntil) : NaN;
          const isTempExpired =
            data.status === 'suspended' &&
            Number.isFinite(untilMs) &&
            Date.now() >= untilMs;

          if (!isTempExpired && (data.isBanned === true || data.status === 'banned' || data.status === 'suspended')) {
            setAccountRestriction({
              status: data.status === 'suspended' ? 'suspended' : 'banned',
              reason: data.banReason || 'Policy or community guideline violation.',
              suspendedUntil: rawUntil,
            });
          } else {
            setAccountRestriction(null);
          }
        } else {
          setAccountRestriction(null);
        }
      }
    }, (e) => {
      console.warn("User live sync stream warning:", e);
    });
      });
    }

    // Local window event listener for instantaneous UI reactivity
    const handleLocalUserUpdate = (e: any) => {
      const {
        uid: targetUid,
        hasanat: newH,
        streak: newS,
        versesRead: newV,
        duaCount: newD,
        isPremium: newP,
        rank: newR,
        subscriptionTier: newTier,
        subscriptionExpired: newSubExp,
        premiumExpiresAt: newExp,
        premiumActivatedAt: newAct,
        promoCodeUsed: newPromoCode,
        kidsTrialStartedAt: newKidsStart,
        kidsTrialEndsAt: newKidsEnd,
        trialStartedAt: newTrialStart,
        displayName: newName,
        photoURL: newPhoto,
        bio: newBio
      } = e.detail || {};
      if (targetUid === uid || !targetUid) {
        if (newH !== undefined) setHasanat(newH);
        if (newS !== undefined) setStreak(newS);
        if (newV !== undefined) setVersesRead(newV);
        if (newD !== undefined) setDuaCount(newD);
        if (
          newName !== undefined ||
          newPhoto !== undefined ||
          newBio !== undefined ||
          newP !== undefined ||
          newTier !== undefined ||
          newExp !== undefined ||
          newAct !== undefined ||
          newSubExp !== undefined ||
          newPromoCode !== undefined ||
          newKidsStart !== undefined ||
          newKidsEnd !== undefined ||
          newTrialStart !== undefined
        ) {
          setCurrentUser((prev: any) => prev ? {
            ...prev,
            ...(newName !== undefined ? { displayName: newName } : {}),
            ...(newPhoto !== undefined ? { photoURL: newPhoto } : {}),
            ...(newBio !== undefined ? { bio: newBio } : {}),
            ...(newP !== undefined ? { isPremium: newP } : {}),
            ...(newTier !== undefined ? { subscriptionTier: newTier } : {}),
            ...(newSubExp !== undefined ? { subscriptionExpired: newSubExp } : {}),
            ...(newExp !== undefined ? { premiumExpiresAt: newExp } : {}),
            ...(newAct !== undefined ? { premiumActivatedAt: newAct } : {}),
            ...(newPromoCode !== undefined ? { promoCodeUsed: newPromoCode } : {}),
            ...(newKidsStart !== undefined ? { kidsTrialStartedAt: newKidsStart } : {}),
            ...(newKidsEnd !== undefined ? { kidsTrialEndsAt: newKidsEnd } : {}),
            ...(newTrialStart !== undefined ? { trialStartedAt: newTrialStart } : {}),
          } : prev);
        }
        if (newP !== undefined) {
          const validPremium = newP
            ? trialService.getStatus({
                ...currentUserRef.current,
                isPremium: newP,
                subscriptionTier: newTier,
                premiumExpiresAt: newExp,
                premiumActivatedAt: newAct
              }).isPremium
            : false;
          setIsPremium(validPremium);
          if (validPremium) setShowTrial(true);
        }
        if (newR !== undefined) setRank(newR);
        if (newTier) setSubscriptionTier(newTier);
        if (newExp) setPremiumExpiresAt(new Date(newExp));
        if (newAct) setPremiumActivatedAt(new Date(newAct));
      }
    };

    const handleDirectAlertEvent = (e: any) => {
      const { uid: targetUid, message } = e.detail || {};
      if (targetUid === uid && message) {
        notificationService.notify(
          'Message from Sanctuary Admin',
          message,
          'system',
          '/home'
        );
      }
    };

    window.addEventListener('sanctuary_user_updated', handleLocalUserUpdate);
    window.addEventListener('sanctuary_direct_alert', handleDirectAlertEvent);

    return () => {
      if (unsubAuth) unsubAuth();
      if (unsubFirestore) unsubFirestore();
      window.removeEventListener('sanctuary_user_updated', handleLocalUserUpdate);
      window.removeEventListener('sanctuary_direct_alert', handleDirectAlertEvent);
    };
  }, [currentUser?.uid]);

  // Note: Announcement notifications are handled solely by notificationService.initAnnouncementWatcher()
  // so every broadcast includes its exact deep-link target without duplicate alerts.

  // Daily login reward: Triggered strictly once per calendar day on entering the app
  useEffect(() => {
    const uid = currentUser?.uid;
    if (!uid) return;
    const todayStr = new Date().toDateString();
    const lastDailyLoginKey = `last_daily_login_bonus_${uid}`;
    const lastBonusDate = localStorage.getItem(lastDailyLoginKey);

    if (lastBonusDate !== todayStr) {
      localStorage.setItem(lastDailyLoginKey, todayStr);
      addHasanatRef.current(3);
      const timer = setTimeout(() => {
        notificationService.notify(
          'Daily Sanctuary Barakah 🌿',
          'Assalamu Alaikum! +25 Daily Login Hasanat awarded for returning to your Sanctuary.',
          'system'
        );
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [currentUser?.uid]);

  // App State - Default to Rawdah Sage Daylight (emerald) theme + Light mode
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('app-theme') || 'emerald';
    if (saved === 'blue' || saved === 'light') return 'sapphire';
    if (saved === 'green' || saved === 'light-green') return 'emerald';
    return saved;
  });

  const [colorMode, setColorMode] = useState<ThemeColorMode>(() => ThemeService.getColorMode());

  const [appFontSize, setAppFontSize] = useState<'compact' | 'standard' | 'comfort' | 'grand'>(() => {
    return ThemeService.getActiveFontSize();
  });

  useEffect(() => {
    const customConfig = theme === 'custom' ? ThemeService.getActiveCustomThemeData() : undefined;
    ThemeService.applyTheme(theme, customConfig, colorMode);
    ThemeService.applyFontStyle(ThemeService.getActiveFontStyle());
    ThemeService.applyFontSize(ThemeService.getActiveFontSize());
    ThemeService.applyArabicFont(ThemeService.getActiveArabicFont());
  }, [theme, colorMode]);

  useEffect(() => {
    const handleThemeBroadcast = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.theme) {
        setTheme((prev) => (prev === detail.theme ? prev : detail.theme));
      }
      if (detail?.colorMode) {
        setColorMode((prev) => (prev === detail.colorMode ? prev : detail.colorMode));
      }
    };
    window.addEventListener('app_theme_changed', handleThemeBroadcast);
    return () => window.removeEventListener('app_theme_changed', handleThemeBroadcast);
  }, []);

  useEffect(() => {
    const handleFontSizeEvent = (e: any) => {
      if (e.detail?.fontSize) setAppFontSize(e.detail.fontSize);
    };
    window.addEventListener('font_size_changed', handleFontSizeEvent);
    return () => window.removeEventListener('font_size_changed', handleFontSizeEvent);
  }, []);

  const darkMode = colorMode === 'dark';
  const setDarkMode = useCallback((isDark: boolean) => {
    const nextMode: ThemeColorMode = isDark ? 'dark' : 'light';
    setColorMode(nextMode);
    ThemeService.setColorMode(nextMode);
  }, []);

  const handleToggleColorMode = useCallback(() => {
    const nextMode = ThemeService.toggleColorMode();
    setColorMode(nextMode);
  }, []);

  const parseTimestampMs = (ts: any): number => {
    if (!ts) return 0;
    if (typeof ts?.toMillis === 'function') return ts.toMillis();
    if (typeof ts?.toDate === 'function') return ts.toDate().getTime();
    if (typeof ts?.seconds === 'number') return ts.seconds * 1000;
    if (typeof ts === 'number') return ts;
    const parsed = Date.parse(String(ts));
    return Number.isNaN(parsed) ? 0 : parsed;
  };

  const lastInteractionRef = useRef<Record<string, any>>({});

  // Global Chat Listener for Notifications
  useEffect(() => {
    const uid = currentUser?.uid;
    if (!uid || !auth.currentUser) return;

    const activeUid = auth.currentUser.uid;
    lastInteractionRef.current = {};

    const getRoomNotifName = (r: any) => {
      if (r.type === 'group') return r.name;
      if (r.participantNames) {
        const otherId = r.participants?.find((pUid: string) => pUid !== activeUid);
        if (otherId && r.participantNames[otherId]) {
          return r.participantNames[otherId];
        }
      }
      return r.name || r.title || 'Sanctuary Chat';
    };

    const createRoomListener = (roomQuery: any, label: string) => {
      let isInitialChatLoad = true;
      return onSnapshot(roomQuery, (snapshot: any) => {
        if (isInitialChatLoad) {
          snapshot.docs.forEach((docSnap: any) => {
            const data = docSnap.data();
            const tsMs = parseTimestampMs(data.updatedAt || data.timestamp);
            if (tsMs > 0) {
              lastInteractionRef.current[docSnap.id] = tsMs;
            }
          });
          isInitialChatLoad = false;
          return;
        }

        snapshot.docChanges().forEach((change: any) => {
          const communityNotifs = localStorage.getItem('community-notifs') !== 'false';
          if (!communityNotifs) return;

          if (change.type === 'modified') {
            const room = { id: change.doc.id, ...change.doc.data() } as any;
            const lastTime = lastInteractionRef.current[room.id] || 0;
            const newTime = parseTimestampMs(room.updatedAt || room.timestamp);

            if (newTime > lastTime && room.lastSenderId !== activeUid) {
              notificationService.notify(
                getRoomNotifName(room),
                room.lastMessage || 'New message received',
                'community',
                '/chat'
              );
            }
            if (newTime > 0) {
              lastInteractionRef.current[room.id] = newTime;
            }
          } else if (change.type === 'added') {
            const data = change.doc.data() as any;
            const tsMs = parseTimestampMs(data.updatedAt || data.timestamp);
            if (tsMs > 0) {
              lastInteractionRef.current[change.doc.id] = tsMs;
            }
          }
        });
      }, (error: any) => {
        console.warn(`Rooms notification listener (${label}) warning:`, error);
      });
    };

    const qPublic = query(
      collection(db, 'rooms'),
      where('type', 'in', ['group', 'business']),
      limit(60)
    );
    const qPrivate = query(
      collection(db, 'rooms'),
      where('participants', 'array-contains', activeUid),
      limit(60)
    );

    const unsubPublic = createRoomListener(qPublic, 'public');
    const unsubPrivate = createRoomListener(qPrivate, 'private');

    return () => {
      unsubPublic();
      unsubPrivate();
    };
  }, [currentUser?.uid]);

  // Friend Request Listener for Notifications (avoids composite index requirement)
  useEffect(() => {
    const uid = currentUser?.uid;
    if (!uid || uid.startsWith('local_') || uid.startsWith('rest_') || !auth.currentUser) return;

    const storageKey = `sanctuary_seen_chat_reqs_${uid}`;
    let hasStoredBaseline = false;
    const seenReqIds = new Set<string>();
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        hasStoredBaseline = true;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) parsed.forEach((id) => typeof id === 'string' && seenReqIds.add(id));
      }
    } catch {}

    const persistSeen = () => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(Array.from(seenReqIds).slice(-120)));
      } catch {}
    };

    let isFirstReqSnap = true;
    const q = query(
      collection(db, 'friend_requests'),
      where('toId', '==', uid),
      where('status', '==', 'pending'),
      limit(40)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const communityNotifs = localStorage.getItem('community-notifs') !== 'false';
      const nowMs = Date.now();

      if (isFirstReqSnap) {
        isFirstReqSnap = false;
        let offlineNotified = 0;
        snapshot.docs.forEach((d) => {
          if (seenReqIds.has(d.id)) return;
          seenReqIds.add(d.id);
          if (!communityNotifs || offlineNotified >= 3) return;
          const req = d.data();
          const createdMs = req.createdAt?.toDate ? req.createdAt.toDate().getTime() : 0;
          const isRecent = createdMs > 0 && nowMs - createdMs <= 24 * 60 * 60 * 1000;
          if (hasStoredBaseline || isRecent) {
            offlineNotified += 1;
            notificationService.notify(
              'New Chat Request',
              `${req.fromName || 'A Sanctuary member'} sent you a new chat request. Tap to accept or decline.`,
              'community',
              '/chat?tab=requests'
            );
          }
        });
        persistSeen();
        return;
      }

      let changed = false;
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added') {
          if (seenReqIds.has(change.doc.id)) return;
          seenReqIds.add(change.doc.id);
          changed = true;
          if (communityNotifs) {
            const req = change.doc.data();
            notificationService.notify(
              'New Chat Request',
              `${req.fromName || 'A Sanctuary member'} sent you a new chat request. Tap to accept or decline.`,
              'community',
              '/chat?tab=requests'
            );
          }
        }
      });
      if (changed) persistSeen();
    }, (error) => {
      console.warn("Friend request notification listener failed", error);
    });

    return () => unsubscribe();
  }, [currentUser?.uid]);

  // Friend Request Accepted Listener for Notifications (avoids composite index requirement)
  useEffect(() => {
    const uid = currentUser?.uid;
    if (!uid || uid.startsWith('local_') || uid.startsWith('rest_') || !auth.currentUser) return;

    const storageKey = `sanctuary_seen_accepted_reqs_${uid}`;
    let hasStoredBaseline = false;
    const seenAcceptedIds = new Set<string>();
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        hasStoredBaseline = true;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) parsed.forEach((id) => typeof id === 'string' && seenAcceptedIds.add(id));
      }
    } catch {}

    const persistSeen = () => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(Array.from(seenAcceptedIds).slice(-120)));
      } catch {}
    };

    let isFirstAcceptedSnap = true;
    const q = query(
      collection(db, 'friend_requests'),
      where('fromId', '==', uid),
      where('status', '==', 'accepted'),
      limit(40)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const communityNotifs = localStorage.getItem('community-notifs') !== 'false';

      if (isFirstAcceptedSnap) {
        isFirstAcceptedSnap = false;
        let offlineNotified = 0;
        snapshot.docs.forEach((d) => {
          if (seenAcceptedIds.has(d.id)) return;
          seenAcceptedIds.add(d.id);
          if (hasStoredBaseline && communityNotifs && offlineNotified < 2) {
            offlineNotified += 1;
            const req = d.data();
            notificationService.notify(
              'Chat Request Accepted',
              `${req.toName || 'Your brother/sister'} accepted your chat request! You are now connected in Habibi Chat.`,
              'community',
              '/chat'
            );
          }
        });
        persistSeen();
        return;
      }

      let changed = false;
      snapshot.docChanges().forEach((change) => {
        if (change.type === 'added' || change.type === 'modified') {
          if (seenAcceptedIds.has(change.doc.id)) return;
          seenAcceptedIds.add(change.doc.id);
          changed = true;
          if (communityNotifs) {
            const req = change.doc.data();
            notificationService.notify(
              'Chat Request Accepted',
              `${req.toName || 'Your brother/sister'} accepted your chat request! You are now connected in Habibi Chat.`,
              'community',
              '/chat'
            );
          }
        }
      });
      if (changed) persistSeen();
    }, (error) => {
      console.warn("Accepted request notification listener failed", error);
    });

    return () => unsubscribe();
  }, [currentUser?.uid]);

  // Hide mobile lower navigation dock while typing in Habibi Chat
  useEffect(() => {
    const handleChatKeyboard = (ev: Event) => {
      const open = Boolean((ev as CustomEvent<{ open?: boolean }>).detail?.open);
      setIsChatKeyboardOpen(open);
    };
    window.addEventListener('sanctuary_chat_keyboard', handleChatKeyboard);
    return () => window.removeEventListener('sanctuary_chat_keyboard', handleChatKeyboard);
  }, []);

  useEffect(() => {
    if (activeTab !== 'chat') {
      setIsChatKeyboardOpen(false);
    }
    if (activeTab !== 'market') {
      setIsMarketCartOpen(false);
    }
  }, [activeTab]);

  // Hide mobile floating navigation dock while Habibi Shop cart drawer is open
  useEffect(() => {
    const handleCartState = (ev: Event) => {
      const open = Boolean((ev as CustomEvent<{ open?: boolean }>).detail?.open);
      setIsMarketCartOpen(open);
    };
    window.addEventListener('sanctuary_market_cart_state', handleCartState);
    return () => window.removeEventListener('sanctuary_market_cart_state', handleCartState);
  }, []);

  // Bookmarks Listener
  useEffect(() => {
    const uid = currentUser?.uid;
    if (!uid || uid.startsWith('local_') || uid.startsWith('rest_')) {
      setBookmarks([]);
      return;
    }

    let cancelled = false;
    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setBookmarks([]);
        return;
      }

      try {
        const q = query(
          collection(db, 'users', fbUser.uid, 'ayahBookmarks'),
          orderBy('createdAt', 'desc'),
          limit(100)
        );
        const snapshot = await getDocs(q);
        if (cancelled) return;
        const bks: Ayah[] = snapshot.docs.map(doc => ({
          ...doc.data(),
          number: Number(doc.id) // Ayah number is the doc ID
        } as any));
        setBookmarks(bks);
      } catch (error) {
        console.warn('Firestore bookmarks load fallback:', error);
      }
    });

    return () => {
      cancelled = true;
      unsubAuth();
    };
  }, [currentUser?.uid]);

  
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setShowUniversalSearch(prev => !prev);
      }
    };
    window.addEventListener("keydown", handleGlobalKey);
    return () => window.removeEventListener("keydown", handleGlobalKey);
  }, []);

  const [pointPopups, setPointPopups] = useState<{id: number, amount: number}[]>([]);
  const popupId = useRef(0);
  const pendingHasanatFirestoreRef = useRef<number>(0);
  const pendingHasanatUidRef = useRef<string | null>(null);
  const hasanatFirestoreTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flushHasanatFirestore = useCallback(() => {
    if (hasanatFirestoreTimerRef.current) {
      clearTimeout(hasanatFirestoreTimerRef.current);
      hasanatFirestoreTimerRef.current = null;
    }
    const delta = pendingHasanatFirestoreRef.current;
    const targetUid = pendingHasanatUidRef.current || currentUserRef.current?.uid || null;
    pendingHasanatFirestoreRef.current = 0;
    pendingHasanatUidRef.current = null;
    if (delta <= 0 || !targetUid) return;

    // Only write to Firestore while Firebase Auth is still signed in as that exact same account
    if (auth.currentUser?.uid && auth.currentUser.uid !== targetUid) {
      return;
    }
    const userRef = doc(db, 'users', targetUid);
    updateDoc(userRef, {
      hasanat: increment(delta)
    }).catch(e => {
      console.warn("Firestore hasanat integration offline. Storing in cache...", e);
      try {
        const cacheKey = `sanctuary_cache_profile_${targetUid}`;
        const existingRaw = localStorage.getItem(cacheKey);
        const existing = existingRaw ? JSON.parse(existingRaw) : {};
        existing.hasanat = (existing.hasanat || 0) + delta;
        localStorage.setItem(cacheKey, JSON.stringify(existing));
      } catch {}
    });
  }, []);

  useEffect(() => {
    return () => {
      flushHasanatFirestore();
    };
  }, [flushHasanatFirestore]);

  const addHasanat = useCallback((amount: number) => {
    setHasanat(prev => prev + amount);

    const activeUid = currentUserRef.current?.uid || null;
    if (activeUid) {
      if (pendingHasanatUidRef.current && pendingHasanatUidRef.current !== activeUid) {
        flushHasanatFirestore();
      }
      pendingHasanatUidRef.current = activeUid;
      pendingHasanatFirestoreRef.current += amount;
      if (hasanatFirestoreTimerRef.current) {
        clearTimeout(hasanatFirestoreTimerRef.current);
      }
      hasanatFirestoreTimerRef.current = setTimeout(flushHasanatFirestore, 1100);
    }

    const id = popupId.current++;
    setPointPopups(prev => [...prev.slice(-2), { id, amount }]);
    setTimeout(() => {
      setPointPopups(prev => prev.filter(p => p.id !== id));
    }, 1800);
  }, [flushHasanatFirestore]);

  const addHasanatRef = useRef(addHasanat);
  addHasanatRef.current = addHasanat;

  const incrementDua = useCallback(() => {
    setDuaCount(prev => prev + 1);
    addHasanat(1);
  }, [addHasanat]);

  const updateStreak = useCallback(() => {
    setStreak((prev) => {
      const next = prev + 1;
      notificationService.notifyStreakMilestone(next);
      return next;
    });
    addHasanat(1);
    const uid = currentUserRef.current?.uid;
    if (uid) {
      updateDoc(doc(db, 'users', uid), {
        streak: increment(1)
      }).catch(e => {
        console.warn("Firestore streak update offline, storing in cache...", e);
        const cacheKey = `sanctuary_cache_profile_${uid}`;
        const existingRaw = localStorage.getItem(cacheKey);
        const existing = existingRaw ? JSON.parse(existingRaw) : {};
        existing.streak = (existing.streak || 0) + 1;
        localStorage.setItem(cacheKey, JSON.stringify(existing));
      });
    }
  }, [addHasanat]);

  const incrementVerse = useCallback(() => {
    setVersesRead(prev => prev + 1);
    addHasanat(1);
  }, [addHasanat]);

  const level = Math.floor(hasanat / 100) + 1;
  const levelProgress = ((hasanat % 100) / 100) * 100;

  useEffect(() => {
    // Update rank based on level
    if (level > 20) setRank('Legacy of Light');
    else if (level > 15) setRank('Gnostic');
    else if (level > 10) setRank('Devotee');
    else if (level > 5) setRank('Vanguard');
    else setRank('Seeker');
  }, [level]);

  // Persistent Auth Lifecycle — never trigger unsolicited sign-outs or profile resets

  const previousAuthUidRef = useRef<string | null>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | null = null;
    let isCancelled = false;

    const resetPerUserUiState = (nextUser: any | null) => {
      if (hasanatFirestoreTimerRef.current) {
        clearTimeout(hasanatFirestoreTimerRef.current);
        hasanatFirestoreTimerRef.current = null;
      }
      pendingHasanatFirestoreRef.current = 0;
      pendingHasanatUidRef.current = null;
      lastSeenDirectAlertRef.current = null;
      setHasanat(0);
      setStreak(0);
      setVersesRead(0);
      setDuaCount(0);
      setRank('Seeker');
      setBookmarks([]);
      setSelectedSurah(null);
      setTopUserId(null);
      setIsPremium(false);
      setSubscriptionTier('free');
      setPremiumActivatedAt(null);
      setPremiumExpiresAt(null);
      setUserJoinedAt(null);
      setNeedsOnboarding(false);
      setShowTour(false);
      setShowIphoneGuidePopup(false);
      setPendingTourAfterGuide(false);
      setPendingCheckoutPrompt(null);
      setCheckoutFeedback(null);
      setPlayBillingNotice(null);
      setAccountRestriction(null);
      setAppealMessage('');
      setAppealSubmitted(false);
      setTrialState(trialService.getStatus(nextUser));
    };

    let lastSyncedProfileUid: string | null = null;
    let bootTimeoutId: ReturnType<typeof setTimeout> | null = null;

    const initializeAuth = () => {
      const cachedBootUser = getRememberedUser();
      if (cachedBootUser) {
        setCurrentUser((prev: any) => prev || cachedBootUser);
        if (typeof cachedBootUser.hasanat === 'number') setHasanat(cachedBootUser.hasanat);
        if (typeof cachedBootUser.streak === 'number') setStreak(cachedBootUser.streak);
        if (typeof cachedBootUser.versesRead === 'number') setVersesRead(cachedBootUser.versesRead);
        if (typeof cachedBootUser.duaCount === 'number') setDuaCount(cachedBootUser.duaCount);
        setAuthLoading(false);
      } else {
        setAuthLoading(true);
        // Never trap the user on a slow "Restoring session..." spinner if IndexedDB is slow
        bootTimeoutId = setTimeout(() => {
          if (!isCancelled) setAuthLoading(false);
        }, 1200);
      }
      authStatePersistence.markAsProcessed();

      if (isCancelled) return;

      // Register Firebase Auth state observer
      unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
        if (isCancelled) return;
        if (bootTimeoutId) {
          clearTimeout(bootTimeoutId);
          bootTimeoutId = null;
        }

        const nextUid = fbUser?.uid || null;
        if (previousAuthUidRef.current !== nextUid) {
          previousAuthUidRef.current = nextUid;
          resetPerUserUiState(fbUser || null);
        }

        if (fbUser) {
          const isOfflineFallback = Boolean((fbUser as any).isOfflineSession);
          setCurrentUser(fbUser);
          // Unblock UI immediately — never wait for Firestore reads before showing the app
          if (!isCancelled) setAuthLoading(false);

          if (isOfflineFallback) {
            if (typeof (fbUser as any).hasanat === 'number') setHasanat((fbUser as any).hasanat);
            if (typeof (fbUser as any).streak === 'number') setStreak((fbUser as any).streak);
            if (typeof (fbUser as any).versesRead === 'number') setVersesRead((fbUser as any).versesRead);
            if (typeof (fbUser as any).duaCount === 'number') setDuaCount((fbUser as any).duaCount);
            if (typeof (fbUser as any).isPremium === 'boolean') setIsPremium((fbUser as any).isPremium);
            if ((fbUser as any).subscriptionTier) setSubscriptionTier((fbUser as any).subscriptionTier);
            return;
          }

          // Prevent duplicate heavy profile syncs if onAuthStateChanged fires repeatedly for the same user
          if (lastSyncedProfileUid === fbUser.uid) {
            return;
          }
          lastSyncedProfileUid = fbUser.uid;

          notificationService.setOneSignalUser(fbUser.uid, fbUser.email || undefined);
          notificationService.initUserNotificationsWatcher(fbUser.uid);

          // Defer background push registration slightly so first frame & interactions stay snappy
          setTimeout(() => {
            if (isCancelled || auth.currentUser?.uid !== fbUser.uid) return;
            void notificationService.syncAndroidBackgroundPush(fbUser, false);
            if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              void notificationService.ensurePushSubscription(fbUser.uid);
            }
            void ensureMandatoryFollow(fbUser);
          }, 1500);

          try {
            const userRef = doc(db, 'users', fbUser.uid);
            let docSnap: any = null;
            try {
              docSnap = await getDoc(userRef);
            } catch (dbErr) {
              console.warn("Firestore initial profile read notice:", dbErr);
            }
            if (isCancelled || (auth.currentUser && auth.currentUser.uid !== fbUser.uid)) return;

            const wasJustProvisioned = !docSnap || !docSnap.exists();
            if (wasJustProvisioned) {
              try {
                await provisionUserInFirestore(fbUser);
                docSnap = await getDoc(userRef);
              } catch (provErr) {
                console.warn("Firestore user provision notice:", provErr);
              }
            }
            if (isCancelled || (auth.currentUser && auth.currentUser.uid !== fbUser.uid)) return;

            if (docSnap && docSnap.exists()) {
              const data = docSnap.data();

              const uidDoneKey = `sanctuary_tour_completed_${fbUser.uid}`;
              const uidPendingKey = `sanctuary_tour_pending_${fbUser.uid}`;
              const createdMs = fbUser.metadata?.creationTime ? new Date(fbUser.metadata.creationTime).getTime() : NaN;
              const lastSignInMs = fbUser.metadata?.lastSignInTime ? new Date(fbUser.metadata.lastSignInTime).getTime() : NaN;
              const isBrandNewAuthAccount =
                Number.isFinite(createdMs) &&
                Date.now() - createdMs <= 5 * 60 * 1000 &&
                (!Number.isFinite(lastSignInMs) || Math.abs(lastSignInMs - createdMs) <= 60 * 1000);
              let alreadyDoneLocally = false;
              let hasPendingTour = wasJustProvisioned || isBrandNewAuthAccount;
              try {
                alreadyDoneLocally = localStorage.getItem(uidDoneKey) === 'true';
                hasPendingTour =
                  wasJustProvisioned ||
                  isBrandNewAuthAccount ||
                  localStorage.getItem(uidPendingKey) === 'true' ||
                  localStorage.getItem(`sanctuary_is_new_user_${fbUser.uid}`) === 'true';
              } catch {}

              // Note: newly provisioned profiles start with streak: 1, so only streak > 1 indicates a returning user.
              const isExistingUser =
                data.tourCompleted === true ||
                (!hasPendingTour &&
                  data.tourCompleted !== false &&
                  (data.onboardingCompleted === true ||
                    (data.hasanat || 0) > 0 ||
                    (data.versesRead || 0) > 0 ||
                    (data.streak || 0) > 1)) ||
                (!hasPendingTour &&
                  ((data.hasanat || 0) > 50 ||
                    (data.versesRead || 0) > 0 ||
                    (data.streak || 0) > 1));

              if (isExistingUser) {
                try {
                  localStorage.setItem(uidDoneKey, 'true');
                  localStorage.removeItem(uidPendingKey);
                  localStorage.removeItem(`sanctuary_is_new_user_${fbUser.uid}`);
                } catch {}
              } else if (!alreadyDoneLocally && (wasJustProvisioned || data.tourCompleted === false || hasPendingTour)) {
                try {
                  localStorage.setItem(uidPendingKey, 'true');
                  localStorage.setItem(`sanctuary_is_new_user_${fbUser.uid}`, 'true');
                } catch {}
                setTourPendingTick((t) => t + 1);
              }

              const updatedHasanat = data.hasanat || 0;
              const updatedStreak = data.streak || 0;
              const updatedVersesRead = data.versesRead || 0;
              const updatedDuaCount = data.duaCount || 0;
              const updatedDisplayName = data.displayName || fbUser.displayName || '';

              setStreak(updatedStreak);
              setVersesRead(updatedVersesRead);
              setDuaCount(updatedDuaCount);
              if (Array.isArray(data.bookmarks)) setBookmarks(data.bookmarks);

              const rawPremium = data.isPremium || false;
              let rawActivatedAt = data.premiumActivatedAt
                ? (data.premiumActivatedAt.toDate ? data.premiumActivatedAt.toDate() : new Date(data.premiumActivatedAt))
                : null;

              if (rawPremium && !rawActivatedAt) {
                rawActivatedAt = new Date();
                updateDoc(userRef, { premiumActivatedAt: serverTimestamp() }).catch(() => {});
              }

              let pendingSyncObj: any = null;
              try {
                const rawSync = getUserScopedItem('sanctuary_confirmed_payment_sync', fbUser.uid);
                if (rawSync) {
                  const parsed = JSON.parse(rawSync);
                  if (
                    parsed?.expiresAt &&
                    new Date(parsed.expiresAt).getTime() > Date.now() &&
                    (!parsed.uid || parsed.uid === fbUser.uid)
                  ) {
                    pendingSyncObj = parsed;
                  }
                }
              } catch {}

              let finalPremium = rawPremium;
              const tier =
                data.subscriptionTier ||
                getUserScopedItem('sanctuary_premium_tier', fbUser.uid) ||
                'standard_monthly';
              const resolvedExpiresRaw = data.premiumExpiresAt || null;
              const resolvedExpiresDate = resolvedExpiresRaw ? new Date(resolvedExpiresRaw) : null;

              const authCheckStatus = trialService.getStatus({
                uid: fbUser.uid,
                ...data,
                isPremium: rawPremium,
                subscriptionTier: tier,
                premiumActivatedAt: rawActivatedAt,
                premiumExpiresAt: resolvedExpiresRaw
              });

              const isExpiredByDate = resolvedExpiresDate !== null && !Number.isNaN(resolvedExpiresDate.getTime()) && Date.now() >= resolvedExpiresDate.getTime();
              let isExpiredByDuration = false;
              if (rawPremium && rawActivatedAt && !String(tier).toLowerCase().includes('lifetime') && !data.unlimitedVip) {
                const elapsed = Date.now() - rawActivatedAt.getTime();
                const lowerTier = String(tier).toLowerCase();
                const paidAmt = Number(data.paidAmount || 0);
                const isHabibiKingTier = lowerTier.includes('habibi_king');
                const isVipDuration =
                  !isHabibiKingTier &&
                  (paidAmt >= 15 ||
                    lowerTier.includes('vip') ||
                    (!lowerTier.includes('standard') &&
                      !lowerTier.includes('monthly') &&
                      (lowerTier.includes('annual') || lowerTier.includes('yearly') || lowerTier.includes('365'))));
                const planDuration = isVipDuration
                  ? 365 * 24 * 60 * 60 * 1000
                  : 30 * 24 * 60 * 60 * 1000;
                isExpiredByDuration = elapsed >= planDuration;
              }

              if (pendingSyncObj) {
                finalPremium = true;
                setSubscriptionTier(pendingSyncObj.tier);
                setPremiumExpiresAt(new Date(pendingSyncObj.expiresAt));
                setIsPremium(true);
                setPremiumActivatedAt(pendingSyncObj.activatedAt ? new Date(pendingSyncObj.activatedAt) : new Date());
              } else {
                if (rawPremium && (!authCheckStatus.isPremium || isExpiredByDate || isExpiredByDuration)) {
                  const expiredTier = String(tier).toLowerCase().includes('habibi_king') ? 'habibi_king_expired' : 'free';
                  finalPremium = false;
                  trialService.clearExpiredLocalPremium(fbUser.uid);
                  updateDoc(userRef, { isPremium: false, subscriptionTier: expiredTier, subscriptionExpired: true }).catch(() => {});
                  notificationService.notify('Plan Expired', 'Your subscription period has ended and premium plans are now locked. You can renew anytime.', 'system');
                }

                setSubscriptionTier(finalPremium ? tier : 'free');
                setPremiumExpiresAt(finalPremium && resolvedExpiresDate ? resolvedExpiresDate : null);
                setIsPremium(finalPremium);
                setPremiumActivatedAt(finalPremium ? rawActivatedAt : null);
                if (!finalPremium && fbUser.uid) {
                  void checkServerCheckoutStatus('', {
                    uid: fbUser.uid,
                    email: fbUser.email || undefined,
                  }).then((statusRes) => {
                    if (
                      !isCancelled &&
                      statusRes?.status === 'paid' &&
                      statusRes.paid !== false &&
                      statusRes.activated !== false &&
                      (!statusRes.uid || statusRes.uid === fbUser.uid)
                    ) {
                      applyConfirmedPayment({
                        txRef: statusRes.transactionId || `PT-${fbUser.uid.slice(0, 8).toUpperCase()}`,
                        amount: statusRes.amount,
                        planId: statusRes.planId,
                        tier: statusRes.tier,
                        expiresAt: statusRes.expiresAt,
                        activatedAt: statusRes.activatedAt,
                        expectedUid: statusRes.uid || fbUser.uid,
                      });
                    }
                  }).catch(() => {});
                }
              }
              setUserJoinedAt(data.createdAt ? (data.createdAt.toDate ? data.createdAt.toDate() : new Date(data.createdAt)) : new Date());
              setHasanat(updatedHasanat);

              // Ensure currentUser immediately carries authoritative Firestore trial, promo, and Kids trial timestamps
              setCurrentUser((prev: any) => {
                const base = prev && prev.uid === fbUser.uid ? prev : fbUser;
                return {
                  ...base,
                  uid: fbUser.uid,
                  displayName: updatedDisplayName || base.displayName,
                  photoURL: data.photoURL || base.photoURL,
                  isPremium: pendingSyncObj ? true : finalPremium,
                  subscriptionTier: pendingSyncObj ? pendingSyncObj.tier : (finalPremium ? tier : 'free'),
                  subscriptionExpired: !pendingSyncObj && !finalPremium && Boolean(data.subscriptionExpired),
                  premiumExpiresAt: pendingSyncObj
                    ? pendingSyncObj.expiresAt
                    : (finalPremium && resolvedExpiresDate ? resolvedExpiresDate.toISOString() : data.premiumExpiresAt || null),
                  premiumActivatedAt: pendingSyncObj
                    ? pendingSyncObj.activatedAt
                    : (rawActivatedAt ? rawActivatedAt.toISOString() : null),
                  ...(data.promoCodeUsed ? { promoCodeUsed: data.promoCodeUsed } : {}),
                  ...(Array.isArray(data.promoCodesRedeemed) ? { promoCodesRedeemed: data.promoCodesRedeemed } : {}),
                  ...(Array.isArray(data.redeemedPasses) ? { redeemedPasses: data.redeemedPasses } : {}),
                  ...(data.trialStartedAt ? { trialStartedAt: data.trialStartedAt } : {}),
                  ...(data.kidsTrialStartedAt ? { kidsTrialStartedAt: data.kidsTrialStartedAt } : {}),
                  ...(data.kidsTrialEndsAt ? { kidsTrialEndsAt: data.kidsTrialEndsAt } : {}),
                  ...(data.createdAt ? { createdAt: data.createdAt } : {}),
                };
              });

              if (data.coins !== undefined && Number.isFinite(Number(data.coins))) {
                const nextCoins = Math.max(0, Number(data.coins));
                setUserScopedItem('sanctuary_coins', String(nextCoins), fbUser.uid);
                window.dispatchEvent(new CustomEvent('sanctuary_coins_updated', { detail: { coins: nextCoins, uid: fbUser.uid } }));
              }

              const localOnboardingDone = localStorage.getItem(`sanctuary_onboarding_done_${fbUser.uid}`) === 'true';
              const hasRealName = !!updatedDisplayName && !updatedDisplayName.startsWith('Seeker_');
              const onboardingDoneFinal = data.onboardingCompleted === true || hasRealName || localOnboardingDone;
              if (onboardingDoneFinal) {
                setNeedsOnboarding(false);
                try {
                  localStorage.setItem(`sanctuary_onboarding_done_${fbUser.uid}`, 'true');
                } catch {}
              } else if (data.onboardingCompleted === false && !localOnboardingDone) {
                setNeedsOnboarding(true);
              } else {
                setNeedsOnboarding(false);
              }

              updateRememberedProfile({
                uid: fbUser.uid,
                displayName: updatedDisplayName || fbUser.displayName || '',
                photoURL: data.photoURL || fbUser.photoURL || '',
                isPremium: pendingSyncObj ? true : finalPremium,
                subscriptionTier: pendingSyncObj ? pendingSyncObj.tier : (finalPremium ? tier : 'free'),
                hasanat: updatedHasanat,
                streak: updatedStreak,
                versesRead: updatedVersesRead,
                duaCount: updatedDuaCount,
                coins: data.coins !== undefined && Number.isFinite(Number(data.coins)) ? Math.max(0, Number(data.coins)) : undefined,
                onboardingCompleted: onboardingDoneFinal,
              });

              const callerIsAdmin = AdminConfigService.isAdminUser(fbUser);
              if (!callerIsAdmin) {
                const rawUntil = data.suspendedUntil
                  ? (data.suspendedUntil.toDate ? data.suspendedUntil.toDate().toISOString() : String(data.suspendedUntil))
                  : null;
                const untilMs = rawUntil ? Date.parse(rawUntil) : NaN;
                const isTempExpired =
                  data.status === 'suspended' &&
                  Number.isFinite(untilMs) &&
                  Date.now() >= untilMs;
                if (!isTempExpired && (data.isBanned === true || data.status === 'banned' || data.status === 'suspended')) {
                  setAccountRestriction({
                    status: data.status === 'suspended' ? 'suspended' : 'banned',
                    reason: data.banReason || 'Policy or community guideline violation.',
                    suspendedUntil: rawUntil,
                  });
                } else {
                  setAccountRestriction(null);
                }
              } else {
                setAccountRestriction(null);
              }
            } else {
              setNeedsOnboarding(false);
              try {
                const uidDoneKey = `sanctuary_tour_completed_${fbUser.uid}`;
                const uidPendingKey = `sanctuary_tour_pending_${fbUser.uid}`;
                const createdMs = fbUser.metadata?.creationTime ? new Date(fbUser.metadata.creationTime).getTime() : NaN;
                const lastSignInMs = fbUser.metadata?.lastSignInTime ? new Date(fbUser.metadata.lastSignInTime).getTime() : NaN;
                const isBrandNewAuthAccount =
                  Number.isFinite(createdMs) &&
                  Date.now() - createdMs <= 5 * 60 * 1000 &&
                  (!Number.isFinite(lastSignInMs) || Math.abs(lastSignInMs - createdMs) <= 60 * 1000);
                if (
                  localStorage.getItem(uidDoneKey) !== 'true' &&
                  (isBrandNewAuthAccount ||
                    wasJustProvisioned ||
                    localStorage.getItem(uidPendingKey) === 'true' ||
                    localStorage.getItem(`sanctuary_is_new_user_${fbUser.uid}`) === 'true')
                ) {
                  localStorage.setItem(uidPendingKey, 'true');
                  localStorage.setItem(`sanctuary_is_new_user_${fbUser.uid}`, 'true');
                  setTourPendingTick((t) => t + 1);
                }
              } catch {}
            }

            updateDoc(userRef, {
              lastSeen: serverTimestamp()
            }).catch(() => {});
          } catch (error: any) {
            console.error("Auth sync error:", error);
          } finally {
            if (!isCancelled) setAuthLoading(false);
          }
        } else {
          const remembered = !wasExplicitlySignedOut() ? getRememberedUser() : null;
          if (remembered) {
            setCurrentUser(remembered);
            if (!isCancelled) setAuthLoading(false);
            return;
          }
          lastSyncedProfileUid = null;
          setCurrentUser(null);
          resetPerUserUiState(null);
          if (!isCancelled) setAuthLoading(false);
        }
      });
    };

    initializeAuth();

    // Silently refresh auth token when returning to the app or regaining connectivity (throttled, never logs user out)
    let lastSilentRefreshMs = 0;
    const refreshSessionSilently = () => {
      const active = auth.currentUser;
      if (!active) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const now = Date.now();
      if (now - lastSilentRefreshMs < 5 * 60 * 1000) return;
      lastSilentRefreshMs = now;
      void active.getIdToken(false).catch(() => {});
      void notificationService.syncAndroidBackgroundPush(active, false);
    };
    const handleVisibilityRefresh = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refreshSessionSilently();
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('online', refreshSessionSilently);
      window.addEventListener('focus', refreshSessionSilently);
      document.addEventListener('visibilitychange', handleVisibilityRefresh);
    }

    return () => {
      isCancelled = true;
      if (bootTimeoutId) clearTimeout(bootTimeoutId);
      if (unsubscribe) unsubscribe();
      if (typeof window !== 'undefined') {
        window.removeEventListener('online', refreshSessionSilently);
        window.removeEventListener('focus', refreshSessionSilently);
        document.removeEventListener('visibilitychange', handleVisibilityRefresh);
      }
    };
  }, []);

  const handleLogin = async () => {
    try {
      navigate('/auth');
    } catch (error) {
      console.error("Login navigation failed", error);
    }
  };

  const [showSignOutConfirm, setShowSignOutConfirm] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const executeLogout = async () => {
    try {
      setIsSigningOut(true);
      flushHasanatFirestore();
      clearCrossAccountSessionKeys();
      localStorage.removeItem('local-session-active');
      localStorage.removeItem('saved-auth-email');
      localStorage.removeItem('sanctuary_local_user');
      localStorage.removeItem('sanctuary_admin_logged_in');
      localStorage.removeItem('sanctuary_admin_verified_uid');
      localStorage.removeItem('sanctuary_admin_mode');
      notificationService.stopUserNotificationsWatcher();
      notificationService.clearOneSignalUser();
      await signOut(auth);
      setCurrentUser(null);
      setShowSignOutConfirm(false);
      setIsSigningOut(false);
      setAuthLoading(false);
      navigate('/');
    } catch (error) {
      console.error("Logout failed", error);
      setIsSigningOut(false);
      setShowSignOutConfirm(false);
    }
  };

  const handleLogout = () => {
    setShowSignOutConfirm(true);
  };

  useEffect(() => {
    // Defer notification permission check so cold launch never stalls behind a native prompt
    const permTimer = window.setTimeout(() => {
      if (Capacitor.isNativePlatform() || ('Notification' in window && Notification.permission === 'default')) {
        void notificationService.requestPermission();
      }
    }, 2500);

    let cleanupGesturePrompt: (() => void) | null = null;
    if (!Capacitor.isNativePlatform() && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      const onFirstGesture = () => {
        window.removeEventListener('pointerdown', onFirstGesture);
        if ('Notification' in window && Notification.permission === 'default') {
          void notificationService.requestPermission();
        }
      };
      window.addEventListener('pointerdown', onFirstGesture, { once: true, passive: true });
      cleanupGesturePrompt = () => window.removeEventListener('pointerdown', onFirstGesture);
    }

    const activeUid = currentUser?.uid;
    // Initial welcome or daily hadith
    const lastDaily = getUserScopedItem('last_daily_hadith_notification', activeUid);
    const today = new Date().toDateString();
    
    if (lastDaily !== today) {
      setTimeout(() => {
        notificationService.notify(
          'Daily Revelation',
          'The best among you is he who learns the Quran and teaches it.',
          'hadith',
          '/resources?resId=hadith'
        );
        setUserScopedItem('last_daily_hadith_notification', today, activeUid);
      }, 5000);
    }
    
    // System update check (mock)
    const lastUpdate = getUserScopedItem('last_system_update_notification', activeUid);
    if (lastUpdate !== '1.3.5') {
      setTimeout(() => {
        notificationService.notify(
          'System Update',
          'Sanctuary Version v1.3.5 is now live. New features: Notification Center and enhanced spiritual companion.',
          'system',
          '/settings'
        );
        setUserScopedItem('last_system_update_notification', '1.3.5', activeUid);
      }, 8000);
    }

    // Jummah Reminder
    const now = new Date();
    const isFriday = now.getDay() === 5;
    const lastJummahReminder = getUserScopedItem('last_jummah_reminder_date', activeUid);
    const todayDateStr = now.toDateString();

    if (isFriday && lastJummahReminder !== todayDateStr) {
      setTimeout(() => {
        const communityNotifs = localStorage.getItem('community-notifs') !== 'false';
        if (!communityNotifs) return;
        
        notificationService.notify(
          'Jummah Mubarak',
          "Today is the master of all days. Don't forget to read Surah Al-Kahf and prepare for Jummah prayer.",
          'community',
          '/resources?resId=quran&surah=18'
        );
        setUserScopedItem('last_jummah_reminder_date', todayDateStr, activeUid);
      }, 12000);
    }
    return () => {
      window.clearTimeout(permTimer);
      cleanupGesturePrompt?.();
    };
  }, [currentUser?.uid]);

  const [selectedHadithCollection, setSelectedHadithCollection] = useState('all');
  const [selectedReciter, setSelectedReciter] = useState<number>(() => {
    try {
      const saved = Number(getUserScopedItem('sanctuary_selected_reciter'));
      return saved && !isNaN(saved) ? saved : 7;
    } catch {
      return 7;
    }
  });

  useEffect(() => {
    try {
      const saved = Number(getUserScopedItem('sanctuary_selected_reciter', currentUser?.uid));
      if (saved && !isNaN(saved)) setSelectedReciter(saved);
      else setSelectedReciter(7);
    } catch {
      setSelectedReciter(7);
    }
  }, [currentUser?.uid]);

  useEffect(() => {
    QuranAudioService.setReciter(selectedReciter, true);
    try {
      setUserScopedItem('sanctuary_selected_reciter', String(selectedReciter), currentUser?.uid);
    } catch {}
  }, [selectedReciter, currentUser?.uid]);

  // Listen for tour readiness signals queued during signup/onboarding
  useEffect(() => {
    const onTourReady = () => setTourPendingTick((t) => t + 1);
    window.addEventListener('sanctuary_tour_ready', onTourReady);
    return () => window.removeEventListener('sanctuary_tour_ready', onTourReady);
  }, []);

  // Automatically show floating iPhone Web App setup once for new users, then launch guided tour cleanly
  useEffect(() => {
    if (authLoading || showSplash || !currentUser || needsOnboarding) return;
    if (currentUser.uid === 'ssalilukia9' || currentUser.role === 'superadmin') return;

    const uid = currentUser.uid;
    const uidKey = `sanctuary_tour_completed_${uid}`;
    const pendingKey = `sanctuary_tour_pending_${uid}`;
    const iphoneSeenKey = `sanctuary_iphone_guide_seen_${uid}`;
    const iphonePendingKey = `sanctuary_iphone_guide_pending_${uid}`;

    let completedForUser = false;
    let isTourPending = false;
    let iphoneSeen = false;
    let iphonePending = false;
    const isStandalone =
      typeof window !== 'undefined' &&
      (window.matchMedia?.('(display-mode: standalone)').matches ||
        (navigator as any)?.standalone === true);

    try {
      completedForUser = localStorage.getItem(uidKey) === 'true';
      isTourPending =
        localStorage.getItem(pendingKey) === 'true' ||
        localStorage.getItem(`sanctuary_is_new_user_${uid}`) === 'true';
      iphoneSeen = localStorage.getItem(iphoneSeenKey) === 'true';
      iphonePending = localStorage.getItem(iphonePendingKey) === 'true';
    } catch {}

    const shouldShowIphoneFloat = !isStandalone && !iphoneSeen && (iphonePending || isTourPending);

    if (shouldShowIphoneFloat) {
      const timer = setTimeout(() => {
        try {
          localStorage.setItem(iphoneSeenKey, 'true');
          localStorage.removeItem(iphonePendingKey);
        } catch {}
        if (!completedForUser && isTourPending) {
          setPendingTourAfterGuide(true);
        } else {
          setPendingTourAfterGuide(false);
        }
        setShowIphoneGuidePopup(true);
      }, 700);
      return () => clearTimeout(timer);
    }

    if (!completedForUser && isTourPending) {
      const timer = setTimeout(() => {
        // Consume immediately on activation so closing/reloading never triggers the tour again
        try {
          localStorage.setItem(uidKey, 'true');
          localStorage.removeItem(pendingKey);
          localStorage.removeItem(`sanctuary_is_new_user_${uid}`);
        } catch {}
        if (
          uid &&
          !uid.startsWith('local_') &&
          !uid.startsWith('guest_') &&
          !uid.startsWith('rest_') &&
          !uid.startsWith('usr_')
        ) {
          setDoc(doc(db, 'users', uid), { tourCompleted: true }, { merge: true }).catch(() => {});
        }
        setShowTour(true);
      }, 900);
      return () => clearTimeout(timer);
    }
  }, [authLoading, showSplash, currentUser?.uid, needsOnboarding, tourPendingTick]);

  const handleNavigate = useCallback((tab: string, extra?: any) => {
    if (tab === 'resources' && extra?.resId) {
      setInitialResId(extra.resId);
      if (extra.resId === 'quran' && extra.surahNumber) {
        const surah = SURAH_LIST.find(s => s.number === extra.surahNumber);
        if (surah) setSelectedSurah(surah);
      }
    } else if (tab === 'quran') {
      setInitialResId('quran');
      if (extra?.surahNumber) {
        const surah = SURAH_LIST.find(s => s.number === extra.surahNumber);
        if (surah) setSelectedSurah(surah);
      } else {
        setSelectedSurah(null);
      }
      navigate('/resources');
      return;
    } else if (tab === 'juz') {
      setInitialResId('quran');
      navigate('/resources', { state: { activeRes: 'quran', juzIndex: extra?.juzIndex } });
      return;
    } else if (tab === 'kids' || tab === 'kids_section' || tab === 'kids-section' || tab === 'khatam' || tab === 'khatam_journey' || tab === 'khatam-journey') {
      navigate('/kids');
      return;
    } else if (tab === 'wisdom' || tab === 'islamic_wisdom' || tab === 'islamic-wisdom' || tab === 'guides') {
      navigate('/wisdom');
      return;
    } else if (tab === 'feed' || tab === 'noortalk') {
      navigate('/feed');
      return;
    } else if (tab === 'prayers' || tab === 'prayer_times' || tab === 'prayer-times' || tab === 'prayertimes' || tab === 'athan' || tab === 'adhan' || tab === 'athan_times' || tab === 'adhan_times') {
      setInitialResId('prayer_times');
      navigate('/resources', { state: { activeRes: 'prayer_times' } });
      return;
    } else {
      setInitialResId(null);
    }
    
    startTransition(() => {
      navigate(`/${tab}`, extra ? { state: extra } : undefined);
      if (tab !== 'resources') setSelectedSurah(null);
    });
  }, [navigate]);

  useEffect(() => {
    const handleAppNavigate = (e: any) => {
      const { tab, extra } = e.detail;
      handleNavigate(tab, extra);
    };
    window.addEventListener('app_navigate', handleAppNavigate);
    return () => window.removeEventListener('app_navigate', handleAppNavigate);
  }, [handleNavigate]);

  const toggleBookmark = async (ayah: Ayah | any) => {
    if (!currentUser) {
      notificationService.notify('Login Required', 'Please connect your heart to the sanctuary to save verses.', 'system', '/profile');
      return;
    }

    const bookmarkId = ayah.number.toString();
    const bookmarkRef = doc(db, 'users', currentUser.uid, 'ayahBookmarks', bookmarkId);

    try {
      const exists = bookmarks.some(b => b.number === ayah.number);
      if (exists) {
        await deleteDoc(bookmarkRef);
        setBookmarks(prev => prev.filter(b => b.number !== ayah.number));
        notificationService.notify('Reflections Updated', 'Verse removed from your sacred collection.', 'system', '/bookmarks');
      } else {
        // Need to find surah number if not present (ayah object from API usually has it in ayah.numberInSurah relative etc)
        // Actually, the API response for surah endpoint usually includes surah number in the ayah object if fetched via surah
        // But let's be safe.
        const surahNum = selectedSurah?.number || 1; // Fallback to 1 if somehow missing
        const newBookmark: any = {
          number: ayah.number,
          surahNumber: surahNum,
          numberInSurah: ayah.numberInSurah,
          text: ayah.text,
          translation: ayah.translation || '',
        };

        await setDoc(bookmarkRef, {
          ...newBookmark,
          createdAt: serverTimestamp()
        });
        setBookmarks(prev => [newBookmark, ...prev.filter(b => b.number !== ayah.number)]);
        notificationService.notify('Sanctuary Expanded', 'Verse added to your curated wisdom.', 'system', '/bookmarks');
        addHasanat(2);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.uid}/ayahBookmarks/${bookmarkId}`);
    }
  };

  const isAdmin = AdminConfigService.isAdminUser(currentUser);

  const tabsWithCompanion = useMemo(() => ([
    { id: 'home', label: 'Home', icon: 'Home' },
    { id: 'resources', label: 'Library', icon: 'BookOpen' },
    { id: 'companion', label: 'Aliyah AI', icon: 'Sparkles' },
    { id: 'chat', label: 'Habibi Chat', icon: 'MessageCircle' },
    { id: 'settings', label: 'Settings', icon: 'Settings' },
  ]), []);

  const drawerTabs = useMemo(() => ([
    { id: 'home', label: 'Home' },
    { id: 'resources', label: 'Library' },
    { id: 'market', label: 'Halal Market' },
    { id: 'chat', label: 'Habibi Chat' },
    { id: 'settings', label: 'Settings' },
  ]), []);

  const isStandaloneFirdausPortal =
    location.pathname === '/firdaus-manage' ||
    location.pathname === '/firdaus-portal' ||
    location.pathname === '/firdawus-manage';

  if (isStandaloneFirdausPortal) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen w-full bg-[#06131a] text-slate-200 flex items-center justify-center text-xs uppercase tracking-[0.2em]">
            Loading Firdaus Portal
          </div>
        }
      >
        <FirdausManagerPage currentUser={currentUser} />
      </Suspense>
    );
  }

  const isStandaloneSellerOnboarding =
    location.pathname === '/seller-onboarding' ||
    location.pathname === '/become-seller';

  if (isStandaloneSellerOnboarding) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen w-full bg-slate-950 text-slate-200 flex items-center justify-center text-sm">
            Loading Seller Onboarding...
          </div>
        }
      >
        <SellerOnboardingPage
          currentUser={currentUser}
          isPremium={isPremium}
          isAdmin={isAdmin}
        />
      </Suspense>
    );
  }

  const isStandaloneSellerHub = location.pathname === '/seller-hub';

  if (isStandaloneSellerHub) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen w-full bg-brand-depth text-app-text flex items-center justify-center text-sm">
            Loading Habibi Shop Seller Hub...
          </div>
        }
      >
        <SellerHubView
          currentUser={currentUser}
          isPremium={isPremium}
          onShowPremium={() => {
            setPremiumGatewayFeature('Habibi Shop Seller Hub & Storefront');
            setShowPremiumGateway(true);
          }}
        />
      </Suspense>
    );
  }

  const isStandaloneMarketCreate = location.pathname === '/market/create';

  if (isStandaloneMarketCreate) {
    return <Navigate to="/seller-hub?section=products&create=1" replace />;
  }

  if (showSplash) {
    return <SplashScreen onEnter={handleCloseSplash} />;
  }

  if (!currentUser && authLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-white dark:bg-brand-depth text-app-text px-6 text-center">
        <div className="w-10 h-10 rounded-full border-2 border-brand-primary/30 border-t-brand-primary animate-spin mb-4" />
        <p className="text-sm font-medium text-app-text-muted">Restoring your Sanctuary session...</p>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen w-full flex flex-col text-app-text overflow-x-clip font-sans selection:bg-brand-primary/30 islamic-pattern bg-brand-depth">
        <HeadsUpNotification />
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center">
              <div className="w-8 h-8 rounded-full border-2 border-brand-primary/30 border-t-brand-primary animate-spin" />
            </div>
          }
        >
          <AuthView onSuccess={(user) => {
            if (user) {
              saveRememberedUser(user);
              setCurrentUser(user);
            }
            setAuthLoading(false);
          }} />
        </Suspense>
      </div>
    );
  }

  if (accountRestriction && !isAdmin) {
    const expiryDate = accountRestriction.suspendedUntil
      ? new Date(accountRestriction.suspendedUntil)
      : null;
    const hasValidExpiry = expiryDate && !Number.isNaN(expiryDate.getTime());

    const handleSubmitAppeal = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!appealMessage.trim() || appealSending) return;
      setAppealSending(true);
      try {
        await addDoc(collection(db, 'creator_messages'), {
          senderName: currentUser?.displayName || currentUser?.email || currentUser?.uid || 'Restricted User',
          toEmail: 'hayatbevas3@gmail.com',
          message: `[ACCOUNT APPEAL · UID: ${currentUser?.uid} · ${accountRestriction.status.toUpperCase()}]\nReason on file: ${accountRestriction.reason}\n\nAppeal note: ${appealMessage.trim()}`,
          status: 'delivered',
          timestamp: serverTimestamp(),
        });
        setAppealSubmitted(true);
        setAppealMessage('');
      } catch (err) {
        console.warn('Appeal submission failed:', err);
      } finally {
        setAppealSending(false);
      }
    };

    return (
      <div className="min-h-screen w-full flex items-center justify-center p-4 bg-brand-depth text-app-text">
        <div className="w-full max-w-lg rounded-3xl bg-brand-sidebar border border-rose-500/30 p-6 sm:p-8 shadow-2xl space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center shrink-0">
              {accountRestriction.status === 'suspended' ? <AlertTriangle size={24} /> : <Ban size={24} />}
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-400">
                {accountRestriction.status === 'suspended' ? 'Temporary Suspension' : 'Account Banned'}
              </span>
              <h1 className="text-xl font-black text-app-text">
                Sanctuary Access Restricted
              </h1>
              <p className="text-xs text-app-text-muted">
                Signed in as {currentUser?.email || currentUser?.displayName || currentUser?.uid}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-black/25 border border-white/10 space-y-2 text-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-app-text-muted">Moderation Reason</p>
            <p className="text-app-text font-medium leading-relaxed">{accountRestriction.reason}</p>
            {hasValidExpiry && (
              <p className="text-xs text-amber-300 pt-1">
                Scheduled review / lift: {expiryDate!.toLocaleString()}
              </p>
            )}
          </div>

          {appealSubmitted ? (
            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2.5">
              <CheckCircle2 size={16} className="shrink-0" />
              <span>Your appeal has been delivered to Sanctuary moderators. You will be reviewed shortly.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmitAppeal} className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-app-text-muted block">
                Submit Appeal to Moderators
              </label>
              <textarea
                value={appealMessage}
                onChange={(e) => setAppealMessage(e.target.value)}
                rows={3}
                maxLength={1500}
                placeholder="Explain why you believe this restriction should be lifted..."
                className="w-full rounded-xl bg-white/5 border border-white/10 p-3 text-xs text-app-text placeholder-slate-500 focus:outline-none focus:border-brand-primary resize-none"
              />
              <button
                type="submit"
                disabled={appealSending || !appealMessage.trim()}
                className="w-full py-2.5 rounded-xl bg-brand-primary text-on-primary text-xs font-bold uppercase tracking-wider hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-50"
              >
                {appealSending ? 'Sending Appeal...' : 'Send Appeal'}
              </button>
            </form>
          )}

          <div className="pt-2 border-t border-white/10 flex justify-end">
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
        <ConfirmDialog
          isOpen={showSignOutConfirm}
          title="Sign Out of Habibi Sanctuary?"
          message={"You stay signed in automatically so you never lose your place.\n\nSigning out will pause personal notifications on this device until you sign back in."}
          confirmLabel="Yes, Sign Out"
          cancelLabel="Stay Signed In"
          variant="warning"
          isLoading={isSigningOut}
          onConfirm={executeLogout}
          onCancel={() => !isSigningOut && setShowSignOutConfirm(false)}
        />
      </div>
    );
  }

  if (needsOnboarding) {
    return (
      <div className="min-h-screen w-full flex flex-col text-app-text overflow-x-clip font-sans selection:bg-brand-primary/30 islamic-pattern bg-brand-depth relative">
        {/* Ambient Background (Dark mode: Kaaba Dua; Light mode: Sunlit Rawdah Courtyard) */}
        <div
          aria-hidden="true"
          data-ambient-bg="true"
          className={`fixed inset-0 pointer-events-none bg-cover bg-center bg-no-repeat z-0 ${
            darkMode ? 'opacity-25' : 'opacity-[0.52]'
          }`}
          style={{
            backgroundImage: darkMode
              ? `url(${kaabaDuaThemeBg})`
              : `url(${rawdahDaylightBg})`,
          }}
        />
        <div
          aria-hidden="true"
          data-ambient-bg="true"
          className={
            darkMode
              ? 'fixed inset-0 pointer-events-none bg-gradient-to-t from-brand-depth via-brand-depth/80 to-brand-depth/60 z-0'
              : 'fixed inset-0 pointer-events-none z-0'
          }
          style={
            darkMode
              ? undefined
              : {
                  background:
                    'linear-gradient(180deg, color-mix(in srgb, var(--color-brand-depth) 72%, transparent) 0%, color-mix(in srgb, var(--color-brand-depth) 56%, transparent) 48%, color-mix(in srgb, var(--color-brand-depth) 84%, transparent) 100%)',
                }
          }
        />
        <HeadsUpNotification />
        <div className="relative z-10 w-full max-w-2xl mx-auto px-4 py-8 md:py-16">
          <Suspense
            fallback={
              <div className="py-24 flex items-center justify-center">
                <div className="w-8 h-8 rounded-full border-2 border-brand-primary/30 border-t-brand-primary animate-spin" />
              </div>
            }
          >
            <OnboardingView user={currentUser} onComplete={() => setNeedsOnboarding(false)} />
          </Suspense>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex text-app-text bg-brand-depth overflow-x-clip font-sans selection:bg-brand-primary/30 relative">
      {/* Skip link for keyboard and screen-reader users */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[99999] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-brand-primary focus:text-on-primary focus:font-bold focus:text-sm focus:shadow-2xl"
      >
        Skip to main content
      </a>

      {/* Polite screen-reader route announcer for SPA navigation */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {(() => {
          const isInQuranRoute =
            activeTab === 'resources' &&
            (location.search.includes('resId=quran') || isResourcesInQuran || Boolean(selectedSurah));
          if (selectedSurah) return `Reading Surah ${selectedSurah.englishName}`;
          if (isInQuranRoute) return 'Quran reader';
          const ROUTE_NAMES: Record<string, string> = {
            home: 'Home',
            resources: 'Library',
            companion: 'Aliyah AI companion',
            ummah: 'Ummah community',
            profile: 'Profile and account',
            market: 'Halal Market',
            feed: 'NoorTalk Feed',
            noortalk: 'NoorTalk Feed',
            chat: 'Habibi Chat',
            settings: 'Settings',
            premium: 'Premium plans',
            memorise: 'Aliyah Memorise',
            prayers: 'Prayer Times',
            qibla: 'Qibla Finder',
            ramadan: 'Ramadan Sanctuary',
            bookmarks: 'Bookmarks',
          };
          return `Navigated to ${ROUTE_NAMES[activeTab] || activeTab.replace(/-/g, ' ')}`;
        })()}
      </div>

      {/* Ambient Background (Dark mode: Kaaba Dua; Light mode: Sunlit Rawdah Courtyard) */}
      <div
        aria-hidden="true"
        data-ambient-bg="true"
        className={`fixed inset-0 pointer-events-none bg-cover bg-center bg-no-repeat z-0 ${
          darkMode ? 'opacity-25' : 'opacity-[0.52]'
        }`}
        style={{
          backgroundImage: darkMode
            ? `url(${kaabaDuaThemeBg})`
            : `url(${rawdahDaylightBg})`,
        }}
      />

      {/* Delicate Theme Gradient Blends + Composited Geometric Pattern */}
      <div
        aria-hidden="true"
        data-ambient-bg="true"
        className={
          darkMode
            ? 'fixed inset-0 pointer-events-none bg-gradient-to-t from-brand-depth via-brand-depth/50 to-brand-depth/70 z-0'
            : 'fixed inset-0 pointer-events-none z-0'
        }
        style={
          darkMode
            ? undefined
            : {
                background:
                  'linear-gradient(180deg, color-mix(in srgb, var(--color-brand-depth) 72%, transparent) 0%, color-mix(in srgb, var(--color-brand-depth) 56%, transparent) 48%, color-mix(in srgb, var(--color-brand-depth) 84%, transparent) 100%)',
              }
        }
      />
      <div aria-hidden="true" data-ambient-bg="true" className="fixed inset-0 pointer-events-none islamic-pattern z-0" />

      <HeadsUpNotification />
      {/* Background Glow (Zero-blur CSS radial gradient for 60fps Android WebView) */}
      {darkMode && (
        <div
          data-ambient-bg="true"
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full max-w-[800px] max-h-[800px] rounded-full pointer-events-none z-0"
          style={{
            background: 'radial-gradient(circle, color-mix(in srgb, var(--color-brand-primary) 10%, transparent) 0%, transparent 70%)',
          }}
        />
      )}
      <RamadanFloatingStatusPill
        prayerTimes={prayerTimes}
        ramadanStatus={{ ...ramadanStatus, isRamadanActive }}
        showRamadanPill={showRamadanPill}
        onDismiss={() => setShowRamadanPill(false)}
        onOpen={() => navigate('/ramadan')}
      />

      {showPremiumGateway && (
        <Suspense fallback={null}>
          <PremiumGateway
          currentUser={currentUser}
          lockedFeatureName={premiumGatewayFeature}
          onClose={() => {
            setShowPremiumGateway(false);
            setPremiumGatewayFeature(undefined);
          }}
          onActivate={async (details?: PremiumActivationDetails) => {
            const days = details?.days || 30;
            const tier = details?.tier || 'standard_monthly';
            const paidAmount = details?.amount;
            const now = new Date();
            const expiry = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

            trialService.applyPremium(tier, days, paidAmount, currentUser?.uid);

            if (currentUser?.uid) {
              const userRef = doc(db, 'users', currentUser.uid);
              await updateDoc(userRef, {
                isPremium: true,
                subscriptionExpired: false,
                subscriptionTier: tier,
                premiumActivatedAt: serverTimestamp(),
                premiumExpiresAt: expiry.toISOString(),
              }).catch(console.warn);
            }

            setIsPremium(true);
            setSubscriptionTier(tier);
            setPremiumActivatedAt(now);
            setPremiumExpiresAt(expiry);
            setShowTrial(true);
            setShowPremiumGateway(false);
            setPremiumGatewayFeature(undefined);
            notificationService.notify(
              tier === 'lifetime' ? 'Lifetime VIP Sanctuary Unlocked' : `Sanctuary Pass (${days} Days) Unlocked`,
              `Masha'Allah! Your ${tier === 'standard_monthly' || tier === 'standard_annual' ? 'Standard Pass ($3.00 USD)' : 'VIP Pass'} is now active.`,
              'system'
            );
          }}
        />
        </Suspense>
      )}

      {/* Desktop/Tablet Navigation Rail (Narrow Sidebar) Strictly Glued to the screen */}
      <aside 
        id="tour-desktop-rail"
        aria-label="Primary sidebar"
        className={`${isKidsLocked ? 'hidden' : 'hidden md:flex'} fixed top-0 left-0 bottom-0 w-16 h-screen bg-brand-sidebar/98 border-r border-brand-border flex-col items-center justify-between py-4 z-40 select-none overflow-hidden transform-gpu`}
        style={{ height: '100vh', maxHeight: '100vh', minHeight: '100vh', pointerEvents: 'auto' }}
      >
        {/* Top Sacred Logo */}
        <button 
          type="button"
          onClick={() => navigate(isRamadanActive ? '/ramadan' : '/home')}
          aria-label={isRamadanActive ? `Ramadan Day ${ramadanStatus.ramadanDay} of 30, open Ramadan Sanctuary` : 'Habibi Islamic Sanctuary, go to Home'}
          className="relative w-10 h-10 shrink-0 group cursor-pointer active:scale-95 transition-transform flex items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          title={isRamadanActive ? `Ramadan Day ${ramadanStatus.ramadanDay}/30 · Open Ramadan Sanctuary` : 'Habibi Islamic Sanctuary'}
        >
          <img
            src="/habibi-emblem.png"
            alt=""
            aria-hidden="true"
            className="w-10 h-10 object-contain drop-shadow-[0_4px_12px_rgba(4,120,87,0.35)] group-hover:scale-105 transition-transform"
          />
          {isRamadanActive && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-1 px-1 min-w-[16px] h-4 rounded-full bg-[#047857] dark:bg-amber-400 text-white dark:text-slate-950 text-[8px] font-black font-mono flex items-center justify-center shadow"
            >
              {ramadanStatus.ramadanDay}
            </span>
          )}
        </button>
        
        {/* Navigation Items (Glued, Compact, Absolute Overflow Hidden, Never Moves or Scrolls) */}
        <nav aria-label="Main navigation" className="flex flex-col gap-1.5 my-auto w-full items-center shrink-0 overflow-hidden py-1">
          {tabsWithCompanion.map((tab) => {
            const Icon = { 
              Home, 
              BookOpen, 
              Users, 
              Bookmark, 
              Settings: SettingsIcon,
              MessageSquare,
              MessageCircle,
              Compass,
              ShoppingBag,
              Sparkles,
              Trophy,
              Medal,
              Crown,
              User: UserIcon,
              Shield: ShieldCheck,
              Heart
            }[tab.icon as keyof typeof Icon] || BookOpen;
            
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tour-nav-${tab.id}`}
                onPointerDown={() => prefetchRoute(tab.id)}
                onTouchStart={() => prefetchRoute(tab.id)}
                onMouseEnter={() => prefetchRoute(tab.id)}
                onClick={() => {
                  startTransition(() => {
                    navigate(`/${tab.id}`);
                    if (tab.id !== 'resources') setSelectedSurah(null);
                  });
                }}
                className={`btn-3d w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 relative group cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                  isActive 
                    ? 'bg-brand-primary text-on-primary shadow-lg shadow-brand-primary/30' 
                    : 'text-app-text-muted hover:text-brand-primary hover:bg-brand-primary/10'
                }`}
                aria-label={tab.label}
                aria-current={isActive ? 'page' : undefined}
                title={tab.label}
              >
                <Icon size={19} aria-hidden="true" />
                {isActive && (
                  <div 
                    className="absolute left-[-12px] w-[3px] h-5 bg-brand-primary rounded-r-full shadow-[0_0_8px_var(--color-brand-primary)]" 
                  />
                )}
                
                {/* TOOLTIP */}
                <div aria-hidden="true" className="absolute left-14 bg-brand-sidebar text-app-text border border-brand-border px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest opacity-0 group-hover:opacity-100 pointer-events-none transition-all translate-x-[-8px] group-hover:translate-x-0 whitespace-nowrap z-50 shadow-xl">
                  {tab.label}
                </div>
              </button>
            );
          })}
        </nav>

        {/* Bottom Profile & Full Directory Trigger (Glued) */}
        <div className="flex flex-col items-center gap-2.5 shrink-0 pt-1">
           {currentUser ? (
             <div className="group relative flex items-center justify-center">
               <button
                 type="button"
                 onPointerDown={() => prefetchRoute('profile')}
                 onTouchStart={() => prefetchRoute('profile')}
                 onMouseEnter={() => prefetchRoute('profile')}
                 onClick={() => startTransition(() => navigate('/profile'))}
                 aria-label={`Open profile and account${currentUser.displayName ? ` for ${currentUser.displayName}` : ''}`}
                 aria-current={activeTab === 'profile' ? 'page' : undefined}
                 className="rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                 title="Open Profile"
               >
                 {currentUser.photoURL ? (
                   <img 
                     src={currentUser.photoURL} 
                     alt=""
                     aria-hidden="true"
                     className="w-9 h-9 rounded-full border border-brand-primary/30 hover:border-brand-primary transition-all object-cover" 
                   />
                 ) : (
                   <div aria-hidden="true" className="w-9 h-9 rounded-full bg-purple-700/80 border border-brand-primary/40 flex items-center justify-center text-sky-200 font-black text-xs hover:border-brand-primary transition-all shadow-md">
                     {(currentUser.displayName || currentUser.email || 'U').charAt(0).toUpperCase()}
                   </div>
                 )}
               </button>
               <button 
                 type="button"
                 onClick={handleLogout}
                 aria-label="Sign out"
                 className="absolute left-14 bottom-0 bg-brand-sidebar border border-brand-border px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest opacity-0 group-hover:opacity-100 focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 transition-all shadow-2xl text-red-400 whitespace-nowrap cursor-pointer z-50"
               >
                 Logout
               </button>
             </div>
           ) : (
             <button
               type="button"
               onClick={handleLogin}
               aria-label="Sign in to account"
               className="w-9 h-9 rounded-full bg-brand-primary/10 flex items-center justify-center text-brand-primary hover:bg-brand-primary hover:text-brand-depth transition-all group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
               title="Login / Account"
             >
                <UserIcon size={18} aria-hidden="true" />
             </button>
           )}
           <button 
             type="button"
             onClick={() => setIsSidebarOpen(true)}
             aria-label="Open full navigation menu"
             aria-expanded={isSidebarOpen}
             aria-controls="tour-mobile-drawer-content"
             className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-brand-primary hover:bg-white/5 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
             title="Open Full Directory"
           >
              <LayoutGrid size={19} aria-hidden="true" />
           </button>
        </div>
      </aside>

      {/* Desktop Fixed Sidebar Spacer (Guarantees layout offset without shifting) */}
      <div className={`${isKidsLocked ? 'hidden' : 'hidden md:block'} w-16 shrink-0 select-none pointer-events-none`} aria-hidden="true" />

      {/* Main Content Area */}
      <main id="main-content" tabIndex={-1} className="flex-1 relative flex flex-col z-10 min-w-0 w-full focus:outline-none">
        {/* Floating Point Popups (hidden from screen readers so they don't interrupt reading) */}
        <div aria-hidden="true" className="fixed top-24 right-8 z-[100] flex flex-col gap-2 pointer-events-none">
          <AnimatePresence>
            {pointPopups.map(p => (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, x: 20, scale: 0.5 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, y: -40, scale: 1.2 }}
                className="bg-brand-primary text-brand-depth px-4 py-2 rounded-full font-black text-xs shadow-xl shadow-brand-primary/20 flex items-center gap-2"
              >
                <Sparkles size={14} />
                +{p.amount} HASANAT
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Mobile Top Header (Optimized for All Phone Screens 320px–430px+) */}
        <header aria-label="Top navigation bar" className={`${isInAliyahMemorise || isKidsLocked ? 'hidden' : 'md:hidden fixed'} top-0 left-0 right-0 h-15 bg-[#fbfdfb]/95 dark:bg-brand-sidebar/98 border-b border-brand-border dark:border-white/10 px-3 sm:px-4 flex items-center justify-between gap-2 z-40 transform-gpu`}>
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button 
              type="button"
              id="tour-mobile-drawer-toggle"
              onClick={() => setIsSidebarOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={isSidebarOpen}
              aria-controls="tour-mobile-drawer-content"
              className="min-w-[38px] min-h-[38px] p-2 text-app-text-muted hover:text-app-text rounded-xl bg-slate-100/80 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 active:scale-95 transition-all cursor-pointer flex items-center justify-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              title="Open Navigation Menu"
            >
              <Menu size={19} className="text-app-text" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => navigate('/home')}
                aria-label="Habibi Sanctuary, go to Home"
                className="flex items-center gap-1.5 sm:gap-2 cursor-pointer min-w-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                <img
                  src="/habibi-emblem.png"
                  alt=""
                  aria-hidden="true"
                  className="w-7 h-7 object-contain shrink-0"
                />
                <span className="text-sm font-black text-app-text uppercase tracking-tight truncate">HABIBI</span>
              </button>
              {isRamadanActive && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate('/ramadan');
                  }}
                  className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/15 text-[9px] font-bold font-mono text-app-text-muted uppercase tracking-wider shrink-0 cursor-pointer"
                  title={`Ramadan Day ${ramadanStatus.ramadanDay} of 30`}
                >
                  RMD {ramadanStatus.ramadanDay}
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {/* Offline-First Mode Status Indicator */}
            <OfflineStatusIndicator compact />

            {/* Quiet Mobile Tour Guide Button */}
            <button 
              type="button"
              id="tour-mobile-guide-btn"
              onClick={() => setShowTour(true)}
              aria-label="Start guided tour"
              className="min-h-[36px] min-w-[36px] px-2 rounded-full text-app-text-muted hover:text-app-text hover:bg-slate-100 dark:hover:bg-white/[0.06] flex items-center justify-center gap-1 text-[10px] font-semibold transition-colors active:scale-95 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              title="Launch In-App Guided Tour"
            >
              <HelpCircle size={16} className="shrink-0" aria-hidden="true" />
            </button>

            {/* Light / Dark Mode Switch */}
            <button
              type="button"
              onClick={handleToggleColorMode}
              className="min-h-[36px] min-w-[36px] px-2 rounded-full text-app-text-muted hover:text-app-text hover:bg-slate-100 dark:hover:bg-white/[0.06] flex items-center justify-center transition-colors active:scale-95 cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {darkMode ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
            </button>

            {/* Quiet Hasanat Counter — full stats live in Profile */}
            <button
              type="button"
              onClick={() => navigate('/profile')}
              aria-label={`${hasanat.toLocaleString()} Hasanat points. View profile`}
              title="View stats & Hasanat in Profile"
              className="flex items-center gap-1 px-2 py-1.5 rounded-full text-app-text-muted hover:text-app-text hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
            >
              <span aria-hidden="true" className="text-[10px] text-brand-primary">★</span>
              <span className="text-[11px] font-semibold font-mono tabular-nums">{hasanat.toLocaleString()}</span>
            </button>
          </div>
        </header>

        {/* Desktop Header */}
        <header className={`${isInAliyahMemorise || isKidsLocked ? 'hidden' : 'hidden md:flex'} sticky top-0 z-30 shrink-0 h-20 items-center justify-between gap-4 px-5 lg:px-10 border-b border-brand-border bg-[#fbfdfb]/94 dark:bg-brand-depth/96 shadow-sm dark:shadow-none transform-gpu`}>
          <div className="flex items-center gap-3 lg:gap-5 flex-1 min-w-0">
             <button
               type="button"
               className="lg:hidden p-2 text-brand-primary shrink-0 cursor-pointer"
               onClick={() => setIsSidebarOpen(true)}
               aria-label="Open Navigation Menu"
             >
               <Menu size={24} />
             </button>
             <div className="hidden md:flex items-center gap-4 flex-1 min-w-0 max-w-md relative">
                <Search className="absolute left-4 text-brand-primary/70 pointer-events-none" size={16} />
                <input 
                  type="text" 
                  placeholder="Search Surah, Hadith, Adhkar, Duas, Names (Ctrl+K)..."
                  onClick={() => setShowUniversalSearch(true)}
                  className="w-full min-w-0 bg-brand-sidebar/70 dark:bg-white/5 border border-brand-border rounded-full pl-11 pr-12 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary/40 transition-all text-app-text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button 
                  onClick={toggleListening}
                  className={`absolute right-3 p-1.5 rounded-lg transition-all ${isListening ? 'text-brand-primary bg-brand-primary/10 animate-pulse' : 'text-app-text-dim hover:text-app-text'}`}
                  title="Voice Search"
                >
                  <Mic size={16} />
                </button>
             </div>
          </div>
          
          <div className="flex items-center gap-2.5 lg:gap-3 shrink-0">
             {/* Offline-First Mode Status Indicator */}
             <OfflineStatusIndicator />

             {currentUser && topUserId === currentUser.uid && (
                <div className="w-10 h-10 rounded-full border border-yellow-500 bg-yellow-500/10 flex items-center justify-center text-yellow-500 shadow-lg shadow-yellow-500/20" title="Habibi King">
                   <Crown size={18} />
                </div>
             )}
             <button 
                type="button"
                onClick={() => setShowHabibiVoiceModal(true)}
                aria-label="Open Habibi voice assistant"
                className="w-9 h-9 rounded-full border border-slate-200/80 dark:border-white/12 bg-slate-100/70 dark:bg-white/[0.04] flex items-center justify-center text-app-text-muted hover:text-app-text hover:bg-slate-200/70 dark:hover:bg-white/[0.08] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                title="Habibi Voice Assistant ('Habibi, show Qibla', etc.) [Alt+V]"
             >
                <Mic size={16} aria-hidden="true" />
             </button>
             <button 
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent('open_aliyah_app_guide'))}
                aria-label="Open offline app guide"
                className="w-9 h-9 rounded-full border border-slate-200/80 dark:border-white/12 bg-slate-100/70 dark:bg-white/[0.04] flex items-center justify-center text-app-text-muted hover:text-app-text hover:bg-slate-200/70 dark:hover:bg-white/[0.08] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                title="Offline App Guide"
             >
                <Compass size={16} aria-hidden="true" />
             </button>
             <button 
                type="button"
                onClick={() => setShowTour(true)}
                aria-label="Start guided tour"
                className="w-9 h-9 rounded-full border border-slate-200/80 dark:border-white/12 bg-slate-100/70 dark:bg-white/[0.04] flex items-center justify-center text-app-text-muted hover:text-app-text hover:bg-slate-200/70 dark:hover:bg-white/[0.08] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                title="Quick Guided Tour"
             >
                <HelpCircle size={16} aria-hidden="true" />
             </button>

             {/* Light / Dark Mode Switch */}
             <button
                type="button"
                onClick={handleToggleColorMode}
                className="h-9 px-3 rounded-full border border-slate-200/80 dark:border-white/12 bg-slate-100/70 dark:bg-white/[0.04] hover:bg-slate-200/70 dark:hover:bg-white/[0.08] flex items-center gap-1.5 text-app-text-muted hover:text-app-text font-semibold text-xs transition-colors cursor-pointer active:scale-95"
                title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
             >
                {darkMode ? <Sun size={15} /> : <Moon size={15} />}
                <span className="hidden lg:inline">{darkMode ? 'Light' : 'Dark'}</span>
             </button>

             {isRamadanActive && (
                <button
                  type="button"
                  onClick={() => navigate('/ramadan')}
                  className="h-9 px-3 rounded-full border border-slate-200/80 dark:border-white/15 bg-slate-100/70 dark:bg-white/[0.06] hover:bg-slate-200/70 dark:hover:bg-white/[0.1] flex items-center gap-1.5 text-app-text font-semibold text-xs transition-colors cursor-pointer shrink-0"
                  title="Open Ramadan Sanctuary & Daily Fasting Clock"
                >
                  <Moon size={13} className="shrink-0" />
                  <span className="font-mono tabular-nums">Ramadan {ramadanStatus.ramadanDay}/30</span>
                </button>
             )}

             <button
               type="button"
               onClick={() => navigate('/profile')}
               title="View stats, coins & rank in Profile"
               className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-app-text-muted hover:text-app-text hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
             >
                <span className="text-[10px] text-brand-primary">★</span>
                <span className="text-xs font-semibold font-mono tabular-nums">{hasanat.toLocaleString()}</span>
                <span className="text-[10px] opacity-60">· Lv {level}</span>
             </button>
          </div>
        </header>

      {/* Content Scroll Area */}
        <div className={`flex-1 min-w-0 ${isInAliyahMemorise || isKidsLocked ? 'pt-0 pb-0' : `pt-16 md:pt-0 ${isInAliyah || activeTab === 'firdaus-charity' ? 'md:pb-0 pb-24' : activeTab === 'chat' ? `md:pb-0 ${isChatKeyboardOpen ? 'pb-0' : 'pb-24'}` : 'md:pb-12 pb-36'}`}`}>
          <div className={
            ['/memorise', '/aliyah', '/aliyah-memorise', '/hifz', '/firdaus-charity', '/chat'].includes(location.pathname)
              ? 'w-full'
              : `max-w-6xl mx-auto md:p-10 ${isChatKeyboardOpen && activeTab === 'chat' ? 'px-2 py-1 sm:px-6 sm:py-3' : 'px-3 py-3 sm:px-6 sm:py-6'}`
          }>
            {currentUser && (
              <Suspense fallback={<RouteSkeletonFallback />}>
                <div key={location.pathname.split('/')[1] || 'home'} className="route-enter">
                  <Routes location={location}>
                    <Route path="/" element={<Navigate to="/home" replace />} />
                    <Route path="/home" element={
                      <HomeView 
                        onNavigate={handleNavigate} 
                        hasanat={hasanat} 
                        level={level} 
                        rank={rank} 
                        levelProgress={levelProgress}
                        versesRead={versesRead}
                        duaCount={duaCount}
                        streak={streak}
                        topUserId={topUserId}
                        currentUser={currentUser}
                        updateStreak={updateStreak}
                        addHasanat={addHasanat}
                        isPremium={isPremium || !trialExpired}
                        onShowPremium={() => setShowPremiumGateway(true)}
                      />
                    } />
                    <Route path="/resources" element={
                      <div id="tour-resources-container">
                        <ResourcesView 
                          selectedSurah={selectedSurah}
                          onSelectSurah={setSelectedSurah}
                          searchQuery={searchQuery}
                          setSearchQuery={setSearchQuery}
                          bookmarks={bookmarks}
                          onToggleBookmark={toggleBookmark}
                          selectedReciter={selectedReciter}
                          onReciterChange={setSelectedReciter}
                          selectedHadithCollection={selectedHadithCollection}
                          onHadithCollectionChange={setSelectedHadithCollection}
                          initialResId={initialResId}
                          addHasanat={addHasanat}
                          incrementDua={incrementDua}
                          incrementVerse={incrementVerse}
                          language={language}
                          isPremium={isPremium || !trialExpired}
                          onShowPremium={() => setShowPremiumGateway(true)}
                          currentUser={currentUser}
                          onQuranViewChange={setIsResourcesInQuran}
                        />
                      </div>
                    } />
                    <Route path="/market" element={
                      <div id="tour-market-container">
                        <MarketView 
                          searchQuery={searchQuery} 
                          setSearchQuery={setSearchQuery} 
                          currentUser={currentUser}
                          currentHasanat={hasanat}
                          onHasanatDeducted={(amt) => setHasanat(prev => Math.max(0, prev - amt))}
                          isPremium={isPremium}
                          onShowPremium={() => {
                            setPremiumGatewayFeature('Verified Seller Storefront (7-Day Free Trial Included)');
                            setShowPremiumGateway(true);
                          }}
                        />
                      </div>
                    } />
                    <Route path="/market/:productId" element={
                      <div id="tour-market-container">
                        <MarketView 
                          detailMode 
                          searchQuery={searchQuery} 
                          setSearchQuery={setSearchQuery} 
                          currentUser={currentUser}
                          currentHasanat={hasanat}
                          onHasanatDeducted={(amt) => setHasanat(prev => Math.max(0, prev - amt))}
                          isPremium={isPremium}
                          onShowPremium={() => {
                            setPremiumGatewayFeature('Verified Seller Storefront (7-Day Free Trial Included)');
                            setShowPremiumGateway(true);
                          }}
                        />
                      </div>
                    } />
                    <Route path="/bookmarks" element={
                      (isPremium || !trialExpired) ? (
                        <BookmarksView bookmarks={bookmarks} onRemoveBookmark={toggleBookmark} onNavigate={handleNavigate} />
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Sacred Bookmarks & Notes"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/leaderboard" element={
                      (isPremium || isAdmin || !trialExpired) ? (
                        <div id="tour-leaderboard-container">
                          <LeaderboardView 
                            searchQuery={searchQuery} 
                            setSearchQuery={setSearchQuery} 
                            currentUser={currentUser} 
                            currentHasanat={hasanat}
                            onHasanatDeducted={(amt) => setHasanat(prev => Math.max(0, prev - amt))}
                          />
                        </div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Hall of Fame"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/hall-of-fame" element={<Navigate to="/leaderboard" replace />} />
                    <Route path="/ramadan" element={
                      <div id="tour-ramadan-container">
                        <RamadanRouteView
                          prayerTimes={prayerTimes}
                          addHasanat={addHasanat}
                          onExitRamadanMode={() => {
                            setUserScopedItem('force-ramadan-mode', 'false', currentUser);
                            const s = getRamadanStatus();
                            if (s.isActualRamadan) {
                              setUserScopedItem('sanctuary_ramadan_exited_year', String(s.currentHijriYear), currentUser);
                            }
                            window.dispatchEvent(new CustomEvent('ramadan_mode_updated'));
                            navigate('/home');
                          }}
                        />
                      </div>
                    } />
                    <Route path="/profile" element={
                      <div id="tour-profile-container">
                        <ProfileView 
                          theme={theme}
                          setTheme={setTheme}
                          darkMode={darkMode} 
                          setDarkMode={setDarkMode} 
                          onLogout={handleLogout}
                          onAccountDeleted={executeLogout}
                          language={language} 
                          setLanguage={setLanguage} 
                          isHabibiKing={currentUser && topUserId === currentUser.uid}
                          currentUser={currentUser}
                          onShowPremium={() => setShowPremiumGateway(true)}
                        />
                      </div>
                    } />
                    <Route path="/admin" element={
                      <AdminRouteGuard currentUser={currentUser}>
                        <AdminView currentUser={currentUser} addHasanat={addHasanat} />
                      </AdminRouteGuard>
                    } />
                    <Route path="/settings" element={<div id="tour-settings-container"><SettingsView theme={theme} setTheme={setTheme} darkMode={darkMode} setDarkMode={setDarkMode} onLogout={handleLogout} onAccountDeleted={executeLogout} language={language} setLanguage={setLanguage} /></div>} />
                    <Route path="/settings/theme" element={
                      (isPremium || !trialExpired) ? (
                        <div id="tour-themes-container"><ThemeCustomizerView theme={theme} setTheme={setTheme} onBack={() => navigate('/settings')} /></div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Sanctuary Theme Customizer"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/settings')}
                          onClose={() => navigate('/settings')}
                        />
                      )
                    } />
                    <Route path="/themes" element={
                      (isPremium || !trialExpired) ? (
                        <div id="tour-themes-container"><ThemeCustomizerView theme={theme} setTheme={setTheme} onBack={() => navigate('/home')} /></div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Sanctuary Theme Customizer"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/notifications" element={<div id="tour-notifications-container"><NotificationsView /></div>} />
                    <Route path="/companion" element={
                      (isPremium || !trialExpired) ? (
                        <div id="tour-companion-container">
                          <CompanionView currentUser={currentUser} isPremium={isPremium || !trialExpired} onShowPremium={() => setShowPremiumGateway(true)} addHasanat={addHasanat} />
                        </div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Aliyah AI 24/7 Talk Pal"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/talk" element={
                      (isPremium || !trialExpired) ? (
                        <div id="tour-companion-container">
                          <CompanionView currentUser={currentUser} isPremium={isPremium || !trialExpired} onShowPremium={() => setShowPremiumGateway(true)} addHasanat={addHasanat} />
                        </div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Aliyah AI 24/7 Talk Pal"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/talk-pal" element={
                      (isPremium || !trialExpired) ? (
                        <div id="tour-companion-container">
                          <CompanionView currentUser={currentUser} isPremium={isPremium || !trialExpired} onShowPremium={() => setShowPremiumGateway(true)} addHasanat={addHasanat} />
                        </div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Aliyah AI 24/7 Talk Pal"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/premium" element={<PremiumView currentUser={currentUser} addHasanat={addHasanat} />} />
                    <Route path="/qibla" element={<div id="tour-qibla-container"><QiblaView addHasanat={addHasanat} incrementDua={incrementDua} /></div>} />
                    <Route path="/madina-landmarks" element={
                      <div id="tour-resources-container">
                        <ResourcesView 
                          selectedSurah={selectedSurah}
                          onSelectSurah={setSelectedSurah}
                          searchQuery={searchQuery}
                          setSearchQuery={setSearchQuery}
                          bookmarks={bookmarks}
                          onToggleBookmark={toggleBookmark}
                          selectedReciter={selectedReciter}
                          onReciterChange={setSelectedReciter}
                          selectedHadithCollection={selectedHadithCollection}
                          onHadithCollectionChange={setSelectedHadithCollection}
                          initialResId="madina_landmarks"
                          addHasanat={addHasanat}
                          incrementDua={incrementDua}
                          incrementVerse={incrementVerse}
                          language={language}
                          isPremium={isPremium || !trialExpired}
                          onShowPremium={() => setShowPremiumGateway(true)}
                          currentUser={currentUser}
                        />
                      </div>
                    } />
                    <Route path="/madinah-landmarks" element={
                      <div id="tour-resources-container">
                        <ResourcesView 
                          selectedSurah={selectedSurah}
                          onSelectSurah={setSelectedSurah}
                          searchQuery={searchQuery}
                          setSearchQuery={setSearchQuery}
                          bookmarks={bookmarks}
                          onToggleBookmark={toggleBookmark}
                          selectedReciter={selectedReciter}
                          onReciterChange={setSelectedReciter}
                          selectedHadithCollection={selectedHadithCollection}
                          onHadithCollectionChange={setSelectedHadithCollection}
                          initialResId="madina_landmarks"
                          addHasanat={addHasanat}
                          incrementDua={incrementDua}
                          incrementVerse={incrementVerse}
                          language={language}
                          isPremium={isPremium || !trialExpired}
                          onShowPremium={() => setShowPremiumGateway(true)}
                          currentUser={currentUser}
                        />
                      </div>
                    } />
                    <Route path="/madinah" element={
                      <div id="tour-resources-container">
                        <ResourcesView 
                          selectedSurah={selectedSurah}
                          onSelectSurah={setSelectedSurah}
                          searchQuery={searchQuery}
                          setSearchQuery={setSearchQuery}
                          bookmarks={bookmarks}
                          onToggleBookmark={toggleBookmark}
                          selectedReciter={selectedReciter}
                          onReciterChange={setSelectedReciter}
                          selectedHadithCollection={selectedHadithCollection}
                          onHadithCollectionChange={setSelectedHadithCollection}
                          initialResId="madina_landmarks"
                          addHasanat={addHasanat}
                          incrementDua={incrementDua}
                          incrementVerse={incrementVerse}
                          language={language}
                          isPremium={isPremium || !trialExpired}
                          onShowPremium={() => setShowPremiumGateway(true)}
                          currentUser={currentUser}
                        />
                      </div>
                    } />
                    <Route path="/babynames" element={
                      (isPremium || !trialExpired) ? (
                        <div id="tour-babynames-container">
                          <BabyNamesView onBack={() => navigate('/resources')} addHasanat={addHasanat} />
                        </div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Islamic Baby Names Generator"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/resources')}
                          onClose={() => navigate('/resources')}
                        />
                      )
                    } />
                    <Route path="/baby-names" element={
                      (isPremium || !trialExpired) ? (
                        <div id="tour-babynames-container">
                          <BabyNamesView onBack={() => navigate('/resources')} addHasanat={addHasanat} />
                        </div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Islamic Baby Names Generator"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/resources')}
                          onClose={() => navigate('/resources')}
                        />
                      )
                    } />
                    <Route path="/kids" element={
                      <div id="tour-kids-container">
                        <KidsSectionView
                          currentUser={currentUser}
                          isPremium={isPremium}
                          onShowPremium={() => {
                            setPremiumGatewayFeature('Kids AND Learn (Premium Family Videos)');
                            setShowPremiumGateway(true);
                          }}
                          onNavigate={(path) => navigate(path)}
                          onBack={() => navigate('/resources')}
                        />
                      </div>
                    } />
                    <Route path="/khatam" element={<Navigate to="/kids" replace />} />
                    <Route path="/memorise" element={
                      (isPremium || !trialExpired) ? (
                        <div id="tour-memorise-container">
                          <AliyahMemoriseView onBack={() => navigate('/resources')} addHasanat={addHasanat} isPremium={isPremium || !trialExpired} onShowPremium={() => setShowPremiumGateway(true)} currentUser={currentUser} />
                        </div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Aliyah Hifz & Memorization Studio"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/resources')}
                          onClose={() => navigate('/resources')}
                        />
                      )
                    } />
                    <Route path="/aliyah" element={
                      (isPremium || !trialExpired) ? (
                        <div id="tour-memorise-container">
                          <AliyahMemoriseView onBack={() => navigate('/resources')} addHasanat={addHasanat} isPremium={isPremium || !trialExpired} onShowPremium={() => setShowPremiumGateway(true)} currentUser={currentUser} />
                        </div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Aliyah Hifz & Memorization Studio"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/resources')}
                          onClose={() => navigate('/resources')}
                        />
                      )
                    } />
                    <Route path="/aliyah-memorise" element={
                      (isPremium || !trialExpired) ? (
                        <div id="tour-memorise-container">
                          <AliyahMemoriseView onBack={() => navigate('/resources')} addHasanat={addHasanat} isPremium={isPremium || !trialExpired} onShowPremium={() => setShowPremiumGateway(true)} currentUser={currentUser} />
                        </div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Aliyah Hifz & Memorization Studio"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/resources')}
                          onClose={() => navigate('/resources')}
                        />
                      )
                    } />
                    <Route path="/hifz" element={
                      (isPremium || !trialExpired) ? (
                        <div id="tour-memorise-container">
                          <AliyahMemoriseView onBack={() => navigate('/resources')} addHasanat={addHasanat} isPremium={isPremium || !trialExpired} onShowPremium={() => setShowPremiumGateway(true)} currentUser={currentUser} />
                        </div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Aliyah Hifz & Memorization Studio"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/resources')}
                          onClose={() => navigate('/resources')}
                        />
                      )
                    } />
                    <Route path="/coin-shop" element={
                      <CoinShopView
                        currentUser={currentUser}
                        currentHasanat={hasanat}
                        addHasanat={addHasanat}
                        onHasanatDeducted={(amt) => setHasanat(prev => Math.max(0, prev - amt))}
                        onBack={() => navigate(-1)}
                        setTheme={setTheme}
                      />
                    } />
                    <Route path="/coin_shop" element={<Navigate to="/coin-shop" replace />} />
                    <Route path="/coinshop" element={<Navigate to="/coin-shop" replace />} />
                    <Route path="/firdaus-charity" element={
                      <div id="tour-firdaus-container">
                        <FirdausCharityView
                          currentUser={currentUser}
                          addHasanat={addHasanat}
                          onBack={() => navigate(-1)}
                        />
                      </div>
                    } />
                    <Route path="/about-creators" element={<AboutCreatorsView onBack={() => navigate('/home')} addHasanat={addHasanat} />} />
                    <Route path="/about" element={<AboutCreatorsView onBack={() => navigate('/home')} addHasanat={addHasanat} />} />
                    <Route path="/creators" element={<AboutCreatorsView onBack={() => navigate('/home')} addHasanat={addHasanat} />} />
                    <Route path="/prayers" element={
                      <div id="tour-resources-container">
                        <ResourcesView 
                          selectedSurah={selectedSurah}
                          onSelectSurah={setSelectedSurah}
                          searchQuery={searchQuery}
                          setSearchQuery={setSearchQuery}
                          bookmarks={bookmarks}
                          onToggleBookmark={toggleBookmark}
                          selectedReciter={selectedReciter}
                          onReciterChange={setSelectedReciter}
                          selectedHadithCollection={selectedHadithCollection}
                          onHadithCollectionChange={setSelectedHadithCollection}
                          initialResId="prayer_times"
                          addHasanat={addHasanat}
                          incrementDua={incrementDua}
                          incrementVerse={incrementVerse}
                          language={language}
                          isPremium={isPremium || !trialExpired}
                          onShowPremium={() => setShowPremiumGateway(true)}
                          currentUser={currentUser}
                        />
                      </div>
                    } />
                    <Route path="/prayer_times" element={
                      <div id="tour-resources-container">
                        <ResourcesView 
                          selectedSurah={selectedSurah}
                          onSelectSurah={setSelectedSurah}
                          searchQuery={searchQuery}
                          setSearchQuery={setSearchQuery}
                          bookmarks={bookmarks}
                          onToggleBookmark={toggleBookmark}
                          selectedReciter={selectedReciter}
                          onReciterChange={setSelectedReciter}
                          selectedHadithCollection={selectedHadithCollection}
                          onHadithCollectionChange={setSelectedHadithCollection}
                          initialResId="prayer_times"
                          addHasanat={addHasanat}
                          incrementDua={incrementDua}
                          incrementVerse={incrementVerse}
                          language={language}
                          isPremium={isPremium || !trialExpired}
                          onShowPremium={() => setShowPremiumGateway(true)}
                          currentUser={currentUser}
                        />
                      </div>
                    } />
                    <Route path="/prayer-times" element={
                      <div id="tour-resources-container">
                        <ResourcesView 
                          selectedSurah={selectedSurah}
                          onSelectSurah={setSelectedSurah}
                          searchQuery={searchQuery}
                          setSearchQuery={setSearchQuery}
                          bookmarks={bookmarks}
                          onToggleBookmark={toggleBookmark}
                          selectedReciter={selectedReciter}
                          onReciterChange={setSelectedReciter}
                          selectedHadithCollection={selectedHadithCollection}
                          onHadithCollectionChange={setSelectedHadithCollection}
                          initialResId="prayer_times"
                          addHasanat={addHasanat}
                          incrementDua={incrementDua}
                          incrementVerse={incrementVerse}
                          language={language}
                          isPremium={isPremium || !trialExpired}
                          onShowPremium={() => setShowPremiumGateway(true)}
                          currentUser={currentUser}
                        />
                      </div>
                    } />
                    <Route path="/prayertimes" element={
                      <div id="tour-resources-container">
                        <ResourcesView 
                          selectedSurah={selectedSurah}
                          onSelectSurah={setSelectedSurah}
                          searchQuery={searchQuery}
                          setSearchQuery={setSearchQuery}
                          bookmarks={bookmarks}
                          onToggleBookmark={toggleBookmark}
                          selectedReciter={selectedReciter}
                          onReciterChange={setSelectedReciter}
                          selectedHadithCollection={selectedHadithCollection}
                          onHadithCollectionChange={setSelectedHadithCollection}
                          initialResId="prayer_times"
                          addHasanat={addHasanat}
                          incrementDua={incrementDua}
                          incrementVerse={incrementVerse}
                          language={language}
                          isPremium={isPremium || !trialExpired}
                          onShowPremium={() => setShowPremiumGateway(true)}
                          currentUser={currentUser}
                        />
                      </div>
                    } />
                    <Route path="/athan" element={
                      <div id="tour-resources-container">
                        <ResourcesView 
                          selectedSurah={selectedSurah}
                          onSelectSurah={setSelectedSurah}
                          searchQuery={searchQuery}
                          setSearchQuery={setSearchQuery}
                          bookmarks={bookmarks}
                          onToggleBookmark={toggleBookmark}
                          selectedReciter={selectedReciter}
                          onReciterChange={setSelectedReciter}
                          selectedHadithCollection={selectedHadithCollection}
                          onHadithCollectionChange={setSelectedHadithCollection}
                          initialResId="prayer_times"
                          addHasanat={addHasanat}
                          incrementDua={incrementDua}
                          incrementVerse={incrementVerse}
                          language={language}
                          isPremium={isPremium || !trialExpired}
                          onShowPremium={() => setShowPremiumGateway(true)}
                          currentUser={currentUser}
                        />
                      </div>
                    } />
                    <Route path="/adhan" element={
                      <div id="tour-resources-container">
                        <ResourcesView 
                          selectedSurah={selectedSurah}
                          onSelectSurah={setSelectedSurah}
                          searchQuery={searchQuery}
                          setSearchQuery={setSearchQuery}
                          bookmarks={bookmarks}
                          onToggleBookmark={toggleBookmark}
                          selectedReciter={selectedReciter}
                          onReciterChange={setSelectedReciter}
                          selectedHadithCollection={selectedHadithCollection}
                          onHadithCollectionChange={setSelectedHadithCollection}
                          initialResId="prayer_times"
                          addHasanat={addHasanat}
                          incrementDua={incrementDua}
                          incrementVerse={incrementVerse}
                          language={language}
                          isPremium={isPremium || !trialExpired}
                          onShowPremium={() => setShowPremiumGateway(true)}
                          currentUser={currentUser}
                        />
                      </div>
                    } />
                    <Route path="/prayers-guide" element={<FiveDailyPrayersView onBack={() => navigate('/home')} addHasanat={addHasanat} />} />
                    <Route path="/five-prayers" element={<FiveDailyPrayersView onBack={() => navigate('/home')} addHasanat={addHasanat} />} />
                    <Route path="/pillars" element={
                      (isPremium || !trialExpired) ? (
                        <FivePillarsView onBack={() => navigate('/home')} addHasanat={addHasanat} />
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="5 Sacred Pillars of Islam Deep Study"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/five-pillars" element={
                      (isPremium || !trialExpired) ? (
                        <FivePillarsView onBack={() => navigate('/home')} addHasanat={addHasanat} />
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="5 Sacred Pillars of Islam Deep Study"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/arkan" element={
                      (isPremium || !trialExpired) ? (
                        <FivePillarsView onBack={() => navigate('/home')} addHasanat={addHasanat} />
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="5 Sacred Pillars of Islam Deep Study"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/ummah" element={
                      (isPremium || !trialExpired) ? (
                        <div id="tour-ummah-container">
                          <UmmahHubView searchQuery={searchQuery} setSearchQuery={setSearchQuery} addHasanat={addHasanat} isPremium={isPremium || !trialExpired} onShowPremium={() => setShowPremiumGateway(true)} />
                        </div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Global Ummah Hub & Audio Circles"
                          onUnlocked={() => {
                            setIsPremium(true);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => setShowPremiumGateway(true)}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/chat" element={<div id="tour-chat-container" className="w-full min-w-0"><ChatView currentUser={currentUser} isPremium={isPremium || !trialExpired} searchQuery={searchQuery} setSearchQuery={setSearchQuery} addHasanat={addHasanat} onShowPremium={() => { setPremiumGatewayFeature('Business & 48h Chat Retention'); setShowPremiumGateway(true); }} /></div>} />
                    <Route path="/feed" element={
                      (isPremium || !trialExpired) ? (
                        <div id="tour-feed-container">
                          <FeedView addHasanat={addHasanat} isPremium={isPremium || !trialExpired} onShowPremium={() => setShowPremiumGateway(true)} />
                        </div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Noor Talk Community Feed & Stories"
                          onUnlocked={() => {
                            const updated = trialService.getStatus(currentUser);
                            setTrialState(updated);
                            setIsPremium(updated.isPremium);
                            setSubscriptionTier(updated.tier);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => {
                            setPremiumGatewayFeature('Noor Talk Community Feed & Stories');
                            setShowPremiumGateway(true);
                          }}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/noortalk" element={
                      (isPremium || !trialExpired) ? (
                        <div id="tour-feed-container">
                          <FeedView addHasanat={addHasanat} isPremium={isPremium || !trialExpired} onShowPremium={() => setShowPremiumGateway(true)} />
                        </div>
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Noor Talk Community Feed & Stories"
                          onUnlocked={() => {
                            const updated = trialService.getStatus(currentUser);
                            setTrialState(updated);
                            setIsPremium(updated.isPremium);
                            setSubscriptionTier(updated.tier);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => {
                            setPremiumGatewayFeature('Noor Talk Community Feed & Stories');
                            setShowPremiumGateway(true);
                          }}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/wisdom" element={
                      (isPremium || !trialExpired) ? (
                        <IslamicWisdomView onBack={() => navigate('/resources')} addHasanat={addHasanat} currentUser={currentUser} isPremium={isPremium || !trialExpired} onShowPremium={() => setShowPremiumGateway(true)} onOpenAdmin={() => navigate('/admin')} searchQuery={searchQuery} />
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Islamic Wisdom & Teachings"
                          onUnlocked={() => {
                            const updated = trialService.getStatus(currentUser);
                            setTrialState(updated);
                            setIsPremium(updated.isPremium);
                            setSubscriptionTier(updated.tier);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => {
                            setPremiumGatewayFeature('Islamic Wisdom & Teachings');
                            setShowPremiumGateway(true);
                          }}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/islamic-wisdom" element={
                      (isPremium || !trialExpired) ? (
                        <IslamicWisdomView onBack={() => navigate('/resources')} addHasanat={addHasanat} currentUser={currentUser} isPremium={isPremium || !trialExpired} onShowPremium={() => setShowPremiumGateway(true)} onOpenAdmin={() => navigate('/admin')} searchQuery={searchQuery} />
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Islamic Wisdom & Teachings"
                          onUnlocked={() => {
                            const updated = trialService.getStatus(currentUser);
                            setTrialState(updated);
                            setIsPremium(updated.isPremium);
                            setSubscriptionTier(updated.tier);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => {
                            setPremiumGatewayFeature('Islamic Wisdom & Teachings');
                            setShowPremiumGateway(true);
                          }}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/islamic_wisdom" element={
                      (isPremium || !trialExpired) ? (
                        <IslamicWisdomView onBack={() => navigate('/resources')} addHasanat={addHasanat} currentUser={currentUser} isPremium={isPremium || !trialExpired} onShowPremium={() => setShowPremiumGateway(true)} onOpenAdmin={() => navigate('/admin')} searchQuery={searchQuery} />
                      ) : (
                        <TrialExpiredPaywallModal
                          currentUser={currentUser}
                          featureName="Islamic Wisdom & Teachings"
                          onUnlocked={() => {
                            const updated = trialService.getStatus(currentUser);
                            setTrialState(updated);
                            setIsPremium(updated.isPremium);
                            setSubscriptionTier(updated.tier);
                            setPremiumActivatedAt(new Date());
                          }}
                          onOpenFullGateway={() => {
                            setPremiumGatewayFeature('Islamic Wisdom & Teachings');
                            setShowPremiumGateway(true);
                          }}
                          onContinueFree={() => navigate('/home')}
                          onClose={() => navigate('/home')}
                        />
                      )
                    } />
                    <Route path="/khatam-journey" element={<Navigate to="/kids" replace />} />
                    <Route path="/khatam_journey" element={<Navigate to="/kids" replace />} />
                    <Route path="/payment-success" element={<div className="py-20 text-center text-app-text text-sm font-bold">Confirming your Sanctuary Pass...</div>} />
                    <Route path="/payment/success" element={<div className="py-20 text-center text-app-text text-sm font-bold">Confirming your Sanctuary Pass...</div>} />
                    <Route path="/paytrust/success" element={<div className="py-20 text-center text-app-text text-sm font-bold">Confirming your Sanctuary Pass...</div>} />
                    <Route path="*" element={<Navigate to="/home" replace />} />
                  </Routes>
                </div>
              </Suspense>
            )}
          </div>
        </div>
      </main>

      {/* Right Rail: Quick Actions - Desktop */}
      <aside className="hidden xl:flex sticky top-0 h-screen shrink-0 w-20 bg-brand-sidebar border-l border-brand-border flex-col items-center py-8 gap-8 z-30">
        {[
          { icon: LayoutGrid, color: 'text-brand-primary', bg: 'bg-brand-primary/10', title: 'Dashboard', action: () => navigate('/home') },
          { icon: SettingsIcon, color: 'text-slate-400', bg: 'bg-white/5', title: 'Atmosphere Studio', action: () => navigate('/settings/theme') }
        ].map((item, i) => (
          <button 
            key={i} 
            onClick={item.action}
            title={item.title}
            className={`w-12 h-12 rounded-full ${item.bg} flex items-center justify-center ${item.color} cursor-pointer hover:border hover:border-brand-primary/20 hover:scale-110 transition-all active:scale-95`}
          >
            <item.icon size={20} />
          </button>
        ))}
        <div className="mt-auto flex flex-col items-center gap-4 text-[10px] text-brand-primary/40 font-mono vertical-text tracking-widest">
           HABIBI • ISIS WRISTS
        </div>
      </aside>

      {/* Mobile Sidebar with Staggered Entrance */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setIsSidebarOpen(false)}
              className="fixed inset-0 bg-black/80 z-40 lg:hidden"
            />
            <motion.div 
              id="tour-mobile-drawer-content"
              role="dialog"
              aria-modal="true"
              aria-label="Navigation menu"
              initial={{ x: '-100%' }} 
              animate={{ x: 0 }} 
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed inset-y-0 left-0 w-80 bg-brand-sidebar z-50 p-8 lg:hidden border-r border-brand-border flex flex-col justify-between overflow-y-auto"
            >
               <div>
                 <div className="flex justify-between items-center mb-8">
                    <div className="flex items-center gap-3">
                      <img
                        src="/habibi-emblem.png"
                        alt=""
                        aria-hidden="true"
                        className="w-10 h-10 object-contain shrink-0 drop-shadow-md"
                      />
                      <h2 className="text-xl font-bold text-app-text uppercase tracking-tighter">HABIBI</h2>
                    </div>
                    <button type="button" onClick={() => setIsSidebarOpen(false)} aria-label="Close navigation menu" className="text-app-text-muted hover:text-app-text p-2 rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"><X size={22} aria-hidden="true" /></button>
                 </div>
                 <nav aria-label="Full navigation directory" className="space-y-1.5">
                   {drawerTabs.map((tab) => (
                     <button
                       key={tab.id}
                       type="button"
                       aria-current={activeTab === tab.id ? 'page' : undefined}
                       onClick={() => { navigate(`/${tab.id}`); setIsSidebarOpen(false); if (tab.id !== 'resources') setSelectedSurah(null); }}
                       className={`w-full flex items-center gap-4 px-4 py-3 rounded-2xl transition-colors duration-150 active:scale-[0.98] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${activeTab === tab.id ? 'bg-brand-primary/15 text-brand-primary border border-brand-border font-bold' : 'text-app-text-muted hover:text-app-text hover:bg-brand-primary/[0.06] font-medium'}`}
                     >
                       <span>{tab.label}</span>
                     </button>
                   ))}
                 </nav>

                 <div className="mt-4 pt-4 border-t border-brand-border">
                   <button
                     type="button"
                     aria-expanded={isDrawerMoreOpen}
                     aria-controls="mobile-drawer-more-panel"
                     onClick={() => setIsDrawerMoreOpen((prev) => !prev)}
                     className="w-full min-h-[44px] flex items-center justify-between px-4 py-2.5 rounded-2xl bg-[#fbfdfb]/85 dark:bg-white/[0.04] hover:bg-brand-primary/[0.08] dark:hover:bg-white/[0.08] border border-brand-border text-app-text font-semibold text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                   >
                     <span>More</span>
                     <ChevronRight
                       size={17}
                       aria-hidden="true"
                       className={`text-brand-primary transition-transform duration-200 ${isDrawerMoreOpen ? 'rotate-90' : ''}`}
                     />
                   </button>

                   <AnimatePresence initial={false}>
                     {isDrawerMoreOpen && (
                       <motion.div
                         id="mobile-drawer-more-panel"
                         initial={{ opacity: 0, height: 0 }}
                         animate={{ opacity: 1, height: 'auto' }}
                         exit={{ opacity: 0, height: 0 }}
                         transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                         className="overflow-hidden"
                       >
                         <div className="pt-2.5 space-y-1.5">
                           <button
                             type="button"
                             aria-current={activeTab === 'resources' && (location.search.includes('resId=quran') || isResourcesInQuran) ? 'page' : undefined}
                             onClick={() => { navigate('/resources?resId=quran'); setIsSidebarOpen(false); }}
                             className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${activeTab === 'resources' && (location.search.includes('resId=quran') || isResourcesInQuran) ? 'bg-brand-primary/15 text-brand-primary border border-brand-border font-bold' : 'text-app-text-muted hover:text-app-text hover:bg-brand-primary/[0.06] font-medium'}`}
                           >
                             <BookOpen size={16} aria-hidden="true" />
                             <span>Quran Reader</span>
                           </button>
                           <button
                             type="button"
                             aria-current={activeTab === 'ramadan' ? 'page' : undefined}
                             onClick={() => { navigate('/ramadan'); setIsSidebarOpen(false); setSelectedSurah(null); }}
                             className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${activeTab === 'ramadan' ? 'bg-brand-primary/15 text-brand-primary border border-brand-border font-bold' : 'text-app-text-muted hover:text-app-text hover:bg-brand-primary/[0.06] font-medium'}`}
                           >
                             <Moon size={16} aria-hidden="true" />
                             <span>Ramadan Planner</span>
                           </button>
                           <button
                             type="button"
                             aria-current={activeTab === 'premium' ? 'page' : undefined}
                             onClick={() => { navigate('/premium'); setIsSidebarOpen(false); setSelectedSurah(null); }}
                             className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${activeTab === 'premium' ? 'bg-brand-primary/15 text-brand-primary border border-brand-border font-bold' : 'text-app-text-muted hover:text-app-text hover:bg-brand-primary/[0.06] font-medium'}`}
                           >
                             <Crown size={16} aria-hidden="true" />
                             <span>Premium</span>
                           </button>
                           <button
                             type="button"
                             aria-current={activeTab === 'profile' ? 'page' : undefined}
                             onClick={() => { navigate('/profile'); setIsSidebarOpen(false); setSelectedSurah(null); }}
                             className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${activeTab === 'profile' ? 'bg-brand-primary/15 text-brand-primary border border-brand-border font-bold' : 'text-app-text-muted hover:text-app-text hover:bg-brand-primary/[0.06] font-medium'}`}
                           >
                             <UserIcon size={16} aria-hidden="true" />
                             <span>Profile</span>
                           </button>
                           <button
                             type="button"
                             onClick={() => {
                               setIsSidebarOpen(false);
                               setShowPhoneDrawerModal(true);
                             }}
                             className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-colors cursor-pointer bg-emerald-600 hover:bg-emerald-500 text-white font-semibold border border-emerald-400/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                           >
                             <Phone size={16} aria-hidden="true" className="shrink-0" />
                             <span>
                               {getAuthProviderKind(auth.currentUser) === 'phone'
                                 ? 'Switch Phone Number'
                                 : 'Sign in with Phone'}
                             </span>
                           </button>
                           <button
                             type="button"
                             onClick={() => {
                               setIsSidebarOpen(false);
                               window.dispatchEvent(new CustomEvent('open_aliyah_app_guide'));
                             }}
                             className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm transition-colors cursor-pointer text-app-text-muted hover:text-app-text hover:bg-brand-primary/[0.06] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                           >
                             <Compass size={16} aria-hidden="true" />
                             <span>App Guide (Offline)</span>
                           </button>

                           <div className="mt-3 pt-3 border-t border-brand-border space-y-2.5 px-1">
                             <div className="flex items-center justify-between">
                               <span className="text-xs font-bold uppercase tracking-wider text-app-text-muted flex items-center gap-1.5">
                                 <Sparkles size={13} aria-hidden="true" className="text-brand-primary" />
                                 Text Size
                               </span>
                               <span className="text-[11px] font-bold text-brand-primary uppercase">
                                 {FONT_SIZE_OPTIONS.find(o => o.id === appFontSize)?.scale || '100%'}
                               </span>
                             </div>
                             <div className="grid grid-cols-2 gap-2">
                               {FONT_SIZE_OPTIONS.map((opt) => {
                                 const isActive = appFontSize === opt.id;
                                 return (
                                   <button
                                     key={opt.id}
                                     type="button"
                                     aria-pressed={isActive}
                                     onClick={() => {
                                       ThemeService.applyFontSize(opt.id);
                                       setAppFontSize(opt.id);
                                     }}
                                     className={`min-h-[42px] px-3 py-1.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                                       isActive
                                         ? 'bg-brand-primary/15 border-brand-primary text-brand-primary font-bold shadow-sm'
                                         : 'bg-[#fbfdfb]/85 dark:bg-white/5 border-brand-border text-app-text hover:bg-brand-primary/[0.06] dark:hover:bg-white/10 font-medium'
                                     }`}
                                   >
                                     <span className="text-xs truncate">{opt.label}</span>
                                     <span className="text-[10px] opacity-80 font-mono shrink-0">{opt.scale}</span>
                                   </button>
                                 );
                               })}
                             </div>
                           </div>

                           <div className="pt-2">
                             <SponsorsDrawerSection onCloseDrawer={() => setIsSidebarOpen(false)} />
                           </div>
                         </div>
                       </motion.div>
                     )}
                   </AnimatePresence>
                 </div>
               </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Heads-up Top Notification Toast Banner (Non-intrusive, sleek top banner) */}
      <HeadsUpNotification />

      {showTour && (
        <Suspense fallback={null}>
          <WalkthroughTour 
            isOpen={showTour} 
            onClose={() => setShowTour(false)} 
            onNavigate={handleNavigate} 
            addHasanat={addHasanat} 
            onOpenDrawer={setIsSidebarOpen}
            isDrawerOpen={isSidebarOpen}
            userId={currentUser?.uid}
            canAccessPremium={isPremium || isAdmin || !trialExpired}
          />
        </Suspense>
      )}

      {showIphoneGuidePopup && (
        <Suspense fallback={null}>
          <IphoneWebAppFloatingPrompt
            isOpen={showIphoneGuidePopup}
            hasPendingTour={pendingTourAfterGuide}
            onDismiss={() => {
              const uid = currentUser?.uid;
              setShowIphoneGuidePopup(false);
              if (uid) {
                try {
                  localStorage.setItem(`sanctuary_iphone_guide_seen_${uid}`, 'true');
                  localStorage.removeItem(`sanctuary_iphone_guide_pending_${uid}`);
                } catch {}
              }
              if (pendingTourAfterGuide) {
                setPendingTourAfterGuide(false);
                if (uid) {
                  try {
                    localStorage.setItem(`sanctuary_tour_completed_${uid}`, 'true');
                    localStorage.removeItem(`sanctuary_tour_pending_${uid}`);
                    localStorage.removeItem(`sanctuary_is_new_user_${uid}`);
                  } catch {}
                  if (
                    !uid.startsWith('local_') &&
                    !uid.startsWith('guest_') &&
                    !uid.startsWith('rest_') &&
                    !uid.startsWith('usr_')
                  ) {
                    setDoc(doc(db, 'users', uid), { tourCompleted: true }, { merge: true }).catch(() => {});
                  }
                }
                setShowTour(true);
              }
            }}
          />
        </Suspense>
      )}

      {/* Floating Offline Aliyah App Guide (lazy-loaded off initial bundle) */}
      <Suspense fallback={null}>
        <AliyahAppGuideBot
          activeSectionKey={`${location.pathname}:${initialResId || ''}`}
          onNavigate={handleNavigate}
          onStartTour={() => setShowTour(true)}
          hideIcon={
            isKidsLocked ||
            showTour ||
            showIphoneGuidePopup ||
            isSidebarOpen ||
            showSplash ||
            needsOnboarding ||
            (isChatKeyboardOpen && activeTab === 'chat') ||
            Boolean(activeAdhanAlert) ||
            Boolean(activeTahajjudAlert)
          }
        />
      </Suspense>

      {/* Adhan Caller Modal with sacred caller voice, dynamic imagery & Du'a */}
      {!!activeAdhanAlert && (
        <Suspense fallback={null}>
          <AdhanCallerModal 
            isOpen={!!activeAdhanAlert}
            onClose={() => setActiveAdhanAlert(null)}
            prayerName={activeAdhanAlert?.prayerName || 'Prayer'}
            prayerTime={activeAdhanAlert?.prayerTime}
            preferredAdhanId={activeAdhanAlert?.preferredAdhanId}
            previewOnly={Boolean(activeAdhanAlert?.previewOnly)}
            addHasanat={addHasanat}
            onNavigateToQibla={() => {
              setActiveAdhanAlert(null);
              navigate('/qibla');
            }}
          />
        </Suspense>
      )}

      {/* Tahajjud Vigil & Night Alarm Modal with Audio Chime & Du'a */}
      {!!activeTahajjudAlert && (
        <Suspense fallback={null}>
          <TahajjudAlarmModal
            isOpen={!!activeTahajjudAlert}
            onClose={() => {
              TahajjudAlarmService.stopAlarm();
              setActiveTahajjudAlert(null);
            }}
            onNavigateToAdhkar={() => {
              navigate('/resources');
              setInitialResId('adhkar');
            }}
            addHasanat={addHasanat}
            alarmInfo={activeTahajjudAlert || undefined}
          />
        </Suspense>
      )}

      {/* Universal Search Modal (Surahs, Hadiths, Adhkar, Duas, Names) */}
      {showUniversalSearch && (
        <Suspense fallback={null}>
          <UniversalSearchModal
            isOpen={showUniversalSearch}
            onClose={() => setShowUniversalSearch(false)}
            initialQuery={searchQuery}
            onNavigate={(tab, extra) => {
              if (tab === "resources") {
                navigate("/resources", { state: extra });
                if (extra?.resId) setInitialResId(extra.resId);
                if (extra?.selectedSurah) setSelectedSurah(extra.selectedSurah);
              } else {
                navigate("/" + tab, { state: extra });
              }
            }}
          />
        </Suspense>
      )}

      <GlobalQuranPlayerBar 
        isInSurahView={activeTab === 'resources' && !!selectedSurah}
        currentViewingSurahNumber={selectedSurah?.number || null}
        selectedReciter={selectedReciter}
        onReciterChange={setSelectedReciter}
        onOpenSurah={(surahObj) => {
          setInitialResId('quran');
          setSelectedSurah(surahObj);
          navigate('/resources', { state: { activeRes: 'quran', selectedSurah: surahObj } });
        }}
        isPremium={isPremium || !trialExpired}
        onShowPremium={() => setShowPremiumGateway(true)}
      />

      <GlobalNavigationControls
        isInQuran={
          location.pathname.startsWith('/quran') ||
          (activeTab === 'resources' && (Boolean(selectedSurah) || isResourcesInQuran))
        }
      />

      <Suspense fallback={null}>
        <UniversalShareModal />
      </Suspense>

      {/* Habibi Voice Assistant Modal with Voice Commands (e.g. 'Habibi, show Qibla', 'Habibi, open Tasbih') */}
      {showHabibiVoiceModal && (
        <Suspense fallback={null}>
          <HabibiVoiceAssistantModal
            isOpen={showHabibiVoiceModal}
            onClose={() => setShowHabibiVoiceModal(false)}
            onExecuteCommand={handleExecuteVoiceCommand}
          />
        </Suspense>
      )}

      {/* PayTrust Payment Status Banner */}
      <AnimatePresence>
        {playBillingNotice && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[320] w-[calc(100%-2rem)] max-w-md"
          >
            <div
              className={`px-4 py-3 rounded-2xl border backdrop-blur-xl shadow-2xl flex items-start justify-between gap-3 text-xs font-semibold ${
                playBillingNotice.tone === 'success'
                  ? 'bg-emerald-950/95 border-emerald-400/40 text-emerald-100'
                  : playBillingNotice.tone === 'info'
                  ? 'bg-sky-950/95 border-sky-400/40 text-sky-100'
                  : 'bg-rose-950/95 border-rose-400/40 text-rose-100'
              }`}
            >
              <span className="leading-relaxed">{playBillingNotice.message}</span>
              <button
                type="button"
                onClick={() => setPlayBillingNotice(null)}
                className="p-1 rounded-full bg-white/10 hover:bg-white/20 shrink-0 cursor-pointer"
                aria-label="Dismiss billing notice"
              >
                <X size={14} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pending PayTrust Verification Banner (Web & Android) */}
      <AnimatePresence>
        {pendingCheckoutPrompt && !isPremium && (
          <div className="fixed inset-0 z-[260] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md rounded-3xl bg-[#0B1726] border border-amber-400/35 p-6 shadow-2xl space-y-4 text-left"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                    PayTrust Checkout Verification
                  </span>
                  <h3 className="text-lg font-black text-sky-300">
                    {pendingCheckoutPrompt.title}
                  </h3>
                  <p className="text-xs text-sky-200 leading-relaxed">
                    Premium <strong className="text-amber-300">{pendingCheckoutPrompt.price} USD</strong> ({pendingCheckoutPrompt.daysGranted} Days) only activates once PayTrust confirms your payment. If payment is not confirmed, cancelled, or fails, Premium stays locked.
                  </p>
                  <p className="text-[10px] font-mono text-slate-400">
                    Ref: {pendingCheckoutPrompt.checkoutToken} • Auto-checking every 8s
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingCheckoutPrompt(null);
                    setCheckoutFeedback(null);
                  }}
                  className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-sky-200 hover:text-sky-100 cursor-pointer"
                  aria-label="Minimize checkout verification"
                >
                  <X size={16} />
                </button>
              </div>

              {checkoutFeedback && (
                <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/30 text-xs text-amber-200">
                  {checkoutFeedback}
                </div>
              )}

              <button
                type="button"
                disabled={checkoutCheckLoading}
                onClick={async () => {
                  setCheckoutCheckLoading(true);
                  setCheckoutFeedback(null);
                  try {
                    const res = await checkServerCheckoutStatus(pendingCheckoutPrompt.checkoutToken, {
                      uid: auth.currentUser?.uid || currentUser?.uid,
                      email: auth.currentUser?.email || currentUser?.email,
                    });
                    if (res?.status === 'paid' && res?.paid !== false && res?.activated !== false) {
                      applyConfirmedPayment({
                        txRef: res.transactionId || pendingCheckoutPrompt.checkoutToken,
                        amount: res.amount ?? pendingCheckoutPrompt.amount,
                        planId: res.planId ?? pendingCheckoutPrompt.planId,
                        tier: res.tier ?? pendingCheckoutPrompt.tier,
                        expiresAt: res.expiresAt,
                        activatedAt: res.activatedAt,
                        expectedUid: res.uid || pendingCheckoutPrompt?.uid,
                      });
                    } else if (res?.status === 'cancelled' || res?.status === 'failed') {
                      localStorage.removeItem(PENDING_CHECKOUT_KEY);
                      removeUserScopedItem(PENDING_CHECKOUT_KEY, auth.currentUser?.uid || currentUserRef.current?.uid);
                      setPendingCheckoutPrompt(null);
                      setPlayBillingNotice({
                        tone: 'error',
                        message:
                          res.rejectionReason ||
                          res.message ||
                          'PayTrust did not confirm your payment. Your Premium package was not activated.',
                      });
                    } else {
                      triggerReceiptShake();
                      setCheckoutFeedback(
                        res?.message ||
                          'Payment has not been confirmed by PayTrust yet. Complete checkout or submit your PayTrust receipt ID below.'
                      );
                    }
                  } finally {
                    setCheckoutCheckLoading(false);
                  }
                }}
                className="btn-3d btn-3d-aurora sheen-3d w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-brand-depth font-black text-xs uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {checkoutCheckLoading ? 'Checking PayTrust...' : 'Check PayTrust Confirmation'}
              </button>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (checkoutRefInput.trim().length < 6) {
                    triggerReceiptShake();
                    setCheckoutFeedback('Please enter a valid PayTrust receipt or transaction ID (6+ characters).');
                    return;
                  }
                  setCheckoutCheckLoading(true);
                  setCheckoutFeedback(null);
                  try {
                    const confirmRes = await verifyCheckoutWithReference(
                      pendingCheckoutPrompt.checkoutToken,
                      checkoutRefInput.trim()
                    );
                    if (confirmRes?.success && confirmRes.status === 'paid' && confirmRes.activated !== false) {
                      applyConfirmedPayment({
                        txRef: confirmRes.transactionId || checkoutRefInput.trim(),
                        amount: confirmRes.amount ?? pendingCheckoutPrompt.amount,
                        planId: confirmRes.planId ?? pendingCheckoutPrompt.planId,
                        tier: confirmRes.tier ?? pendingCheckoutPrompt.tier,
                        expiresAt: confirmRes.expiresAt,
                        activatedAt: confirmRes.activatedAt,
                        expectedUid: confirmRes.uid || pendingCheckoutPrompt?.uid,
                      });
                    } else if (confirmRes?.status === 'failed' || confirmRes?.status === 'cancelled') {
                      localStorage.removeItem(PENDING_CHECKOUT_KEY);
                      removeUserScopedItem(PENDING_CHECKOUT_KEY, auth.currentUser?.uid || currentUserRef.current?.uid);
                      setPendingCheckoutPrompt(null);
                      setPlayBillingNotice({
                        tone: 'error',
                        message:
                          confirmRes?.rejectionReason ||
                          confirmRes?.message ||
                          'PayTrust did not confirm this payment. Premium was not activated.',
                      });
                    } else if (confirmRes?.receiptSubmitted) {
                      setCheckoutFeedback(
                        confirmRes.message ||
                          'Receipt reference submitted! Waiting for PayTrust confirmation before Premium activates.'
                      );
                    } else {
                      triggerReceiptShake();
                      setCheckoutFeedback(
                        confirmRes?.message || 'Payment has not been confirmed by PayTrust yet. Premium was not activated.'
                      );
                    }
                  } finally {
                    setCheckoutCheckLoading(false);
                  }
                }}
                className="space-y-2 pt-2 border-t border-white/10"
              >
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  PayTrust Receipt / Transaction Reference
                </label>
                <div className={`flex gap-2 rounded-xl transition-all ${isShakingReceipt ? 'animate-shake-3d code-box-error-3d' : ''}`}>
                  <input
                    type="text"
                    value={checkoutRefInput}
                    onChange={(e) => setCheckoutRefInput(e.target.value)}
                    placeholder="Enter PayTrust Receipt ID..."
                    className="flex-1 px-3 py-2.5 rounded-xl bg-black/50 border border-white/15 text-xs text-sky-200 placeholder-slate-400 outline-none focus:border-amber-400 font-mono"
                  />
                  <button
                    type="submit"
                    disabled={checkoutCheckLoading}
                    className="btn-3d btn-3d-aurora px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#073763] font-black text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
                  >
                    Submit
                  </button>
                </div>
              </form>

              <button
                type="button"
                disabled={checkoutCheckLoading}
                onClick={async () => {
                  const token = pendingCheckoutPrompt.checkoutToken;
                  await cancelPendingCheckoutSession(token);
                  localStorage.removeItem(PENDING_CHECKOUT_KEY);
                  removeUserScopedItem(PENDING_CHECKOUT_KEY, auth.currentUser?.uid || currentUserRef.current?.uid);
                  setPendingCheckoutPrompt(null);
                  setCheckoutFeedback(null);
                  setPlayBillingNotice({
                    tone: 'error',
                    message: 'PayTrust checkout cancelled. Your Premium package was not activated.',
                  });
                }}
                className="w-full py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 font-bold text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                I Did Not Pay / Cancel Checkout
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Mobile Floating Bottom Navigation Dock (5 Calm Primary Tabs) */}
      <nav 
        id="tour-mobile-dock"
        aria-label="Mobile Navigation"
        aria-hidden={isInAliyah || isKidsLocked || isFullscreenOverlayOpen || isMarketCartOpen || (isChatKeyboardOpen && activeTab === 'chat')}
        className={`md:hidden fixed bottom-2.5 left-2.5 right-2.5 z-40 bg-[#fbfdfb]/95 dark:bg-brand-sidebar/98 border border-brand-border dark:border-white/10 rounded-2xl px-2 py-1.5 shadow-[0_-4px_24px_rgba(18,32,25,0.08)] dark:shadow-2xl dark:shadow-black/75 grid-cols-5 gap-1 pb-safe transform-gpu ${
          isInAliyah || isKidsLocked || isFullscreenOverlayOpen || isMarketCartOpen || (isChatKeyboardOpen && activeTab === 'chat') ? 'hidden' : 'grid'
        }`}
      >
        {[
          { id: 'home', label: 'Home', icon: Home, path: '/home' },
          { id: 'quran', label: 'Quran', icon: BookOpen, path: '/resources?resId=quran' },
          { id: 'resources', label: 'Library', icon: Compass, path: '/resources' },
          { id: 'companion', label: 'Aliyah AI', icon: Sparkles, path: '/companion' },
          { id: 'profile', label: 'Profile', icon: UserIcon, path: '/profile' }
        ].map((tab) => {
          const Icon = tab.icon;
          const isInQuranTab = activeTab === 'resources' && (location.search.includes('resId=quran') || isResourcesInQuran || Boolean(selectedSurah));
          const isActive =
            tab.id === 'quran'
              ? isInQuranTab
              : tab.id === 'resources'
              ? (activeTab === 'resources' && !isInQuranTab) || activeTab === 'bookmarks'
              : activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              id={`tour-nav-${tab.id}`}
              aria-label={tab.label}
              aria-current={isActive ? 'page' : undefined}
              onPointerDown={() => prefetchRoute(tab.id === 'quran' ? 'resources' : tab.id)}
              onTouchStart={() => prefetchRoute(tab.id === 'quran' ? 'resources' : tab.id)}
              onClick={() => {
                startTransition(() => {
                  if (tab.id === 'resources') {
                    setSelectedSurah(null);
                    navigate('/resources', { state: { resetRes: true } });
                  } else if (tab.id === 'quran') {
                    navigate('/resources?resId=quran');
                  } else {
                    setSelectedSurah(null);
                    navigate(tab.path);
                  }
                });
              }}
              className={`flex flex-col items-center justify-center min-h-[48px] py-1.5 px-1 rounded-xl transition-colors duration-100 active:scale-95 relative min-w-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                isActive 
                  ? 'text-brand-primary font-semibold bg-brand-primary/[0.10] dark:bg-white/[0.08]' 
                  : 'text-app-text-muted hover:text-app-text'
              }`}
            >
              <Icon size={19} strokeWidth={isActive ? 2.2 : 1.75} className="relative z-10 shrink-0" aria-hidden="true" />
              <span className="text-[10px] leading-tight mt-0.5 tracking-tight relative z-10 font-medium whitespace-nowrap truncate max-w-full">{tab.label}</span>
            </button>
          );
        })}
      </nav>
      <ConfirmDialog
        isOpen={showSignOutConfirm}
        title="Sign Out of Habibi Sanctuary?"
        message={"You stay signed in automatically across sessions so your prayers, progress, and alerts stay active.\n\nIf you sign out now, personal notifications on this device will pause until you sign back in."}
        confirmLabel="Yes, Sign Out"
        cancelLabel="Stay Signed In"
        variant="warning"
        isLoading={isSigningOut}
        onConfirm={executeLogout}
        onCancel={() => !isSigningOut && setShowSignOutConfirm(false)}
      />
      <PhoneAuthModal
        isOpen={showPhoneDrawerModal}
        onClose={() => setShowPhoneDrawerModal(false)}
        onSuccess={(user) => {
          if (user) {
            saveRememberedUser(user);
            setCurrentUser(user);
          }
          notificationService.notify(
            'Phone Sign-In',
            `Signed in with Phone${user?.phoneNumber || user?.displayName ? ` as ${user.phoneNumber || user.displayName}` : ''}.`,
            'system'
          );
        }}
      />
    </div>
  );
}

