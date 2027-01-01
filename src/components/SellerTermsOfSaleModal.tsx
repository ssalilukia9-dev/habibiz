import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileText, ShieldAlert, X } from 'lucide-react';

export const TERMS_OF_SALE_VERSION = 'v2026-01';

interface SellerTermsOfSaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  alreadyAccepted?: boolean;
  acceptedAt?: string;
  acceptedVersion?: string;
  readOnly?: boolean;
  isSaving?: boolean;
  onAccept?: () => Promise<void> | void;
}

export const SELLER_TERMS_SECTIONS = [
  {
    title: '1. Authenticity & Accurate Product Descriptions',
    body: 'Every listing you publish on Habibi Shop must accurately describe the actual item, condition, weight, size, origin, and price. Photos must represent the real product being sold. Counterfeit, misrepresented, expired, or deceptive listings are strictly prohibited.',
  },
  {
    title: '2. Halal Compliance & Prohibited Goods',
    body: 'All items and digital resources offered on Habibi Shop must align with Halal and ethical Islamic commerce principles. Sellers may not list alcohol, intoxicants, pork derivatives, gambling services, riba-based financial products, explicit material, stolen goods, weapons, or unlawful substances.',
  },
  {
    title: '3. Order Fulfillment, Tracking & Two-Way Confirmation',
    body: 'Sellers must process confirmed orders within their stated SLA, provide genuine courier and tracking details for physical shipments, and communicate respectfully with buyers. Payment details remain protected and unlock only after both the seller confirms delivery and the buyer confirms receipt.',
  },
  {
    title: '4. Refunds, Replacements & Dispute Resolution',
    body: 'Where an item arrives damaged, defective, materially different from its listing, or fails to arrive within the agreed delivery window, sellers must cooperate in good faith to offer a fair replacement, return, or refund in accordance with their published return policy.',
  },
  {
    title: '5. Zero-Fraud & Payment Integrity Standards',
    body: 'Sellers may never solicit off-platform advance payments designed to bypass two-way buyer protection, submit fabricated delivery confirmations or tracking numbers, manipulate ratings or reviews, or engage in identity impersonation or phishing of buyers.',
  },
  {
    title: '6. Permanent Suspension & Referral to Authorities',
    body: 'Any seller found violating these Terms & Conditions of Sale—especially through fraud, scams, counterfeit distribution, theft, or unlawful goods—faces immediate and permanent account and storefront suspension without notice, forfeiture of platform privileges, and formal referral of transaction and compliance records to relevant law enforcement and regulatory authorities for apprehension and prosecution.',
  },
];

export const SellerTermsOfSaleModal: React.FC<SellerTermsOfSaleModalProps> = ({
  isOpen,
  onClose,
  alreadyAccepted = false,
  acceptedAt,
  acceptedVersion,
  readOnly = false,
  isSaving = false,
  onAccept,
}) => {
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setChecked(false);
      setError('');
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const isUpToDate = alreadyAccepted && acceptedVersion === TERMS_OF_SALE_VERSION;

  const handleConfirmAccept = async () => {
    if (!checked) {
      setError('Please tick the box confirming that you agree to the Terms & Conditions of Sale.');
      return;
    }
    setError('');
    try {
      await onAccept?.();
    } catch (err: any) {
      setError(err?.message || 'Could not record acceptance right now. Please try again.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[10060] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="seller-terms-title"
      onClick={() => !isSaving && onClose()}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-brand-border bg-brand-sidebar shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-brand-border flex items-start justify-between gap-4 shrink-0">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-brand-primary/15 border border-brand-border text-brand-primary flex items-center justify-center shrink-0">
              <FileText size={19} />
            </div>
            <div className="min-w-0">
              <h2 id="seller-terms-title" className="text-base sm:text-lg font-bold text-app-text">
                Terms &amp; Conditions of Sale
              </h2>
              <p className="text-xs text-app-text-dim font-mono">
                Habibi Shop Seller Agreement · Version {TERMS_OF_SALE_VERSION}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close terms modal"
            className="p-2 rounded-lg text-app-text-muted hover:text-app-text hover:bg-white/10 transition-colors cursor-pointer shrink-0 disabled:opacity-40"
          >
            <X size={17} />
          </button>
        </div>

        {/* Scrollable Terms Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {isUpToDate && (
            <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-start gap-2.5 text-xs text-emerald-300">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Accepted version <span className="font-mono font-bold">{acceptedVersion}</span>
                {acceptedAt
                  ? ` on ${new Date(acceptedAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}`
                  : ''}
                .
              </p>
            </div>
          )}

          <div className="p-4 rounded-xl border border-rose-500/30 bg-rose-500/10 flex items-start gap-3 text-xs text-rose-200">
            <ShieldAlert size={18} className="text-rose-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Zero-tolerance enforcement:</strong> Fraudulent activity, counterfeit goods,
              non-Halal contraband, or deliberate deception results in{' '}
              <strong>permanent suspension</strong> and{' '}
              <strong>referral to relevant authorities for apprehension</strong>.
            </p>
          </div>

          <div className="divide-y divide-brand-border/60">
            {SELLER_TERMS_SECTIONS.map((section) => (
              <section key={section.title} className="py-4 first:pt-1 last:pb-1 space-y-1.5">
                <h3 className="text-sm font-semibold text-app-text">{section.title}</h3>
                <p className="text-xs sm:text-sm text-app-text-muted leading-relaxed">
                  {section.body}
                </p>
              </section>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-brand-border bg-brand-depth/50 space-y-3 shrink-0">
          {!readOnly && !isUpToDate && onAccept && (
            <label className="flex items-start gap-2.5 text-xs text-app-text cursor-pointer select-none">
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => setChecked(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-[var(--color-brand-primary)] shrink-0 cursor-pointer"
              />
              <span className="leading-relaxed">
                I have read and agree to the Habibi Shop Terms &amp; Conditions of Sale (
                <span className="font-mono">{TERMS_OF_SALE_VERSION}</span>), including permanent
                suspension and referral to authorities upon violation.
              </span>
            </label>
          )}

          {error && (
            <p className="text-xs text-rose-400 flex items-center gap-1.5" role="alert">
              <AlertTriangle size={14} className="shrink-0" />
              <span>{error}</span>
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="min-h-[40px] px-4 rounded-xl border border-brand-border text-app-text-muted hover:text-app-text text-xs font-semibold transition-colors cursor-pointer disabled:opacity-40"
            >
              {readOnly || isUpToDate ? 'Close' : 'Cancel'}
            </button>
            {!readOnly && !isUpToDate && onAccept && (
              <button
                type="button"
                onClick={handleConfirmAccept}
                disabled={isSaving || !checked}
                className="min-h-[40px] px-5 rounded-xl bg-brand-primary text-on-primary text-xs font-bold hover:brightness-105 transition-all cursor-pointer disabled:opacity-40"
              >
                {isSaving ? 'Saving agreement...' : 'Accept Terms of Sale'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
