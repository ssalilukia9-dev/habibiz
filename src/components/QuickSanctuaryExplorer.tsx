import React, { useState, useMemo, useCallback, memo } from 'react';
import { Search, X } from 'lucide-react';
import { SanctuaryMedallionButton } from './SanctuaryMedallionIcons.tsx';

interface QuickExplorerItem {
  id: string;
  iconId?: string;
  name: string;
  section: 'core' | 'community';
  category: 'worship' | 'learning' | 'community' | 'lifestyle';
  isPremium?: boolean;
  tab: string;
  extra?: Record<string, any>;
  keywords: string[];
}

interface QuickSanctuaryExplorerProps {
  onNavigate: (tab: string, extra?: any) => void;
  currentTheme?: string;
  setTheme?: (theme: string) => void;
  isPremium?: boolean;
  onShowPremium?: () => void;
}

const EXPLORER_ITEMS: QuickExplorerItem[] = [
  {
    id: 'quran',
    name: 'Quran',
    section: 'core',
    category: 'worship',
    isPremium: false,
    tab: 'quran',
    keywords: ['quran', 'al quran', 'surah', 'ayah', 'juz', 'recitation', 'mushaf', 'ibn bashiir'],
  },
  {
    id: 'hadith',
    name: 'Hadith',
    section: 'core',
    category: 'learning',
    isPremium: true,
    tab: 'resources',
    extra: { resId: 'hadith' },
    keywords: ['hadith', 'bukhari', 'muslim', 'sunnah', 'kutub sittah', 'traditions'],
  },
  {
    id: 'adhkar',
    name: 'Duas',
    section: 'core',
    category: 'worship',
    isPremium: false,
    tab: 'resources',
    extra: { resId: 'adhkar' },
    keywords: ['dua', 'duas', 'adhkar', 'supplications', 'hisn', 'morning', 'evening'],
  },
  {
    id: 'zakat',
    name: 'Zakat',
    section: 'core',
    category: 'lifestyle',
    isPremium: true,
    tab: 'resources',
    extra: { resId: 'zakat' },
    keywords: ['zakat', 'charity', 'nisab', 'calculator', 'wealth', 'sadaqah'],
  },
  {
    id: 'prayers',
    name: 'Prayer Times',
    section: 'core',
    category: 'worship',
    isPremium: false,
    tab: 'prayers',
    keywords: ['prayer', 'salah', 'namaz', 'athan', 'adhan', 'fajr', 'dhuhr', 'asr', 'maghrib', 'isha'],
  },
  {
    id: 'qibla',
    name: 'Qibla',
    section: 'core',
    category: 'worship',
    isPremium: false,
    tab: 'qibla',
    keywords: ['qibla', 'kaaba', 'makkah', 'compass', 'direction'],
  },
  {
    id: 'tasbih',
    name: 'Tasbih',
    section: 'core',
    category: 'worship',
    isPremium: false,
    tab: 'resources',
    extra: { resId: 'tasbih' },
    keywords: ['tasbeeh', 'tasbih', 'dhikr', 'subhanallah', 'alhamdulillah', 'allahuakbar', 'counter'],
  },
  {
    id: 'names',
    name: '99 Names',
    section: 'core',
    category: 'learning',
    isPremium: true,
    tab: 'resources',
    extra: { resId: 'names' },
    keywords: ['name', '99 names', 'allah', 'asma', 'asmaulhusna', 'attributes'],
  },
  {
    id: 'memorise',
    name: 'Aliyah Memorise',
    section: 'core',
    category: 'learning',
    isPremium: true,
    tab: 'memorise',
    keywords: ['aliyah', 'memorise', 'hifz', 'memorization'],
  },
  {
    id: 'hajj_umrah',
    name: 'Hajj & Umrah',
    section: 'core',
    category: 'learning',
    isPremium: true,
    tab: 'resources',
    extra: { resId: 'hajj_umrah' },
    keywords: ['hajj', 'umrah', 'tawaf', 'sai', 'ihram', 'pilgrimage'],
  },
  {
    id: 'makkah_madina',
    name: 'Makkah & Madina',
    section: 'core',
    category: 'worship',
    isPremium: false,
    tab: 'premium',
    extra: { tab: 'streams' },
    keywords: ['makkah', 'madina', 'madinah', 'haramain', 'kaaba', 'live stream', 'haram'],
  },
  {
    id: 'kids',
    iconId: 'islamic_video',
    name: 'Kids AND Learn',
    section: 'core',
    category: 'learning',
    isPremium: true,
    tab: 'kids',
    keywords: ['kids', 'learn', 'kids and learn', 'children', 'family', 'video', 'islamic video', 'stories', 'youtube'],
  },
  {
    id: 'babynames',
    name: 'Baby Names',
    section: 'core',
    category: 'lifestyle',
    isPremium: true,
    tab: 'babynames',
    keywords: ['islamic name', 'baby names', 'muslim names', 'meaning', 'boys', 'girls'],
  },
  {
    id: 'mosques',
    name: 'Nearby Mosques',
    section: 'core',
    category: 'lifestyle',
    isPremium: false,
    tab: 'resources',
    extra: { resId: 'mosques' },
    keywords: ['mosque', 'masjid', 'find mosque', 'nearby', 'map', 'sanctuary'],
  },
  {
    id: 'feed',
    name: 'NoorTalk Feed',
    section: 'core',
    category: 'community',
    isPremium: true,
    tab: 'feed',
    keywords: ['feed', 'noortalk', 'stories', 'posts', 'reflections'],
  },
  {
    id: 'prayers_guide',
    name: 'Prayer Guide',
    section: 'core',
    category: 'learning',
    isPremium: false,
    tab: 'prayers-guide',
    keywords: ['prayer guide', 'how to pray', 'wudu', 'rakaat', 'salah guide'],
  },
  {
    id: 'immerse',
    name: 'Focus Mode',
    section: 'community',
    category: 'worship',
    isPremium: false,
    tab: 'resources',
    extra: { resId: 'immerse' },
    keywords: ['immersion', 'focus', 'reflection'],
  },
  {
    id: 'games',
    name: 'Ilm Games',
    section: 'community',
    category: 'learning',
    isPremium: false,
    tab: 'resources',
    extra: { resId: 'games' },
    keywords: ['ilm', 'games', 'quiz', 'trivia', 'knowledge'],
  },
  {
    id: 'five_pillars',
    name: '5 Pillars',
    section: 'community',
    category: 'learning',
    isPremium: false,
    tab: 'resources',
    extra: { resId: 'five_pillars' },
    keywords: ['pillars', '5 pillars', 'shahada', 'salah', 'zakat', 'sawm', 'hajj'],
  },
  {
    id: 'wisdom',
    name: 'Islamic Wisdom',
    section: 'community',
    category: 'learning',
    isPremium: true,
    tab: 'wisdom',
    keywords: ['wisdom', 'akhlaq', 'teachings', 'pearls'],
  },
  {
    id: 'chat',
    name: 'Habibi Chat',
    section: 'community',
    category: 'community',
    isPremium: false,
    tab: 'chat',
    keywords: ['chat', 'inbox', 'messages', 'private', 'groups', 'dm'],
  },
  {
    id: 'companion',
    name: 'Aliyah AI',
    section: 'community',
    category: 'learning',
    isPremium: true,
    tab: 'companion',
    keywords: ['ai', 'scholar', 'habibi', 'ask', 'guidance', 'aliyah'],
  },
  {
    id: 'market',
    name: 'Halal Market',
    section: 'community',
    category: 'lifestyle',
    isPremium: true,
    tab: 'market',
    keywords: ['market', 'suq', 'shop', 'halal'],
  },
];

