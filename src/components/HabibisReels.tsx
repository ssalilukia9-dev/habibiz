import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Eye,
  Flag,
  ChevronLeft,
  ChevronUp,
  ChevronDown,
  CheckCircle2,
  Send,
  X,
  Film,
  Maximize2,
  ImageOff,
} from 'lucide-react';
import type { Post, Comment } from './FeedView';
import { ExpandableParagraph, formatTimeAgo, QUICK_ISLAMIC_REACTIONS } from './FeedView';

export interface HabibisReelsProps {
  posts: Post[];
  activeIndex: number;
  onActiveIndexChange: (idx: number) => void;
  onClose: () => void;
  currentUser: { uid: string; displayName?: string | null };
  bookmarkedPosts: Record<string, boolean>;
  followedUserIds: Set<string>;
  isFollowedByUser: (userId?: string, userName?: string) => boolean;
  heartPops: Record<string, boolean>;
  activePostComment: { postId: string; text: string } | null;
  setActivePostComment: (val: { postId: string; text: string } | null) => void;
  onVote: (postId: string, type: 'support' | 'reconsider') => void;
  onDoubleTapLike: (postId: string) => void;
  onPollVote: (postId: string, optionId: string) => void;
  onToggleBookmark: (postId: string) => void;
  onSharePost: (post: Post) => void;
  onReportPost: (postId: string) => void;
  onToggleFollow: (creatorId: string, creatorName: string, isScholar?: boolean) => void;
  onCommentSubmit: (postId: string) => void;
  onCommentReaction: (postId: string, commentId: string, reaction: 'ameen' | 'heart') => void;
  onInsertQuickReaction: (postId: string, text: string, isReply?: boolean) => void;
  onOpenLightbox: (post: Post) => void;
  onSelectAuthor: (author: {
    id?: string;
    name: string;
    isScholar?: boolean;
    isVerified?: boolean;
  }) => void;
  onRecordView: (postId: string) => void;
  onPlaySwipeSound?: () => void;
}

const countAllComments = (comments?: Comment[]) =>
  (comments || []).reduce((acc, c) => acc + 1 + ((c.replies && c.replies.length) || 0), 0);

const getAuthorInitial = (name?: string) => (name?.trim() ? name.trim()[0].toUpperCase() : 'H');

function useIsDesktopLg() {
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  return isDesktop;
}

