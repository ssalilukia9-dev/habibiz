import { copyTextWithDownloadLink } from '../services/shareService.ts';
import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Sparkles, 
  Maximize2, 
  CheckCircle2, 
  ArrowRight, 
  Sun, 
  Moon, 
  Coins, 
  Heart, 
  Video, 
  Clock, 
  ExternalLink,
  ChevronRight,
  ChevronDown,
  Search,
  Check,
  Copy,
  BookOpen,
  HelpCircle,
  Flame,
  Volume2,
  X
} from 'lucide-react';
import {
  PILLAR_MEDIA_GUIDES,
  PillarMediaGuide,
  VideoItem,
} from '../data/fivePillarsMediaData.ts';
import { FivePillarsMediaService } from '../services/fivePillarsMediaService.ts';

export type { VideoItem, PillarMediaGuide };
export { PILLAR_MEDIA_GUIDES };

interface PillarsMediaGalleryProps {
  pillarId: string;
  onSelectPillar?: (pillarId: string) => void;
}

export default function PillarsMediaGallery({ pillarId, onSelectPillar }: PillarsMediaGalleryProps) {
  const [allGuides, setAllGuides] = useState<Record<string, PillarMediaGuide>>(() =>
    FivePillarsMediaService.getGuides()
  );

  useEffect(() => {
    const unsub = FivePillarsMediaService.subscribe((nextGuides) => {
      setAllGuides(nextGuides);
    });
    return () => unsub();
  }, []);

  const guide = allGuides[pillarId] || allGuides.salah || PILLAR_MEDIA_GUIDES.salah;
  const [selectedVideoId, setSelectedVideoId] = useState<string>(guide.videos[0]?.id || '');
  const [activeStageIdx, setActiveStageIdx] = useState<number>(0);
  const [isPlayingAnimation, setIsPlayingAnimation] = useState<boolean>(true);
  const [animationSpeed] = useState<number>(3500);
  const [showVideoModal, setShowVideoModal] = useState<boolean>(false);
  const [activeSeekSeconds, setActiveSeekSeconds] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showChaptersDropdown, setShowChaptersDropdown] = useState<boolean>(false);

  // Sync selected video if pillar or guide videos change
  useEffect(() => {
    if (guide.videos && guide.videos.length > 0) {
      if (!guide.videos.some((v) => v.id === selectedVideoId)) {
        setSelectedVideoId(guide.videos[0].id);
        setActiveSeekSeconds(0);
      }
    }
    setShowChaptersDropdown(false);
  }, [pillarId, guide.videos]);

  // Auto-advance kinetic stages when playing
  useEffect(() => {
    if (!isPlayingAnimation) return;
    const interval = setInterval(() => {
      setActiveStageIdx((prev) => (prev + 1) % guide.animationDetails.stages.length);
    }, animationSpeed);
    return () => clearInterval(interval);
  }, [isPlayingAnimation, animationSpeed, guide.animationDetails.stages.length]);

  const activeVideo = useMemo(() => {
    return guide.videos.find(v => v.id === selectedVideoId) || guide.videos[0];
  }, [guide.videos, selectedVideoId]);

  // Global search across all 5 pillars and their videos
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    
    const results: { pillarKey: string; pillarName: string; video: VideoItem; matchedTimestamp?: any }[] = [];
    
    Object.entries(allGuides).forEach(([pKey, pGuide]) => {
      pGuide.videos.forEach(vid => {
        const titleMatch = vid.title.toLowerCase().includes(q);
        const subtitleMatch = vid.subtitle.toLowerCase().includes(q);
        const descMatch = vid.description.toLowerCase().includes(q);
        const catMatch = vid.category.toLowerCase().includes(q);
        const pillarMatch = pGuide.pillarName.toLowerCase().includes(q) || pGuide.pillarArabic.includes(q);
        const matchedTs = vid.keyTimestamps.find(ts => ts.title.toLowerCase().includes(q) || ts.note.toLowerCase().includes(q));

        if (titleMatch || subtitleMatch || descMatch || catMatch || pillarMatch || matchedTs) {
          results.push({
            pillarKey: pKey,
            pillarName: pGuide.pillarName,
            video: vid,
            matchedTimestamp: matchedTs
          });
        }
      });
    });

    return results;
  }, [searchQuery, allGuides]);

  const handleCopy = (text: string, key: string) => {
    void copyTextWithDownloadLink(text, true);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSeekAndPlay = (seconds: number) => {
    setActiveSeekSeconds(seconds);
    setShowVideoModal(true);
  };

  const currentStage = guide.animationDetails.stages[activeStageIdx] || guide.animationDetails.stages[0];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* 1. TOP VIDEO SEARCH & QUICK SEARCH CHIPS */}
      <div className="p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-brand-sidebar/90 via-[#081b28]/85 to-brand-depth/95 border border-white/10 shadow-xl space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest">
              <span className="text-amber-300">5 Pillars Video Hub</span>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="text-slate-400 font-medium normal-case tracking-normal">Curated Tutorials</span>
            </div>
            <h3 className="text-base sm:text-xl font-black text-white">
              Visual Video Guides
            </h3>
          </div>

          <button
            onClick={() => {
              setActiveSeekSeconds(0);
              setShowVideoModal(true);
            }}
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-amber-400 text-brand-depth font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-lg shadow-amber-400/20 transition-all cursor-pointer hover:bg-amber-300"
          >
            <Play size={14} className="fill-current" />
            <span>Watch Now</span>
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Salah, Wudu, Zakat, fasting, Hajj..."
            className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-black/50 border border-white/15 text-white placeholder-slate-400 text-xs sm:text-sm focus:outline-none focus:border-amber-400/60 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-white"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Quick Search Preset Tags */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide text-xs">
          <span className="text-[10px] font-black uppercase text-slate-400 shrink-0">Quick Search:</span>
          {[
            'How to pray Salah',
            'Wudu guide',
            'Sujud & Tashahhud',
            'Calculate Zakat',
            'Fasting rules in Ramadan',
            'Hajj 3D guide',
            'Taking Shahada'
          ].map((tag) => (
            <button
              key={tag}
              onClick={() => setSearchQuery(tag)}
              className="px-3 py-1 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white border border-white/10 text-[11px] whitespace-nowrap transition-all cursor-pointer shrink-0"
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Search Results Dropdown / Panel */}
        {searchQuery.trim() !== '' && (
          <div className="p-4 rounded-2xl bg-slate-900 border border-amber-500/30 space-y-3 shadow-xl">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Found <strong className="text-amber-300">{searchResults.length}</strong> matching video guide(s) for "{searchQuery}"</span>
              <button onClick={() => setSearchQuery('')} className="text-amber-400 hover:underline">Clear</button>
            </div>

            {searchResults.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-2">No matching video guides found. Try searching for "prayer", "wudu", "zakat", "fasting", or "hajj".</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-64 overflow-y-auto pr-1">
                {searchResults.map((res, i) => (
                  <div
                    key={i}
                    onClick={() => {
                      if (onSelectPillar) onSelectPillar(res.pillarKey);
                      setSelectedVideoId(res.video.id);
                      if (res.matchedTimestamp) {
                        setActiveSeekSeconds(res.matchedTimestamp.seconds);
                      } else {
                        setActiveSeekSeconds(0);
                      }
                      setShowVideoModal(true);
                      setSearchQuery('');
                    }}
                    className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-between gap-3 cursor-pointer group transition-all"
                  >
                    <div className="flex items-center gap-3 truncate">
                      <div className="w-9 h-9 rounded-lg bg-red-500/20 text-red-400 flex items-center justify-center shrink-0 group-hover:bg-red-500 group-hover:text-white transition-colors">
                        <Play size={14} className="fill-current ml-0.5" />
                      </div>
                      <div className="truncate">
                        <span className="text-[10px] font-bold text-amber-400 uppercase block">{res.pillarName} • {res.video.category}</span>
                        <h5 className="text-xs font-bold text-white truncate group-hover:text-amber-300 transition-colors">{res.video.title}</h5>
                        {res.matchedTimestamp && (
                          <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-mono">
                            <span>Chapter: {res.matchedTimestamp.time}</span>
                            <span>- {res.matchedTimestamp.title}</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 shrink-0">{res.video.duration}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. PILLAR VIDEO SELECTOR TABS (Compact cards on mobile) */}
      {guide.videos.length > 1 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-black uppercase tracking-wider text-slate-300">
              {guide.pillarName} Guides
            </span>
            <span className="text-amber-300 font-mono font-bold tabular-nums">
              {guide.videos.length} Videos
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-3">
            {guide.videos.map((vid) => {
              const isSelected = vid.id === activeVideo.id;
              return (
                <button
                  key={vid.id}
                  onClick={() => {
                    setSelectedVideoId(vid.id);
                    setActiveSeekSeconds(0);
                  }}
                  className={`p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-gradient-to-r from-amber-500/20 to-emerald-500/10 border-amber-400/50 shadow-md ring-1 ring-amber-400/25'
                      : 'bg-black/35 hover:bg-black/55 border-white/10 text-slate-300'
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                        isSelected ? 'bg-amber-400 text-brand-depth' : 'bg-white/10 text-slate-300'
                      }`}>
                        {vid.category}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 tabular-nums">{vid.duration}</span>
                    </div>
                    <h4 className={`text-xs font-black truncate ${isSelected ? 'text-white' : 'text-slate-200'}`}>
                      {vid.title}
                    </h4>
                  </div>
                  <div className={`p-1.5 rounded-lg shrink-0 ${
                    isSelected ? 'bg-amber-400 text-brand-depth' : 'bg-white/5 text-slate-400'
                  }`}>
                    <Play size={11} className="fill-current ml-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. MAIN VIDEO PLAYER + INTERACTIVE CHAPTERS & KINETIC ANIMATOR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        
        {/* COLUMN 1: EMBEDDED INLINE VIDEO PLAYER & CHAPTERS (7 cols) */}
        <div className="lg:col-span-7 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-brand-sidebar/85 via-[#081b28]/80 to-brand-depth/95 border border-white/10 shadow-xl space-y-4">
          <div className="space-y-3.5 sm:space-y-5">
            
            {/* Active Video Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-white/10">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5 text-[10px] font-black uppercase">
                  <span className="text-red-400">{activeVideo.category}</span>
                  <span className="text-slate-600" aria-hidden="true">·</span>
                  <span className="font-mono text-slate-400 normal-case tabular-nums">{activeVideo.duration}</span>
                </div>
                <h4 className="text-sm sm:text-base font-black text-white leading-snug">{activeVideo.title}</h4>
                <p className="text-[11px] text-slate-400 line-clamp-1">{activeVideo.subtitle}</p>
              </div>

              <button
                onClick={() => setShowVideoModal(true)}
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 w-fit"
                title="Expand to Fullscreen Cinema Mode"
              >
                <Maximize2 size={13} />
                <span>Cinema</span>
              </button>
            </div>

            {/* In-Page Embedded Video Player */}
            <div className="relative w-full aspect-video rounded-xl sm:rounded-2xl overflow-hidden bg-black border border-white/10 shadow-xl">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${activeVideo.embedId}?start=${activeSeekSeconds}&rel=0&modestbranding=1`}
                title={activeVideo.title}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            {/* Description and Quick Actions */}
            <div className="space-y-2.5">
              <p className="text-xs text-slate-300 leading-relaxed">
                {activeVideo.description}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span className="font-bold text-amber-300">By:</span>
                  <span>{activeVideo.speaker}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleCopy(activeVideo.videoUrl, `url_${activeVideo.id}`)}
                    className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer"
                  >
                    {copiedKey === `url_${activeVideo.id}` ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    <span>{copiedKey === `url_${activeVideo.id}` ? 'Copied' : 'Copy'}</span>
                  </button>

                  <a
                    href={activeVideo.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-[11px] font-bold flex items-center gap-1 transition-all"
                  >
                    <span>YouTube</span>
                    <ExternalLink size={11} />
                  </a>
                </div>
              </div>
            </div>

            {/* Interactive Chapter Timestamps (Collapsible — closed by default) */}
            {activeVideo.keyTimestamps.length > 0 && (
              <div className="pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowChaptersDropdown((prev) => !prev)}
                  className="w-full py-2 px-3 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 flex items-center justify-between text-xs font-bold text-slate-200 cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Clock size={13} className="text-amber-400" />
                    <span>Chapters &amp; Key Timestamps ({activeVideo.keyTimestamps.length})</span>
                  </span>
                  <ChevronDown
                    size={15}
                    className={`text-slate-400 transition-transform duration-200 ${showChaptersDropdown ? 'rotate-180 text-amber-300' : ''}`}
                  />
                </button>

                {showChaptersDropdown && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2.5">
                    {activeVideo.keyTimestamps.map((ts, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSeekAndPlay(ts.seconds)}
                        className="p-2.5 rounded-xl bg-white/5 hover:bg-amber-400/10 border border-white/5 hover:border-amber-400/30 text-left transition-all cursor-pointer group space-y-0.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-amber-400 text-[11px] font-black bg-amber-400/15 px-1.5 py-0.5 rounded">
                            {ts.time}
                          </span>
                          <ChevronRight size={13} className="text-slate-500 group-hover:text-amber-300 transition-all" />
                        </div>
                        <h6 className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors">
                          {ts.title}
                        </h6>
                        <p className="text-[10px] text-slate-400 line-clamp-1">{ts.note}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>
        </div>

        {/* COLUMN 2: KINETIC ANIMATION CANVAS (5 cols) */}
        <div className="lg:col-span-5 p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-gradient-to-br from-brand-sidebar/85 via-[#081b28]/80 to-brand-depth/95 border border-white/10 shadow-xl space-y-4">
          <div className="space-y-4 relative">

            {/* Animation Title & Control Bar */}
            <div className="relative z-10 flex items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center">
                  <Sparkles size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-black text-white">{guide.animationDetails.title}</h4>
                  <p className="text-[10px] text-slate-400">Kinetic Dynamic Motion</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsPlayingAnimation(!isPlayingAnimation)}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                    isPlayingAnimation 
                      ? 'bg-amber-500/20 text-amber-300 border-amber-400/40' 
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                  }`}
                  title={isPlayingAnimation ? 'Pause Animation' : 'Play Animation'}
                >
                  {isPlayingAnimation ? <Pause size={14} /> : <Play size={14} className="fill-current" />}
                  <span className="text-[10px] font-mono">{isPlayingAnimation ? 'Playing' : 'Paused'}</span>
                </button>

                <button
                  onClick={() => setActiveStageIdx(0)}
                  className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/10 transition-all cursor-pointer"
                  title="Reset Stage"
                >
                  <RotateCcw size={14} />
                </button>
              </div>
            </div>

            {/* Kinetic Animation Visual Stage Container */}
            <div data-keep-dark="true" className="relative z-10 w-full h-52 sm:h-64 rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 border border-white/10 flex items-center justify-center p-4 sm:p-6 overflow-hidden shadow-inner">
              
              {/* SHAHADA KINETIC GRAPHIC */}
              {pillarId === 'shahada' && (
                <div className="relative w-full h-full flex flex-col items-center justify-center text-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 40, ease: 'linear' }}
                    className="absolute w-48 h-48 sm:w-56 sm:h-56 rounded-full border border-dashed border-amber-400/30"
                  />
                  <motion.div
                    animate={{ rotate: -360, scale: [1, 1.05, 1] }}
                    transition={{ rotate: { repeat: Infinity, duration: 30, ease: 'linear' }, scale: { repeat: Infinity, duration: 4, ease: 'easeInOut' } }}
                    className="absolute w-36 h-36 sm:w-44 sm:h-44 rounded-full border border-amber-400/20 bg-amber-500/5 shadow-[0_0_50px_rgba(245,158,11,0.15)]"
                  />

                  <motion.div
                    key={currentStage.id}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    transition={{ duration: 0.5 }}
                    className="relative z-10 space-y-2 max-w-sm"
                  >
                    <div className="text-2xl sm:text-3xl font-arabic font-black text-amber-300 leading-relaxed drop-shadow-[0_0_20px_rgba(245,158,11,0.6)]">
                      {currentStage.arabic}
                    </div>
                    <div className="text-sm font-black text-white uppercase tracking-wider">
                      {currentStage.name}
                    </div>
                    <div className="text-xs text-slate-300 leading-relaxed px-4">
                      {currentStage.explanation}
                    </div>
                  </motion.div>
                </div>
              )}

              {/* SALAH KINETIC GRAPHIC */}
              {pillarId === 'salah' && (
                <div className="relative w-full h-full flex flex-col items-center justify-center text-center">
                  <div className="relative w-full max-w-md h-28 flex items-end justify-center gap-2 pb-2 border-b border-white/10">
                    {guide.animationDetails.stages.map((stg, idx) => {
                      const isCurr = idx === activeStageIdx;
                      return (
                        <div 
                          key={stg.id}
                          onClick={() => setActiveStageIdx(idx)}
                          className="flex flex-col items-center cursor-pointer group"
                        >
                          <div className={`w-7 h-14 sm:w-9 sm:h-18 rounded-xl transition-all flex flex-col items-center justify-end p-1 relative ${
                            isCurr ? 'bg-emerald-500/20 border-2 border-emerald-400 scale-110 shadow-lg shadow-emerald-500/30' : 'bg-white/5 border border-white/10 opacity-40 hover:opacity-80'
                          }`}>
                            <div className={`w-2.5 h-2.5 rounded-full mb-1 ${isCurr ? 'bg-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.8)]' : 'bg-slate-400'}`} />
                            <div className={`w-3.5 rounded-t-md ${
                              stg.id === 'sujud' ? 'h-3 w-5' : stg.id === 'ruku' ? 'h-5 rotate-45' : 'h-8'
                            } ${isCurr ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                          </div>
                          <span className={`text-[8px] font-bold uppercase mt-1 ${isCurr ? 'text-emerald-400' : 'text-slate-500'}`}>
                            {idx + 1}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <motion.div
                    key={currentStage.id}
                    initial={{ y: 8, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="mt-3 space-y-0.5"
                  >
                    <span className="text-base font-arabic font-bold text-amber-300 block">{currentStage.arabic}</span>
                    <span className="text-xs font-bold text-white uppercase tracking-wider">{currentStage.name}</span>
                    <p className="text-[11px] text-slate-300">{currentStage.explanation}</p>
                  </motion.div>
                </div>
              )}

              {/* ZAKAT KINETIC GRAPHIC */}
              {pillarId === 'zakat' && (
                <div className="relative w-full h-full flex flex-col items-center justify-center text-center">
                  <div className="flex items-center justify-center gap-6 sm:gap-10 mb-3">
                    <div className="p-3 rounded-2xl bg-white/5 border border-white/10 text-center space-y-1">
                      <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-300 mx-auto">
                        <Coins size={18} />
                      </div>
                      <span className="text-[9px] font-bold text-slate-400 uppercase">Surplus Assets</span>
                      <span className="text-xs font-black text-white font-mono block">97.5% Retained</span>
                    </div>

                    <motion.div 
                      animate={{ x: [0, 6, 0] }} 
                      transition={{ repeat: Infinity, duration: 1.5 }}
                      className="flex flex-col items-center text-emerald-400"
                    >
                      <span className="text-[9px] font-black uppercase font-mono bg-emerald-500/20 px-2 py-0.5 rounded-md border border-emerald-500/30 mb-1">
                        2.5% Pure
                      </span>
                      <ArrowRight size={18} />
                    </motion.div>

                    <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-center space-y-1">
                      <div className="w-10 h-10 rounded-xl bg-emerald-400/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 mx-auto">
                        <Heart size={18} />
                      </div>
                      <span className="text-[9px] font-bold text-emerald-400 uppercase">8 Beneficiaries</span>
                      <span className="text-xs font-black text-emerald-300 font-mono block">Purified Barakah</span>
                    </div>
                  </div>

                  <motion.div key={currentStage.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-0.5">
                    <span className="text-sm font-arabic font-bold text-amber-300">{currentStage.arabic}</span>
                    <p className="text-xs text-slate-200">{currentStage.explanation}</p>
                  </motion.div>
                </div>
              )}

              {/* SAWM KINETIC GRAPHIC */}
              {pillarId === 'sawm' && (
                <div className="relative w-full h-full flex flex-col items-center justify-center text-center">
                  <div className="relative w-44 h-20 overflow-hidden border-b-2 border-amber-400/40 mb-3 flex items-center justify-center">
                    <motion.div
                      animate={{ rotate: 180 }}
                      transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
                      className="absolute top-0 w-36 h-36 rounded-full border border-dashed border-white/20"
                    >
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-amber-400 shadow-[0_0_20px_rgba(245,158,11,1)] flex items-center justify-center text-black">
                        <Sun size={12} />
                      </div>
                      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-6 h-6 rounded-full bg-indigo-400 shadow-[0_0_20px_rgba(99,102,241,1)] flex items-center justify-center text-white">
                        <Moon size={12} />
                      </div>
                    </motion.div>
                  </div>

                  <motion.div key={currentStage.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-0.5">
                    <span className="text-sm font-arabic font-bold text-amber-300">{currentStage.arabic}</span>
                    <span className="text-xs font-bold text-white uppercase tracking-wider block">{currentStage.name}</span>
                    <p className="text-[11px] text-slate-300 max-w-xs">{currentStage.explanation}</p>
                  </motion.div>
                </div>
              )}

              {/* HAJJ KINETIC GRAPHIC */}
              {pillarId === 'hajj' && (
                <div className="relative w-full h-full flex flex-col items-center justify-center text-center">
                  <div className="relative w-36 h-36 flex items-center justify-center">
                    <motion.div
                      animate={{ rotate: -360 }}
                      transition={{ repeat: Infinity, duration: 15, ease: 'linear' }}
                      className="absolute w-32 h-32 rounded-full border border-dashed border-emerald-400/30"
                    >
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 absolute top-0 left-1/2 -translate-x-1/2 shadow-[0_0_10px_rgba(52,211,153,1)]" />
                    </motion.div>
                    <motion.div
                      animate={{ rotate: -360 }}
                      transition={{ repeat: Infinity, duration: 10, ease: 'linear' }}
                      className="absolute w-24 h-24 rounded-full border border-amber-400/30"
                    >
                      <div className="w-2 h-2 rounded-full bg-amber-400 absolute bottom-0 left-1/2 -translate-x-1/2 shadow-[0_0_10px_rgba(245,158,11,1)]" />
                    </motion.div>

                    <div className="w-10 h-10 bg-black border-2 border-amber-400 rounded-lg shadow-[0_0_30px_rgba(245,158,11,0.5)] flex items-center justify-center text-[9px] font-black text-amber-300 uppercase tracking-widest font-mono">
                      كَعْبَة
                    </div>
                  </div>

                  <motion.div key={currentStage.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-0.5 mt-1">
                    <span className="text-sm font-arabic font-bold text-amber-300">{currentStage.arabic}</span>
                    <span className="text-xs font-bold text-white uppercase tracking-wider block">{currentStage.name}</span>
                    <p className="text-[11px] text-slate-300 max-w-xs">{currentStage.explanation}</p>
                  </motion.div>
                </div>
              )}

            </div>

            {/* Stages Step Navigators */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2">
              {guide.animationDetails.stages.map((stg, idx) => {
                const isSelected = idx === activeStageIdx;
                return (
                  <button
                    key={stg.id}
                    onClick={() => {
                      setActiveStageIdx(idx);
                      setIsPlayingAnimation(false);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-amber-400 text-brand-depth border-amber-400 font-bold shadow-md'
                        : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'
                    }`}
                  >
                    <span className="text-[9px] block opacity-75 uppercase">Phase {idx + 1}</span>
                    <span className="text-[11px] font-bold block truncate">{stg.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

      </div>

      {/* FULL-SCREEN VIDEO PLAYER MODAL (CINEMA MODE) */}
      <AnimatePresence>
        {showVideoModal && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-black/90 backdrop-blur-2xl">
            <motion.div
              data-keep-dark="true"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-5xl bg-slate-950 rounded-[2.5rem] border border-amber-500/30 overflow-hidden shadow-2xl flex flex-col max-h-[92vh]"
            >
              {/* Modal Header */}
              <div className="p-4 sm:p-6 bg-white/5 border-b border-white/10 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-red-500/20 text-red-400 border border-red-500/30 flex items-center justify-center shrink-0">
                    <Video size={20} />
                  </div>
                  <div className="truncate">
                    <h3 className="text-sm sm:text-base font-black text-white truncate max-w-md sm:max-w-xl">
                      {activeVideo.title}
                    </h3>
                    <p className="text-xs text-amber-300 font-arabic font-bold truncate">
                      {guide.pillarName} • {guide.pillarArabic} — {activeVideo.category} ({activeVideo.duration})
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setShowVideoModal(false)}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer shrink-0"
                >
                  Close Player
                </button>
              </div>

              {/* Video Player Container */}
              <div className="relative w-full aspect-video bg-black flex items-center justify-center">
                <iframe
                  src={`https://www.youtube-nocookie.com/embed/${activeVideo.embedId}?autoplay=1&start=${activeSeekSeconds}&rel=0&modestbranding=1`}
                  title={activeVideo.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>

              {/* Modal Footer Chapters & Information */}
              <div className="p-5 sm:p-6 bg-black/50 overflow-y-auto space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-xs font-black text-white uppercase tracking-wider">Video Overview</h4>
                    <p className="text-xs text-slate-300 leading-relaxed mt-1">{activeVideo.description}</p>
                  </div>
                  <a
                    href={activeVideo.videoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 text-xs font-bold uppercase tracking-wider transition-all shrink-0 w-fit"
                  >
                    <span>Open on YouTube</span>
                    <ExternalLink size={12} />
                  </a>
                </div>

                {/* Key Chapters */}
                {activeVideo.keyTimestamps.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-white/10">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Chapters & Milestones (Click to seek)</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {activeVideo.keyTimestamps.map((ts, idx) => (
                        <button
                          key={idx}
                          onClick={() => setActiveSeekSeconds(ts.seconds)}
                          className="p-2.5 rounded-xl bg-white/5 hover:bg-amber-400/20 border border-white/5 hover:border-amber-400/40 text-left space-y-1 transition-all cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded">
                              {ts.time}
                            </span>
                            <span className="text-xs font-bold text-white truncate">{ts.title}</span>
                          </div>
                          <p className="text-[10px] text-slate-400 line-clamp-1">{ts.note}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