function QuickSanctuaryExplorer({
  onNavigate,
  isPremium = false,
  onShowPremium,
}: QuickSanctuaryExplorerProps) {
  const [filterQuery, setFilterQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'core' | 'community' | 'all'>('core');

  const handleItemClick = useCallback((item: QuickExplorerItem) => {
    if (item.isPremium && !isPremium) {
      if (onShowPremium) {
        onShowPremium();
      } else {
        onNavigate('premium');
      }
      return;
    }
    onNavigate(item.tab, item.extra);
  }, [isPremium, onShowPremium, onNavigate]);

  const filtered = useMemo(() => {
    const query = filterQuery.toLowerCase().trim();
    return EXPLORER_ITEMS.filter((item) => {
      if (query) {
        return (
          item.name.toLowerCase().includes(query) ||
          item.keywords.some((k) => k.toLowerCase().includes(query))
        );
      }
      if (activeTab === 'all') return true;
      return item.section === activeTab;
    });
  }, [filterQuery, activeTab]);

  return (
    <section
      id="quick-sanctuary-explorer"
      aria-label="Quick feature explorer"
      className="w-full py-2 sm:py-2.5 border-b border-brand-border space-y-3"
    >
      {/* Container-Free Search & View Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-0">
          <Search size={15} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-primary" />
          <input
            type="search"
            aria-label="Search features"
            placeholder="Search Quran, Prayer Times, Duas, Qibla, Mosque..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            className="w-full min-h-[44px] bg-[#fbfdfb]/95 dark:bg-white/[0.04] border border-brand-border dark:border-white/15 rounded-xl pl-10 pr-10 py-2 text-xs sm:text-sm text-app-text placeholder:text-app-text-dim focus:outline-none focus:border-brand-primary focus-visible:ring-2 focus-visible:ring-brand-primary/40 shadow-sm dark:shadow-none transition-colors"
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              aria-label="Clear feature search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-app-text-muted hover:text-app-text cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Feature categories"
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-brand-sidebar/80 dark:bg-white/[0.04] border border-brand-border self-start sm:self-auto"
        >
          {[
            { id: 'core', label: 'Daily Worship' },
            { id: 'community', label: 'Community & AI' },
            { id: 'all', label: 'All' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id as 'core' | 'community' | 'all')}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                activeTab === tab.id
                  ? 'bg-brand-primary text-on-primary shadow-md shadow-brand-primary/25 font-black'
                  : 'text-app-text-muted hover:text-app-text'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live screen-reader announcement when filtering features */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {filterQuery.trim()
          ? `${filtered.length} ${filtered.length === 1 ? 'feature' : 'features'} found for ${filterQuery}`
          : `${filtered.length} features shown in ${activeTab === 'core' ? 'Daily Worship' : activeTab === 'community' ? 'Community and AI' : 'All'}`}
      </div>

      {/* 4-Column Theme-Matched Circular Medallion Grid (No Outer Container) */}
      <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-x-1.5 gap-y-3 sm:gap-x-3.5 sm:gap-y-4 pt-0.5">
        {filtered.map((item) => (
          <SanctuaryMedallionButton
            key={item.id}
            id={item.iconId || item.id}
            label={item.name}
            locked={!!item.isPremium && !isPremium}
            onClick={() => handleItemClick(item)}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="py-8 text-center space-y-2.5">
          <p className="text-sm font-medium text-app-text-muted">No feature matching "{filterQuery}"</p>
          <button
            type="button"
            onClick={() => {
              setFilterQuery('');
              setActiveTab('core');
            }}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-brand-primary/15 border border-brand-primary/25 text-brand-primary text-xs font-bold cursor-pointer hover:bg-brand-primary/25 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
          >
            Show Daily Worship
          </button>
        </div>
      )}
    </section>
  );
}

export default memo(QuickSanctuaryExplorer);