function ReelMediaFrame({
  post,
  eager,
  onDoubleTap,
  onOpenLightbox,
  hasHeartPop,
  compact = false,
}: {
  post: Post;
  eager: boolean;
  onDoubleTap: () => void;
  onOpenLightbox: () => void;
  hasHeartPop: boolean;
  compact?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [post.id, post.image]);

  const hasCustomBg = Boolean(post.bgStyle && post.bgStyle !== 'default' && !post.image);

  return (
    <div
      onDoubleClick={onDoubleTap}
      className="relative w-full h-full flex items-center justify-center overflow-hidden select-none"
    >
      {post.image && !imgFailed ? (
        <img
          src={post.image}
          alt={post.caption || post.content || 'Habibi post'}
          onClick={onOpenLightbox}
          onError={() => setImgFailed(true)}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          referrerPolicy="no-referrer"
          className={`max-w-full max-h-full w-auto h-auto object-contain cursor-pointer shadow-[0_16px_50px_rgba(0,0,0,0.55)] ${
            compact ? 'rounded-xl' : 'rounded-2xl'
          }`}
        />
      ) : post.image && imgFailed ? (
        <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 rounded-2xl bg-white/[0.04] border border-white/10 text-slate-400">
          <ImageOff size={28} className="text-slate-500" />
          <p className="text-xs font-medium">Image couldn&apos;t be loaded</p>
        </div>
      ) : (
        <div
          className={`w-full max-w-xl max-h-full overflow-y-auto no-scrollbar rounded-3xl px-7 sm:px-10 py-10 sm:py-14 flex items-center justify-center text-center shadow-[0_20px_60px_rgba(0,0,0,0.5)] border border-white/10 ${
            hasCustomBg
              ? post.bgStyle
              : 'bg-gradient-to-br from-[#0f2422] via-[#101820] to-[#161522]'
          }`}
        >
          <div className="space-y-4 w-full">
            <ExpandableParagraph
              text={post.content || post.caption || ''}
              maxWords={48}
              isQuote
              className={`${
                compact ? 'text-lg sm:text-xl' : 'text-2xl xl:text-[26px]'
              } font-bold text-white leading-relaxed tracking-tight`}
              readMoreColor="text-emerald-300 hover:text-emerald-200 underline not-italic font-semibold"
            />
          </div>
        </div>
      )}

      {/* Double-Tap Heart Burst */}
      <AnimatePresence>
        {hasHeartPop && (
          <motion.div
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1.35 }}
            exit={{ opacity: 0, scale: 1.8 }}
            transition={{ duration: 0.45 }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
          >
            <Heart className="w-24 h-24 text-rose-500 fill-rose-500 drop-shadow-[0_0_28px_rgba(244,63,94,0.8)]" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ReelPoll({
  post,
  currentUserUid,
  onPollVote,
}: {
  post: Post;
  currentUserUid: string;
  onPollVote: (postId: string, optionId: string) => void;
}) {
  if (!post.poll) return null;
  const mySelection = post.poll.userSelections?.[currentUserUid];
  return (
    <div className="space-y-1.5 pt-1">
      {post.poll.options.map((opt) => {
        const percentage =
          post.poll!.totalVotes > 0 ? Math.round((opt.votes / post.poll!.totalVotes) * 100) : 0;
        const isSelected = mySelection === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            disabled={Boolean(mySelection)}
            onClick={(e) => {
              e.stopPropagation();
              onPollVote(post.id, opt.id);
            }}
            className="w-full relative h-10 rounded-xl overflow-hidden border border-white/15 bg-white/[0.05] hover:bg-white/[0.08] text-left cursor-pointer disabled:cursor-default transition-colors"
          >
            <div
              className={`absolute left-0 top-0 h-full transition-all duration-500 ${
                isSelected ? 'bg-amber-400/35' : 'bg-emerald-500/30'
              }`}
              style={{ width: `${percentage}%` }}
            />
            <div className="relative px-3.5 h-full flex items-center justify-between text-xs font-semibold text-white">
              <span className="truncate pr-2">{opt.text}</span>
              {mySelection && (
                <span className="text-[11px] font-mono tabular-nums text-white/90 shrink-0">
                  {percentage}%
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}

function CommentsList({
  post,
  onCommentReaction,
}: {
  post: Post;
  onCommentReaction: (postId: string, commentId: string, reaction: 'ameen' | 'heart') => void;
}) {
  const comments = post.comments || [];

  if (comments.length === 0) {
    return (
      <div className="py-12 text-center space-y-1.5">
        <p className="text-sm font-semibold text-slate-300">No comments yet</p>
        <p className="text-xs text-slate-500">Be the first to share a reflection or Du&apos;a.</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-white/[0.06]">
      {comments.map((comment) => (
        <div key={comment.id} className="py-3.5 first:pt-1 space-y-2">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white/[0.08] text-emerald-300 flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
              {getAuthorInitial(comment.user)}
            </div>
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-white truncate">{comment.user}</span>
                <span className="text-[11px] text-slate-500 shrink-0">
                  {formatTimeAgo(comment.time)}
                </span>
              </div>
              <p className="text-[13px] text-slate-200 leading-relaxed break-words">
                {comment.text}
              </p>
              {comment.imageUrl && (
                <img
                  src={comment.imageUrl}
                  alt={comment.imageCaption || 'Comment reflection'}
                  referrerPolicy="no-referrer"
                  className="w-44 max-h-36 object-cover rounded-xl border border-white/10 mt-1.5"
                />
              )}
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onCommentReaction(post.id, comment.id, 'ameen')}
                  className="text-[11px] font-semibold text-emerald-300/90 hover:text-emerald-200 cursor-pointer flex items-center gap-1"
                >
                  <span>🤲</span>
                  <span>Ameen</span>
                  {(comment.ameens || 0) > 0 && (
                    <span className="tabular-nums text-emerald-200">{comment.ameens}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onCommentReaction(post.id, comment.id, 'heart')}
                  className="text-[11px] font-semibold text-rose-300/90 hover:text-rose-200 cursor-pointer flex items-center gap-1"
                >
                  <Heart size={12} className={(comment.hearts || comment.likes || 0) > 0 ? 'fill-rose-400 text-rose-400' : ''} />
                  {(comment.hearts || comment.likes || 0) > 0 && (
                    <span className="tabular-nums text-rose-200">
                      {comment.hearts || comment.likes}
                    </span>
                  )}
                </button>
              </div>

              {Array.isArray(comment.replies) && comment.replies.length > 0 && (
                <div className="pl-3 mt-2 border-l border-white/10 space-y-2">
                  {comment.replies.map((reply) => (
                    <div key={reply.id} className="space-y-0.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-slate-200 truncate">{reply.user}</span>
                        <span className="text-slate-500 shrink-0">{formatTimeAgo(reply.time)}</span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed break-words">
                        {reply.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function CommentComposer({
  postId,
  activePostComment,
  setActivePostComment,
  onCommentSubmit,
  onInsertQuickReaction,
  inputRef,
}: {
  postId: string;
  activePostComment: { postId: string; text: string } | null;
  setActivePostComment: (val: { postId: string; text: string } | null) => void;
  onCommentSubmit: (postId: string) => void;
  onInsertQuickReaction: (postId: string, text: string, isReply?: boolean) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
}) {
  const value = activePostComment?.postId === postId ? activePostComment.text : '';
  const canSend = value.trim().length > 0;

  return (
    <div className="p-3.5 pb-[max(14px,env(safe-area-inset-bottom))] border-t border-white/10 bg-[#121215] space-y-2.5 shrink-0">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {QUICK_ISLAMIC_REACTIONS.slice(0, 4).map((r, i) => (
          <button
            key={i}
            type="button"
            onClick={() => onInsertQuickReaction(postId, r.text, false)}
            className="px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-emerald-500/15 text-[11px] font-medium text-slate-200 shrink-0 cursor-pointer transition-colors"
          >
            {r.label}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setActivePostComment({ postId, text: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && canSend) {
              onCommentSubmit(postId);
            }
          }}
          placeholder="Add a reflection or Du'a..."
          className="flex-1 min-h-[42px] bg-white/[0.06] border border-white/10 rounded-full px-4 text-[13px] text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400/70 transition-colors"
        />
        <button
          type="button"
          onClick={() => onCommentSubmit(postId)}
          disabled={!canSend}
          className="w-[42px] h-[42px] rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 disabled:opacity-35 disabled:hover:bg-emerald-500 cursor-pointer flex items-center justify-center shrink-0 transition-colors"
          title="Post comment"
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}

export function HabibisReels({
  posts,
  activeIndex,
  onActiveIndexChange,
  onClose,
  currentUser,
  bookmarkedPosts,
  followedUserIds,
  isFollowedByUser,
  heartPops,
  activePostComment,
  setActivePostComment,
  onVote,
  onDoubleTapLike,
  onPollVote,
  onToggleBookmark,
  onSharePost,
  onReportPost,
  onToggleFollow,
  onCommentSubmit,
  onCommentReaction,
  onInsertQuickReaction,
  onOpenLightbox,
  onSelectAuthor,
  onRecordView,
  onPlaySwipeSound,
}: HabibisReelsProps) {
  const isDesktop = useIsDesktopLg();
  const [mobileCommentsPostId, setMobileCommentsPostId] = useState<string | null>(null);
  const mobileScrollRef = useRef<HTMLDivElement | null>(null);
  const desktopCommentInputRef = useRef<HTMLInputElement | null>(null);
  const wheelLockRef = useRef(0);

  const safeIndex = posts.length > 0 ? Math.max(0, Math.min(posts.length - 1, activeIndex)) : 0;
  const activePost = posts[safeIndex];

  // Lock body scroll & hide mobile floating bottom dock while open
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.dataset.habibisFullscreen = '1';
    window.dispatchEvent(new Event('sanctuary_fullscreen_overlay_change'));
    return () => {
      document.body.style.overflow = prevOverflow;
      delete document.body.dataset.habibisFullscreen;
      window.dispatchEvent(new Event('sanctuary_fullscreen_overlay_change'));
    };
  }, []);

  // Record view whenever active desktop slide changes
  useEffect(() => {
    if (activePost?.id) {
      onRecordView(activePost.id);
    }
  }, [activePost?.id, onRecordView]);

  const goToIndex = useCallback(
    (nextIdx: number) => {
      if (posts.length === 0) return;
      const clamped = Math.max(0, Math.min(posts.length - 1, nextIdx));
      if (clamped === safeIndex) return;
      onActiveIndexChange(clamped);
      onPlaySwipeSound?.();
      if (!isDesktop && mobileScrollRef.current) {
        const el = mobileScrollRef.current.querySelector(
          `[data-habibi-slide="${clamped}"]`
        ) as HTMLElement | null;
        el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [posts.length, safeIndex, onActiveIndexChange, onPlaySwipeSound, isDesktop]
  );

  // Sync mobile active index on snap scroll
  useEffect(() => {
    if (isDesktop || !mobileScrollRef.current || typeof IntersectionObserver === 'undefined') return;
    const root = mobileScrollRef.current;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idxAttr = (entry.target as HTMLElement).dataset.habibiSlide;
            const postId = (entry.target as HTMLElement).dataset.postCardId;
            if (idxAttr !== undefined) {
              const parsed = parseInt(idxAttr, 10);
              if (!Number.isNaN(parsed)) {
                onActiveIndexChange(parsed);
              }
            }
            if (postId) {
              onRecordView(postId);
            }
          }
        });
      },
      { root, threshold: [0.6] }
    );
    const slides = root.querySelectorAll('[data-habibi-slide]');
    slides.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, [isDesktop, posts, onActiveIndexChange, onRecordView]);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (mobileCommentsPostId) {
        if (e.key === 'Escape') setMobileCommentsPostId(null);
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'j') {
        e.preventDefault();
        goToIndex(safeIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'k') {
        e.preventDefault();
        goToIndex(safeIndex - 1);
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [safeIndex, mobileCommentsPostId, goToIndex, onClose]);

  const handleDesktopStageWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      if (posts.length <= 1) return;
      if (Math.abs(e.deltaY) < 28) return;
      const now = Date.now();
      if (now - wheelLockRef.current < 420) return;
      wheelLockRef.current = now;
      if (e.deltaY > 0) {
        goToIndex(safeIndex + 1);
      } else {
        goToIndex(safeIndex - 1);
      }
    },
    [posts.length, safeIndex, goToIndex]
  );

  // Empty state
  if (posts.length === 0) {
    return (
      <div
        data-keep-dark="true"
        className="fixed inset-0 z-[190] bg-[#09090b] flex flex-col items-center justify-center px-6 text-center"
      >
        <button
          type="button"
          onClick={onClose}
          className="fixed top-4 left-4 min-h-[40px] px-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
        >
          <ChevronLeft size={16} />
          <span>Back</span>
        </button>
        <Film size={32} className="text-slate-600 mb-3" />
        <p className="text-sm font-bold text-slate-200">No Habibis here yet</p>
        <p className="text-xs text-slate-500 mt-1">Share a reflection to start the stream.</p>
      </div>
    );
  }

  // =========================================================================
  // DESKTOP: TIKTOK THEATER SPLIT (Media stage left + Details/Comments right)
  // =========================================================================
  if (isDesktop && activePost) {
    const myVote = activePost.userVotes?.[currentUser.uid];
    const isBookmarked = Boolean(bookmarkedPosts[activePost.id]);
    const totalComments = countAllComments(activePost.comments);
    const isFollowing =
      followedUserIds.has(activePost.userId || '') || followedUserIds.has(activePost.user);
    const followsMe = isFollowedByUser(activePost.userId, activePost.user);
    const isOwnPost = Boolean(
      (activePost.userId && activePost.userId === currentUser.uid) ||
        (!activePost.userId && activePost.user === currentUser.displayName)
    );

    return (
      <div
        data-keep-dark="true"
        className="fixed inset-0 z-[190] bg-[#09090b] flex flex-row overflow-hidden"
      >
        {/* LEFT: Clean Unobstructed Media Stage */}
        <div
          onWheel={handleDesktopStageWheel}
          className="relative flex-1 min-w-0 h-full bg-black flex items-center justify-center px-16 py-8 overflow-hidden"
        >
          {/* Subtle Top-Left Navigation */}
          <div className="absolute top-5 left-5 z-20 flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              title="Back to Stream"
            >
              <ChevronLeft size={16} />
              <span>Stream</span>
            </button>
            <span className="text-sm font-black tracking-wide text-white/95 flex items-center gap-1.5">
              <Film size={15} className="text-emerald-400" />
              <span>Habibis</span>
            </span>
          </div>

          {/* Active Slide — 100% Uncropped */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activePost.id}
              initial={{ opacity: 0, y: 18, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -18, scale: 0.985 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="w-full h-full flex items-center justify-center"
            >
              <ReelMediaFrame
                post={activePost}
                eager
                hasHeartPop={Boolean(heartPops[activePost.id])}
                onDoubleTap={() => onDoubleTapLike(activePost.id)}
                onOpenLightbox={() => onOpenLightbox(activePost)}
              />
            </motion.div>
          </AnimatePresence>

          {/* Compact Prev / Next Controls hugging the inner edge next to the panel */}
          {posts.length > 1 && (
            <div className="absolute right-4 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => goToIndex(safeIndex - 1)}
                disabled={safeIndex === 0}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-25 disabled:hover:bg-white/10 flex items-center justify-center cursor-pointer disabled:cursor-default transition-colors"
                title="Previous Habibi (↑)"
                aria-label="Previous Habibi"
              >
                <ChevronUp size={20} />
              </button>
              <button
                type="button"
                onClick={() => goToIndex(safeIndex + 1)}
                disabled={safeIndex >= posts.length - 1}
                className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white disabled:opacity-25 disabled:hover:bg-white/10 flex items-center justify-center cursor-pointer disabled:cursor-default transition-colors"
                title="Next Habibi (↓)"
                aria-label="Next Habibi"
              >
                <ChevronDown size={20} />
              </button>
            </div>
          )}
        </div>

        {/* RIGHT: Dedicated Creator, Caption, Actions & Live Comments Panel */}
        <aside className="w-[400px] xl:w-[440px] shrink-0 h-full bg-[#121215] border-l border-white/10 flex flex-col overflow-hidden">
          {/* Creator Header */}
          <div className="px-5 pt-5 pb-3.5 border-b border-white/[0.07] space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  onSelectAuthor({
                    id: activePost.userId,
                    name: activePost.user,
                    isScholar: activePost.isScholar,
                    isVerified: activePost.isVerified,
                  })
                }
                className="flex items-center gap-3 min-w-0 cursor-pointer text-left group"
              >
                <div className="w-11 h-11 rounded-full bg-emerald-500/15 border border-white/15 text-emerald-300 flex items-center justify-center font-black text-base shrink-0">
                  {getAuthorInitial(activePost.user)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-white group-hover:text-emerald-300 truncate transition-colors">
                      {activePost.user}
                    </span>
                    {(activePost.isScholar || activePost.isVerified) && (
                      <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-400 truncate">
                    <span className="text-emerald-400/90 font-medium">{activePost.category}</span>
                    <span className="mx-1.5">·</span>
                    <span>{formatTimeAgo(activePost.time)}</span>
                  </p>
                </div>
              </button>

              {!isOwnPost && (
                <button
                  type="button"
                  onClick={() =>
                    onToggleFollow(
                      activePost.userId || activePost.user,
                      activePost.user,
                      activePost.isScholar
                    )
                  }
                  className={`h-9 px-4 rounded-lg text-xs font-bold cursor-pointer shrink-0 transition-colors ${
                    isFollowing
                      ? 'bg-white/10 hover:bg-white/15 text-white border border-white/15'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  }`}
                >
                  {isFollowing ? (followsMe ? 'Mutual' : 'Following') : followsMe ? 'Follow Back' : 'Follow'}
                </button>
              )}
            </div>

            {/* Caption / Post Content (for image posts show content+caption; for text posts show caption only since content is the hero card) */}
            {(activePost.image ? activePost.content || activePost.caption : activePost.caption) && (
              <div className="space-y-1.5 max-h-32 overflow-y-auto no-scrollbar">
                {activePost.image && activePost.content && (
                  <p className="text-[13.5px] text-slate-100 leading-relaxed whitespace-pre-line break-words">
                    {activePost.content}
                  </p>
                )}
                {activePost.caption && (
                  <p className="text-[13px] text-slate-300 leading-relaxed whitespace-pre-line break-words">
                    {activePost.caption}
                  </p>
                )}
              </div>
            )}

            <ReelPoll
              post={activePost}
              currentUserUid={currentUser.uid}
              onPollVote={onPollVote}
            />

            {/* Single-Row Clean Action Bar */}
            <div className="pt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => onVote(activePost.id, 'support')}
                  className="flex items-center gap-1.5 text-slate-200 hover:text-white cursor-pointer transition-transform active:scale-95"
                  title="Like"
                >
                  <Heart
                    size={21}
                    className={myVote === 'support' ? 'fill-rose-500 text-rose-500' : ''}
                  />
                  <span className="text-xs font-bold tabular-nums">
                    {(activePost.supportCount || 0).toLocaleString()}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => desktopCommentInputRef.current?.focus()}
                  className="flex items-center gap-1.5 text-slate-200 hover:text-white cursor-pointer"
                  title="Comment"
                >
                  <MessageCircle size={20} />
                  <span className="text-xs font-bold tabular-nums">
                    {totalComments.toLocaleString()}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleBookmark(activePost.id)}
                  className="flex items-center gap-1.5 text-slate-200 hover:text-white cursor-pointer transition-transform active:scale-95"
                  title={isBookmarked ? 'Saved' : 'Save'}
                >
                  <Bookmark
                    size={20}
                    className={isBookmarked ? 'fill-amber-400 text-amber-400' : ''}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => onSharePost(activePost)}
                  className="flex items-center gap-1.5 text-slate-200 hover:text-white cursor-pointer transition-transform active:scale-95"
                  title="Share"
                >
                  <Share2 size={19} />
                </button>
              </div>

              <div className="flex items-center gap-3 text-slate-400">
                <span className="flex items-center gap-1 text-xs tabular-nums" title="Views">
                  <Eye size={14} />
                  {(activePost.viewsCount || 0).toLocaleString()}
                </span>
                {activePost.image && (
                  <button
                    type="button"
                    onClick={() => onOpenLightbox(activePost)}
                    className="hover:text-white cursor-pointer"
                    title="Full screen zoom"
                  >
                    <Maximize2 size={14} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onReportPost(activePost.id)}
                  className="hover:text-rose-400 cursor-pointer"
                  title="Report post"
                >
                  <Flag size={14} />
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Live Comments */}
          <div className="flex-1 min-h-0 overflow-y-auto px-5 py-3 no-scrollbar">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Comments · {totalComments.toLocaleString()}
            </h3>
            <CommentsList post={activePost} onCommentReaction={onCommentReaction} />
          </div>

          {/* Pinned Bottom Comment Composer */}
          <CommentComposer
            postId={activePost.id}
            activePostComment={activePostComment}
            setActivePostComment={setActivePostComment}
            onCommentSubmit={onCommentSubmit}
            onInsertQuickReaction={onInsertQuickReaction}
            inputRef={desktopCommentInputRef}
          />
        </aside>
      </div>
    );
  }

  // =========================================================================
  // MOBILE / TABLET: CLEAN FRAMED SINGLE-SCROLL FEED (Zero gaps, zero crop)
  // =========================================================================
  const mobileCommentPost = mobileCommentsPostId
    ? posts.find((p) => p.id === mobileCommentsPostId) || null
    : null;

  return (
    <div
      data-keep-dark="true"
      className="fixed inset-0 z-[190] bg-[#09090b] overflow-hidden"
    >
      {/* Compact Floating Top Bar */}
      <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between px-3 pt-[max(10px,env(safe-area-inset-top))] pb-2 bg-[#09090b]/90 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3 rounded-full bg-white/10 active:bg-white/20 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft size={16} />
            <span>Back</span>
          </button>
          <span className="text-sm font-black text-white flex items-center gap-1.5">
            <Film size={15} className="text-emerald-400" />
            <span>Habibis</span>
          </span>
        </div>
      </div>

      {/* Single Vertical Snap-Scroll Container */}
      <div
        ref={mobileScrollRef}
        className="h-full w-full overflow-y-auto snap-y snap-mandatory no-scrollbar overscroll-y-contain touch-pan-y"
      >
        {posts.map((post, idx) => {
          const myVote = post.userVotes?.[currentUser.uid];
          const isBookmarked = Boolean(bookmarkedPosts[post.id]);
          const totalComments = countAllComments(post.comments);
          const isFollowing =
            followedUserIds.has(post.userId || '') || followedUserIds.has(post.user);
          const followsMe = isFollowedByUser(post.userId, post.user);
          const isOwnPost = Boolean(
            (post.userId && post.userId === currentUser.uid) ||
              (!post.userId && post.user === currentUser.displayName)
          );

          return (
            <section
              key={post.id}
              data-habibi-slide={idx}
              data-post-card-id={post.id}
              className="snap-start snap-always h-[100dvh] w-full shrink-0 flex flex-col bg-[#09090b] overflow-hidden"
            >
              {/* Uncropped Media Area */}
              <div className="flex-1 min-h-0 w-full flex items-center justify-center pt-[max(60px,calc(env(safe-area-inset-top)+52px))] px-2.5 pb-2.5 overflow-hidden">
                <ReelMediaFrame
                  post={post}
                  compact
                  eager={Math.abs(idx - safeIndex) <= 1}
                  hasHeartPop={Boolean(heartPops[post.id])}
                  onDoubleTap={() => onDoubleTapLike(post.id)}
                  onOpenLightbox={() => onOpenLightbox(post)}
                />
              </div>

              {/* Integrated Bottom Info & Action Deck (Always hugs media — zero black void) */}
              <div className="shrink-0 bg-[#121215] border-t border-white/10 px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] space-y-2">
                {/* Author + Follow + Report */}
                <div className="flex items-center justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onSelectAuthor({
                        id: post.userId,
                        name: post.user,
                        isScholar: post.isScholar,
                        isVerified: post.isVerified,
                      })
                    }
                    className="flex items-center gap-2.5 min-w-0 cursor-pointer text-left"
                  >
                    <div className="w-9 h-9 rounded-full bg-emerald-500/15 border border-white/15 text-emerald-300 flex items-center justify-center font-black text-xs shrink-0">
                      {getAuthorInitial(post.user)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-[13.5px] font-bold text-white truncate">
                          {post.user}
                        </span>
                        {(post.isScholar || post.isVerified) && (
                          <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate">
                        <span className="text-emerald-400/90 font-medium">{post.category}</span>
                        <span className="mx-1">·</span>
                        <span>{formatTimeAgo(post.time)}</span>
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {!isOwnPost && (
                      <button
                        type="button"
                        onClick={() =>
                          onToggleFollow(post.userId || post.user, post.user, post.isScholar)
                        }
                        className={`h-8 px-3 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                          isFollowing
                            ? 'bg-white/10 text-white border border-white/15'
                            : 'bg-emerald-500 text-slate-950'
                        }`}
                      >
                        {isFollowing
                          ? followsMe
                            ? 'Mutual'
                            : 'Following'
                          : followsMe
                            ? 'Follow Back'
                            : 'Follow'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onReportPost(post.id)}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 active:text-rose-400 cursor-pointer"
                      title="Report post"
                    >
                      <Flag size={14} />
                    </button>
                  </div>
                </div>

                {/* Caption / Content */}
                {(post.image ? post.content || post.caption : post.caption) && (
                  <div className="space-y-1 max-h-20 overflow-y-auto no-scrollbar">
                    {post.image && post.content && (
                      <ExpandableParagraph
                        text={post.content}
                        maxWords={18}
                        className="text-[13px] text-slate-100 leading-snug"
                        readMoreColor="text-emerald-300 font-semibold"
                      />
                    )}
                    {post.caption && (
                      <ExpandableParagraph
                        text={post.caption}
                        maxWords={14}
                        className="text-xs text-slate-300 leading-snug"
                        readMoreColor="text-emerald-300 font-semibold"
                      />
                    )}
                  </div>
                )}

                <ReelPoll
                  post={post}
                  currentUserUid={currentUser.uid}
                  onPollVote={onPollVote}
                />

                {/* Full-Width Thumb-Friendly Action Row */}
                <div className="flex items-center justify-between pt-0.5 -mx-1.5">
                  <div className="flex items-center">
                    <button
                      type="button"
                      onClick={() => onVote(post.id, 'support')}
                      className="min-h-[44px] min-w-[44px] px-2 flex items-center gap-1.5 text-white cursor-pointer active:scale-95 transition-transform"
                      title="Like"
                    >
                      <Heart
                        size={22}
                        className={myVote === 'support' ? 'fill-rose-500 text-rose-500' : ''}
                      />
                      <span className="text-xs font-bold tabular-nums">
                        {(post.supportCount || 0).toLocaleString()}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setMobileCommentsPostId(post.id)}
                      className="min-h-[44px] min-w-[44px] px-2 flex items-center gap-1.5 text-white cursor-pointer active:scale-95 transition-transform"
                      title="Comments"
                    >
                      <MessageCircle size={21} />
                      <span className="text-xs font-bold tabular-nums">
                        {totalComments.toLocaleString()}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSharePost(post)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center text-white cursor-pointer active:scale-95 transition-transform"
                      title="Share"
                    >
                      <Share2 size={20} />
                    </button>

                    <span
                      className="min-h-[44px] px-2 flex items-center gap-1 text-[11px] font-medium text-slate-400 tabular-nums"
                      title="Views"
                    >
                      <Eye size={14} />
                      {(post.viewsCount || 0).toLocaleString()}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleBookmark(post.id)}
                    className="min-h-[44px] min-w-[44px] flex items-center justify-center text-white cursor-pointer active:scale-95 transition-transform"
                    title={isBookmarked ? 'Saved' : 'Save'}
                  >
                    <Bookmark
                      size={21}
                      className={isBookmarked ? 'fill-amber-400 text-amber-400' : ''}
                    />
                  </button>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {/* Mobile Slide-Up Comments Sheet */}
      <AnimatePresence>
        {mobileCommentPost && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileCommentsPostId(null)}
              className="absolute inset-0 z-40 bg-black/60"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="absolute inset-x-0 bottom-0 top-[24%] z-50 rounded-t-3xl bg-[#121215] border-t border-white/15 flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="w-10 h-1 rounded-full bg-white/25 mx-auto mt-2.5 shrink-0" />
              <div className="px-5 py-3 border-b border-white/10 flex items-center justify-between shrink-0">
                <h4 className="text-xs font-bold uppercase tracking-wider text-white">
                  Comments · {countAllComments(mobileCommentPost.comments).toLocaleString()}
                </h4>
                <button
                  type="button"
                  onClick={() => setMobileCommentsPostId(null)}
                  className="w-9 h-9 rounded-full bg-white/10 text-white flex items-center justify-center cursor-pointer"
                  aria-label="Close comments"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto px-5 py-2 no-scrollbar">
                <CommentsList
                  post={mobileCommentPost}
                  onCommentReaction={onCommentReaction}
                />
              </div>
              <CommentComposer
                postId={mobileCommentPost.id}
                activePostComment={activePostComment}
                setActivePostComment={setActivePostComment}
                onCommentSubmit={onCommentSubmit}
                onInsertQuickReaction={onInsertQuickReaction}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export default HabibisReels;
