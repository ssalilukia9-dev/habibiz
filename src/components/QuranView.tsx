import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { SURAH_LIST, JUZ_LIST, RECITERS } from '../constants';
import { Surah, Ayah, Juz } from '../types';
import { 
  BookOpen, 
  Hash, 
  ArrowRight, 
  Volume2, 
  Check, 
  Crown, 
  ChevronDown, 
  Sparkles, 
  WifiOff, 
  Layers, 
  FileText,
  Compass,
  Search,
  X,
  Filter,
  Mic,
  MicOff
} from 'lucide-react';
import SurahDetail from './SurahDetail';
import JuzDetail from './JuzDetail';
import { offlineService } from '../services/offlineService';

interface QuranViewProps {
  selectedSurah: Surah | null;
  onSelectSurah: (surah: Surah | null) => void;
  searchQuery: string;
  bookmarks: Ayah[];
  onToggleBookmark: (ayah: Ayah) => void;
  selectedReciter: number;
  onReciterChange: (id: number) => void;
  addHasanat: (amount: number) => void;
  incrementVerse: () => void;
  language: string;
}

export default function QuranView({ 
  selectedSurah, 
  onSelectSurah, 
  searchQuery, 
  bookmarks, 
  onToggleBookmark,
  selectedReciter,
  onReciterChange,
  addHasanat,
  incrementVerse,
  language,
  isPremium,
  onShowPremium
}: QuranViewProps & { isPremium: boolean; onShowPremium: () => void }) {
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState(searchQuery || '');
  const [revelationFilter, setRevelationFilter] = useState<'all' | 'Meccan' | 'Medinan'>('all');

  useEffect(() => {
    if (searchQuery !== undefined) {
      setSearchTerm(searchQuery);
    }
  }, [searchQuery]);

  const [viewMode, setViewMode] = useState<'surah' | 'juz'>(() => {
    if (location.state?.juzIndex) return 'juz';
    return 'surah';
  });
  const [showReciterList, setShowReciterList] = useState(false);
  const [reciterSearchTerm, setReciterSearchTerm] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  const [selectedJuz, setSelectedJuz] = useState<number | null>(() => {
    return location.state?.juzIndex || null;
  });
  const [downloadedSurahs, setDownloadedSurahs] = useState<Set<number>>(new Set());

  // Setup Web Speech API for voice search
  useEffect(() => {
    if (typeof window !== 'undefined' && ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      const SpeechRec = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      const rec = new SpeechRec();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript.trim();
        setIsListening(false);
        handleVoiceTranscript(transcript);
      };

      rec.onerror = (e: any) => {
        console.warn("Speech recognition error:", e);
        setIsListening(false);
      };
      rec.onend = () => setIsListening(false);
      recognitionRef.current = rec;
    }
  }, []);

  const handleVoiceTranscript = (rawTranscript: string) => {
    const text = rawTranscript.toLowerCase().trim();
    
    // Check if user spoke Ibn Bashiir or reciter
    if (text.includes('ibn bashiir') || text.includes('ibn bashir') || text.includes('bashiir') || text.includes('bashir')) {
      handleReciterSelect(34);
      setVoiceFeedback("🎙️ Voice detected: Switched active reciter to Sheikh Ibn Bashiir!");
      setTimeout(() => setVoiceFeedback(null), 4000);
      return;
    }

    // Check if user named other reciters
    const matchedReciter = RECITERS.find(r => {
      const lower = r.name.toLowerCase();
      const parts = lower.split(' ');
      return parts.some(p => p.length > 3 && text.includes(p));
    });

    if (matchedReciter) {
      handleReciterSelect(matchedReciter.id);
      setVoiceFeedback(`🎙️ Voice detected: Switched reciter to ${matchedReciter.name}!`);
      setTimeout(() => setVoiceFeedback(null), 4000);
      return;
    }

    // Check if user spoke a Surah name or number
    const cleaned = text.replace(/^(surah|chapter|play|open|search|recite)\s+/i, '').trim();
    const matchedSurah = SURAH_LIST.find(s => 
      s.englishName.toLowerCase() === cleaned ||
      s.englishName.toLowerCase().includes(cleaned) ||
      s.number.toString() === cleaned ||
      s.name.includes(cleaned)
    );

    if (matchedSurah) {
      setSearchTerm(matchedSurah.englishName);
      setVoiceFeedback(`🎙️ Voice found: Surah ${matchedSurah.englishName} (#${matchedSurah.number})`);
      setTimeout(() => setVoiceFeedback(null), 4000);
      return;
    }

    // Fallback: put transcript into the search box
    setSearchTerm(rawTranscript);
    setVoiceFeedback(`🎙️ Searched for: "${rawTranscript}"`);
    setTimeout(() => setVoiceFeedback(null), 4000);
  };

  const toggleVoiceSearch = () => {
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch (_) {}
      setIsListening(false);
    } else {
      if (!recognitionRef.current) {
        setVoiceFeedback("⚠️ Voice search not supported in this browser. Please type your search.");
        setTimeout(() => setVoiceFeedback(null), 4000);
        return;
      }
      try {
        setVoiceFeedback("🎙️ Listening... Say 'Ibn Bashiir' or Surah name (e.g. 'Kahf', 'Yasin')");
        recognitionRef.current.start();
        setIsListening(true);
      } catch (err) {
        console.warn("Speech recognition start failed:", err);
        setIsListening(false);
      }
    }
  };

  useEffect(() => {
    if (location.state?.juzIndex) {
      setSelectedJuz(location.state.juzIndex);
      setViewMode('juz');
    }
  }, [location.state]);

  useEffect(() => {
    offlineService.getAllDownloadedSurahs().then(metadata => {
      const nums = new Set(Object.keys(metadata).map(k => Number(k.split('_')[0])));
      setDownloadedSurahs(nums);
    });
  }, [selectedSurah, selectedJuz]);

  const handleReciterSelect = (id: number) => {
    if (id > 2 && !isPremium) {
      onShowPremium();
      return;
    }
    onReciterChange(id);
    setShowReciterList(false);
  };

  const bookmarkIds = bookmarks.map(b => b.number);

  const handleToggleAyahBookmark = (ayahNumber: number) => {
    const existing = bookmarks.find(b => b.number === ayahNumber);
    if (existing) {
      onToggleBookmark(existing);
    } else {
      const dummyAyah: Ayah = {
        number: ayahNumber,
        text: '',
        numberInSurah: ayahNumber,
        juz: 1,
        manzil: 1,
        page: 1,
        ruku: 1,
        hizbQuarter: 1,
        sajda: false
      };
      onToggleBookmark(dummyAyah);
    }
  };

  if (selectedSurah) {
    return (
      <SurahDetail 
        surah={selectedSurah} 
        onBack={() => onSelectSurah(null)} 
        bookmarks={bookmarks} 
        onToggleBookmark={onToggleBookmark}
        selectedReciter={selectedReciter}
        onReciterChange={onReciterChange}
        addHasanat={addHasanat}
        incrementVerse={incrementVerse}
        language={language}
      />
    );
  }

  if (selectedJuz) {
    return (
      <JuzDetail 
        juzIndex={selectedJuz}
        onBack={() => setSelectedJuz(null)}
        bookmarks={bookmarks}
        onToggleBookmark={onToggleBookmark}
        selectedReciter={selectedReciter}
        onReciterChange={onReciterChange}
        addHasanat={addHasanat}
        incrementVerse={incrementVerse}
        language={language}
      />
    );
  }

  const cleanQuery = searchTerm.toLowerCase().trim();

  const filteredSurahs = SURAH_LIST.filter(s => {
    // 1. Search Query Match
    const matchesSearch = !cleanQuery || (
      s.englishName.toLowerCase().includes(cleanQuery) ||
      (s.englishNameTranslation && s.englishNameTranslation.toLowerCase().includes(cleanQuery)) ||
      s.name.includes(cleanQuery) ||
      s.number.toString() === cleanQuery ||
      cleanQuery === `surah ${s.number}` ||
      cleanQuery === `surah ${s.englishName.toLowerCase()}`
    );
    if (!matchesSearch) return false;

    // 2. Revelation Type Filter
    if (revelationFilter !== 'all' && s.revelationType !== revelationFilter) {
      return false;
    }

    return true;
  });

  const filteredJuzList = JUZ_LIST.filter(j => 
    !cleanQuery ||
    j.index.toString().includes(cleanQuery) ||
    j.nameArabic.includes(cleanQuery) ||
    j.nameTransliteration.toLowerCase().includes(cleanQuery) ||
    j.surahs.some(s => s.surahEnglishName.toLowerCase().includes(cleanQuery) || s.surahName.includes(cleanQuery))
  );

  const activeReciter = RECITERS.find(r => r.id === selectedReciter);

  const filteredReciters = RECITERS.filter(r => 
    !reciterSearchTerm ||
    r.name.toLowerCase().includes(reciterSearchTerm.toLowerCase()) ||
    r.sub.toLowerCase().includes(reciterSearchTerm.toLowerCase()) ||
    (r.slug && r.slug.toLowerCase().includes(reciterSearchTerm.toLowerCase()))
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="space-y-8 md:space-y-10"
    >
      {/* Header with Mode Toggles and Reciter Selection */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        {/* View Toggle */}
        <div className="flex items-center gap-1.5 md:gap-2 bg-white/5 p-1.5 rounded-2xl w-full sm:w-fit border border-white/5">
          <button 
            onClick={() => setViewMode('surah')}
            className={`flex-1 sm:flex-none px-4 md:px-6 py-2.5 rounded-xl text-[10px] md:text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
              viewMode === 'surah' ? 'bg-brand-primary text-brand-depth shadow-lg shadow-brand-primary/20' : 'text-slate-400 hover:text-white'
            }`}
          >
            By Surah
          </button>
          <button 
            onClick={() => setViewMode('juz')}
            className={`flex-1 sm:flex-none px-4 md:px-6 py-2.5 rounded-xl text-[10px] md:text-xs font-bold uppercase tracking-widest transition-all cursor-pointer ${
              viewMode === 'juz' ? 'bg-brand-primary text-brand-depth shadow-lg shadow-brand-primary/20' : 'text-slate-400 hover:text-white'
            }`}
          >
            By Juz (30)
          </button>
        </div>

        {/* Reciter Selector */}
        <div className="relative w-full md:w-fit">
          <button 
            onClick={() => {
              setShowReciterList(!showReciterList);
              if (!showReciterList) setReciterSearchTerm('');
            }}
            className="w-full md:w-80 flex items-center justify-between gap-4 bg-brand-sidebar border border-white/10 p-3.5 rounded-2xl hover:border-brand-primary/30 transition-all group cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-primary/10 flex items-center justify-center text-brand-primary group-hover:bg-brand-primary/20 transition-all">
                <Volume2 size={18} />
              </div>
              <div className="text-left">
                <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Active Reciter</p>
                <p className="text-xs font-bold text-slate-200 truncate max-w-[160px]">{activeReciter?.name}</p>
              </div>
            </div>
            <ChevronDown size={16} className={`text-slate-500 transition-transform ${showReciterList ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence>
            {showReciterList && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute top-full mt-3 left-0 right-0 md:w-80 bg-brand-sidebar border border-white/10 rounded-[2rem] p-3 shadow-2xl z-50 backdrop-blur-3xl overflow-hidden"
              >
                {/* Search input in Reciter Dropdown */}
                <div className="p-2 mb-2 bg-black/40 rounded-xl border border-white/10 flex items-center gap-2">
                  <Search size={14} className="text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={reciterSearchTerm}
                    onChange={(e) => setReciterSearchTerm(e.target.value)}
                    placeholder="Search reciters (e.g. Ibn Bashiir)..."
                    className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 outline-none"
                    autoFocus
                  />
                  {reciterSearchTerm && (
                    <button onClick={() => setReciterSearchTerm('')} className="text-slate-400 hover:text-white cursor-pointer">
                      <X size={12} />
                    </button>
                  )}
                </div>

                <div className="max-h-[350px] overflow-y-auto no-scrollbar space-y-1">
                  {filteredReciters.map(r => (
                    <button
                      key={r.id}
                      onClick={() => handleReciterSelect(r.id)}
                      className={`w-full flex items-center justify-between p-3 rounded-2xl transition-all cursor-pointer ${selectedReciter === r.id ? 'bg-brand-primary text-brand-depth shadow-lg' : 'hover:bg-white/5 text-slate-300'} ${r.id > 2 && !isPremium ? 'opacity-50' : ''}`}
                    >
                      <div className="text-left min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className={`text-xs font-bold truncate ${selectedReciter === r.id ? 'text-brand-depth' : 'text-slate-200'}`}>
                            {r.name} {r.id > 2 && !isPremium && <Crown size={12} className="inline ml-1 text-amber-500" />}
                          </p>
                          {r.id === 34 && (
                            <span className="px-1.5 py-0.5 rounded text-[8px] font-black bg-amber-400/20 text-amber-400 border border-amber-400/30 uppercase tracking-wider">New</span>
                          )}
                        </div>
                        <p className={`text-[9px] uppercase font-bold tracking-tighter opacity-60 ${selectedReciter === r.id ? 'text-brand-depth/70' : 'text-slate-500'}`}>{r.sub}</p>
                      </div>
                      {selectedReciter === r.id && <Check size={14} className="flex-shrink-0" />}
                    </button>
                  ))}
                  {filteredReciters.length === 0 && (
                    <div className="py-6 text-center text-xs text-slate-400">
                      No reciter found matching "{reciterSearchTerm}"
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* VIEW 1: SURAH LIST */}
      {viewMode === 'surah' && (
        <div className="space-y-5">
          {/* Dedicated Surah Search & Quick Filter Hub */}
          <div className="glass-panel p-4 md:p-5 rounded-[2rem] border border-white/10 bg-slate-950/70 backdrop-blur-xl space-y-4">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              {/* Surah Search Input with Voice Search */}
              <div className="relative flex-1">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <Search size={18} className="text-amber-400" />
                </div>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search Surah, Arabic (الكهف), # number (18), or speak 'Ibn Bashiir'..."
                  className="w-full bg-black/50 border border-white/10 hover:border-amber-400/40 focus:border-amber-400 rounded-2xl py-3 pl-11 pr-28 text-xs sm:text-sm text-white placeholder:text-slate-500 outline-none transition-all shadow-inner"
                />
                <div className="absolute inset-y-0 right-0 pr-2 flex items-center gap-1.5">
                  {searchTerm && (
                    <button
                      onClick={() => setSearchTerm('')}
                      className="p-1.5 text-slate-400 hover:text-white transition-colors cursor-pointer"
                      title="Clear search"
                    >
                      <X size={15} />
                    </button>
                  )}
                  {/* Voice Search Button */}
                  <button
                    onClick={toggleVoiceSearch}
                    type="button"
                    title={isListening ? "Listening... click to stop" : "Voice Search: Speak Surah name or reciter (e.g. 'Ibn Bashiir', 'Al-Kahf')"}
                    className={`px-2.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold ${
                      isListening
                        ? 'bg-red-500 text-white animate-pulse shadow-lg shadow-red-500/40'
                        : 'bg-white/10 hover:bg-amber-400/20 text-slate-300 hover:text-amber-300 border border-white/10'
                    }`}
                  >
                    {isListening ? <MicOff size={14} /> : <Mic size={14} className="text-amber-400" />}
                    <span className="text-[10px] uppercase tracking-wider">{isListening ? 'Listening' : 'Voice'}</span>
                  </button>
                </div>
              </div>

              {/* Surah Counter Badge */}
              <div className="flex items-center gap-2 self-end md:self-auto shrink-0">
                <span className="px-3.5 py-2 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-300 font-bold">
                  Found <strong className="text-amber-300 font-mono">{filteredSurahs.length}</strong> of 114 Surahs
                </span>
              </div>
            </div>

            {/* Voice Feedback Notification */}
            {voiceFeedback && (
              <motion.div 
                initial={{ opacity: 0, y: -5 }} 
                animate={{ opacity: 1, y: 0 }} 
                className="flex items-center gap-2 text-xs bg-amber-400/15 border border-amber-400/30 text-amber-300 px-3.5 py-2 rounded-xl"
              >
                <Sparkles size={13} className="text-amber-400 shrink-0" />
                <span className="font-medium">{voiceFeedback}</span>
              </motion.div>
            )}

            {/* Quick Surah Filter Chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 shrink-0 mr-1 flex items-center gap-1">
                <Filter size={11} className="text-amber-400" /> Filter:
              </span>

              {[
                { id: 'all', label: 'All 114 Surahs' },
                { id: 'Meccan', label: 'Makki (86)' },
                { id: 'Medinan', label: 'Madani (28)' },
              ].map((pill) => (
                <button
                  key={pill.id}
                  onClick={() => setRevelationFilter(pill.id as any)}
                  className={`px-3 py-1 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer border ${
                    revelationFilter === pill.id
                      ? 'bg-amber-400 text-black border-amber-400 font-black shadow-sm'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  {pill.label}
                </button>
              ))}

              <span className="text-slate-600 px-1">|</span>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 shrink-0">Popular:</span>

              {[
                { label: 'Al-Fatiha (1)', query: '1' },
                { label: 'Al-Baqarah (2)', query: '2' },
                { label: 'Al-Kahf (18)', query: '18' },
                { label: 'Yasin (36)', query: '36' },
                { label: 'Ar-Rahman (55)', query: '55' },
                { label: 'Al-Waqi\'ah (56)', query: '56' },
                { label: 'Al-Mulk (67)', query: '67' },
                { label: 'Al-Ikhlas (112)', query: '112' },
              ].map((chip) => (
                <button
                  key={chip.label}
                  onClick={() => {
                    setSearchTerm(chip.query);
                    setRevelationFilter('all');
                  }}
                  className="px-2.5 py-1 rounded-xl bg-white/5 hover:bg-amber-400/20 text-slate-300 hover:text-amber-300 border border-white/10 text-[11px] whitespace-nowrap transition-all cursor-pointer font-medium"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>

          {filteredSurahs.length === 0 ? (
            <div className="p-12 text-center rounded-[2.5rem] bg-slate-900/60 border border-white/10 space-y-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400">
                <Search size={24} />
              </div>
              <div>
                <h3 className="text-base font-black text-white">No Surahs found for "{searchTerm}"</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                  Try searching by Surah name (e.g. Al-Kahf), translation (e.g. The Cave), Arabic (الكهف), or number (18).
                </p>
              </div>
              <button
                onClick={() => {
                  setSearchTerm('');
                  setRevelationFilter('all');
                }}
                className="px-5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg"
              >
                Reset Search & Show All Surahs
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
              {filteredSurahs.map((surah, idx) => (
                <motion.button
                  key={surah.number}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: Math.min(idx * 0.02, 0.3) }}
                  whileHover={{ y: -4, scale: 1.01 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onSelectSurah(surah)}
                  className="group bg-white/5 p-4 md:p-5 rounded-[1.8rem] border border-white/5 hover:border-brand-primary/30 hover:bg-brand-primary/10 transition-all text-left flex items-center justify-between cursor-pointer"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 bg-white/5 rounded-xl flex items-center justify-center text-brand-primary font-bold group-hover:bg-brand-primary transition-all group-hover:text-brand-depth shadow-lg text-sm">
                      {surah.number}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-200 text-sm md:text-base group-hover:text-brand-primary transition-colors">{surah.englishName}</h3>
                      <div className="flex items-center gap-2">
                        <p className="text-[9px] text-slate-400 uppercase font-bold tracking-widest">{surah.revelationType} • {surah.numberOfAyahs} Ayahs</p>
                        {downloadedSurahs.has(surah.number) && (
                          <div className="flex items-center gap-1 text-[7px] text-emerald-400 font-black uppercase tracking-widest bg-emerald-500/10 px-1.5 py-0.5 rounded-full">
                            <WifiOff size={8} /> Offline
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="arabic-text text-xl md:text-2xl font-bold text-brand-primary">{surah.name}</p>
                  </div>
                </motion.button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: FULL COMPILED JUZ BROWSER */}
      {viewMode === 'juz' && (
        <div className="space-y-6">
          <div className="p-6 rounded-[2rem] bg-gradient-to-r from-brand-primary/10 via-transparent to-brand-primary/5 border border-brand-primary/20 flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-black text-brand-primary uppercase tracking-[0.2em]">Complete Compilation</span>
              <h3 className="text-xl font-black text-white">All 30 Juz of the Holy Quran</h3>
              <p className="text-xs text-slate-400 mt-1">Every Juz compiled with all contained Surahs, starting & ending verses, and Mushaf page bounds.</p>
            </div>
            <span className="px-4 py-2 bg-brand-primary/20 rounded-full text-xs font-black text-brand-primary border border-brand-primary/30">
              30 / 30 Juz Ready
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredJuzList.map((juz, idx) => (
              <motion.div
                key={juz.index}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: Math.min(idx * 0.02, 0.3) }}
                className="glass-panel p-6 rounded-[2.2rem] border-white/10 hover:border-brand-primary/40 bg-white/[0.02] transition-all flex flex-col justify-between gap-5 group"
              >
                <div>
                  {/* Top Header of Juz Card */}
                  <div className="flex items-start justify-between gap-4 border-b border-white/5 pb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-brand-primary/10 border border-brand-primary/20 flex items-center justify-center text-brand-primary font-black text-base shadow-inner group-hover:bg-brand-primary group-hover:text-brand-depth transition-all">
                        #{juz.index}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-black text-brand-primary uppercase tracking-widest">Juz {juz.index}</span>
                          <span className="text-[9px] text-slate-500 font-bold">• Pages {juz.startPage}–{juz.endPage}</span>
                        </div>
                        <h4 className="text-base font-black text-white">{juz.nameTransliteration}</h4>
                        <p className="text-[10px] text-slate-400 italic">{juz.nameTranslation}</p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="arabic-text text-2xl font-bold text-brand-primary">{juz.nameArabic}</p>
                      <span className="text-[9px] font-bold text-slate-500 uppercase">{juz.totalAyahs} Ayahs</span>
                    </div>
                  </div>

                  {/* Contained Surahs in this Juz */}
                  <div className="mt-4 space-y-2">
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                      Contains {juz.surahs.length} {juz.surahs.length === 1 ? 'Surah' : 'Surahs'}:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {juz.surahs.map((s) => (
                        <button
                          key={s.surahNumber}
                          onClick={() => {
                            const found = SURAH_LIST.find(sl => sl.number === s.surahNumber);
                            if (found) onSelectSurah(found);
                          }}
                          className="px-2.5 py-1 bg-white/5 hover:bg-brand-primary/20 hover:border-brand-primary/40 border border-white/10 rounded-xl text-[10px] font-bold text-slate-300 hover:text-white transition-all flex items-center gap-1.5 cursor-pointer"
                          title={`Read Surah ${s.surahEnglishName} (Ayahs ${s.startAyah} - ${s.endAyah})`}
                        >
                          <span className="w-4 h-4 rounded-md bg-white/10 text-brand-primary flex items-center justify-center text-[8px] font-black">{s.surahNumber}</span>
                          <span>{s.surahEnglishName}</span>
                          <span className="text-[8px] text-slate-400">({s.startAyah}:{s.endAyah})</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="flex items-center justify-between pt-2 border-t border-white/5">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText size={12} className="text-brand-primary" /> Pages {juz.startPage}–{juz.endPage}
                  </span>

                  <button 
                    onClick={() => setSelectedJuz(juz.index)}
                    className="px-5 py-2.5 bg-brand-primary text-brand-depth font-black text-[10px] uppercase tracking-widest rounded-xl hover:opacity-95 active:scale-95 transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-brand-primary/20"
                  >
                    Read Entire Juz <ArrowRight size={12} />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
