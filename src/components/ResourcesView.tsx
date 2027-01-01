import { useState, useEffect, useRef, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Library, 
  BookOpen,
  Users,
  Compass,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  History,
  Calculator,
  Baby,
  Gamepad2,
  Clock,
  Moon,
  Star,
  MapPin,
  GraduationCap,
  Eye,
  Brain,
  ShoppingBag,
  Gem,
  BarChart3,
  CalendarDays,
  MessageCircle,
  Zap,
  Smartphone,
  Activity,
  Share2,
  Terminal,
  Bell,
  WifiOff,
  Mic,
  Search,
  ArrowRight,
  Copy,
  Check,
  Award,
  Heart,
  HeartHandshake,
  Sunrise,
  Landmark
} from 'lucide-react';
import { Surah, Ayah } from '../types.ts';
import { lazyWithRetry } from '../lib/lazyWithRetry.ts';
import { SanctuaryMedallionButton } from './SanctuaryMedallionIcons.tsx';
import { AdminConfigService } from '../services/adminConfigService.ts';

const QuranView = lazyWithRetry(() => import('./QuranView.tsx'));
const HadithLibraryView = lazyWithRetry(() => import('./HadithLibraryView.tsx'));
const FeedView = lazyWithRetry(() => import('./FeedView.tsx'));
const ToolsView = lazyWithRetry(() => import('./ToolsView.tsx'));
const AdhkarView = lazyWithRetry(() => import('./AdhkarView.tsx'));
const MarriageDuasCategoryView = lazyWithRetry(() => import('./MarriageDuasCategoryView.tsx'));
const ZakatCalculator = lazyWithRetry(() => import('./ZakatCalculator.tsx'));
const IslamicGuides = lazyWithRetry(() => import('./IslamicGuides.tsx'));
const NamesOfAllahView = lazyWithRetry(() => import('./NamesOfAllahView.tsx'));
const BabyNamesView = lazyWithRetry(() => import('./BabyNamesView.tsx'));
const GamesView = lazyWithRetry(() => import('./GamesView.tsx'));
const HajjUmrahHub = lazyWithRetry(() => import('./HajjUmrahHub.tsx'));
const HajjGame3D = lazyWithRetry(() => import('./HajjGame3D.tsx'));
const PrayerTimesView = lazyWithRetry(() => import('./PrayerTimesView.tsx'));
const IslamicFinanceView = lazyWithRetry(() => import('./IslamicFinanceView.tsx'));
const NearbyMosquesMap = lazyWithRetry(() => import('./NearbyMosquesMap.tsx'));
const MadinaLandmarksView = lazyWithRetry(() => import('./MadinaLandmarksView.tsx'));
const QiblaView = lazyWithRetry(() => import('./QiblaView.tsx'));
const HijriCalendarView = lazyWithRetry(() => import('./HijriCalendarView.tsx'));
const AliyahMemoriseView = lazyWithRetry(() => import('./AliyahMemoriseView.tsx'));
const IslamicWisdomView = lazyWithRetry(() => import('./IslamicWisdomView.tsx'));
const FiveDailyPrayersView = lazyWithRetry(() => import('./FiveDailyPrayersView.tsx'));
const FivePillarsView = lazyWithRetry(() => import('./FivePillarsView.tsx'));
const TrialExpiredPaywallModal = lazyWithRetry(() => import('./TrialExpiredPaywallModal.tsx'), { optional: true });
const OfflineManagerView = lazyWithRetry(() => import('./OfflineManagerView.tsx'));
const NotificationsView = lazyWithRetry(() => import('./NotificationsView.tsx'));
const SanctuaryOSCore = lazyWithRetry(() => import('./SanctuaryOSCore.tsx'));
const ReadLaterQueueView = lazyWithRetry(() => import('./ReadLaterQueueView.tsx'));
const CoinShopView = lazyWithRetry(() => import('./CoinShopView.tsx'));
const FirdausCharityView = lazyWithRetry(() => import('./FirdausCharityView.tsx'));
const ImmersionFocusView = lazyWithRetry(() => import('./ImmersionFocusView.tsx'));

const prefetchedResourceIds = new Set<string>();
const RESOURCE_PREFETCHERS: Record<string, () => Promise<unknown>> = {
  quran: () => import('./QuranView.tsx'),
  hadith: () => import('./HadithLibraryView.tsx'),
  adhkar: () => import('./AdhkarView.tsx'),
  dua: () => import('./AdhkarView.tsx'),
  tasbih: () => import('./ToolsView.tsx'),
  tools: () => import('./ToolsView.tsx'),
  prayer_times: () => import('./PrayerTimesView.tsx'),
  prayers: () => import('./PrayerTimesView.tsx'),
  qibla: () => import('./QiblaView.tsx'),
  names: () => import('./NamesOfAllahView.tsx'),
  guides: () => import('./IslamicWisdomView.tsx'),
  wisdom: () => import('./IslamicWisdomView.tsx'),
  games: () => import('./GamesView.tsx'),
  hajj_umrah: () => import('./HajjUmrahHub.tsx'),
  hajj_game: () => import('./HajjGame3D.tsx'),
  mosques: () => import('./NearbyMosquesMap.tsx'),
  madina_landmarks: () => import('./MadinaLandmarksView.tsx'),
  zakat: () => import('./ZakatCalculator.tsx'),
  finance: () => import('./IslamicFinanceView.tsx'),
  babynames: () => import('./BabyNamesView.tsx'),
  calendar: () => import('./HijriCalendarView.tsx'),
  memorise: () => import('./AliyahMemoriseView.tsx'),
  five_prayers: () => import('./FiveDailyPrayersView.tsx'),
  five_pillars: () => import('./FivePillarsView.tsx'),
  marriage_duas: () => import('./MarriageDuasCategoryView.tsx'),
  offline: () => import('./OfflineManagerView.tsx'),
  readlater: () => import('./ReadLaterQueueView.tsx'),
  coin_shop: () => import('./CoinShopView.tsx'),
  firdaus_charity: () => import('./FirdausCharityView.tsx'),
  feed: () => import('./FeedView.tsx'),
  activity: () => import('./NotificationsView.tsx'),
  system: () => import('./SanctuaryOSCore.tsx'),
  mirror: () => import('./ImmersionFocusView.tsx'),
  immerse: () => import('./ImmersionFocusView.tsx'),
};
const IDLE_WARM_RESOURCES = [
  'quran',
  'memorise',
  'prayer_times',
  'qibla',
  'adhkar',
  'hadith',
  'tools',
  'names',
  'calendar',
  'mosques',
  'madina_landmarks',
  'hajj_umrah',
  'zakat',
  'finance',
  'babynames',
  'games',
  'guides',
  'five_prayers',
  'five_pillars',
  'marriage_duas',
  'firdaus_charity',
  'coin_shop',
  'offline',
  'readlater',
  'feed',
];

function prefetchResource(id: string) {
  if (prefetchedResourceIds.has(id)) return;
  const loader = RESOURCE_PREFETCHERS[id];
  if (!loader) return;
  prefetchedResourceIds.add(id);
  loader().catch(() => {
    prefetchedResourceIds.delete(id);
  });
}

