import React, { useState, useEffect, useMemo } from 'react';
import {
  Video,
  Play,
  Heart,
  MessageSquare,
  Send,
  Trash2,
  Eye,
  X,
  Search,
  Clock,
  Star,
} from 'lucide-react';
import ConfirmDialog from '../ConfirmDialog.tsx';
import heroBanner from '../../assets/images/kids_hero_banner_1798704735251.jpg';
import {
  HabibiKidsService,
  KidsVideoItem,
  KidsVideoComment,
  extractYouTubeVideoId,
  getVideoThumbnail,
  isDirectVideoFile,
} from '../../services/habibiKidsService.ts';

interface KidsVideosSectionProps {
  videos: KidsVideoItem[];
  loading: boolean;
  currentUser?: any;
  isAdmin: boolean;
  hasAccess: boolean;
  onRequireAccess: () => void;
  onToast: (msg: string, type?: 'success' | 'error') => void;
}

export default function KidsVideosSection({
  videos,
  loading,
  currentUser,
  isAdmin,
  hasAccess,
  onRequireAccess,
  onToast,
}: KidsVideosSectionProps) {
  const uid = currentUser?.uid || currentUser?.id || '';
  const userName = currentUser?.displayName || currentUser?.name || 'Sanctuary Family';
  const userPhoto = currentUser?.photoURL || undefined;

  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [activeVideo, setActiveVideo] = useState<KidsVideoItem | null>(null);
  const [comments, setComments] = useState<KidsVideoComment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [posting, setPosting] = useState(false);
  const [pendingDeleteComment, setPendingDeleteComment] = useState<KidsVideoComment | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    videos.forEach((v) => {
      if (v.category) set.add(v.category);
    });
    return ['all', ...Array.from(set)];
  }, [videos]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return videos.filter((v) => {
      if (category !== 'all' && v.category !== category) return false;
      if (
        q &&
        !v.title.toLowerCase().includes(q) &&
        !(v.description || '').toLowerCase().includes(q) &&
        !(v.speaker || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [videos, category, search]);

  // Keep activeVideo fresh from live Firestore updates
  useEffect(() => {
    if (!activeVideo) return;
    const latest = videos.find((v) => v.id === activeVideo.id);
    if (latest) setActiveVideo(latest);
  }, [videos]);

  // Subscribe to comments when a video player modal is open
  useEffect(() => {
    if (!activeVideo) {
      setComments([]);
      return;
    }
    const unsub = HabibiKidsService.subscribeVideoComments(activeVideo.id, setComments);
    return () => unsub();
  }, [activeVideo?.id]);

  const openVideo = (v: KidsVideoItem) => {
    if (!hasAccess) {
      onRequireAccess();
      return;
    }
    setActiveVideo(v);
    void HabibiKidsService.incrementVideoViews(v.id);
  };

  const handleToggleLike = async (v: KidsVideoItem, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!uid) {
      onToast('Please sign in to like videos.', 'error');
      return;
    }
    const liked = v.likedBy?.includes(uid);
    try {
      await HabibiKidsService.toggleVideoLike(v.id, uid, !liked);
    } catch {
      onToast('Could not update like right now.', 'error');
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVideo || !commentText.trim() || posting) return;
    if (!uid) {
      onToast('Please sign in to comment.', 'error');
      return;
    }
    setPosting(true);
    try {
      await HabibiKidsService.addVideoComment(activeVideo.id, {
        userId: uid,
        userName,
        userPhoto,
        text: commentText.trim(),
      });
      setCommentText('');
      onToast('Comment posted!');
    } catch {
      onToast('Could not post comment. Please try again.', 'error');
    } finally {
      setPosting(false);
    }
  };

  const handleConfirmDeleteComment = async () => {
    if (!pendingDeleteComment || !activeVideo) return;
    try {
      await HabibiKidsService.deleteVideoComment(activeVideo.id, pendingDeleteComment.id);
      onToast('Comment removed.');
    } catch {
      onToast('Could not delete comment.', 'error');
    } finally {
      setPendingDeleteComment(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner (deep emerald scrim for crisp readability in both modes) */}
      <div
        data-keep-dark="true"
        className="relative rounded-3xl overflow-hidden border border-[#144437]/25 dark:border-emerald-900/60 min-h-[132px] sm:min-h-[152px] flex items-end bg-[#0A2F26]"
      >
        <img
          src={heroBanner}
          alt="Educational Islamic Videos"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#082A21]/95 via-[#082A21]/68 to-[#082A21]/20" />
        <div className="relative p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-2 w-full">
          <div className="space-y-0.5">
            <h2 className="text-xl sm:text-2xl font-extrabold font-display text-white">
              Islamic Educational Videos
            </h2>
            <p className="text-xs sm:text-sm text-emerald-50/90 max-w-xl">
              Watch animated lessons, prophet stories, and fun reminders — like favourites and share kind words!
            </p>
          </div>
          <span className="text-xs font-bold text-amber-200 flex items-center gap-1.5 shrink-0 tabular-nums">
            <Video size={14} /> {videos.length} Videos
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`shrink-0 whitespace-nowrap min-h-[42px] px-4 rounded-2xl text-xs font-bold border transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#0F7656] text-white border-[#0F7656] dark:bg-emerald-500 dark:text-[#07261E] dark:border-emerald-400'
                  : 'bg-[#FFFCF5] dark:bg-[#102420] text-[#3B554D] dark:text-slate-200 border-[#E5DCC6] dark:border-[#1E3B34] hover:border-[#0F7656]/50'
              }`}
            >
              {cat === 'all' ? 'All Videos' : cat}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5B7069] dark:text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search videos..."
            className="min-h-[44px] rounded-2xl bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] pl-9 pr-3 py-2 text-xs font-medium text-[#143028] dark:text-emerald-50 placeholder-[#6B8079] dark:placeholder-slate-400 focus:outline-none focus:border-[#0F7656] w-full sm:w-52"
          />
        </div>
      </div>

      {/* Video Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-64 rounded-3xl bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] p-10 text-center space-y-2">
          <Video size={32} className="mx-auto text-[#0F7656] dark:text-emerald-300 opacity-75" />
          <p className="text-sm font-bold text-[#143028] dark:text-emerald-50">
            No videos published yet.
          </p>
          <p className="text-xs text-[#546B64] dark:text-slate-300">
            Wholesome educational videos will appear here once published.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((v) => {
            const thumb = getVideoThumbnail(v.videoUrl, v.thumbnailUrl) || heroBanner;
            const liked = Boolean(uid && v.likedBy?.includes(uid));
            return (
              <div
                key={v.id}
                onClick={() => openVideo(v)}
                className="group rounded-3xl bg-[#FFFCF5] dark:bg-[#102420] border border-[#E5DCC6] dark:border-[#1E3B34] overflow-hidden flex flex-col justify-between cursor-pointer hover:border-[#0F7656]/50 transition-colors shadow-[0_4px_20px_-14px_rgba(16,48,38,0.22)]"
              >
                <div>
                  <div className="relative aspect-video bg-[#0A2F26] overflow-hidden" data-keep-dark="true">
                    <img
                      src={thumb}
                      alt={v.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/28 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-[#D9A441] text-[#10241E] flex items-center justify-center shadow-lg">
                        <Play size={20} className="ml-0.5 fill-current" />
                      </div>
                    </div>
                    {v.featured && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-lg bg-[#D9A441] text-[#10241E] text-[10px] font-extrabold flex items-center gap-1">
                        <Star size={11} className="fill-current" /> Featured
                      </span>
                    )}
                    <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-black/80 text-white text-[11px] font-mono flex items-center gap-1 tabular-nums">
                      <Clock size={11} /> {v.duration}
                    </span>
                  </div>
                  <div className="p-4 space-y-1">
                    <p className="text-[11px] font-bold text-[#0F7656] dark:text-emerald-300">{v.category}</p>
                    <h3 className="text-base font-extrabold font-display text-[#143028] dark:text-emerald-50 line-clamp-2 leading-snug">
                      {v.title}
                    </h3>
                    <p className="text-xs text-[#546B64] dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {v.description}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-3.5 pt-2.5 border-t border-[#ECE4CE] dark:border-[#1E3B34] flex items-center justify-between text-xs text-[#546B64] dark:text-slate-300">
                  <span className="truncate font-medium">{v.speaker}</span>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleToggleLike(v, e)}
                      className={`min-h-[36px] px-1.5 flex items-center gap-1 cursor-pointer transition-colors ${
                        liked
                          ? 'text-rose-700 dark:text-rose-300 font-bold'
                          : 'hover:text-rose-700 dark:hover:text-rose-300'
                      }`}
                    >
                      <Heart size={14} className={liked ? 'fill-current' : ''} />
                      <span className="tabular-nums">{v.likesCount || 0}</span>
                    </button>
                    <span className="flex items-center gap-1 tabular-nums">
                      <MessageSquare size={14} /> {v.commentsCount || 0}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Video Player & Comments Modal */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-[10040] bg-[#04130F]/82 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-6 overflow-y-auto"
          onClick={() => setActiveVideo(null)}
        >
          <div
            className="w-full max-w-4xl rounded-[28px] bg-[#FFFCF5] dark:bg-[#0E201C] border border-[#E5DCC6] dark:border-[#1E3B34] overflow-hidden shadow-2xl my-auto max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Bar */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-[#ECE4CE] dark:border-[#1E3B34] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-extrabold text-[#143028] dark:text-emerald-50 truncate">
                  {activeVideo.title}
                </h3>
                <p className="text-xs text-[#546B64] dark:text-slate-300 truncate">
                  {activeVideo.speaker} · {activeVideo.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveVideo(null)}
                aria-label="Close video"
                className="w-10 h-10 rounded-xl text-[#546B64] dark:text-slate-300 hover:bg-black/5 dark:hover:bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto flex-1">
              {/* Player */}
              <div className="aspect-video bg-black w-full">
                {extractYouTubeVideoId(activeVideo.videoUrl) ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${extractYouTubeVideoId(activeVideo.videoUrl)}?rel=0&modestbranding=1`}
                    title={activeVideo.title}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : isDirectVideoFile(activeVideo.videoUrl) ? (
                  <video
                    src={activeVideo.videoUrl}
                    controls
                    className="w-full h-full"
                    poster={getVideoThumbnail(activeVideo.videoUrl, activeVideo.thumbnailUrl)}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm text-slate-200 p-6 text-center">
                    <a
                      href={activeVideo.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-2.5 rounded-2xl bg-[#0F7656] text-white font-bold"
                    >
                      Open Video
                    </a>
                  </div>
                )}
              </div>

              {/* Meta & Synchronized Like Button */}
              <div className="p-4 sm:p-5 space-y-3 border-b border-[#ECE4CE] dark:border-[#1E3B34]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4 text-xs text-[#546B64] dark:text-slate-300">
                    <span className="flex items-center gap-1 tabular-nums">
                      <Eye size={14} /> {activeVideo.views || 0} views
                    </span>
                    <span className="flex items-center gap-1 tabular-nums">
                      <MessageSquare size={14} /> {comments.length} comments
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleLike(activeVideo)}
                    className={`min-h-[42px] px-4 py-2 rounded-2xl text-xs font-bold border flex items-center gap-2 cursor-pointer transition-colors ${
                      uid && activeVideo.likedBy?.includes(uid)
                        ? 'bg-rose-500/15 border-rose-500/40 text-rose-800 dark:text-rose-200'
                        : 'border-[#DDD4BC] dark:border-[#1E3B34] text-[#143028] dark:text-emerald-50 hover:border-rose-500/50'
                    }`}
                  >
                    <Heart
                      size={15}
                      className={uid && activeVideo.likedBy?.includes(uid) ? 'fill-current' : ''}
                    />
                    <span>Like ({activeVideo.likesCount || 0})</span>
                  </button>
                </div>
                {activeVideo.description && (
                  <p className="text-sm text-[#354E46] dark:text-slate-200 leading-relaxed">
                    {activeVideo.description}
                  </p>
                )}
              </div>

              {/* Synchronized Comments */}
              <div className="p-4 sm:p-5 space-y-4">
                <h4 className="text-sm font-extrabold text-[#143028] dark:text-emerald-50">
                  Family Comments ({comments.length})
                </h4>

                <form onSubmit={handlePostComment} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Write a kind comment..."
                    maxLength={500}
                    className="flex-1 min-h-[46px] rounded-2xl bg-[#F5F0E2] dark:bg-[#142B25] border border-[#E5DCC6] dark:border-[#214038] px-4 py-2.5 text-sm text-[#143028] dark:text-emerald-50 placeholder-[#6B8079] dark:placeholder-slate-400 focus:outline-none focus:border-[#0F7656]"
                  />
                  <button
                    type="submit"
                    disabled={!commentText.trim() || posting}
                    className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#0F7656] hover:bg-[#0C6046] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
                  >
                    <Send size={14} /> Post
                  </button>
                </form>

                {comments.length === 0 ? (
                  <p className="text-xs text-[#5B7069] dark:text-slate-300 py-4 text-center">
                    Be the first to share a kind thought about this video!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {comments.map((c) => {
                      const canDelete = isAdmin || (uid && c.userId === uid);
                      return (
                        <div
                          key={c.id}
                          className="rounded-2xl bg-[#F5F0E2] dark:bg-[#142B25] border border-[#E5DCC6] dark:border-[#1E3B34] p-3.5 flex items-start justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-bold text-[#143028] dark:text-emerald-50">
                                {c.userName}
                              </span>
                              <span className="text-[#5B7069] dark:text-slate-400">
                                {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : ''}
                              </span>
                            </div>
                            <p className="text-sm text-[#354E46] dark:text-slate-200 break-words">
                              {c.text}
                            </p>
                          </div>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => setPendingDeleteComment(c)}
                              className="p-2 rounded-xl text-rose-700 dark:text-rose-300 hover:bg-rose-500/12 shrink-0 cursor-pointer"
                              title="Delete comment"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(pendingDeleteComment)}
        title="Remove Comment"
        message={`Delete this comment by ${pendingDeleteComment?.userName || 'user'}?`}
        confirmLabel="Remove"
        variant="danger"
        onConfirm={handleConfirmDeleteComment}
        onCancel={() => setPendingDeleteComment(null)}
      />
    </div>
  );
}
