import React, { useEffect, useState } from 'react';
import { ShieldCheck, Star, X } from 'lucide-react';
import { MarketplaceOrderRecord } from '../services/marketOrdersService.ts';

interface SellerReviewModalProps {
  order: MarketplaceOrderRecord | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (rating: number, comment: string) => Promise<void>;
}

const RATING_LABELS: Record<number, string> = {
  1: 'Poor experience',
  2: 'Below expectations',
  3: 'Okay overall',
  4: 'Very good',
  5: 'Excellent — recommended',
};

export const SellerReviewModal: React.FC<SellerReviewModalProps> = ({
  order,
  isSubmitting,
  onClose,
  onSubmit,
}) => {
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (order) {
      setRating(5);
      setHoverRating(0);
      setComment('');
      setError('');
    }
  }, [order?.orderId]);

  if (!order) return null;

  const sellerNames = Array.from(
    new Set((order.items || []).map((item) => item.sellerName).filter(Boolean))
  ).join(', ');
  const activeStars = hoverRating || rating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = comment.trim();
    if (rating < 1 || rating > 5) {
      setError('Please select a star rating between 1 and 5.');
      return;
    }
    if (trimmed.length < 3) {
      setError('Please share a short note about your experience with the seller.');
      return;
    }
    setError('');
    try {
      await onSubmit(rating, trimmed);
    } catch (err: any) {
      setError(err?.message || 'Could not submit your review right now. Please try again.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="seller-review-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-slate-950 border border-white/15 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-start justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <h3 id="seller-review-modal-title" className="text-base font-bold text-white">
              Rate &amp; review seller
            </h3>
            <p className="text-xs text-slate-400 truncate">
              {sellerNames || 'Marketplace Seller'} · Order #{order.orderId.slice(-8).toUpperCase()}
            </p>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close review modal"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0 disabled:opacity-40"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Verified receipt confirmation notice */}
          <div className="flex items-start gap-2.5 text-xs text-emerald-200/90 pb-4 border-b border-white/10">
            <ShieldCheck size={16} className="text-emerald-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Verified purchase — unlocked after you confirmed receiving{' '}
              <span className="font-semibold text-white">
                {(order.items || [])
                  .map((i) => i.title)
                  .slice(0, 2)
                  .join(', ') || 'this order'}
              </span>
              {(order.items || []).length > 2 ? ` +${order.items.length - 2} more` : ''}.
            </p>
          </div>

          {/* Interactive 1-5 Star Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-200">Overall rating</label>
              <span className="text-xs text-amber-300 font-medium tabular-nums">
                {activeStars}/5 · {RATING_LABELS[activeStars]}
              </span>
            </div>
            <div
              className="flex items-center gap-2"
              onMouseLeave={() => setHoverRating(0)}
              role="radiogroup"
              aria-label="Star rating"
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= activeStars;
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} star${star === 1 ? '' : 's'}`}
                    onMouseEnter={() => setHoverRating(star)}
                    onClick={() => setRating(star)}
                    className="p-1.5 rounded-lg hover:bg-white/5 transition-transform active:scale-95 cursor-pointer"
                  >
                    <Star
                      size={28}
                      className={
                        filled
                          ? 'fill-amber-400 text-amber-400 transition-colors'
                          : 'text-slate-600 transition-colors'
                      }
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Written Review */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="seller-review-comment" className="text-xs font-semibold text-slate-200">
                Your review
              </label>
              <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                {comment.length}/1000
              </span>
            </div>
            <textarea
              id="seller-review-comment"
              rows={4}
              maxLength={1000}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How was the packaging, delivery communication, and item quality?"
              className="w-full rounded-xl bg-black/50 border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-amber-400 resize-none"
            />
          </div>

          {error && (
            <p className="text-xs text-rose-300 leading-relaxed" role="alert">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="min-h-[40px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || comment.trim().length < 3}
              className="min-h-[40px] px-5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
            >
              {isSubmitting ? 'Submitting...' : 'Submit review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