import sanctuaryClockBg from '../assets/images/sanctuary_clock_bg_1795771954680.jpg';
import quranMushafBg from '../assets/images/resource_quran_mushaf_1795771954829.jpg';
import kaabaPilgrimageBg from '../assets/images/resource_kaaba_pilgrimage_1795771955872.jpg';
import duaTasbihBg from '../assets/images/resource_dua_tasbih_1795771956284.jpg';
import islamicGeometryBg from '../assets/images/resource_islamic_geometry_1795771957337.jpg';
import salamSoulBg from '../assets/images/salam_soul_bg_1783445291609.jpg';
import habibiFocusBg from '../assets/images/habibi_focus_splash_1786912886877.jpg';
import kaabaDuaBg from '../assets/images/kaaba_dua_theme_bg_1786900551467.jpg';
import splashLanternBg from '../assets/images/splash_lantern_bg_1786900537610.jpg';

interface ResourcesViewProps {
  selectedSurah: Surah | null;
  onSelectSurah: (surah: Surah | null) => void;
  searchQuery: string;
  bookmarks: Ayah[];
  onToggleBookmark: (ayah: Ayah) => void;
  selectedReciter: number;
  onReciterChange: (id: number) => void;
  selectedHadithCollection: string;
  onHadithCollectionChange: (id: string) => void;
  initialResId?: TabType | null;
  addHasanat: (amount: number) => void;
  incrementDua: () => void;
  incrementVerse: () => void;
  language: string;
  setSearchQuery: (q: string) => void;
  isPremium: boolean;
  onShowPremium: () => void;
  currentUser: any;
  onQuranViewChange?: (inQuran: boolean) => void;
}

type TabType = 'quran' | 'hadith' | 'feed' | 'noortalk' | 'tools' | 'dua' | 'names' | 'halal' | 'calendar' | 'adhkar' | 'zakat' | 'guides' | 'wisdom' | 'islamic_wisdom' | 'babynames' | 'names_old' | 'games' | 'prayer_times' | 'tasbih' | 'qibla' | 'kids' | 'khatam' | 'khatam_journey' | 'mosques' | 'madina_landmarks' | 'madinah_landmarks' | 'learn' | 'immerse' | 'memorise' | 'coin_shop' | 'firdaus_charity' | 'mirror' | 'finance' | 'library' | 'calendar_view' | 'market' | 'chat' | 'companion' | 'mobile' | 'offline' | 'readlater' | 'read_later' | 'hajj_umrah' | 'hajj_game' | 'anatomy' | 'system' | 'marriage_duas' | 'dua_categories' | 'five_prayers' | 'prayers_guide' | 'prayers' | 'five_pillars' | 'pillars' | 'arkan';

