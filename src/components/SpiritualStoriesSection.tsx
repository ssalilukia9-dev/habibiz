import React, { useState, useEffect, useMemo, memo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, Plus, Grid, Columns, Heart, Eye, 
  Flame, Clock, ChevronRight, Compass, Filter, RefreshCw, MessageCircle
} from 'lucide-react';
import { UserStory } from '../types.ts';
import { SegmentedStoryRing } from './SegmentedStoryRing.tsx';
import { StoryGroup, getStoryGroupKey, groupStoriesByUser } from '../lib/storyGroups.ts';

interface SpiritualStoriesSectionProps {
  userStories: UserStory[];
  currentUser: any;
  seenStoryIds: Set<string>;
  onOpenStory: (storyIndex: number) => void;
  onOpenStoryGroup?: (groupKey: string, initialStoryIndex: number) => void;
  onCreateStory: () => void;
  onLikeStory?: (storyId: string) => void;
  isLoading?: boolean;
}

// Fallback high-quality background for stories with broken or missing URLs
const DEFAULT_STORY_BG = 'https://images.unsplash.com/photo-1542810634-71277d95dcbb?auto=format&fit=crop&q=80&w=600';

// Optimized Lazy-Loaded Image with Smooth Fade-in and Error Fallback
const LazyStoryImage = memo(({ 
  src, 
  alt, 
  className = '', 
  fallback = DEFAULT_STORY_BG 
}: { 
  src?: string; 
  alt: string; 
  className?: string; 
  fallback?: string; 
}) => {
  const [loaded, setLoaded] = useState(false);
  const [imgSrc, setImgSrc] = useState(src || fallback);

  useEffect(() => {
    setImgSrc(src || fallback);
    setLoaded(false);
  }, [src, fallback]);

  return (
    <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
      {!loaded && (
        <div className="absolute inset-0 bg-slate-800/80 animate-pulse flex items-center justify-center">
          <Sparkles size={16} className="text-emerald-500/40 animate-spin" />
        </div>
      )}
      <img
        src={imgSrc}
        alt={alt}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (imgSrc !== fallback) {
            setImgSrc(fallback);
          }
          setLoaded(true);
        }}
        className={`w-full h-full object-cover transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
});

LazyStoryImage.displayName = 'LazyStoryImage';

// Memoized Single Story Card for the Grid Layout
const StoryGridCard = memo(({
  story,
  group,
  isSeen,
  onOpen,
  isOwnStory
}: {
  story: UserStory;
  group?: StoryGroup;
  isSeen: boolean;
  onOpen: () => void;
  isOwnStory: boolean;
}) => {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.25 }}
      whileHover={{ y: -4, scale: 1.02 }}
      whileTap={{ scale: 0.97 }}
      onClick={onOpen}
      className={`group relative rounded-3xl overflow-hidden cursor-pointer border transition-all duration-300 flex flex-col justify-between aspect-[3/4] sm:aspect-[4/5] shadow-lg ${
        isSeen 
          ? 'border-white/10 opacity-85 hover:opacity-100 hover:border-emerald-500/40' 
          : 'border-emerald-500/40 shadow-emerald-950/40 hover:border-amber-400/80 hover:shadow-amber-500/10'
      }`}
      style={{ contentVisibility: 'auto', containIntrinsicSize: '200px 260px' }}
    >
      {/* Background Image with Lazy Loading */}
      <div className="absolute inset-0 z-0">
        <LazyStoryImage
          src={story.mediaUrl}
          alt={story.caption || story.userName}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {/* Dark & Vibrant Multi-Stop Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-black/30" />
      </div>

      {/* Top Header: Category Tag & Status Ring */}
      <div className="relative z-10 p-3 sm:p-3.5 flex items-start justify-between gap-2">
        <span className="px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md border border-white/15 text-[10px] font-bold text-amber-300 tracking-wide uppercase truncate max-w-[130px] shadow-sm">
          {story.category || 'Reflection'}
        </span>

        {/* Live Indicator / Seen Badge */}
        {!isSeen && (
          <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/90 text-slate-950 text-[9px] font-black uppercase tracking-wider shadow-sm">
            New
          </span>
        )}
      </div>

      {/* Bottom Content: Author, Caption & Likes */}
      <div className="relative z-10 p-3 sm:p-3.5 space-y-2 bg-gradient-to-t from-slate-950/95 via-slate-950/80 to-transparent pt-6">
        {/* Ayah or Snippet Tag if Present */}
        {story.ayahRef && (
          <div className="flex items-center gap-1 text-[10px] text-amber-300/90 font-medium truncate">
            <Sparkles size={11} className="shrink-0 text-amber-400" />
            <span className="truncate">{story.ayahRef}</span>
          </div>
        )}

        {/* Caption Snippet */}
        {story.caption && (
          <p className="text-xs text-white/95 font-medium line-clamp-2 leading-snug drop-shadow-sm">
            {story.caption}
          </p>
        )}

        {/* Author Avatar & Like Count */}
        <div className="flex items-center justify-between pt-1 border-t border-white/10 text-slate-300">
          <div className="flex items-center gap-2 min-w-0">
            <SegmentedStoryRing
              seenFlags={group ? group.seenFlags : [isSeen]}
              size={28}
              strokeWidth={2}
              ringStyle={story.ringStyle}
            >
              {story.userAvatar ? (
                <img src={story.userAvatar} alt={story.userName} className="w-full h-full object-cover" loading="lazy" />
              ) : (
                <span className="text-[10px] font-black text-amber-300">
                  {story.userName ? story.userName[0].toUpperCase() : 'U'}
                </span>
              )}
            </SegmentedStoryRing>
            <span className="text-[11px] font-bold text-slate-200 truncate group-hover:text-amber-300 transition-colors">
              {isOwnStory ? 'You' : story.userName}
            </span>
          </div>

          <div className="flex items-center gap-2 text-[10px] font-bold text-slate-300 shrink-0 tabular-nums">
            <span className="inline-flex items-center gap-1 text-emerald-300" title="Views">
              <Eye size={10} />
              <span>{(story.viewsCount || 0).toLocaleString()}</span>
            </span>
            {(story.commentsCount || 0) > 0 && (
              <span className="inline-flex items-center gap-0.5 text-slate-300" title="Comments">
                <MessageCircle size={10} />
                <span>{story.commentsCount}</span>
              </span>
            )}
            {story.likesCount !== undefined && story.likesCount > 0 && (
              <span className="inline-flex items-center gap-0.5 text-rose-300" title="Likes">
                <Heart size={10} className="fill-rose-400 text-rose-400" />
                <span>{story.likesCount}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
});

StoryGridCard.displayName = 'StoryGridCard';

// Memoized Grouped User Ring for the Horizontal Reel (1 ring per user, divided into N segments)
const StoryReelAvatar = memo(({
  group,
  onOpen,
  isOwnStory
}: {
  group: StoryGroup;
  onOpen: () => void;
  isOwnStory: boolean;
}) => {
  const previewStory = group.stories[group.firstUnseenIndex] || group.stories[group.stories.length - 1];
  const avatarSrc = group.userAvatar || previewStory?.mediaUrl;
  const count = group.stories.length;

  return (
    <button
      onClick={onOpen}
      className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer touch-manipulation min-w-[68px]"
      title={`View ${isOwnStory ? 'your' : `${group.userName}'s`} ${count === 1 ? 'story' : `${count} stories`}`}
    >
      <div className={`relative transition-transform duration-200 group-hover:scale-105 ${!group.hasUnseen ? 'opacity-80 group-hover:opacity-100' : ''}`}>
        <SegmentedStoryRing
          seenFlags={group.seenFlags}
          size={64}
          strokeWidth={2.8}
          ringStyle={group.ringStyle}
        >
          {avatarSrc ? (
            <LazyStoryImage src={avatarSrc} alt={group.userName} className="w-full h-full object-cover" />
          ) : (
            <span className="font-black text-amber-300 text-sm">
              {group.userName ? group.userName[0].toUpperCase() : 'U'}
            </span>
          )}
        </SegmentedStoryRing>
        {group.hasUnseen && (
          <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 bg-emerald-400 rounded-full border-2 border-slate-950 shadow-sm" />
        )}
      </div>
      <span className="text-[10px] sm:text-[11px] font-bold text-slate-300 truncate max-w-[68px] sm:max-w-[76px] group-hover:text-amber-300 transition-colors">
        {isOwnStory ? 'Your Story' : group.userName}
      </span>
      <span className="text-[9px] text-slate-400 font-semibold tabular-nums flex items-center gap-1">
        {count > 1 && (
          <>
            <span className={group.hasUnseen ? 'text-emerald-300 font-bold' : 'text-slate-400'}>
              {count}
            </span>
            <span aria-hidden="true">·</span>
          </>
        )}
        <Eye size={9} className="text-emerald-400" />
        <span>{group.totalViews.toLocaleString()}</span>
      </span>
    </button>
  );
});

StoryReelAvatar.displayName = 'StoryReelAvatar';

export const SpiritualStoriesSection: React.FC<SpiritualStoriesSectionProps> = ({
  userStories,
  currentUser,
  seenStoryIds,
  onOpenStory,
  onOpenStoryGroup,
  onCreateStory,
  onLikeStory,
  isLoading = false
}) => {
  // Mode toggle: 'reel' (horizontal story circles) vs 'grid' (high-performance visual cards)
  const [layoutMode, setLayoutMode] = useState<'reel' | 'grid'>(() => {
    try {
      return (localStorage.getItem('sanctuary_stories_layout_mode') as 'reel' | 'grid') || 'reel';
    } catch {
      return 'reel';
    }
  });

  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const handleToggleLayout = (mode: 'reel' | 'grid') => {
    setLayoutMode(mode);
    try {
      localStorage.setItem('sanctuary_stories_layout_mode', mode);
    } catch {}
  };

  // Group all stories strictly by user so each individual gets ONE ring divided into N segments
  const storyGroups = useMemo(() => {
    return groupStoriesByUser(userStories, seenStoryIds, currentUser?.uid);
  }, [userStories, seenStoryIds, currentUser?.uid]);

  const groupMap = useMemo(() => {
    const map = new Map<string, StoryGroup>();
    storyGroups.forEach((g) => map.set(g.key, g));
    return map;
  }, [storyGroups]);

  const myGroup = useMemo(() => {
    if (!currentUser?.uid) return null;
    return storyGroups.find((g) => g.userId === currentUser.uid) || null;
  }, [storyGroups, currentUser?.uid]);

  const otherGroups = useMemo(() => {
    if (!currentUser?.uid) return storyGroups;
    return storyGroups.filter((g) => g.userId !== currentUser.uid);
  }, [storyGroups, currentUser?.uid]);

  const handleOpenGroup = (group: StoryGroup, storyIndexOverride?: number) => {
    const targetIdx =
      storyIndexOverride !== undefined ? storyIndexOverride : group.firstUnseenIndex;
    if (onOpenStoryGroup) {
      onOpenStoryGroup(group.key, targetIdx);
      return;
    }
    const targetStory = group.stories[targetIdx] || group.stories[0];
    const fallbackIdx = targetStory ? userStories.findIndex((s) => s.id === targetStory.id) : 0;
    onOpenStory(fallbackIdx >= 0 ? fallbackIdx : 0);
  };

  // Filtered stories for grid view
  const categories = useMemo(() => {
    const cats = new Set<string>();
    userStories.forEach(s => {
      if (s.category) cats.add(s.category);
    });
    return ['All', ...Array.from(cats)];
  }, [userStories]);

  const filteredStories = useMemo(() => {
    if (selectedCategory === 'All') return userStories;
    return userStories.filter(s => s.category === selectedCategory);
  }, [userStories, selectedCategory]);

  return (
    <div className="pb-5 border-b border-white/10 space-y-3.5 transition-all">
      {/* Header with Title, Count, Add Button and Mode Switcher */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-black uppercase text-amber-300 tracking-wider">
              Spiritual Stories & Moments
            </span>
            <span className="text-[10px] text-slate-400 font-mono font-bold tabular-nums">
              &bull; {userStories.length} {userStories.length === 1 ? 'story' : 'stories'}
              {storyGroups.length > 0 && storyGroups.length !== userStories.length
                ? ` · ${storyGroups.length} ${storyGroups.length === 1 ? 'user' : 'users'}`
                : ''}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Layout Mode Switcher */}
          <div className="flex items-center bg-black/50 p-0.5 rounded-xl border border-white/10">
            <button
              onClick={() => handleToggleLayout('reel')}
              className={`p-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                layoutMode === 'reel'
                  ? 'bg-emerald-500 text-slate-950 shadow font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Horizontal Reel View"
            >
              <Columns size={13} />
            </button>
            <button
              onClick={() => handleToggleLayout('grid')}
              className={`p-1.5 rounded-lg text-xs transition-all cursor-pointer ${
                layoutMode === 'grid'
                  ? 'bg-emerald-500 text-slate-950 shadow font-bold'
                  : 'text-slate-400 hover:text-white'
              }`}
              title="Visual Grid View"
            >
              <Grid size={13} />
            </button>
          </div>

          {/* Add Moment Action */}
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            onClick={onCreateStory}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-emerald-500/20"
          >
            <Plus size={13} className="stroke-[3]" />
            <span>Add Moment</span>
          </motion.button>
        </div>
      </div>

      {/* REEL MODE: Optimized Horizontal Scroll Carousel */}
      {layoutMode === 'reel' && (
        <div className="flex items-center gap-3.5 sm:gap-4 overflow-x-auto pb-1.5 no-scrollbar pt-1 scroll-smooth">
          {/* "Your Story" Slot (ONE ring divided into N segments for all of your active stories) */}
          {myGroup ? (
            <div key="your-story-active" className="flex flex-col items-center gap-1.5 shrink-0 group relative min-w-[68px]">
              <div className="relative">
                <button
                  onClick={() => handleOpenGroup(myGroup)}
                  className="group-hover:scale-105 transition-transform cursor-pointer block touch-manipulation"
                  title={`View your ${myGroup.stories.length === 1 ? 'active story' : `${myGroup.stories.length} active stories`}`}
                >
                  <SegmentedStoryRing
                    seenFlags={myGroup.seenFlags}
                    size={64}
                    strokeWidth={2.8}
                    ringStyle={myGroup.ringStyle}
                  >
                    {currentUser?.photoURL ? (
                      <LazyStoryImage src={currentUser.photoURL} alt={currentUser.displayName || 'You'} className="w-full h-full object-cover" />
                    ) : (
                      <span className="font-black text-amber-300 text-sm">
                        {currentUser?.displayName ? currentUser.displayName[0].toUpperCase() : 'U'}
                      </span>
                    )}
                  </SegmentedStoryRing>
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onCreateStory();
                  }}
                  className="absolute bottom-0 right-0 w-5 h-5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-full border-2 border-slate-950 flex items-center justify-center transition-all shadow-md cursor-pointer hover:scale-110"
                  title="Add another moment"
                >
                  <Plus size={11} className="stroke-[3]" />
                </button>
              </div>
              <span className="text-[10px] sm:text-[11px] font-bold text-emerald-300 group-hover:text-white">Your Story</span>
              <span className="text-[9px] text-slate-400 font-semibold tabular-nums flex items-center gap-1">
                {myGroup.stories.length > 1 && (
                  <>
                    <span className="text-emerald-300 font-bold">{myGroup.stories.length}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <Eye size={9} className="text-emerald-400" />
                <span>{myGroup.totalViews.toLocaleString()}</span>
              </span>
            </div>
          ) : (
            <button
              key="create-your-story"
              onClick={onCreateStory}
              className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer min-w-[68px]"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 border-2 border-dashed border-emerald-400/70 flex items-center justify-center text-emerald-300 group-hover:scale-105 group-hover:border-emerald-300 group-hover:bg-emerald-500/20 transition-all shadow-md">
                <Plus size={22} className="stroke-[2.5]" />
              </div>
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-300 group-hover:text-emerald-300">Your Story</span>
            </button>
          )}

          {/* One segmented story ring per unique active user */}
          {otherGroups.map((group) => (
            <StoryReelAvatar
              key={group.key}
              group={group}
              isOwnStory={false}
              onOpen={() => handleOpenGroup(group)}
            />
          ))}

          {/* Empty Prompt if no stories */}
          {userStories.length === 0 && (
            <div 
              onClick={onCreateStory}
              className="flex items-center gap-2.5 px-3 py-2 cursor-pointer text-slate-400 hover:text-emerald-300 transition-all flex-1 min-w-[240px]"
            >
              <Sparkles size={16} className="text-amber-400 shrink-0" />
              <span className="text-xs font-medium">Be the first to share a 24h spiritual moment with the Ummah</span>
            </div>
          )}
        </div>
      )}

      {/* GRID MODE: Responsive Bento / Tile Grid Layout with Lazy-Loaded Previews */}
      {layoutMode === 'grid' && (
        <div className="space-y-3 pt-1">
          {/* Category Filter Chips for Grid */}
          {categories.length > 2 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-emerald-500 text-slate-950 shadow-md'
                      : 'bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/5'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {/* Grid Container */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
            {/* Create Story Card in Grid */}
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={onCreateStory}
              className="rounded-3xl border-2 border-dashed border-emerald-500/40 hover:border-emerald-400 bg-emerald-950/20 hover:bg-emerald-900/30 p-4 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-all aspect-[3/4] sm:aspect-[4/5] shadow-lg group"
            >
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center group-hover:scale-110 group-hover:bg-emerald-500 group-hover:text-slate-950 transition-all shadow">
                <Plus size={24} className="stroke-[3]" />
              </div>
              <div>
                <p className="text-xs font-black text-white group-hover:text-emerald-300">Share Moment</p>
                <p className="text-[10px] text-slate-400 mt-0.5">24h Tadabbur & Ayat</p>
              </div>
            </motion.div>

            {/* Render Story Cards */}
            {filteredStories.map((story) => {
              const group = groupMap.get(getStoryGroupKey(story));
              const indexInGroup = group
                ? Math.max(0, group.stories.findIndex((s) => s.id === story.id))
                : 0;
              const isSeen = seenStoryIds.has(story.id);
              const isOwn = story.userId === currentUser?.uid;

              return (
                <StoryGridCard
                  key={story.id}
                  story={story}
                  group={group}
                  isSeen={isSeen}
                  isOwnStory={isOwn}
                  onOpen={() => {
                    if (group) {
                      handleOpenGroup(group, indexInGroup);
                    } else {
                      const originalIndex = userStories.findIndex(s => s.id === story.id);
                      onOpenStory(originalIndex >= 0 ? originalIndex : 0);
                    }
                  }}
                />
              );
            })}
          </div>

          {filteredStories.length === 0 && (
            <div className="text-center py-6 bg-white/5 rounded-2xl border border-white/5">
              <p className="text-xs text-slate-400">No reflections in this category yet.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SpiritualStoriesSection;
