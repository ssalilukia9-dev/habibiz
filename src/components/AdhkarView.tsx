import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Sun, 
  Moon, 
  Shield, 
  Award, 
  ChevronRight, 
  Volume2, 
  Play,
  CheckCircle2,
  Lock,
  Pause,
  RotateCcw,
  FastForward,
  Rewind,
  Flame,
  Check,
  Languages,
  Coffee,
  Heart,
  Users,
  Search,
  X
} from 'lucide-react';
import { 
  doc, 
  getDoc, 
  setDoc, 
  serverTimestamp,
  db 
} from '../lib/sanctuaryStore.ts';
import { auth } from '../lib/sanctuaryAuth.ts';
import { handleFirestoreError, OperationType } from '../lib/utils.ts';
import { VoiceService, VoicePlaybackState } from '../services/voiceService.ts';
import { ALL_NAMES_OF_ALLAH, NameOfAllah } from '../data/namesOfAllahData.ts';
import { DuaAudioService, DUA_RECITERS, DUA_AMBIENT_SOUNDS } from '../services/duaAudioService.ts';
import duaTasbihBg from '../assets/images/resource_dua_tasbih_1795771956284.jpg';
import { getUserScopedItem, setUserScopedItem } from '../lib/userStorage.ts';

const NAMES_OF_ALLAH = ALL_NAMES_OF_ALLAH;

export interface DhikrItem {
  id: string;
  arabic: string;
  transliteration?: string;
  english: string;
  benefit: string;
  targetCount: number;
}

export interface DhikrCategory {
  id: string;
  category: string;
  icon: any;
  items: DhikrItem[];
}

import { ALL_ADHKAR_CATEGORIES } from '../data/adhkarData.ts';

const iconMap: Record<string, any> = {
  Sun,
  Moon,
  Shield,
  Award,
  Sparkles,
  Heart,
  Users
};

const ADHKAR: DhikrCategory[] = ALL_ADHKAR_CATEGORIES.map(cat => ({
  id: cat.id,
  category: cat.category,
  icon: iconMap[cat.iconName] || Sparkles,
  items: cat.items
}));