export default function ResourcesView({
  selectedSurah,
  onSelectSurah,
  searchQuery,
  bookmarks,
  onToggleBookmark,
  selectedReciter,
  onReciterChange,
  selectedHadithCollection,
  onHadithCollectionChange,
  initialResId,
  addHasanat,
  incrementDua,
  incrementVerse,
  language,
  setSearchQuery,
  isPremium,
  onShowPremium,
  currentUser,
  onQuranViewChange
}: ResourcesViewProps) {
  const [activeRes, setActiveRes] = useState<TabType | null>(initialResId || null);
  const [isListening, setIsListening] = useState(false);
  const [selectedAnatomyTab, setSelectedAnatomyTab] = useState<'map' | 'navigation' | 'conservatory' | 'rewards' | 'market' | 'auth'>('map');
  const [copyStatus, setCopyStatus] = useState<string>('Copy Developer Prompt');
  const [lockedFeatureModal, setLockedFeatureModal] = useState<string | null>(null);
  const [adhkarCategory, setAdhkarCategory] = useState<string>('all');
  const [adhkarAutoplay, setAdhkarAutoplay] = useState<boolean>(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const toggleGroup = (title: string) => {
    setExpandedGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };
  const recognitionRef = useRef<any>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const FREE_RESOURCE_IDS = [
    'qibla',
    'prayer_times',
    'prayers',
    'athan',
    'adhan',
    'prayertimes',
    'prayer-times',
    'five_prayers',
    'prayers_guide',
    'tasbih',
    'tools',
    'calendar',
    'calendar_view',
    'adhkar',
    'marriage_duas',
    'dua_categories',
    'quran',
    'chat',
    'offline',
    'readlater',
    'read_later',
    'creators',
    'about-creators',
    'about',
    'activity',
    'notifications',
    'system',
    'mosques',
    'madina_landmarks',
    'madinah_landmarks',
    'games',
    'coin_shop',
    'firdaus_charity',
    'firdaus',
  ];

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setSearchQuery(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => setIsListening(false);
      recognitionRef.current.onend = () => setIsListening(false);
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  useEffect(() => {
    const searchParams = new URLSearchParams(location.search || '');
    const queryRes = searchParams.get('resId');
    const queryCategory = searchParams.get('category');
    const queryAutoplay = searchParams.get('autoplay') === 'true';

    const stateCategory = (location.state as any)?.category;
    const stateAutoplay = Boolean((location.state as any)?.autoplay);

    const effectiveCategory = queryCategory || stateCategory;
    if (effectiveCategory) {
      setAdhkarCategory(effectiveCategory);
    }
    if (queryAutoplay || stateAutoplay) {
      setAdhkarAutoplay(true);
    }

    if (location.state?.resetRes && !queryRes) {
      setActiveRes(null);
      onSelectSurah(null);
      return;
    }
    const rawTarget = queryRes || initialResId || location.state?.activeRes;
    if (rawTarget) {
      let target = rawTarget;
      if (rawTarget === 'prayers' || rawTarget === 'prayer_times' || rawTarget === 'prayer-times' || rawTarget === 'prayertimes' || rawTarget === 'athan' || rawTarget === 'adhan') {
        target = 'prayer_times';
      }
      if (!isPremium && !FREE_RESOURCE_IDS.includes(target)) {
        setLockedFeatureModal(target);
        setActiveRes(null);
      } else {
        setActiveRes(target as TabType);
        if (target === 'quran' && location.state?.selectedSurah) {
          onSelectSurah(location.state.selectedSurah);
        }
      }
    }
  }, [initialResId, location.search, location.state, isPremium]);

  // Mid-session reactive lock: if subscription expires while a premium resource is open, lock immediately
  useEffect(() => {
    if (!isPremium && activeRes && !FREE_RESOURCE_IDS.includes(activeRes)) {
      setLockedFeatureModal(activeRes);
      setActiveRes(null);
      onSelectSurah(null);
    }
  }, [isPremium, activeRes]);

  useEffect(() => {
    const inQuran = activeRes === 'quran' || Boolean(selectedSurah);
    onQuranViewChange?.(inQuran);
    return () => {
      onQuranViewChange?.(false);
    };
  }, [activeRes, selectedSurah, onQuranViewChange]);

  // Gently warm the most-used Resources sub-views while browsing the hub
  useEffect(() => {
    if (activeRes) return;
    try {
      const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
      if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') return;
    } catch {}
    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;
    let idx = 0;

    const warmNext = () => {
      if (cancelled || idx >= IDLE_WARM_RESOURCES.length) return;
      const batch = IDLE_WARM_RESOURCES.slice(idx, idx + 2);
      idx += batch.length;
      for (const resId of batch) {
        prefetchResource(resId);
      }
      if (idx < IDLE_WARM_RESOURCES.length) {
        timerId = setTimeout(warmNext, 80);
      }
    };
    timerId = setTimeout(warmNext, 150);

    return () => {
      cancelled = true;
      if (timerId) clearTimeout(timerId);
    };
  }, [activeRes]);

  const categories = [
    {
      title: 'DAILY ESSENTIALS',
      pinned: true,
      cards: [
        { id: 'quran', title: 'Quran', arabic: 'القرآن الكريم', subtitle: '114 Surahs', icon: BookOpen, image: quranMushafBg },
        { id: 'memorise', title: 'Aliyah Memorise', arabic: 'التحفيظ', subtitle: 'Voice Hifz', icon: Brain, image: quranMushafBg },
        { id: 'prayer_times', title: 'Prayer Times', arabic: 'مواقيت الصلاة', subtitle: 'Adhan & Alerts', icon: Clock, image: sanctuaryClockBg },
        { id: 'qibla', title: 'Qibla Finder', arabic: 'اتجاه القبلة', subtitle: 'Direction Map', icon: Compass, image: kaabaDuaBg },
        { id: 'adhkar', title: 'Daily Duas', arabic: 'الأذكار والأدعية', subtitle: 'Morning & Evening', icon: Moon, image: duaTasbihBg },
        { id: 'mosques', title: 'Nearby Mosques', arabic: 'المساجد القريبة', subtitle: 'Local Masjids', icon: MapPin, image: kaabaPilgrimageBg },
      ]
    },
    {
      title: 'WORSHIP & LEARNING',
      pinned: false,
      cards: [
        { id: 'kids', title: 'Kids AND Learn', arabic: 'ركن الأطفال والتعلم', subtitle: '7-Day Free Trial', icon: Star, image: salamSoulBg, premium: false },
        { id: 'hadith', title: 'Hadith Library', arabic: 'مكتبة الحديث', subtitle: 'Authentic Sunnah', icon: Library, image: quranMushafBg, premium: true },
        { id: 'wisdom', title: 'Islamic Wisdom', arabic: 'الحكمة والتعليم', subtitle: 'Scholars & Notes', icon: GraduationCap, image: splashLanternBg },
        { id: 'five_pillars', title: '5 Pillars of Islam', arabic: 'أركان الإسلام', subtitle: 'Foundations', icon: Landmark, image: kaabaPilgrimageBg },
        { id: 'marriage_duas', title: 'Marriage & Family Duas', arabic: 'أدعية الزواج والأسرة', subtitle: 'Spousal Mercy', icon: Heart, image: kaabaDuaBg },
        { id: 'names', title: '99 Names', arabic: 'أسماء الله الحسنى', subtitle: 'Divine Attributes', icon: Sparkles, image: splashLanternBg },
        { id: 'tasbih', title: 'Tasbih Counter', arabic: 'المسبحة الذكية', subtitle: 'Dhikr Counter', icon: History, image: duaTasbihBg },
        { id: 'calendar', title: 'Hijri Calendar', arabic: 'التقويم الهجري', subtitle: 'Sacred Months', icon: CalendarDays, image: sanctuaryClockBg, premium: false },
        { id: 'immerse', title: 'Focus Mode', arabic: 'الخلوة الروحية', subtitle: 'Quiet Sanctuary', icon: Eye, image: habibiFocusBg },
      ]
    },
    {
      title: 'HAJJ, UMRAH & TRAVEL',
      pinned: false,
      cards: [
        { id: 'hajj_umrah', title: 'Hajj & Umrah Guide', arabic: 'دليل الحج والعمرة', subtitle: 'Sacred Steps', icon: MapPin, image: kaabaPilgrimageBg },
        { id: 'madina_landmarks', title: 'Madina Landmarks', arabic: 'معالم المدينة المنورة', subtitle: 'Ziyarah & Duas', icon: Landmark, image: kaabaDuaBg },
        { id: 'hajj_game', title: 'Pilgrimage Quest', arabic: 'رحلة الحج', subtitle: 'Interactive Map', icon: Gamepad2, image: kaabaDuaBg },
      ]
    },
    {
      title: 'GUIDES & LIFESTYLE',
      pinned: false,
      cards: [
        { id: 'market', title: 'Halal Market', arabic: 'السوق الحلال', subtitle: 'Shop & Suq', icon: ShoppingBag, image: islamicGeometryBg, premium: true },
        { id: 'zakat', title: 'Zakat Calculator', arabic: 'حاسبة الزكاة', subtitle: 'Nisab & Charity', icon: Calculator, image: islamicGeometryBg },
        { id: 'firdaus_charity', title: 'Firdaus Charity Hub', arabic: 'مؤسسة الفردوس الخيرية', subtitle: 'Live Drives & Giving', icon: HeartHandshake, image: kaabaDuaBg },
        { id: 'finance', title: 'Islamic Finance', arabic: 'التمويل الإسلامي', subtitle: 'Halal Wealth', icon: BarChart3, image: islamicGeometryBg, premium: true },
        { id: 'games', title: 'Ilm Games', arabic: 'ألعاب العلم', subtitle: 'Faith Quests', icon: Gamepad2, image: habibiFocusBg },
        { id: 'coin_shop', title: 'Coin Shop', arabic: 'متجر النور', subtitle: 'Noor Treasury', icon: Gem, image: splashLanternBg },
        { id: 'babynames', title: 'Baby Names', arabic: 'أسماء المواليد', subtitle: 'Islamic Origins', icon: Baby, image: salamSoulBg },
      ]
    },
    {
      title: 'SAVED & OFFLINE',
      pinned: false,
      cards: [
        { id: 'readlater', title: 'Read Later Queue', arabic: 'قائمة القراءة', subtitle: 'Saved Study', icon: Clock, image: salamSoulBg, premium: false },
        { id: 'offline', title: 'Offline Sanctuary', arabic: 'الوضع دون إنترنت', subtitle: 'Saved Audio', icon: WifiOff, image: islamicGeometryBg, premium: false },
        { id: 'creators', title: 'About App Creators', arabic: 'عن المطورين', subtitle: 'Vision & Team', icon: Heart, image: splashLanternBg, premium: false },
      ]
    }
  ];

  const handleCardClick = (id: string, title?: string) => {
    const isFree = FREE_RESOURCE_IDS.includes(id);
    if (!isPremium && !isFree) {
      setLockedFeatureModal(title || id);
      return;
    }
    if (id === 'chat') {
      navigate('/chat');
    } else if (id === 'companion') {
      navigate('/companion');
    } else if (id === 'creators' || id === 'about-creators') {
      navigate('/about-creators');
    } else if (id === 'market') {
      navigate('/market');
    } else if (id === 'coin_shop') {
      navigate('/coin-shop');
    } else if (id === 'firdaus_charity') {
      navigate('/firdaus-charity');
    } else if (id === 'feed' || id === 'noortalk') {
      setActiveRes('feed');
    } else if (id === 'wisdom' || id === 'islamic_wisdom' || id === 'islamic-wisdom' || id === 'guides') {
      setActiveRes('wisdom');
    } else if (id === 'kids' || id === 'khatam' || id === 'khatam_journey' || id === 'khatam-journey') {
      navigate('/kids');
    } else if (id === 'five_pillars' || id === 'pillars') {
      navigate('/pillars');
    } else if (id === 'five_prayers' || id === 'prayers_guide') {
      setActiveRes('five_prayers');
    } else if (id === 'prayer_times' || id === 'prayers' || id === 'athan' || id === 'adhan' || id === 'prayer-times') {
      setActiveRes('prayer_times');
    } else if (id === 'activity' || id === 'notifications') {
      setActiveRes('activity' as any);
    } else if (id === 'tasbih') {
      setActiveRes('tools');
    } else {
      setActiveRes(id as TabType);
    }
  };

  const MEDALLION_CARD_IDS = new Set([
    'names',
    'tasbih',
    'calendar',
    'immerse',
    'coin_shop',
    'babynames',
  ]);

  const ACTIVE_RES_LABELS: Record<string, string> = {
    feed: 'NoorTalk Community Feed',
    madina_landmarks: 'Madina Landmarks',
    madinah_landmarks: 'Madina Landmarks',
    memorise: 'Aliyah Memorise',
    adhkar: 'Daily Duas & Athkar',
    mosques: 'Nearby Mosques',
    tasbih: 'Tasbih Counter',
    tools: 'Tasbih Counter',
    immerse: 'Focus Mode',
    readlater: 'Read Later Queue',
    read_later: 'Read Later Queue',
    prayer_times: 'Prayer Times',
    qibla: 'Qibla Finder',
    kids: 'Kids AND Learn',
    system: 'App Diagnostics & Info',
    activity: 'Notifications & Activity',
    notifications: 'Notifications & Activity',
    marriage_duas: 'Marriage & Family Duas',
    hajj_umrah: 'Hajj & Umrah Guide',
    hajj_game: 'Pilgrimage Quest',
    babynames: 'Baby Names',
    coin_shop: 'Coin Shop',
    firdaus_charity: 'Firdaus Charity Hub',
    five_pillars: '5 Pillars of Islam',
    zakat: 'Zakat Calculator',
    names: '99 Names of Allah',
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const matchesCardQuery = (card: { title: string; subtitle?: string; arabic?: string }) => {
    if (!normalizedQuery) return true;
    return (
      card.title.toLowerCase().includes(normalizedQuery) ||
      (card.subtitle || '').toLowerCase().includes(normalizedQuery) ||
      (card.arabic || '').toLowerCase().includes(normalizedQuery)
    );
  };

  const isAdmin = AdminConfigService.isAdminUser(currentUser);
  const hasAnySearchMatch = categories.some((category) => category.cards.some(matchesCardQuery));

  return (
    <div className={activeRes === 'memorise' ? 'min-h-screen -mx-3 sm:-mx-6 -my-3 sm:-my-6 md:-m-10' : 'space-y-8 min-h-screen pb-32'}>
      {/* Header Container (Calm, minimal, airy) */}
      {!selectedSurah && activeRes !== 'memorise' && (
        <div
          className={
            activeRes === 'quran'
              ? 'py-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4'
              : 'rounded-2xl bg-white/95 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4'
          }
        >
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-center gap-3 sm:gap-4">
              {activeRes && (
                <button 
                  onClick={() => {
                    setActiveRes(null);
                    onSelectSurah(null);
                    if (location.search) {
                      navigate('/resources', { replace: true, state: { resetRes: true } });
                    }
                  }}
                  aria-label="Back to Library"
                  className="min-w-[40px] min-h-[40px] w-10 h-10 bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/15 border border-slate-200/80 dark:border-white/10 text-app-text rounded-full flex items-center justify-center transition-colors group shrink-0 cursor-pointer"
                >
                  <ChevronLeft size={20} className="group-hover:-translate-x-0.5 transition-transform" />
                </button>
              )}
              <div className="space-y-0.5 min-w-0">
                <h1 className="text-2xl sm:text-3xl font-bold text-app-text tracking-tight break-words">
                  {activeRes
                    ? ACTIVE_RES_LABELS[activeRes as string] || activeRes.charAt(0).toUpperCase() + activeRes.slice(1).replace(/_/g, ' ')
                    : 'Library'}
                </h1>
                <p className="text-app-text-muted text-xs sm:text-sm">
                  {activeRes === 'feed'
                    ? 'Share reflections and connect with the Ummah'
                    : activeRes === 'madina_landmarks' || (activeRes as string) === 'madinah_landmarks'
                    ? 'Interactive Ziyarah map with authentic Duas'
                    : activeRes === 'system'
                    ? 'Technical info and app diagnostics'
                    : activeRes
                    ? 'Sacred knowledge'
                    : 'Your 6 daily essentials, plus more below'}
                </p>
              </div>
            </div>
          </div>
          {!activeRes && (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 relative w-full sm:w-64 md:w-72">
                 <Search className="absolute left-3.5 text-slate-400" size={16} aria-hidden="true" />
                 <input 
                   type="search" 
                   aria-label="Search library features"
                   placeholder="Search library..."
                   className="w-full min-h-[42px] bg-slate-50 dark:bg-black/25 border border-slate-200/90 dark:border-white/10 rounded-xl pl-10 pr-11 py-2 text-xs focus:outline-none focus:border-slate-400 dark:focus:border-white/30 transition-colors text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                   value={searchQuery}
                   onChange={(e) => setSearchQuery(e.target.value)}
                 />
                 <button 
                   type="button"
                   onClick={toggleListening}
                   aria-label={isListening ? 'Stop voice search' : 'Search library by voice'}
                   aria-pressed={isListening}
                   className={`absolute right-2.5 p-1.5 rounded-lg transition-colors cursor-pointer ${isListening ? 'text-brand-primary bg-brand-primary/10' : 'text-slate-400 hover:text-app-text'}`}
                   title="Voice Search"
                 >
                   <Mic size={15} aria-hidden="true" />
                 </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Content Area */}
      <div className="px-0 sm:px-1 min-h-[70vh]">
         <AnimatePresence mode="popLayout" initial={false}>
            {!activeRes ? (
              <motion.div 
                key="dashboard-view"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                {normalizedQuery && (
                  <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
                    {(() => {
                      const count = categories.reduce((acc, cat) => acc + cat.cards.filter(matchesCardQuery).length, 0);
                      return `${count} ${count === 1 ? 'library item' : 'library items'} found for ${searchQuery}`;
                    })()}
                  </div>
                )}

                {categories.map((category) => {
                  const filteredCards = category.cards.filter(matchesCardQuery);
                  if (filteredCards.length === 0) return null;

                  const isPinned = Boolean((category as any).pinned);
                  const isOpen = isPinned || Boolean(normalizedQuery) || Boolean(expandedGroups[category.title]);
                  const sectionHeadingId = `library-section-${category.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

                  if (isPinned) {
                    return (
                      <section key={category.title} aria-labelledby={sectionHeadingId} className="space-y-4">
                        <div className="flex items-center justify-between px-0.5">
                          <h2 id={sectionHeadingId} className="text-[11px] font-semibold uppercase tracking-[0.16em] text-app-text-muted">
                            {category.title}
                          </h2>
                          <span className="text-[11px] text-app-text-muted">{filteredCards.length} essentials</span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                          {filteredCards.map((card, cardIdx) => {
                            const CardIcon = card.icon;
                            const isCardLocked = !isPremium && !FREE_RESOURCE_IDS.includes(card.id);
                            return (
                              <button
                                id={`tour-resource-${card.id}`}
                                key={`${category.title}-${card.id}-${cardIdx}`}
                                type="button"
                                aria-label={`${card.title}${card.subtitle ? `, ${card.subtitle}` : ''}${isCardLocked ? ', Premium feature' : ''}`}
                                onClick={() => handleCardClick(card.id, card.title)}
                                onPointerDown={() => prefetchResource(card.id)}
                                onTouchStart={() => prefetchResource(card.id)}
                                onMouseEnter={() => prefetchResource(card.id)}
                                className="group rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white dark:bg-white/[0.03] hover:border-slate-300 dark:hover:border-white/25 hover:bg-slate-50/70 dark:hover:bg-white/[0.05] p-4 sm:p-5 text-left transition-colors active:scale-[0.985] cursor-pointer flex flex-col justify-between gap-4 min-h-[116px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                              >
                                <div className="flex items-center justify-between gap-2 w-full">
                                  <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/[0.07] text-app-text flex items-center justify-center shrink-0">
                                    <CardIcon size={18} strokeWidth={1.8} />
                                  </div>
                                  {isCardLocked && <Star size={13} className="text-slate-400" />}
                                </div>
                                <div className="min-w-0 space-y-0.5">
                                  <h3 className="text-sm font-semibold text-app-text leading-snug truncate">
                                    {card.title}
                                  </h3>
                                  {card.subtitle && (
                                    <p className="text-[11px] text-app-text-muted truncate">
                                      {card.subtitle}
                                    </p>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    );
                  }

                  return (
                    <section
                      key={category.title}
                      aria-labelledby={sectionHeadingId}
                      className="rounded-2xl border border-slate-200/85 dark:border-white/10 bg-white/95 dark:bg-white/[0.02] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => toggleGroup(category.title)}
                        aria-expanded={isOpen}
                        className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-white/[0.04] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <h2 id={sectionHeadingId} className="text-xs font-semibold uppercase tracking-[0.14em] text-app-text truncate">
                            {category.title}
                          </h2>
                          <span className="text-[11px] font-mono text-app-text-muted">
                            {filteredCards.length}
                          </span>
                        </div>
                        <ChevronRight
                          size={16}
                          className={`text-app-text-muted shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-90' : ''}`}
                        />
                      </button>

                      {isOpen && (
                        <div className="px-4 sm:px-5 pb-4 pt-1 border-t border-slate-100 dark:border-white/[0.06]">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-2.5">
                            {filteredCards.map((card, cardIdx) => {
                              const CardIcon = card.icon;
                              const isCardLocked = !isPremium && !FREE_RESOURCE_IDS.includes(card.id);
                              return (
                                <button
                                  id={`tour-resource-${card.id}`}
                                  key={`${category.title}-${card.id}-${cardIdx}`}
                                  type="button"
                                  aria-label={`${card.title}${card.subtitle ? `, ${card.subtitle}` : ''}${isCardLocked ? ', Premium feature' : ''}`}
                                  onClick={() => handleCardClick(card.id, card.title)}
                                  onPointerDown={() => prefetchResource(card.id)}
                                  onTouchStart={() => prefetchResource(card.id)}
                                  onMouseEnter={() => prefetchResource(card.id)}
                                  className="group w-full rounded-xl border border-slate-200/70 dark:border-white/[0.08] bg-slate-50/60 dark:bg-white/[0.02] hover:bg-slate-100/80 dark:hover:bg-white/[0.05] hover:border-slate-300 dark:hover:border-white/20 px-3.5 py-3 text-left transition-colors cursor-pointer flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
                                >
                                  <div className="w-8 h-8 rounded-lg bg-white dark:bg-white/[0.06] border border-slate-200/70 dark:border-white/10 text-app-text-muted group-hover:text-app-text flex items-center justify-center shrink-0">
                                    <CardIcon size={16} strokeWidth={1.8} />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                      <h3 className="text-xs font-semibold text-app-text truncate">
                                        {card.title}
                                      </h3>
                                      {isCardLocked && <Star size={11} className="text-slate-400 shrink-0" />}
                                    </div>
                                    {card.subtitle && (
                                      <p className="text-[11px] text-app-text-muted truncate">
                                        {card.subtitle}
                                      </p>
                                    )}
                                  </div>
                                  <ChevronRight size={14} className="text-slate-400 shrink-0" />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </section>
                  );
                })}

                {/* Quiet pointer to Ummah Hub instead of duplicating community cards */}
                {!normalizedQuery && (
                  <button
                    type="button"
                    onClick={() => navigate('/ummah')}
                    className="w-full rounded-2xl border border-dashed border-slate-200 dark:border-white/12 px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
                  >
                    <span className="text-xs text-app-text-muted">
                      Looking for Chat, NoorTalk, or Halal Market? <span className="font-semibold text-app-text">Open Ummah Hub</span>
                    </span>
                    <ArrowRight size={15} className="text-app-text-muted shrink-0" />
                  </button>
                )}

                {!hasAnySearchMatch && (
                  <div className="py-14 text-center space-y-3">
                    <p className="text-sm font-medium text-app-text-muted">
                      No feature found matching &ldquo;{searchQuery}&rdquo;
                    </p>
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="min-h-[40px] px-5 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-white/[0.05] text-app-text text-xs font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-white/10 transition-colors"
                    >
                      Clear Search
                    </button>
                  </div>
                )}
              </motion.div>
            ) : (
              <motion.div
                key={activeRes + (selectedSurah ? '-surah' : '')}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3 }}
              >
                <Suspense
                  fallback={
                    <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
                      <div className="w-8 h-8 rounded-full border-2 border-brand-primary/30 border-t-brand-primary animate-spin" />
                      <span className="text-xs font-semibold tracking-wide">Loading...</span>
                    </div>
                  }
                >
                 {(activeRes as any) === 'system' && isAdmin && (
                    <SanctuaryOSCore 
                      currentUser={currentUser} 
                      onBack={() => setActiveRes(null)} 
                    />
                 )}
                 {activeRes === 'quran' && (
                   <QuranView 
                      selectedSurah={selectedSurah}
                      onSelectSurah={onSelectSurah}
                      searchQuery={searchQuery}
                      bookmarks={bookmarks}
                      onToggleBookmark={onToggleBookmark}
                      selectedReciter={selectedReciter}
                      onReciterChange={onReciterChange} isPremium={isPremium} onShowPremium={onShowPremium}
                      addHasanat={addHasanat}
                      incrementVerse={incrementVerse}
                      language={language}
                   />
                 )}
                 {activeRes === 'hadith' && (
                   <HadithLibraryView 
                      initialCollection={selectedHadithCollection}
                      onCollectionChange={onHadithCollectionChange}
                      searchQuery={searchQuery}
                      setSearchQuery={setSearchQuery}
                      addHasanat={addHasanat}
                   />
                 )}
                 {(activeRes as any) === 'anatomy' && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
                       <div className="bg-brand-sidebar/75 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-8">
                          <div className="flex flex-col md:flex-row items-center justify-between gap-6 pb-6 border-b border-white/10">
                             <div className="flex flex-col md:flex-row items-center gap-5">
                                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-brand-primary">
                                   <Terminal size={28} />
                                </div>
                                <div className="text-center md:text-left">
                                   <h2 className="text-3xl font-black text-white italic uppercase tracking-tighter">Grand Architect Map</h2>
                                   <p className="text-slate-500 font-bold uppercase text-[10px] tracking-widest font-sans">Sanctuary Application Layout & Specs</p>
                                </div>
                             </div>

                             <button 
                               onClick={() => {
                                 const ARCH_PROMPT = `=== THE SANCTUARY APP SYSTEM BLUEPRINT ===\n\n1. APP EMBEDDED SHELL & INTERACTION LAYERS\n- Bottom Menu Bar: Navigates persistent hubs featuring high-contrast active icons and premium haptic visual indicators:\n  * Library / Conservatory (Sacred knowledge hubs, Quran, Prayer Times, Ilm widgets)\n  * Faith Feed (Social dynamic feed, posts, reflection notes, likes)\n  * Chat sanctuary (User channels, automated messaging limits to real people, search directory)\n  * Aliyah Companion (Advanced GPT/Gemini-fueled personal counselor)\n  * Halal Market (Artifact list, peer-to-peer item exchange with Hasanat badge purchases)\n  * Profiles Profile (Onboarding gateway, stats, achievements, historical streaks)\n- Header Shell: UTC realtime indicator, Aura indicator, dynamic notification alert centers, and smart search integrations.\n\n2. SACRED RESOURCES HUB (CONSERVATORY)\n- Logical categorisation:\n  * DEEN: Quran Audio/text reader, prayer counters, digital tasbih string, offline tools.\n  * PILGRIMAGE: Hajj & Umrah Interactive Compass planner.\n  * PREMIUM: Islamic Finance monitors, Hadith comprehensive databases.\n  * COMMUNITY: Global chat networks, real-time feedback systems.\n  * SYSTEMS: Realtime background notification logs, event engines.\n\n3. HALAL BAZAAR & MERCHANTS\n- Custom peer listings utilizing secure local transactional models and virtual hasanat tokens.\n- Dynamic profile listings displaying seller trust, verification tags, and artifact properties.\n\n4. USER PROFILE & AUTHENTICATION PROTOCOLS\n- Real-time pre-onboarding adopting placeholder emails during organic guest navigation.\n- Safe local profile migrations executing one-way cryptographic transfer of user Hasanat & statistics.\n\n5. DATABASE SCHEMA (RELATIONAL SQL — POSTGRESQL / SQLITE WAL)\n- users: { uid, email, displayName, photoURL, hasanat, streak, onboardingCompleted }\n- rooms: { id, title, createdBy, updatedAt }\n- Server-verified Bearer sessions and parameterized SQL queries guarding personal records against unauthorized modifications.\n\n6. LEADERBOARDS & HARMONIC POINTS\n- Hall of Fame stream loading current user tallies.\n- Rewards calculated per-action (Verses read, Duas said, Prayers checked, Marketplace purchases).`;
                                 navigator.clipboard.writeText(ARCH_PROMPT);
                                 setCopyStatus('Copied Spec Prompt!');
                                 setTimeout(() => setCopyStatus('Copy Developer Prompt'), 2000);
                               }}
                               className="flex items-center gap-3 bg-brand-primary text-on-primary px-6 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:opacity-90 active:scale-95 transition-all w-full md:w-auto justify-center font-sans shadow-md"
                             >
                               {copyStatus === 'Copied Spec Prompt!' ? <Check size={14} /> : <Copy size={16} />}
                               {copyStatus}
                             </button>
                          </div>

                          {/* Anatomy Nav Segments */}
                          <div className="flex flex-wrap gap-5 border-b border-white/10 font-sans overflow-x-auto no-scrollbar">
                             {[
                               { id: 'map', label: 'Grand Blueprint' },
                               { id: 'navigation', label: 'Menu & Shell' },
                               { id: 'conservatory', label: 'Spiritual Hub' },
                               { id: 'rewards', label: 'Hasanat Engine' },
                               { id: 'market', label: 'Halal Bazaar' },
                               { id: 'auth', label: 'Auth & Database' }
                             ].map((tab) => (
                               <button
                                 key={tab.id}
                                 onClick={() => setSelectedAnatomyTab(tab.id as any)}
                                 className={`py-3 text-[11px] font-black uppercase tracking-wider border-b-2 -mb-[1px] transition-colors whitespace-nowrap ${selectedAnatomyTab === tab.id ? 'border-brand-primary text-brand-primary' : 'border-transparent text-slate-400 hover:text-white'}`}
                               >
                                 {tab.label}
                               </button>
                             ))}
                          </div>

                          {/* Selected Segment Spec Details */}
                          <div className="py-4 space-y-6 text-slate-200">
                             {selectedAnatomyTab === 'map' && (
                               <div className="space-y-6">
                                  <div className="flex items-center gap-3">
                                     <Sparkles size={18} className="text-brand-primary" />
                                     <h3 className="text-lg font-black text-white uppercase tracking-tight italic font-sans">Sanctuary Application Topology</h3>
                                  </div>
                                  <p className="text-slate-400 text-xs leading-relaxed font-sans">
                                    The architectural schema is built with persistent modular sections inside a high-contrast visual design framework. Below is the workflow pipeline mapping:
                                  </p>
                                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6 pt-4 border-t border-white/10">
                                     {[
                                       { step: '01', title: 'Interactive Shell', desc: 'Secure state trackers holding user authentication status and real-time offline synchronization buffers.' },
                                       { step: '02', title: 'Global Context', desc: 'Dynamic React Context managing user streaks, reward points, active rooms, and UI tab selectors.' },
                                       { step: '03', title: 'Core Engines', desc: 'Islamic calculators, Quranic recitation loaders, Local system alerts dispatchers, and Gemini API proxy.' },
                                       { step: '04', title: 'Persistent Ledger', desc: 'Authenticated SQL pathways synchronizing user progress, active chat boards, and leaderboard records.' }
                                     ].map((item, id) => (
                                       <div key={id} className="py-3 border-b border-white/10 md:border-b-0 md:border-r md:last:border-r-0 md:pr-5 font-sans">
                                          <div className="text-[10px] font-black text-brand-primary mb-2 tabular-nums">0{id + 1}. STEP {item.step}</div>
                                          <h4 className="text-white font-black text-xs uppercase tracking-wider mb-2">{item.title}</h4>
                                          <p className="text-slate-400 text-[11px] leading-relaxed">{item.desc}</p>
                                       </div>
                                     ))}
                                  </div>
                               </div>
                             )}

                             {selectedAnatomyTab === 'navigation' && (
                               <div className="space-y-6">
                                  <div className="flex items-center gap-3">
                                     <Clock size={20} className="text-brand-primary" />
                                     <h3 className="text-lg font-black text-white uppercase tracking-tight italic font-sans">Global Menu Bar & Shell Layout</h3>
                                  </div>
                                  <p className="text-slate-400 text-xs leading-relaxed font-sans">
                                     The navigation layout ensures direct accessibility across complex interactive views while retaining a minimal header:
                                  </p>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-white/10 font-sans md:divide-x md:divide-white/10">
                                     <div className="py-2 md:pr-4">
                                        <h4 className="text-white font-black text-xs uppercase tracking-wider mb-3">Top Header Control Panel</h4>
                                        <ul className="space-y-2 text-[11px] text-slate-400 list-disc list-inside">
                                           <li>Real-time UTC digital clock.</li>
                                           <li>Aura level score computed from total Hasanat.</li>
                                           <li>Hasanat counters (Global reward indicators).</li>
                                           <li>Dynamic notification indicators.</li>
                                        </ul>
                                     </div>
                                     <div className="py-2 md:px-4">
                                        <h4 className="text-white font-black text-xs uppercase tracking-wider mb-3">Bottom Persistent Navigation</h4>
                                        <ul className="space-y-2 text-[11px] text-slate-400 list-disc list-inside">
                                           <li>Library: The main Conservatory.</li>
                                           <li>Faith Feed: User reflection boards.</li>
                                           <li>Chat: Multi-user instant chatting room.</li>
                                           <li>Companion: Personal smart AI counselor.</li>
                                           <li>Bazaar: Halal commercial listings.</li>
                                        </ul>
                                     </div>
                                     <div className="py-2 md:pl-4 font-sans">
                                        <h4 className="text-white font-black text-xs uppercase tracking-wider mb-3">Unified Voice Search Control</h4>
                                        <ul className="space-y-2 text-[11px] text-slate-400 list-disc list-inside">
                                           <li>Clickable Microphone activating native Web Speech API.</li>
                                           <li>Search criteria matching across cards, guides, surahs, or baby names.</li>
                                        </ul>
                                     </div>
                                  </div>
                               </div>
                             )}

                             {selectedAnatomyTab === 'conservatory' && (
                               <div className="space-y-6">
                                  <div className="flex items-center gap-3">
                                     <BookOpen size={20} className="text-brand-primary" />
                                     <h3 className="text-lg font-black text-white uppercase tracking-tight italic">The Spiritual Resources Library</h3>
                                  </div>
                                  <p className="text-slate-400 text-xs leading-relaxed font-sans">
                                     The main entry point of the app, dividing resources into high-fidelity interaction groups:
                                  </p>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10 md:divide-x md:divide-white/10">
                                     <div className="py-2 md:pr-5">
                                        <span className="text-[10px] font-black text-brand-primary uppercase tracking-widest font-sans">Deen Category</span>
                                        <p className="text-slate-200 font-bold uppercase text-[11px] mt-2 mb-3 font-sans">Foundational Instruments</p>
                                        <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                                          Quran audio player with translations, family Kids Section videos, daily tracker with subtle feedback, compass calculations, digital daily tasbih, halal baby names, and islamic games.
                                        </p>
                                     </div>
                                     <div className="py-2 md:pl-5">
                                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest font-sans">Premium and Pilgrimage</span>
                                        <p className="text-slate-200 font-bold uppercase text-[11px] mt-2 mb-3">Specialist Knowledge Layers</p>
                                        <p className="text-[11px] text-slate-400 leading-relaxed">
                                          Islamic wisdom guidelines, comprehensive Hadith libraries with authentic search filtering, Halal personal finance portfolios, and Hajj interactive step-planners.
                                        </p>
                                     </div>
                                  </div>
                               </div>
                             )}

                             {selectedAnatomyTab === 'rewards' && (
                               <div className="space-y-6">
                                  <div className="flex items-center gap-3">
                                     <Award size={20} className="text-brand-primary" fill="currentColor" />
                                     <h3 className="text-lg font-black text-white uppercase tracking-tight italic">Hasanat Points Engine & Leaderboard</h3>
                                  </div>
                                  <p className="text-slate-400 text-xs leading-relaxed">
                                     Hasanat rewards act as the spiritual gas powering user advancement and leveling:
                                  </p>
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-white/10 md:divide-x md:divide-white/10">
                                     {[
                                       { title: 'The Hasanat Economy', points: '+10 to +100', text: 'Earn points dynamically by reading Quranic Surahs, completing daily tasbih cycles, finishing Dua sessions, or correctly answering islamic trivia.' },
                                       { title: 'Streak Integration', points: '1.5x Multiplier', text: 'Consecutive daily check-ins trigger streak calculations, updating global status levels (Novice, Devoted, Steadfast, Radiant, Luminary).' },
                                       { title: 'Hall of Fame', points: 'Global Ranking', text: 'Display rankings in the scoreboard. Seekers compete in real-time based on verified database accumulation profiles.' }
                                     ].map((box, idx) => (
                                       <div key={idx} className="py-2 md:px-4 first:md:pl-0 last:md:pr-0">
                                          <div className="flex items-center justify-between gap-2 mb-2">
                                             <h4 className="text-white font-black text-xs uppercase tracking-wider">{box.title}</h4>
                                             <span className="text-[10px] font-black text-brand-primary uppercase tracking-widest tabular-nums">{box.points}</span>
                                          </div>
                                          <p className="text-slate-400 text-[11px] leading-relaxed">{box.text}</p>
                                       </div>
                                     ))}
                                  </div>
                               </div>
                             )}

                             {selectedAnatomyTab === 'market' && (
                               <div className="space-y-6">
                                  <div className="flex items-center gap-3">
                                     <ShoppingBag size={20} className="text-brand-primary" />
                                     <h3 className="text-lg font-black text-white uppercase tracking-tight italic">Halal Marketplace & Exchange</h3>
                                  </div>
                                  <p className="text-slate-400 text-xs leading-relaxed">
                                     An interactive exchange board connecting buyers and sellers for peer-to-peer halal transactions and coin shops.
                                  </p>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10 md:divide-x md:divide-white/10">
                                     <div className="py-2 md:pr-5">
                                        <h4 className="text-white font-black text-xs uppercase tracking-wider mb-2">Peer Listings</h4>
                                        <p className="text-[11px] text-slate-400 leading-relaxed mb-2">
                                           Users can list Islamic instruments (e.g. leather mats, handcrafted oud, premium dates, custom prayer robes) stating terms, price, and location coordinates safely.
                                        </p>
                                        <span className="text-[10px] font-black text-brand-primary uppercase tracking-widest">Buyer Protection Enabled</span>
                                     </div>
                                     <div className="py-2 md:pl-5">
                                        <h4 className="text-white font-black text-xs uppercase tracking-wider mb-2">Hasanat Coin Shop</h4>
                                        <p className="text-[11px] text-slate-400 leading-relaxed mb-2">
                                           A reward catalog where users trade earned Hasanat points for aesthetic app design layouts, customized Quran reciter audio files, and exclusive profile badges.
                                        </p>
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Virtual Economy</span>
                                     </div>
                                  </div>
                               </div>
                             )}

                             {selectedAnatomyTab === 'auth' && (
                               <div className="space-y-6">
                                  <div className="flex items-center gap-3">
                                     <Users size={20} className="text-brand-primary" />
                                     <h3 className="text-lg font-black text-white uppercase tracking-tight italic font-sans">Profile Gateway & Firestore Schemas</h3>
                                  </div>
                                  <p className="text-slate-400 text-xs leading-relaxed font-sans">
                                     Secure Android native Google Sign-In binds authenticated user identities directly to Cloud Firestore profiles:
                                  </p>
                                  <div className="py-4 border-y border-white/10 space-y-2">
                                     <span className="text-[10px] font-black text-brand-primary uppercase tracking-wider block">Onboarding Pathway</span>
                                     <p className="text-[11px] text-slate-400 leading-relaxed">
                                        Pilgrims authenticate via native Android Google Sign-In (<code className="text-brand-primary font-mono">play-services-auth</code>) or Firebase popup auth. Public stats live at <code className="text-brand-primary font-mono">/users/&#123;uid&#125;</code> while private account metadata (email) is isolated in <code className="text-brand-primary font-mono">/users/&#123;uid&#125;/private/info</code> and guarded by Firestore security rules.
                                     </p>
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 font-mono pt-2">
                                     <div className="space-y-2">
                                        <h4 className="text-xs font-black text-brand-primary uppercase font-sans">Users Collection</h4>
                                        <pre className="text-[10px] text-slate-400 leading-relaxed border-t border-white/10 pt-3 overflow-x-auto">
{`{
  uid: string,
  email: string,
  displayName: string,
  photoURL: string,
  hasanat: number,
  streak: number,
  onboardingCompleted: boolean,
  lastSeen: Timestamp
}`}
                                        </pre>
                                     </div>
                                     <div className="space-y-2">
                                        <h4 className="text-xs font-black text-brand-primary uppercase font-sans">Chat Sub-collections</h4>
                                        <pre className="text-[10px] text-slate-400 leading-relaxed border-t border-white/10 pt-3 overflow-x-auto">
{`{
  id: string,
  title: string,
  createdBy: string,
  description: string,
  messages: SubCollection[{
    senderId: string,
    text: string,
    timestamp: Timestamp
  }]
}`}
                                        </pre>
                                     </div>
                                  </div>
                               </div>
                             )}
                          </div>
                       </div>
                    </div>
                  )}
                  {(activeRes === 'feed' || (activeRes as string) === 'noortalk') && isPremium && (
                   <FeedView addHasanat={addHasanat} isPremium={isPremium} onShowPremium={onShowPremium} />
                 )}
                 {((activeRes as string) === 'five_pillars' || (activeRes as string) === 'pillars' || (activeRes as string) === 'arkan') && (
                   <FivePillarsView onBack={() => setActiveRes(null)} addHasanat={addHasanat} />
                 )}
                 {((activeRes as string) === 'five_prayers' || (activeRes as string) === 'prayers_guide' || (activeRes as string) === 'prayers') && (
                   <FiveDailyPrayersView onBack={() => setActiveRes(null)} addHasanat={addHasanat} />
                 )}
                 {(activeRes === 'prayer_times' || (activeRes as string) === 'prayers' || (activeRes as string) === 'athan' || (activeRes as string) === 'adhan' || (activeRes as string) === 'prayer-times') && <PrayerTimesView />}
                 {activeRes === 'mosques' && <NearbyMosquesMap />}
                 {(activeRes === 'madina_landmarks' || (activeRes as string) === 'madinah_landmarks') && (
                   <MadinaLandmarksView addHasanat={addHasanat} incrementDua={incrementDua} />
                 )}
                  {activeRes === 'qibla' && <QiblaView addHasanat={addHasanat} incrementDua={incrementDua} />}
                  {(activeRes === 'tools' || activeRes === 'tasbih') && (
                    <ToolsView
                      addHasanat={addHasanat}
                      autoStartVoiceTasbih={Boolean((location.state as any)?.autoVoice)}
                    />
                  )}
                 {activeRes === 'adhkar' && (
                   <AdhkarView
                     addHasanat={addHasanat}
                     incrementDua={incrementDua}
                     searchQuery={searchQuery}
                     initialCategory={adhkarCategory}
                     autoPlay={adhkarAutoplay}
                     onAutoPlayConsumed={() => setAdhkarAutoplay(false)}
                   />
                 )}
                 {activeRes === 'names' && <NamesOfAllahView searchQuery={searchQuery} />}
                 {(activeRes === 'marriage_duas' || activeRes === 'dua_categories') && (
                   <MarriageDuasCategoryView 
                     addHasanat={addHasanat} 
                     incrementDua={incrementDua} 
                     searchQuery={searchQuery} 
                   />
                 )}
                 {activeRes === 'zakat' && <ZakatCalculator />}
                 {activeRes === 'finance' && <IslamicFinanceView isPremium={isPremium} onShowPremium={onShowPremium} />}
                 {(activeRes === 'wisdom' || (activeRes as string) === 'islamic_wisdom' || activeRes === 'guides') && (
                   <IslamicWisdomView 
                     onBack={() => setActiveRes(null)} 
                     addHasanat={addHasanat} 
                     currentUser={currentUser} 
                     isPremium={isPremium} 
                     onShowPremium={onShowPremium} 
                     onOpenAdmin={() => navigate('/admin')} 
                     searchQuery={searchQuery} 
                   />
                 )}
                 {activeRes === 'hajj_umrah' && <HajjUmrahHub onNavigate={(view) => setActiveRes(view as TabType)} addHasanat={addHasanat} incrementDua={incrementDua} />}
                  {activeRes === 'hajj_game' && <HajjGame3D onClose={() => setActiveRes(null)} addHasanat={addHasanat} />}
                 {activeRes === 'babynames' && <BabyNamesView onBack={() => setActiveRes(null)} addHasanat={addHasanat} />}
                 {activeRes === 'games' && <GamesView addHasanat={addHasanat} />}
                 {activeRes === 'memorise' && (
                   <AliyahMemoriseView
                     onBack={() => setActiveRes(null)}
                     addHasanat={addHasanat}
                     isPremium={isPremium}
                     onShowPremium={onShowPremium}
                     currentUser={currentUser}
                   />
                 )}
                 {activeRes === 'offline' && <OfflineManagerView selectedReciter={selectedReciter} currentUser={currentUser} />}
                 {(activeRes === 'readlater' || (activeRes as string) === 'read_later') && (
                   <ReadLaterQueueView 
                     onNavigate={(tab, extra) => {
                       if (tab === 'resources') {
                         setActiveRes(extra?.resId || null);
                       } else {
                         navigate(`/${tab}`);
                       }
                     }} 
                   />
                 )}
                 {((activeRes as string) === 'activity' || (activeRes as string) === 'notifications') && (
                   <div className="space-y-6">
                     <NotificationsView />
                   </div>
                 )}
                 {(activeRes === 'calendar' || (activeRes as string) === 'calendar_view') && (
                   <HijriCalendarView onNavigate={(tab, extra) => {
                     if (tab === 'resources') {
                       setActiveRes(extra?.resId || null);
                     } else {
                       navigate(`/${tab}`);
                     }
                   }} />
                 )}
                 {activeRes === 'coin_shop' && (
                   <CoinShopView
                     currentUser={currentUser}
                     addHasanat={addHasanat}
                     onBack={() => setActiveRes(null)}
                   />
                 )}
                 {activeRes === 'firdaus_charity' && (
                   <FirdausCharityView
                     currentUser={currentUser}
                     addHasanat={addHasanat}
                     onBack={() => setActiveRes(null)}
                   />
                 )}
                 {['mirror', 'immerse', 'learn', 'names_old'].includes(activeRes as string) && (
                   <ImmersionFocusView
                     onBack={() => setActiveRes(null)}
                     addHasanat={addHasanat}
                     title={activeRes === 'mirror' ? 'Spiritual Reflection Mirror' : 'Sanctuary Immersion & Breathwork'}
                   />
                 )}
                </Suspense>
              </motion.div>
            )}
         </AnimatePresence>
      </div>

      {lockedFeatureModal && (
        <Suspense fallback={null}>
          <TrialExpiredPaywallModal
            currentUser={currentUser}
            featureName={lockedFeatureModal}
            onUnlocked={() => {
              setLockedFeatureModal(null);
              if (onShowPremium) onShowPremium();
            }}
            onOpenFullGateway={onShowPremium}
            onContinueFree={() => {
              setLockedFeatureModal(null);
              setActiveRes(null);
            }}
            onClose={() => {
              setLockedFeatureModal(null);
              setActiveRes(null);
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
