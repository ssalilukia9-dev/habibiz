import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Music,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Heart,
  Repeat,
  Volume2,
  VolumeX,
  ListMusic,
  BookOpen,
  Search,
} from 'lucide-react';
import nasheedsArt from '../../assets/images/kids_nasheeds_art_1798704737100.jpg';
import {
  KidsNasheedCategory,
  KidsNasheedItem,
} from '../../services/habibiKidsService.ts';

interface KidsNasheedsSectionProps {
  tracks: KidsNasheedItem[];
  loading: boolean;
  favouriteIds: string[];
  onToggleFavourite: (track: KidsNasheedItem) => void;
  hasAccess: boolean;
  onRequireAccess: () => void;
}

const CATEGORIES: Array<{ id: 'all' | 'favourites' | KidsNasheedCategory; label: string }> = [
  { id: 'all', label: 'All Audio' },
  { id: 'favourites', label: 'Favourites' },
  { id: 'nasheed', label: 'Nasheeds' },
  { id: 'quran_recitation', label: 'Quran Recitations' },
  { id: 'bedtime_story', label: 'Bedtime Stories' },
  { id: 'islamic_audio', label: 'Islamic Audio' },
];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export default function KidsNasheedsSection({
  tracks,
  loading,
  favouriteIds,
  onToggleFavourite,
  hasAccess,
  onRequireAccess,
}: KidsNasheedsSectionProps) {
  const [category, setCategory] = useState<'all' | 'favourites' | KidsNasheedCategory>('all');
  const [playlistFilter, setPlaylistFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [currentTrack, setCurrentTrack] = useState<KidsNasheedItem | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loop, setLoop] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [showLyrics, setShowLyrics] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const playlists = useMemo(() => {
    const set = new Set<string>();
    tracks.forEach((t) => {
      if (t.playlist) set.add(t.playlist);
    });
    return Array.from(set);
  }, [tracks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tracks.filter((t) => {
      if (category === 'favourites' && !favouriteIds.includes(t.id)) return false;
      if (category !== 'all' && category !== 'favourites' && t.category !== category) return false;
      if (playlistFilter !== 'all' && t.playlist !== playlistFilter) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !(t.artist || '').toLowerCase().includes(q) &&
        !(t.playlist || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tracks, category, playlistFilter, favouriteIds, search]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = speed;
    }
  }, [speed]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.loop = loop;
      audioRef.current.muted = muted;
    }
  }, [loop, muted]);

  const playTrack = (track: KidsNasheedItem) => {
    if (!hasAccess) {
      onRequireAccess();
      return;
    }
    if (currentTrack?.id === track.id && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        void audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
      return;
    }
    setCurrentTrack(track);
    setCurrentTime(0);
    setDuration(0);
    setShowLyrics(false);
    setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.playbackRate = speed;
        audioRef.current.muted = muted;
        audioRef.current.loop = loop;
        void audioRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
      }
    }, 50);
  };

  const skipTrack = (dir: -1 | 1) => {
    if (!currentTrack || filtered.length === 0) return;
    const idx = filtered.findIndex((t) => t.id === currentTrack.id);
    const nextIdx = (idx + dir + filtered.length) % filtered.length;
    playTrack(filtered[nextIdx]);
  };

  return (
    <div className="space-y-4">
      {/* Hidden Audio Element (Strictly Audio-Only Section) */}
      <audio
        ref={audioRef}
        src={currentTrack?.audioUrl || undefined}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={() => {
          if (!loop) skipTrack(1);
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* Banner (always deep emerald scrim for crisp readability in both themes) */}
      <div
        data-keep-dark="true"
        className="relative rounded-3xl overflow-hidden border border-[#144437]/25 dark:border-emerald-900/60 min-h-[132px] sm:min-h-[152px] flex items-end bg-[#0A2F26]"
      >
        <img
          src={nasheedsArt}
          alt="Nasheeds audio illustration"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#082A21]/95 via-[#082A21]/68 to-[#082A21]/20" />
        <div className="relative p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2 w-full">
          <div className="space-y-0.5">
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-white">
              Nasheeds &amp; Audio Stories
            </h2>
            <p className="text-xs sm:text-sm text-emerald-50/90 max-w-xl">
              Peaceful Islamic songs, Quran recitations, and gentle bedtime stories — calm and screen-light.
            </p>
          </div>
          <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5 shrink-0 tabular-nums">
            <ListMusic size={14} /> {tracks.length} Audio Tracks
          </span>
        </div>
      </div>

      {/* Swipeable Category Strip + Playlist & Search */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`shrink-0 whitespace-nowrap min-h-[42px] px-4 rounded-2xl text-xs font-bold border transition-colors cursor-pointer ${
                category === c.id
                  ? 'bg-[#0F7656] text-white border-[#0F7656] dark:bg-emerald-500 dark:text-[#07261E] dark:border-emerald-400'
                  : 'bg-[#FFFCF5] dark:bg-[#102420] text-[#3B554D] dark:text-slate-200 border-[#E5DCC6] dark:border-[#1E3B34] hover:border-[#0F7656]/50'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {playlists.length > 0 && (
            <select
              value={playlistFilter}
              onChange={(e) => setPlaylistFilter(e.target.value)}
              className="min-h-[44px] rounded-2xl bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] px-3.5 py-2 text-xs font-semibold text-[#143028] dark:text-emerald-50 focus:outline-none focus:border-[#0F7656]"
            >
              <option value="all">All Playlists</option>
              {playlists.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          )}
          <div className="relative flex-1 min-w-[180px] sm:max-w-xs">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B7069] dark:text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search audio..."
              className="w-full min-h-[44px] rounded-2xl bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] pl-9 pr-3 py-2 text-xs font-medium text-[#143028] dark:text-emerald-50 placeholder-[#6B8079] dark:placeholder-slate-400 focus:outline-none focus:border-[#0F7656]"
            />
          </div>
        </div>
      </div>

      {/* Active Audio Player */}
      {currentTrack && (
        <div className="rounded-[26px] bg-[#FFFCF5] dark:bg-[#102420] border border-[#0F7656]/40 dark:border-emerald-400/40 p-4 sm:p-5 space-y-4 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <img
                src={currentTrack.coverUrl || nasheedsArt}
                alt={currentTrack.title}
                referrerPolicy="no-referrer"
                className="w-14 h-14 rounded-2xl object-cover border border-[#E5DCC6] dark:border-[#1E3B34] shrink-0"
              />
              <div className="min-w-0">
                <h3 className="text-base font-extrabold text-[#143028] dark:text-emerald-50 truncate">
                  {currentTrack.title}
                </h3>
                <p className="text-xs text-[#546B64] dark:text-slate-300 truncate">
                  {currentTrack.artist} · {currentTrack.playlist}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2 shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => skipTrack(-1)}
                className="w-11 h-11 rounded-2xl border border-[#E5DCC6] dark:border-[#1E3B34] bg-[#F6F1E4] dark:bg-[#142B25] text-[#143028] dark:text-emerald-50 hover:border-[#0F7656] flex items-center justify-center cursor-pointer transition-colors"
                title="Previous"
                aria-label="Previous track"
              >
                <SkipBack size={16} />
              </button>
              <button
                type="button"
                onClick={() => playTrack(currentTrack)}
                className="w-12 h-12 rounded-full bg-[#0F7656] hover:bg-[#0C6046] text-white dark:bg-emerald-500 dark:text-[#07261E] flex items-center justify-center cursor-pointer shadow-sm transition-colors"
                title={isPlaying ? 'Pause' : 'Play'}
                aria-label={isPlaying ? 'Pause track' : 'Play track'}
              >
                {isPlaying ? <Pause size={19} /> : <Play size={19} className="ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={() => skipTrack(1)}
                className="w-11 h-11 rounded-2xl border border-[#E5DCC6] dark:border-[#1E3B34] bg-[#F6F1E4] dark:bg-[#142B25] text-[#143028] dark:text-emerald-50 hover:border-[#0F7656] flex items-center justify-center cursor-pointer transition-colors"
                title="Next"
                aria-label="Next track"
              >
                <SkipForward size={16} />
              </button>
              <button
                type="button"
                onClick={() => setLoop((p) => !p)}
                className={`w-11 h-11 rounded-2xl border flex items-center justify-center cursor-pointer transition-colors ${
                  loop
                    ? 'border-[#0F7656] text-[#0F7656] bg-[#0F7656]/10 dark:border-emerald-400 dark:text-emerald-300 dark:bg-emerald-500/15'
                    : 'border-[#E5DCC6] dark:border-[#1E3B34] text-[#546B64] dark:text-slate-300 hover:text-[#143028]'
                }`}
                title="Loop track"
                aria-label="Toggle loop"
              >
                <Repeat size={15} />
              </button>
              <button
                type="button"
                onClick={() => setSpeed((s) => (s === 1 ? 1.25 : s === 1.25 ? 0.75 : 1))}
                className="h-11 px-3 rounded-2xl border border-[#E5DCC6] dark:border-[#1E3B34] text-xs font-mono font-bold text-[#143028] dark:text-emerald-50 cursor-pointer tabular-nums"
                title="Playback speed"
              >
                {speed}x
              </button>
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="w-11 h-11 rounded-2xl border border-[#E5DCC6] dark:border-[#1E3B34] text-[#546B64] dark:text-slate-300 hover:text-[#143028] flex items-center justify-center cursor-pointer"
                title="Mute/Unmute"
                aria-label={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
              {currentTrack.lyrics && (
                <button
                  type="button"
                  onClick={() => setShowLyrics((p) => !p)}
                  className="w-11 h-11 rounded-2xl border border-[#E5DCC6] dark:border-[#1E3B34] text-[#546B64] dark:text-slate-300 hover:text-[#0F7656] flex items-center justify-center cursor-pointer"
                  title="Lyrics / Notes"
                  aria-label="Toggle lyrics"
                >
                  <BookOpen size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Seek Bar */}
          <div className="flex items-center gap-3">
            <span className="text-[11px] font-mono text-[#5B7069] dark:text-slate-300 w-10 text-right tabular-nums">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={(e) => {
                const next = Number(e.target.value);
                setCurrentTime(next);
                if (audioRef.current) audioRef.current.currentTime = next;
              }}
              className="flex-1 accent-[#0F7656] dark:accent-emerald-400 cursor-pointer"
            />
            <span className="text-[11px] font-mono text-[#5B7069] dark:text-slate-300 w-10 tabular-nums">
              {duration > 0 ? formatTime(duration) : currentTrack.duration}
            </span>
          </div>

          {showLyrics && currentTrack.lyrics && (
            <div className="rounded-2xl bg-[#F5F0E2] dark:bg-[#142B25] border border-[#E5DCC6] dark:border-[#1E3B34] p-4 text-xs sm:text-sm text-[#354E46] dark:text-slate-200 whitespace-pre-line leading-relaxed">
              {currentTrack.lyrics}
            </div>
          )}
        </div>
      )}

      {/* Audio Tracks List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 rounded-3xl bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] p-10 text-center space-y-2">
          <Music size={32} className="mx-auto text-[#0F7656] dark:text-emerald-300 opacity-75" />
          <p className="text-sm font-bold text-[#143028] dark:text-emerald-50">
            No audio tracks match this filter yet.
          </p>
          <p className="text-xs text-[#546B64] dark:text-slate-300">
            Try choosing another category or clearing your search.
          </p>
        </div>
      ) : (
        <div className="rounded-[26px] bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] divide-y divide-[#ECE4CE] dark:divide-[#1E3B34] overflow-hidden shadow-sm">
          {filtered.map((track) => {
            const isCurrent = currentTrack?.id === track.id;
            const isFav = favouriteIds.includes(track.id);
            return (
              <div
                key={track.id}
                className={`p-3.5 sm:p-4 flex items-center justify-between gap-3 transition-colors ${
                  isCurrent
                    ? 'bg-[#0F7656]/10 dark:bg-emerald-500/12'
                    : 'hover:bg-black/[0.02] dark:hover:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => playTrack(track)}
                    aria-label={isCurrent && isPlaying ? `Pause ${track.title}` : `Play ${track.title}`}
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      isCurrent && isPlaying
                        ? 'bg-[#0F7656] text-white dark:bg-emerald-500 dark:text-[#07261E]'
                        : 'bg-[#F3EDE0] dark:bg-[#142B25] border border-[#E5DCC6] dark:border-[#214038] text-[#0F7656] dark:text-emerald-300 hover:border-[#0F7656]'
                    }`}
                  >
                    {isCurrent && isPlaying ? <Pause size={18} /> : <Play size={18} className="ml-0.5" />}
                  </button>
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-[#143028] dark:text-emerald-50 truncate">
                      {track.title}
                    </h4>
                    <p className="text-xs text-[#546B64] dark:text-slate-300 truncate">
                      {track.artist} · {track.playlist} · <span className="capitalize">{track.category.replace('_', ' ')}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="hidden sm:inline text-xs font-mono text-[#5B7069] dark:text-slate-300 tabular-nums">
                    {track.duration}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleFavourite(track)}
                    className={`w-11 h-11 rounded-2xl border flex items-center justify-center transition-colors cursor-pointer ${
                      isFav
                        ? 'border-rose-500/40 bg-rose-500/12 text-rose-700 dark:text-rose-300'
                        : 'border-[#E5DCC6] dark:border-[#1E3B34] text-[#5B7069] dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-300'
                    }`}
                    title={isFav ? 'Remove from favourites' : 'Add to favourites'}
                    aria-label={isFav ? 'Remove from favourites' : 'Add to favourites'}
                  >
                    <Heart size={16} className={isFav ? 'fill-current' : ''} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