export default function AdhkarView({
  addHasanat,
  incrementDua,
  searchQuery = '',
  initialCategory = 'all',
  autoPlay = false,
  onAutoPlayConsumed
}: {
  addHasanat: (amount: number) => void;
  incrementDua: () => void;
  searchQuery?: string;
  initialCategory?: string;
  autoPlay?: boolean;
  onAutoPlayConsumed?: () => void;
}) {
  const [activeTab, setActiveTab] = useState<'adhkar' | 'names'>('adhkar');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [localSearch, setLocalSearch] = useState<string>(searchQuery || '');
  const [completedMap, setCompletedMap] = useState<Record<string, boolean>>({});
  const [counterMap, setCounterMap] = useState<Record<string, number>>({});
  const [playbackState, setPlaybackState] = useState<VoicePlaybackState>(VoiceService.getState());
  const [isSessionActive, setIsSessionActive] = useState<boolean>(false);
  const [sessionIndex, setSessionIndex] = useState<number>(0);
  const [sessionItems, setSessionItems] = useState<DhikrItem[]>([]);
  const [activeRepeat, setActiveRepeat] = useState<{ id: string; current: number; total: number } | null>(null);
  const [fontSizeScale, setFontSizeScale] = useState<'sm' | 'md' | 'lg'>('sm');
  const [showTransliteration, setShowTransliteration] = useState<boolean>(true);
  const sessionActiveRef = useRef<boolean>(false);
  const singleRepeatRef = useRef<{ id: string; active: boolean }>({ id: '', active: false });
  const sessionTimerRef = useRef<any>(null);
  const completedMapRef = useRef<Record<string, boolean>>({});
  completedMapRef.current = completedMap;
  const itemCardRefs = useRef<Record<string, HTMLElement | null>>({});

  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyStorageKey = `adhkar-daily-${todayKey}`;
  const dailyCounterStorageKey = `adhkar-daily-counts-${todayKey}`;

  const currentUser = auth?.currentUser;

  useEffect(() => {
    setLocalSearch(searchQuery || '');
  }, [searchQuery]);

  useEffect(() => {
    if (initialCategory && initialCategory !== selectedCategory) {
      setSelectedCategory(initialCategory);
      setActiveTab('adhkar');
    }
  }, [initialCategory]);

  useEffect(() => {
    const unsub = VoiceService.subscribe(setPlaybackState);
    return () => {
      sessionActiveRef.current = false;
      singleRepeatRef.current.active = false;
      if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current);
      unsub();
      VoiceService.stop();
    };
  }, []);

  // Auto-scroll smoothly to the currently playing Dua or Name card
  useEffect(() => {
    if (!playbackState.isPlaying || !playbackState.activeId) return;
    const key = String(playbackState.activeId);
    const el = itemCardRefs.current[key];
    if (el && typeof el.scrollIntoView === 'function') {
      try {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch {
        el.scrollIntoView();
      }
    }
  }, [playbackState.isPlaying, playbackState.activeId]);

  // Sync DAILY completion states per user account (fresh checklist every morning)
  useEffect(() => {
    setCompletedMap({});
    setCounterMap({});

    const loadLocal = () => {
      const savedDone = getUserScopedItem(dailyStorageKey, currentUser);
      if (savedDone) {
        try {
          setCompletedMap(JSON.parse(savedDone));
        } catch {
          setCompletedMap({});
        }
      } else {
        setCompletedMap({});
      }
      const savedCounts = getUserScopedItem(dailyCounterStorageKey, currentUser);
      if (savedCounts) {
        try {
          setCounterMap(JSON.parse(savedCounts));
        } catch {
          setCounterMap({});
        }
      } else {
        setCounterMap({});
      }
    };

    if (!currentUser?.uid || currentUser.uid.startsWith('local_') || currentUser.uid.startsWith('rest_') || !auth.currentUser) {
      loadLocal();
      const onSwitch = () => loadLocal();
      window.addEventListener('sanctuary_account_switched', onSwitch);
      return () => window.removeEventListener('sanctuary_account_switched', onSwitch);
    }

    let cancelled = false;
    getDoc(doc(db, `users/${auth.currentUser.uid}/adhkarProgress/${todayKey}`))
      .then((docSnap) => {
        if (cancelled) return;
        if (docSnap.exists()) {
          setCompletedMap(docSnap.data() as Record<string, boolean>);
        } else {
          loadLocal();
        }
      })
      .catch(() => {
        if (!cancelled) loadLocal();
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser?.uid, todayKey]);

  // Haptic feedback helper
  const triggerHaptic = () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(30);
      } catch (e) {}
    }
  };

  const saveCountsLocal = (nextMap: Record<string, number>) => {
    try {
      setUserScopedItem(dailyCounterStorageKey, JSON.stringify(nextMap), currentUser);
    } catch {}
  };

  // Play a Dua repeated exactly according to its targetCount (e.g., 3x -> reads 3 times, updates counter, checks daily completion)
  const playDhikrRepeated = (dhikr: DhikrItem, mode: 'arabic' | 'both', onAllDone?: () => void, isContinuousSession = false) => {
    const totalRepeats = Math.max(1, dhikr.targetCount || 1);
    const runPass = (passNum: number) => {
      if (isContinuousSession && !sessionActiveRef.current) return;
      if (!isContinuousSession && (!singleRepeatRef.current.active || singleRepeatRef.current.id !== dhikr.id)) return;

      setActiveRepeat({ id: dhikr.id, current: passNum, total: totalRepeats });

      const onPassDone = () => {
        if (isContinuousSession && !sessionActiveRef.current) return;
        if (!isContinuousSession && (!singleRepeatRef.current.active || singleRepeatRef.current.id !== dhikr.id)) return;

        // Update daily counter to reflect exact recitation progress
        const nextMap = { ...counterRef.current, [dhikr.id]: Math.min(totalRepeats, passNum) };
        counterRef.current = nextMap;
        setCounterMap(nextMap);
        saveCountsLocal(nextMap);

        if (passNum < totalRepeats) {
          if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current);
          sessionTimerRef.current = setTimeout(() => runPass(passNum + 1), 650);
        } else {
          // Finished all required repetitions — check daily completion automatically!
          if (!completedMapRef.current[dhikr.id]) {
            void toggleComplete(dhikr.id, true);
          }
          setActiveRepeat(null);
          if (!isContinuousSession) {
            singleRepeatRef.current = { id: '', active: false };
          }
          onAllDone?.();
        }
      };

      if (mode === 'both') {
        VoiceService.speakBoth(dhikr.arabic, dhikr.english, dhikr.id, onPassDone);
      } else {
        VoiceService.speakArabic(dhikr.arabic, dhikr.id, onPassDone);
      }
    };

    runPass(1);
  };

  // Play audio for a single dhikr according to its repeat count
  const handlePlayDhikr = (dhikr: DhikrItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (playbackState.isPlaying && playbackState.activeId === dhikr.id && playbackState.mode !== 'both') {
      singleRepeatRef.current = { id: '', active: false };
      setActiveRepeat(null);
      if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current);
      VoiceService.stop();
    } else {
      sessionActiveRef.current = false;
      setIsSessionActive(false);
      singleRepeatRef.current = { id: dhikr.id, active: true };
      playDhikrRepeated(dhikr, 'arabic', undefined, false);
    }
  };

  // Play dual Arabic + English according to its repeat count
  const handlePlayBoth = (dhikr: DhikrItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (playbackState.isPlaying && playbackState.activeId === dhikr.id && playbackState.mode === 'both') {
      singleRepeatRef.current = { id: '', active: false };
      setActiveRepeat(null);
      if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current);
      VoiceService.stop();
    } else {
      sessionActiveRef.current = false;
      setIsSessionActive(false);
      singleRepeatRef.current = { id: dhikr.id, active: true };
      playDhikrRepeated(dhikr, 'both', undefined, false);
    }
  };

  const counterRef = useRef<Record<string, number>>({});
  counterRef.current = counterMap;

  // Interactive Tasbih Repetition Counter
  const handleIncrementCounter = (dhikr: DhikrItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    triggerHaptic();

    const currentCount = counterRef.current[dhikr.id] || 0;
    const nextCount = Math.min(dhikr.targetCount, currentCount + 1);
    const nextMap = { ...counterRef.current, [dhikr.id]: nextCount };
    counterRef.current = nextMap;
    setCounterMap(nextMap);
    saveCountsLocal(nextMap);

    if (nextCount >= dhikr.targetCount && !completedMapRef.current[dhikr.id]) {
      void toggleComplete(dhikr.id, true);
    }
  };

  const handleResetCounter = (dhikrId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const nextMap = { ...counterRef.current, [dhikrId]: 0 };
    counterRef.current = nextMap;
    setCounterMap(nextMap);
    saveCountsLocal(nextMap);
  };

  // Mark daily completion in Firebase + localStorage
  const toggleComplete = async (id: string, forceComplete?: boolean) => {
    const isCurrentlyCompleted = Boolean(completedMapRef.current[id]);
    const targetState = forceComplete !== undefined ? forceComplete : !isCurrentlyCompleted;

    const newMap = { ...completedMapRef.current, [id]: targetState };
    completedMapRef.current = newMap;
    setCompletedMap(newMap);

    if (targetState && !isCurrentlyCompleted) {
      triggerHaptic();
      addHasanat(1);
      incrementDua();
    }

    setUserScopedItem(dailyStorageKey, JSON.stringify(newMap), currentUser);

    if (currentUser?.uid && !currentUser.uid.startsWith('local_') && !currentUser.uid.startsWith('rest_') && auth.currentUser) {
      try {
        await setDoc(doc(db, `users/${auth.currentUser.uid}/adhkarProgress/${todayKey}`), newMap, { merge: true });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `adhkarProgress/${todayKey}`);
      }
    }
  };

  // Start continuous audio session — reads every Dua exact targetCount times, checks daily completion, and auto-advances
  const startSession = (categoryItems: DhikrItem[]) => {
    if (!categoryItems.length) return;
    if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current);
    singleRepeatRef.current = { id: '', active: false };
    sessionActiveRef.current = true;
    setSessionItems(categoryItems);
    setSessionIndex(0);
    setIsSessionActive(true);
    playSessionItem(categoryItems, 0);
  };

  const playSessionItem = (items: DhikrItem[], idx: number) => {
    if (!sessionActiveRef.current || idx >= items.length) {
      sessionActiveRef.current = false;
      setIsSessionActive(false);
      setActiveRepeat(null);
      VoiceService.stop();
      return;
    }

    const current = items[idx];
    playDhikrRepeated(
      current,
      'arabic',
      () => {
        if (!sessionActiveRef.current) return;
        if (sessionTimerRef.current) clearTimeout(sessionTimerRef.current);
        sessionTimerRef.current = setTimeout(() => {
          if (!sessionActiveRef.current) return;
          const nextIdx = idx + 1;
          setSessionIndex(nextIdx);
          if (nextIdx < items.length) {
            playSessionItem(items, nextIdx);
          } else {
            sessionActiveRef.current = false;
            setIsSessionActive(false);
            setActiveRepeat(null);
            addHasanat(2);
          }
        }, 850);
      },
      true
    );
  };

  const stopSession = () => {
    sessionActiveRef.current = false;
    singleRepeatRef.current = { id: '', active: false };
    setActiveRepeat(null);
    if (sessionTimerRef.current) {
      clearTimeout(sessionTimerRef.current);
      sessionTimerRef.current = null;
    }
    setIsSessionActive(false);
    VoiceService.stop();
  };

  useEffect(() => {
    if (!autoPlay) return;
    const catKey = initialCategory && initialCategory !== 'all' ? initialCategory : 'morning';
    const matchingCat = ADHKAR.find((c) => c.id === catKey) || ADHKAR[0];
    if (matchingCat && matchingCat.items.length > 0) {
      setActiveTab('adhkar');
      setSelectedCategory(matchingCat.id);
      const timer = setTimeout(() => {
        startSession(matchingCat.items);
        onAutoPlayConsumed?.();
      }, 250);
      return () => clearTimeout(timer);
    }
    onAutoPlayConsumed?.();
  }, [autoPlay, initialCategory]);

  const effectiveQuery = localSearch.trim();
  const queryLower = effectiveQuery.toLowerCase();

  const filteredAdhkar = (selectedCategory === 'all' 
    ? ADHKAR 
    : ADHKAR.filter(c => c.id === selectedCategory)
  ).map(cat => {
    if (!queryLower) return cat;
    return {
      ...cat,
      items: cat.items.filter(item => 
        item.english.toLowerCase().includes(queryLower) ||
        item.benefit.toLowerCase().includes(queryLower) ||
        item.arabic.includes(effectiveQuery) ||
        (item.transliteration && item.transliteration.toLowerCase().includes(queryLower))
      )
    };
  }).filter(cat => cat.items.length > 0);

  const filteredNames = queryLower 
    ? NAMES_OF_ALLAH.filter(n => 
        n.english.toLowerCase().includes(queryLower) || 
        n.transliteration.toLowerCase().includes(queryLower) || 
        n.arabic.includes(effectiveQuery)
      )
    : NAMES_OF_ALLAH;

  const totalDhikrCount = ADHKAR.reduce((acc, cat) => acc + cat.items.length, 0);
  const completedDhikrCount = Object.values(completedMap).filter(Boolean).length;
  const progressPercent = Math.min(100, Math.round((completedDhikrCount / Math.max(1, totalDhikrCount)) * 100));

  const fontClass = fontSizeScale === 'lg' ? 'text-xl sm:text-2xl' : fontSizeScale === 'sm' ? 'text-sm sm:text-base' : 'text-base sm:text-lg';

  return (
    <div className="space-y-3 sm:space-y-4 animate-in fade-in duration-300 pb-20">
      
      {/* Top Banner & Daily Completion Tracker */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-sidebar/95 via-[#081b28]/90 to-brand-depth/95 border border-brand-primary/25 p-3 sm:p-4 shadow-xl">
        <img
          src={duaTasbihBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none select-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-depth/95 via-brand-depth/70 to-transparent pointer-events-none" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3.5 relative z-10">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-brand-primary text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">
              <Sparkles size={11} />
              <span>Hisnul Muslim · Daily Checklist</span>
            </div>
            <h2 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight">
              Daily Athkar & Duas
            </h2>
          </div>

          <div className="bg-black/40 border border-white/10 p-2.5 sm:p-3 rounded-xl sm:min-w-[200px] space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-300">Today&apos;s Completion</span>
              <span className="font-mono font-bold text-brand-primary tabular-nums">{progressPercent}%</span>
            </div>
            <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-gradient-to-r from-brand-primary to-amber-400 rounded-full"
                animate={{ width: `${progressPercent}%` }}
                transition={{ duration: 0.4 }}
              />
            </div>
            <div className="flex justify-between text-[10px] text-slate-400 font-mono tabular-nums">
              <span>{completedDhikrCount}/{totalDhikrCount} done today</span>
              <span className="text-amber-300 font-bold">+{completedDhikrCount * 15} Hasanat</span>
            </div>
          </div>
        </div>
      </div>

      {/* Built-in Dua & 99 Names Search Bar */}
      <div className="relative w-full group">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand-primary transition-colors" size={16} />
        <input
          type="text"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder={activeTab === 'adhkar' ? 'Search duas, Arabic, meaning, or benefit...' : 'Search the 99 Names of Allah...'}
          className="w-full bg-white/85 dark:bg-black/35 border border-slate-300/70 dark:border-white/15 rounded-xl py-2 sm:py-2.5 pl-9 pr-9 outline-none focus:border-brand-primary transition-colors text-xs sm:text-sm text-slate-900 dark:text-app-text placeholder:text-slate-500"
        />
        {localSearch && (
          <button
            type="button"
            onClick={() => setLocalSearch('')}
            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            aria-label="Clear Dua search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Tabs & Controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Main Tab Switcher */}
        <div className="flex p-1 bg-white/5 border border-white/10 rounded-2xl w-full sm:w-auto">
          <button 
            onClick={() => setActiveTab('adhkar')}
            className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all ${
              activeTab === 'adhkar' 
                ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/20' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Daily Athkar
          </button>
          <button 
            onClick={() => setActiveTab('names')}
            className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-xs font-bold tracking-wide transition-all ${
              activeTab === 'names' 
                ? 'bg-brand-primary text-white shadow-md shadow-brand-primary/20' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            99 Names of Allah
          </button>
        </div>

        {/* Font & Transliteration Toggles */}
        {activeTab === 'adhkar' && (
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              onClick={() => setShowTransliteration(!showTransliteration)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                showTransliteration 
                  ? 'bg-white/10 border-white/20 text-white' 
                  : 'bg-white/5 border-white/5 text-slate-500'
              }`}
              title="Toggle English pronunciation"
            >
              Abc Pronunciation
            </button>

            {/* Font Size Pills */}
            <div className="flex items-center bg-white/5 border border-white/10 rounded-xl p-0.5 text-xs font-bold text-slate-300">
              <button 
                onClick={() => setFontSizeScale('sm')} 
                className={`min-h-[36px] min-w-[36px] px-2.5 py-1 rounded-lg transition-colors ${fontSizeScale === 'sm' ? 'bg-brand-primary text-white' : 'hover:text-white'}`}
              >
                A-
              </button>
              <button 
                onClick={() => setFontSizeScale('md')} 
                className={`min-h-[36px] min-w-[36px] px-2.5 py-1 rounded-lg transition-colors ${fontSizeScale === 'md' ? 'bg-brand-primary text-white' : 'hover:text-white'}`}
              >
                A
              </button>
              <button 
                onClick={() => setFontSizeScale('lg')} 
                className={`min-h-[36px] min-w-[36px] px-2.5 py-1 rounded-lg transition-colors ${fontSizeScale === 'lg' ? 'bg-brand-primary text-white' : 'hover:text-white'}`}
              >
                A+
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Category Pills (Morning, Evening, Sleep, Forgiveness, After Swalah) */}
      {activeTab === 'adhkar' && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide -mx-2 px-2 sm:mx-0 sm:px-0">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 ${
              selectedCategory === 'all' 
                ? 'bg-white/20 border-white/30 text-white shadow-sm' 
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
            }`}
          >
            All Categories
          </button>
          {ADHKAR.map(cat => {
            const Icon = cat.icon;
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border shrink-0 flex items-center gap-2 ${
                  isSelected 
                    ? 'bg-brand-primary border-brand-primary text-white shadow-md shadow-brand-primary/20' 
                    : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon size={14} />
                <span>{cat.category}</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-black/20 text-white' : 'bg-white/10 text-slate-400'}`}>
                  {cat.items.length}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Main Content Area */}
      <AnimatePresence mode="wait">
        {activeTab === 'adhkar' ? (
          <motion.div 
            key="adhkar-list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {filteredAdhkar.map((cat) => {
              const Icon = cat.icon;
              return (
                <section key={cat.id} className="space-y-3">
                  {/* Category Header with Auto-Play Session Action */}
                  <div className="flex items-center justify-between px-1 flex-wrap gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-xl bg-brand-primary/10 border border-brand-primary/20 text-brand-primary">
                        <Icon size={16} />
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-extrabold text-white tracking-tight">
                          {cat.category} Remembrance
                        </h3>
                        <p className="text-[10px] text-slate-400 font-medium">
                          {cat.items.length} Authentic Supplications
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() => isSessionActive ? stopSession() : startSession(cat.items)}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                        isSessionActive 
                          ? 'bg-red-500/20 text-red-400 border border-red-500/30' 
                          : 'bg-brand-primary/15 hover:bg-brand-primary/25 text-brand-accent border border-brand-primary/30'
                      }`}
                    >
                      {isSessionActive ? (
                        <>
                          <Pause size={12} />
                          <span>Stop Session</span>
                        </>
                      ) : (
                        <>
                          <Play size={12} />
                          <span>Auto-Play {cat.category}</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Compact Cards Grid (extra trim on mobile) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
                    {cat.items.map((dhikr) => {
                      const isComplete = Boolean(completedMap[dhikr.id]);
                      const currentCount = counterMap[dhikr.id] || 0;
                      const isThisPlaying = playbackState.isPlaying && playbackState.activeId === dhikr.id;
                      const repeatLabel =
                        activeRepeat?.id === dhikr.id && activeRepeat.total > 1
                          ? `${activeRepeat.current}/${activeRepeat.total}`
                          : null;

                      return (
                        <motion.div
                          key={`${cat.id}-${dhikr.id}`}
                          ref={(el) => {
                            itemCardRefs.current[String(dhikr.id)] = el;
                          }}
                          data-dua-playing={isThisPlaying ? '1' : undefined}
                          className={`relative p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border text-left transition-all duration-300 flex flex-col justify-between overflow-hidden shadow-md scroll-mt-24 ${
                            isThisPlaying
                              ? 'bg-gradient-to-br from-amber-950/55 via-[#081b28]/90 to-brand-depth/95 border-brand-primary/65 ring-2 ring-brand-primary/40 shadow-brand-primary/20'
                              : isComplete 
                                ? 'bg-gradient-to-br from-emerald-950/60 via-[#081b28]/85 to-brand-depth/95 border-emerald-500/35' 
                                : 'bg-gradient-to-br from-brand-sidebar/80 via-[#081b28]/75 to-brand-depth/90 border-white/10 hover:border-brand-primary/35'
                          }`}
                        >
                          {/* Arabic Text & Recitation */}
                          <div>
                            <div className="flex items-center justify-between gap-1.5 mb-1">
                              <span className="text-brand-accent text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 truncate">
                                <span className="truncate">{dhikr.benefit.split('(')[0].trim()}</span>
                                <span className="text-amber-300 font-mono shrink-0">· {dhikr.targetCount}x</span>
                              </span>

                              <button
                                onClick={() => toggleComplete(dhikr.id)}
                                className={`p-0.5 sm:p-1 rounded-md border transition-all shrink-0 cursor-pointer ${
                                  isComplete 
                                    ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm' 
                                    : 'border-white/10 text-slate-500 hover:text-white hover:bg-white/5'
                                }`}
                                title={isComplete ? "Completed today — tap to undo" : "Mark completed today"}
                              >
                                <CheckCircle2 size={13} className={isComplete ? 'fill-current' : ''} />
                              </button>
                            </div>

                            {/* Arabic Script */}
                            <p 
                              className={`font-arabic text-right leading-[1.68] sm:leading-[1.82] text-amber-200/95 font-medium py-0.5 ${fontClass}`} 
                              dir="rtl"
                            >
                              {dhikr.arabic}
                            </p>

                            {/* Transliteration */}
                            {showTransliteration && dhikr.transliteration && (
                              <p className="text-[10px] sm:text-[11px] text-brand-accent/80 italic font-mono leading-snug mt-0.5 line-clamp-2 sm:line-clamp-none">
                                {dhikr.transliteration}
                              </p>
                            )}

                            {/* English Translation */}
                            <p className="text-slate-300 text-[11px] sm:text-xs font-light leading-snug italic mt-1 mb-1.5 sm:mb-2">
                              "{dhikr.english}"
                            </p>
                          </div>

                          {/* Compact Audio & Sunnah Repeat Counter Footer */}
                          <div className="pt-1.5 border-t border-white/5 flex items-center justify-between gap-1.5 mt-auto">
                            <div className="flex items-center gap-1">
                              <button
                                onClick={(e) => handlePlayDhikr(dhikr, e)}
                                className={`px-2 py-1 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                                  isThisPlaying && playbackState.mode !== 'both'
                                    ? 'bg-brand-primary text-white shadow-sm shadow-brand-primary/30'
                                    : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                                }`}
                              >
                                {isThisPlaying && playbackState.mode !== 'both' ? <Pause size={10} className="fill-current" /> : <Volume2 size={10} />}
                                <span>{repeatLabel ? `Playing ${repeatLabel}` : dhikr.targetCount > 1 ? `Play ${dhikr.targetCount}x` : 'Play'}</span>
                              </button>

                              <button
                                onClick={(e) => handlePlayBoth(dhikr, e)}
                                className={`px-2 py-1 rounded-lg text-[10px] font-semibold items-center gap-1 transition-all hidden sm:flex cursor-pointer ${
                                  isThisPlaying && playbackState.mode === 'both'
                                    ? 'bg-emerald-500 text-white shadow-sm'
                                    : 'bg-white/5 hover:bg-white/10 text-slate-400 border border-white/10'
                                }`}
                                title="Listen Arabic + English"
                              >
                                <Languages size={10} />
                                <span>+ Meaning</span>
                              </button>
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                onClick={(e) => handleIncrementCounter(dhikr, e)}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-all active:scale-95 cursor-pointer tabular-nums ${
                                  isComplete || currentCount >= dhikr.targetCount
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                    : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30'
                                }`}
                              >
                                <Check size={9} className={isComplete ? 'opacity-100' : 'opacity-40'} />
                                <span>{currentCount}/{dhikr.targetCount}x</span>
                              </button>

                              {currentCount > 0 && (
                                <button
                                  onClick={(e) => handleResetCounter(dhikr.id, e)}
                                  className="p-0.5 rounded-lg text-slate-500 hover:text-slate-300 transition-colors cursor-pointer"
                                  title="Reset counter"
                                >
                                  <RotateCcw size={10} />
                                </button>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
            {filteredAdhkar.length === 0 && (
              <div className="text-center py-10 text-xs text-slate-400 space-y-2">
                <p>No duas matched &quot;{localSearch}&quot;.</p>
                <button
                  onClick={() => setLocalSearch('')}
                  className="px-3 py-1.5 rounded-lg bg-brand-primary text-white font-bold cursor-pointer"
                >
                  Clear Search
                </button>
              </div>
            )}
          </motion.div>
        ) : (
          /* 99 Names of Allah Tab */
          <motion.div 
            key="names-list"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3"
          >
            {filteredNames.map((name) => {
              const isPlayingName = playbackState.isPlaying && playbackState.activeId === `name-${name.id}`;
              return (
                <motion.div 
                  key={name.id}
                  ref={(el) => {
                    itemCardRefs.current[`name-${name.id}`] = el;
                  }}
                  className={`p-3.5 rounded-2xl border text-center transition-all flex flex-col justify-between space-y-2.5 shadow-md scroll-mt-24 ${
                    isPlayingName 
                      ? 'bg-gradient-to-br from-amber-950/55 via-[#081b28]/85 to-brand-depth/95 border-brand-primary/60 ring-2 ring-brand-primary/35 shadow-brand-primary/20' 
                      : 'bg-gradient-to-br from-brand-sidebar/80 via-[#081b28]/75 to-brand-depth/90 hover:border-brand-primary/35 border-white/10'
                  }`}
                >
                  <span className="w-6 h-6 rounded-full bg-white/5 text-[10px] font-mono text-slate-400 flex items-center justify-center mx-auto">
                    {name.id}
                  </span>

                  <p className="font-arabic text-2xl sm:text-3xl text-amber-200 font-bold py-0.5">
                    {name.arabic}
                  </p>

                  <div className="space-y-0.5">
                    <h4 className="text-sm font-extrabold text-white tracking-tight truncate">
                      {name.transliteration}
                    </h4>
                    <p className="text-[11px] text-slate-400 font-light line-clamp-2">
                      {name.english}
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      if (isPlayingName) {
                        VoiceService.stop();
                      } else {
                        VoiceService.speakArabic(name.arabic, `name-${name.id}`);
                      }
                    }}
                    className={`w-full py-1.5 rounded-lg text-[11px] font-bold flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      isPlayingName 
                        ? 'bg-brand-primary text-white shadow-sm' 
                        : 'bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10'
                    }`}
                  >
                    {isPlayingName ? <Pause size={11} className="fill-current" /> : <Volume2 size={11} />}
                    <span>{isPlayingName ? 'Playing' : 'Pronounce'}</span>
                  </button>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Active Audio Session Bar */}
      {isSessionActive && sessionItems.length > 0 && (
        <motion.div 
          initial={{ y: 50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 50, opacity: 0 }}
          className="fixed bottom-20 left-4 right-4 sm:left-auto sm:right-6 sm:w-96 z-40 p-4 rounded-2xl bg-brand-depth/95 backdrop-blur-2xl border border-brand-primary/30 shadow-2xl shadow-black/80 flex items-center justify-between gap-3 text-app-text"
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-brand-primary/20 border border-brand-primary/30 flex items-center justify-center text-brand-primary shrink-0">
              <Volume2 size={18} />
            </div>
            <div className="truncate">
              <span className="text-[10px] font-bold text-brand-primary uppercase tracking-wider block">
                Session ({sessionIndex + 1}/{sessionItems.length})
                {activeRepeat && activeRepeat.total > 1 ? ` · Repeat ${activeRepeat.current}/${activeRepeat.total}` : ''}
              </span>
              <p className="text-xs font-semibold text-white truncate">
                {sessionItems[sessionIndex]?.arabic}
              </p>
            </div>
          </div>

          <button
            onClick={stopSession}
            className="px-3 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 text-red-300 text-xs font-bold shrink-0 transition-colors cursor-pointer"
          >
            End
          </button>
        </motion.div>
      )}

    </div>
  );
}
