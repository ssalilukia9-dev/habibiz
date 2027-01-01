import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Upload,
  Check,
  Coins,
  Calendar,
  Clock,
  Eye,
  Trash2,
  Pause,
  Play,
  ArrowRight,
  HeartHandshake,
  ShieldCheck,
  Settings2,
  Crown,
  XCircle,
  ListOrdered,
  AlertTriangle,
} from 'lucide-react';
import {
  ALLOWED_CAMPAIGN_DURATIONS,
  DEFAULT_CAMPAIGN_SETTINGS,
  DEFAULT_PLACEMENT_PRICING,
  MAX_CAMPAIGN_DURATION_DAYS,
  MarketCampaignSettings,
  MarketPlacement,
  MarketPlacementDurationDays,
  MarketPlacementPaymentMethod,
  MarketPlacementPricing,
  MarketPlacementSlotId,
  MarketPlacementTier,
  approveMarketPlacement,
  bookMarketPlacement,
  clampCampaignDurationDays,
  deleteMarketPlacement,
  formatShortDate,
  getDiscountedPriceUsd,
  getLowestTierPrice,
  getPlacementCountdown,
  getPlacementStartsInLabel,
  getQueuedPlacementsForSlot,
  pickActivePlacementForSlot,
  previewNextCampaignWindow,
  subscribeAllPlacementsForAdmin,
  subscribeCampaignSettings,
  subscribeSellerPlacements,
  updateCampaignSettings,
  updateMarketPlacementStatus,
  updatePlacementPricing,
} from '../services/marketPlacementsService.ts';
import { trialService } from '../services/trialService.ts';
import { useMarketCurrency } from '../services/currencyService.ts';
import {
  MARKET_IMAGE_ACCEPT,
  compressMarketImage,
} from '../lib/marketImageUtils.ts';
import { deductStoredCoins, getStoredCoins } from './CoinShopModal.tsx';
import suqHeroShowcase from '../assets/images/suq_hero_showcase_1798534630279.jpg';
import suqSellerStudio from '../assets/images/suq_seller_studio_1798534631679.jpg';

export interface PlacementListingOption {
  id: string;
  title: string;
  description?: string;
  price: number;
  coinPrice?: number;
  imageUrl?: string;
  charityPledgePct?: number;
  discountPercent?: number;
  sellerStoreName?: string;
}

interface MarketPlacementModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSlotId?: MarketPlacementSlotId;
  initialTab?: 'rates' | 'book' | 'manage';
  pricing: Record<MarketPlacementSlotId, MarketPlacementPricing>;
  activePlacements: MarketPlacement[];
  currentUser?: any;
  sellerListings?: PlacementListingOption[];
  sellerStoreName?: string;
  isPaidPremium?: boolean;
  isAdmin?: boolean;
  onUpgradePremium?: () => void;
  onRequireSignIn?: () => void;
  onOpenCoinShop?: () => void;
  onNotify?: (msg: string) => void;
}

const DEFAULT_IMAGES: Record<MarketPlacementSlotId, string> = {
  hero_featured: suqHeroShowcase,
  seller_spotlight: suqSellerStudio,
};

function getStatusPresentation(item: MarketPlacement): { label: string; className: string } {
  switch (item.status) {
    case 'active':
      return {
        label: item.queuePosition ? `Live (#${item.queuePosition})` : 'Live Now',
        className: 'text-emerald-700 dark:text-emerald-400',
      };
    case 'queued':
      return {
        label: item.queuePosition ? `Queued (#${item.queuePosition})` : 'Queued',
        className: 'text-sky-700 dark:text-sky-400',
      };
    case 'pending':
      return {
        label: 'Pending Review',
        className: 'text-amber-600 dark:text-amber-400',
      };
    case 'rejected':
      return {
        label: 'Rejected',
        className: 'text-rose-600 dark:text-rose-400',
      };
    case 'paused':
      return {
        label: 'Paused',
        className: 'text-slate-600 dark:text-slate-400',
      };
    default:
      return {
        label: 'Completed',
        className: 'text-slate-500 dark:text-slate-400',
      };
  }
}

export function MarketPlacementModal({
  isOpen,
  onClose,
  initialSlotId = 'hero_featured',
  initialTab = 'rates',
  pricing,
  activePlacements,
  currentUser,
  sellerListings = [],
  sellerStoreName,
  isPaidPremium,
  isAdmin = false,
  onUpgradePremium,
  onRequireSignIn,
  onOpenCoinShop,
  onNotify,
}: MarketPlacementModalProps) {
  const { format } = useMarketCurrency();
  const [tab, setTab] = useState<'rates' | 'book' | 'manage'>(initialTab);
  const [slotId, setSlotId] = useState<MarketPlacementSlotId>(initialSlotId);
  const [durationDays, setDurationDays] = useState<MarketPlacementDurationDays>(7);
  const [selectedListingId, setSelectedListingId] = useState<string>('');
  const [storeName, setStoreName] = useState<string>(sellerStoreName || '');
  const [title, setTitle] = useState<string>('');
  const [message, setMessage] = useState<string>('');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [productPriceUsd, setProductPriceUsd] = useState<string>('25');
  const [productCoinPrice, setProductCoinPrice] = useState<string>('2500');
  const [discountPercent, setDiscountPercent] = useState<string>('0');
  const [charityPledgePct, setCharityPledgePct] = useState<string>('0');
  const [ctaLabel, setCtaLabel] = useState<string>('Shop Now');
  const [paymentReference, setPaymentReference] = useState<string>('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [userCoins, setUserCoins] = useState<number>(() => getStoredCoins(currentUser));
  const [myPlacements, setMyPlacements] = useState<MarketPlacement[]>([]);
  const [adminPlacements, setAdminPlacements] = useState<MarketPlacement[]>([]);
  const [campaignSettings, setCampaignSettings] = useState<MarketCampaignSettings>(DEFAULT_CAMPAIGN_SETTINGS);
  const [savingApprovalMode, setSavingApprovalMode] = useState(false);
  const [savingPricingSlot, setSavingPricingSlot] = useState<MarketPlacementSlotId | null>(null);
  const [pricingDraft, setPricingDraft] = useState<Record<MarketPlacementSlotId, MarketPlacementTier[]>>({
    hero_featured: pricing.hero_featured.tiers,
    seller_spotlight: pricing.seller_spotlight.tiers,
  });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const wasOpenRef = useRef(false);

  // Strictly verify paid Premium status — free trials NEVER qualify as a Premium plan!
  const verifiedPaidPremium = useMemo(() => {
    if (isAdmin) return true;
    const trialStatus = trialService.isPaidPremiumPlan(currentUser);
    if (typeof isPaidPremium === 'boolean') {
      return isPaidPremium && trialStatus;
    }
    return trialStatus;
  }, [currentUser, isAdmin, isPaidPremium]);

  const userOnTrial = useMemo(() => {
    if (verifiedPaidPremium) return false;
    return trialService.getStatus(currentUser).isTrialActive;
  }, [currentUser, verifiedPaidPremium]);

  const paymentMethod: MarketPlacementPaymentMethod = 'premium_free';

  useEffect(() => {
    const justOpened = isOpen && !wasOpenRef.current;
    wasOpenRef.current = isOpen;
    if (!justOpened) return;
    setSlotId(initialSlotId);
    setTab(initialTab);
    setFeedback(null);
    setUserCoins(getStoredCoins(currentUser));
    setStoreName(sellerStoreName || currentUser?.displayName || '');
    setDurationDays((d) => clampCampaignDurationDays(d));
    setPricingDraft({
      hero_featured: pricing.hero_featured.tiers.map((t) => ({ ...t })),
      seller_spotlight: pricing.seller_spotlight.tiers.map((t) => ({ ...t })),
    });
  }, [isOpen, initialSlotId, initialTab, currentUser, sellerStoreName, pricing]);

  useEffect(() => {
    if (!isOpen) return;
    const unsubSettings = subscribeCampaignSettings(setCampaignSettings);
    const unsubMine = subscribeSellerPlacements(currentUser?.uid, setMyPlacements);
    const unsubAdmin = subscribeAllPlacementsForAdmin(isAdmin, setAdminPlacements);
    return () => {
      unsubSettings();
      unsubMine();
      unsubAdmin();
    };
  }, [isOpen, currentUser?.uid, isAdmin]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const activeSlotPricing = pricing[slotId] || DEFAULT_PLACEMENT_PRICING[slotId];

  // Live FIFO queue preview computed across all known active/queued placements
  const combinedQueuePool = useMemo(() => {
    const map = new Map<string, MarketPlacement>();
    activePlacements.forEach((p) => map.set(p.id, p));
    adminPlacements.forEach((p) => map.set(p.id, p));
    return Array.from(map.values());
  }, [activePlacements, adminPlacements]);

  const queuePreview = useMemo(
    () => previewNextCampaignWindow(combinedQueuePool, slotId, durationDays),
    [combinedQueuePool, slotId, durationDays]
  );

  const previewPriceNum = Math.max(0, Number(productPriceUsd) || 0);
  const previewDiscount = Math.max(0, Math.min(80, Math.round(Number(discountPercent) || 0)));
  const previewFinalUsd = getDiscountedPriceUsd(previewPriceNum, previewDiscount);
  const previewCharity = Math.max(0, Math.min(100, Math.round(Number(charityPledgePct) || 0)));
  const previewImage = imageUrl.trim() || DEFAULT_IMAGES[slotId];

  const handleSelectListing = (id: string) => {
    setSelectedListingId(id);
    if (!id) return;
    const found = sellerListings.find((l) => l.id === id);
    if (!found) return;
    setTitle(found.title.slice(0, 120));
    setMessage((found.description || '').slice(0, 220));
    if (found.imageUrl) setImageUrl(found.imageUrl);
    if (found.sellerStoreName) setStoreName(found.sellerStoreName);
    const usd = Number(found.price) || 0;
    setProductPriceUsd(String(usd));
    setProductCoinPrice(String(found.coinPrice || Math.round(usd * 100)));
    if (found.charityPledgePct) setCharityPledgePct(String(found.charityPledgePct));
    if (found.discountPercent) setDiscountPercent(String(found.discountPercent));
  };

  const handleImageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setFeedback(null);
    try {
      const dataUrl = await compressMarketImage(file, {
        maxDimension: 1000,
        maxDataUrlBytes: 180_000,
      });
      setImageUrl(dataUrl);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Could not process image. Try a JPG, PNG, or WebP file.' });
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleToggleApprovalMode = async (mode: 'auto' | 'manual') => {
    setSavingApprovalMode(true);
    setFeedback(null);
    try {
      const updated = await updateCampaignSettings(mode);
      setCampaignSettings(updated);
      const msg =
        mode === 'auto'
          ? 'Auto-accept enabled: new paid Premium campaign requests automatically enter the FIFO queue.'
          : 'Manual review enabled: new campaign requests wait for admin approval before entering the queue.';
      setFeedback({ type: 'ok', text: msg });
      onNotify?.(msg);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Could not update approval setting.' });
    } finally {
      setSavingApprovalMode(false);
    }
  };

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser?.uid) {
      onRequireSignIn?.();
      setFeedback({ type: 'err', text: 'Please sign in first to submit a campaign request.' });
      return;
    }
    if (!verifiedPaidPremium) {
      setFeedback({
        type: 'err',
        text: 'Free market campaigns are strictly for active paid Premium sellers. Free trials do not start a Premium plan.',
      });
      return;
    }
    if (!title.trim()) {
      setFeedback({ type: 'err', text: 'Please enter a short headline for your campaign.' });
      return;
    }
    if (!storeName.trim()) {
      setFeedback({ type: 'err', text: 'Please enter your store or brand name.' });
      return;
    }

    const clampedDays = clampCampaignDurationDays(durationDays);
    setSubmitting(true);
    setFeedback(null);
    try {
      const created = await bookMarketPlacement({
        slotId,
        sellerId: currentUser.uid,
        storeName: storeName.trim(),
        title: title.trim(),
        message: message.trim() || `Featured offer from ${storeName.trim()} on Suq Al-Mubaraki.`,
        imageUrl:
          previewImage.startsWith('data:') || previewImage.startsWith('http') || previewImage.startsWith('/')
            ? previewImage
            : '',
        listingId: selectedListingId,
        productPriceUsd: previewPriceNum,
        productCoinPrice: Math.max(0, Math.round(Number(productCoinPrice) || previewPriceNum * 100)),
        discountPercent: previewDiscount,
        charityPledgePct: previewCharity,
        ctaLabel: ctaLabel.trim() || 'Shop Now',
        durationDays: clampedDays,
        totalPriceUsd: 0,
        totalPriceCoins: 0,
        paymentMethod,
        paymentReference: paymentReference.trim(),
        isPaidPremiumSeller: verifiedPaidPremium,
        isAdmin,
        approvalMode: campaignSettings.approvalMode,
      });

      void deductStoredCoins;

      const msg =
        created.status === 'active'
          ? `Campaign accepted and live now for ${clampedDays} day${clampedDays === 1 ? '' : 's'} (ends ${formatShortDate(created.scheduledEndMs)}).`
          : created.status === 'queued'
            ? `Campaign accepted and queued at position #${created.queuePosition || 2}: runs ${formatShortDate(created.scheduledStartMs)} → ${formatShortDate(created.scheduledEndMs)}.`
            : `Campaign request submitted for admin review. Estimated slot if approved: ${formatShortDate(created.scheduledStartMs)} → ${formatShortDate(created.scheduledEndMs)}.`;
      setFeedback({ type: 'ok', text: msg });
      onNotify?.(msg);
      setTitle('');
      setMessage('');
      setPaymentReference('');
      setTab('manage');
    } catch (err: any) {
      setFeedback({
        type: 'err',
        text: err?.message || 'Could not submit campaign request right now.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveSlotPricing = async (targetSlot: MarketPlacementSlotId) => {
    setSavingPricingSlot(targetSlot);
    setFeedback(null);
    try {
      await updatePlacementPricing(targetSlot, pricingDraft[targetSlot]);
      const msg = `Updated ${pricing[targetSlot].slotName} tiers.`;
      setFeedback({ type: 'ok', text: msg });
      onNotify?.(msg);
    } catch (err: any) {
      setFeedback({ type: 'err', text: err?.message || 'Failed to update pricing.' });
    } finally {
      setSavingPricingSlot(null);
    }
  };

  if (!isOpen) return null;

  const manageList = isAdmin ? adminPlacements : myPlacements;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="market-placement-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-slate-200 dark:border-white/10 flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              Suq Al-Mubaraki · Free for Paid Premium Sellers · Max {MAX_CAMPAIGN_DURATION_DAYS} Days
            </p>
            <h2
              id="market-placement-modal-title"
              className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
            >
              Storefront Campaign Queue
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Clean underline tabs */}
        <div className="px-5 sm:px-6 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-4 shrink-0 overflow-x-auto">
          <div className="flex items-center gap-6">
            {(
              [
                { id: 'rates', label: 'Spots & Queue' },
                { id: 'book', label: 'Request Campaign' },
                { id: 'manage', label: isAdmin ? `Manage (${adminPlacements.length})` : `My Requests (${myPlacements.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setFeedback(null);
                }}
                className={`py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === t.id
                    ? 'border-emerald-600 dark:border-amber-400 text-slate-900 dark:text-white'
                    : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck size={13} className={campaignSettings.approvalMode === 'auto' ? 'text-emerald-500' : 'text-amber-500'} />
              {campaignSettings.approvalMode === 'auto' ? 'Auto-Accept Queue' : 'Admin Review'}
            </span>
          </div>
        </div>

        {/* Feedback notice */}
        {feedback && (
          <div
            className={`mx-5 sm:mx-6 mt-4 px-4 py-3 rounded-xl text-xs font-medium flex items-start justify-between gap-3 ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                : 'bg-rose-50 dark:bg-rose-500/10 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-500/30'
            }`}
          >
            <span>{feedback.text}</span>
            <button type="button" onClick={() => setFeedback(null)} className="opacity-70 hover:opacity-100 cursor-pointer">
              <X size={14} />
            </button>
          </div>
        )}

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* TAB 1: SPOTS & LIVE QUEUE */}
          {tab === 'rates' && (
            <div className="space-y-6">
              {!verifiedPaidPremium && (
                <div className="p-4 rounded-2xl border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-xs">
                    <Crown size={17} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="font-bold text-slate-900 dark:text-white">
                        {userOnTrial
                          ? 'Free trials do not include free market campaigns'
                          : 'Paid Premium Seller Plan required'}
                      </p>
                      <p className="text-slate-700 dark:text-amber-100/80 leading-relaxed">
                        Storefront campaigns are completely free for active paid Premium sellers (up to {MAX_CAMPAIGN_DURATION_DAYS} days per request). Free trials do not start a Premium plan.
                      </p>
                    </div>
                  </div>
                  {onUpgradePremium && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onUpgradePremium();
                      }}
                      className="min-h-[38px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shrink-0 cursor-pointer"
                    >
                      Upgrade to Premium
                    </button>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                {(['hero_featured', 'seller_spotlight'] as MarketPlacementSlotId[]).map((sid) => {
                  const cfg = pricing[sid];
                  const active = pickActivePlacementForSlot(combinedQueuePool, sid);
                  const queue = getQueuedPlacementsForSlot(combinedQueuePool, sid);
                  const activeLeft = active ? getPlacementCountdown(active.scheduledEndMs || active.endDate) : '';
                  const nextPreview = previewNextCampaignWindow(combinedQueuePool, sid, MAX_CAMPAIGN_DURATION_DAYS);
                  void getLowestTierPrice(cfg);

                  return (
                    <div
                      key={sid}
                      className="flex flex-col rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] overflow-hidden"
                    >
                      <div className="relative aspect-[16/9] bg-slate-200 dark:bg-slate-900 overflow-hidden">
                        <img
                          src={active?.imageUrl || DEFAULT_IMAGES[sid]}
                          alt={cfg.slotName}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 flex items-end justify-between gap-2 text-white">
                          <div className="min-w-0">
                            <p className="text-[11px] font-medium text-white/85">
                              {active ? `Live now · ${activeLeft || 'Active'}` : 'Open immediately'}
                            </p>
                            <p className="text-base font-bold truncate">{cfg.slotName}</p>
                          </div>
                          <span className="text-xs font-semibold text-emerald-300 whitespace-nowrap">
                            FREE · Premium
                          </span>
                        </div>
                      </div>

                      <div className="p-5 flex-1 flex flex-col space-y-4">
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {cfg.tagline}
                        </p>

                        <div className="p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/60 space-y-1.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
                              <ListOrdered size={13} className="text-emerald-600 dark:text-amber-400" />
                              Queue status
                            </span>
                            <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                              {queue.length === 0 ? 'No wait' : `${queue.length} in queue`}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {nextPreview.aheadCount === 0
                              ? 'If accepted now, your campaign starts immediately.'
                              : `Next open window: ${formatShortDate(nextPreview.startMs)} (${getPlacementStartsInLabel(nextPreview.startMs)}).`}
                          </p>
                        </div>

                        <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                          {cfg.perks.map((perk) => (
                            <li key={perk} className="flex items-start gap-2">
                              <Check size={13} className="text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                              <span>{perk}</span>
                            </li>
                          ))}
                        </ul>

                        <button
                          type="button"
                          onClick={() => {
                            setSlotId(sid);
                            setTab('book');
                            setFeedback(null);
                          }}
                          className="mt-auto w-full min-h-[42px] rounded-xl bg-slate-900 dark:bg-amber-400 hover:bg-slate-800 dark:hover:bg-amber-300 text-white dark:text-slate-950 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <span>{active ? `Join ${cfg.slotName} Queue` : `Request ${cfg.slotName}`}</span>
                          <ArrowRight size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-white/10 text-xs text-slate-600 dark:text-slate-400">
                <span>
                  Sequential rule: campaigns run one after another in submission order (first-come, first-served), max {MAX_CAMPAIGN_DURATION_DAYS} days each.
                </span>
                {onOpenCoinShop && (
                  <button
                    type="button"
                    onClick={onOpenCoinShop}
                    className="font-semibold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer inline-flex items-center gap-1"
                  >
                    <Coins size={12} />
                    <span>{userCoins.toLocaleString()} coins</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: REQUEST A CAMPAIGN */}
          {tab === 'book' && (
            <form onSubmit={handleSubmitBooking} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 space-y-4">
                {!verifiedPaidPremium && (
                  <div className="p-3.5 rounded-xl border border-rose-300 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="flex items-start gap-2 text-rose-800 dark:text-rose-200">
                      <AlertTriangle size={15} className="shrink-0 mt-0.5 text-rose-500" />
                      <span>
                        <strong>Paid Premium sellers only.</strong>{' '}
                        {userOnTrial
                          ? 'Your free trial does not start a Premium plan or unlock free campaigns.'
                          : 'Activate a paid Premium plan to request free storefront campaigns.'}
                      </span>
                    </div>
                    {onUpgradePremium && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onUpgradePremium();
                        }}
                        className="min-h-[34px] px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold shrink-0 cursor-pointer"
                      >
                        Upgrade
                      </button>
                    )}
                  </div>
                )}

                {/* Slot selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    1. Choose banner placement
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(['hero_featured', 'seller_spotlight'] as MarketPlacementSlotId[]).map((sid) => {
                      const cfg = pricing[sid];
                      const active = slotId === sid;
                      const slotQueue = getQueuedPlacementsForSlot(combinedQueuePool, sid);
                      return (
                        <button
                          key={sid}
                          type="button"
                          onClick={() => setSlotId(sid)}
                          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                            active
                              ? 'border-emerald-600 dark:border-amber-400 bg-emerald-50/70 dark:bg-amber-400/10'
                              : 'border-slate-200 dark:border-white/10 hover:border-slate-300 dark:hover:border-white/25'
                          }`}
                        >
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">{cfg.slotName}</p>
                          <p className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
                            {slotQueue.length === 0 ? 'Available now' : `${slotQueue.length} queued`} · Free (Premium)
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Duration selector (Strictly 1..7 days max) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      2. Campaign duration (max {MAX_CAMPAIGN_DURATION_DAYS} days)
                    </label>
                    <span className="text-xs font-bold text-emerald-700 dark:text-amber-300 tabular-nums">
                      {durationDays} day{durationDays === 1 ? '' : 's'} · FREE
                    </span>
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {ALLOWED_CAMPAIGN_DURATIONS.map((d) => {
                      const active = durationDays === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDurationDays(d)}
                          className={`min-h-[42px] rounded-xl border text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                            active
                              ? 'border-emerald-600 dark:border-amber-400 bg-emerald-600 dark:bg-amber-400 text-white dark:text-slate-950'
                              : 'border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-white/25'
                          }`}
                        >
                          {d}d
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Optional link to seller product */}
                {sellerListings.length > 0 && (
                  <div className="space-y-1.5">
                    <label htmlFor="placement-listing" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Link a product (auto-fills photo &amp; price)
                    </label>
                    <select
                      id="placement-listing"
                      value={selectedListingId}
                      onChange={(e) => handleSelectListing(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-600/40"
                    >
                      <option value="">Custom campaign banner (no linked product)</option>
                      {sellerListings.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.title} — {format(item.price || 0)}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label htmlFor="placement-store" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Store name
                    </label>
                    <input
                      id="placement-store"
                      type="text"
                      required
                      maxLength={120}
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="e.g. Al-Noor Perfumes"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-600/40"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="placement-cta" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Button label
                    </label>
                    <input
                      id="placement-cta"
                      type="text"
                      maxLength={32}
                      value={ctaLabel}
                      onChange={(e) => setCtaLabel(e.target.value)}
                      placeholder="Shop Now"
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-600/40"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="placement-title" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Campaign headline
                  </label>
                  <input
                    id="placement-title"
                    type="text"
                    required
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Royal Amber Oud Gift Set"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-600/40"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="placement-message" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Short offer description
                  </label>
                  <textarea
                    id="placement-message"
                    rows={2}
                    maxLength={320}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Pure aged oud oil with handcrafted gift box — ships worldwide."
                    className="w-full p-3 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-600/40 resize-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div className="space-y-1">
                    <label htmlFor="placement-price" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Item Price (USD)
                    </label>
                    <input
                      id="placement-price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={productPriceUsd}
                      onChange={(e) => {
                        setProductPriceUsd(e.target.value);
                        const num = Number(e.target.value);
                        if (Number.isFinite(num) && num >= 0) {
                          setProductCoinPrice(String(Math.round(num * 100)));
                        }
                      }}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-sm tabular-nums text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-600/40"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="placement-disc" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Discount %
                    </label>
                    <input
                      id="placement-disc"
                      type="number"
                      min="0"
                      max="80"
                      step="1"
                      value={discountPercent}
                      onChange={(e) => setDiscountPercent(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-sm tabular-nums text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-600/40"
                    />
                  </div>
                  <div className="space-y-1">
                    <label htmlFor="placement-charity" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Barakah %
                    </label>
                    <input
                      id="placement-charity"
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      value={charityPledgePct}
                      onChange={(e) => setCharityPledgePct(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-sm tabular-nums text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-emerald-600/40"
                    />
                  </div>
                </div>

                {/* Banner Photo */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Banner photo ({activeSlotPricing.dimensionsHint})
                  </label>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={MARKET_IMAGE_ACCEPT}
                      onChange={handleImageFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingImage}
                      className="min-h-[40px] px-4 rounded-xl border border-slate-300 dark:border-white/20 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Upload size={14} />
                      <span>{uploadingImage ? 'Optimizing...' : 'Upload any image'}</span>
                    </button>
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="text-xs text-slate-500 hover:text-rose-500 cursor-pointer"
                      >
                        Reset to default
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Live Banner Preview + FIFO Queue Summary */}
              <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-0">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Live storefront preview
                </p>
                <div className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-200 dark:bg-slate-900 shadow-lg">
                  <img
                    src={previewImage}
                    alt="Campaign banner preview"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 flex flex-col gap-2 text-white">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-white/85">
                      <span>Sponsored · {storeName.trim() || 'Your Store'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{durationDays}d run</span>
                      {previewCharity > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-300 inline-flex items-center gap-1">
                            <HeartHandshake size={11} />
                            {previewCharity}% to Firdaus
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-base font-bold leading-snug line-clamp-1">
                      {title.trim() || 'Your Campaign Headline'}
                    </p>
                    <div className="flex items-end justify-between gap-3">
                      <div className="tabular-nums">
                        {previewPriceNum > 0 ? (
                          <div className="flex items-baseline gap-2">
                            <span className="text-lg font-bold text-amber-300">
                              {format(previewFinalUsd)}
                            </span>
                            {previewDiscount > 0 && (
                              <>
                                <span className="text-xs text-white/60 line-through">
                                  {format(previewPriceNum)}
                                </span>
                                <span className="text-xs font-semibold text-emerald-300">
                                  -{previewDiscount}%
                                </span>
                              </>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-white/80">Tap to explore</span>
                        )}
                      </div>
                      <span className="text-xs font-semibold text-slate-950 bg-amber-300 px-3 py-1.5 rounded-lg whitespace-nowrap">
                        {ctaLabel.trim() || 'Shop Now'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 dark:text-slate-400">Placement</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{activeSlotPricing.slotName}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 dark:text-slate-400">Duration</span>
                    <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                      {durationDays} Day{durationDays === 1 ? '' : 's'} (max {MAX_CAMPAIGN_DURATION_DAYS}d)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 dark:text-slate-400">Queue position</span>
                    <span className="font-semibold text-sky-700 dark:text-sky-300 tabular-nums">
                      #{queuePreview.queuePosition}{' '}
                      {queuePreview.aheadCount === 0
                        ? '(open now)'
                        : `(after ${queuePreview.aheadCount} ahead)`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 dark:text-slate-400 inline-flex items-center gap-1">
                      <Clock size={12} /> Scheduled window
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white tabular-nums text-right">
                      {formatShortDate(queuePreview.startMs)} → {formatShortDate(queuePreview.endMs)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-600 dark:text-slate-400">Approval mode</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {isAdmin || campaignSettings.approvalMode === 'auto'
                        ? 'Auto-accept'
                        : 'Admin review'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-white/10 text-sm">
                    <span className="font-semibold text-slate-900 dark:text-white">Total due</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-400">
                      {verifiedPaidPremium ? 'FREE (Paid Premium)' : 'Premium Required'}
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !verifiedPaidPremium}
                  className="w-full min-h-[46px] rounded-xl bg-emerald-700 hover:bg-emerald-600 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-slate-950 font-semibold text-sm transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting
                    ? 'Submitting request...'
                    : !verifiedPaidPremium
                      ? 'Paid Premium Plan Required'
                      : isAdmin || campaignSettings.approvalMode === 'auto'
                        ? queuePreview.aheadCount === 0
                          ? `Submit & Go Live (${durationDays}d Free)`
                          : `Submit & Join Queue #${queuePreview.queuePosition} (${durationDays}d Free)`
                        : `Send Campaign Request (${durationDays}d Free)`}
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: MANAGE (ADMIN & SELLER) */}
          {tab === 'manage' && (
            <div className="space-y-6">
              {isAdmin && (
                <div className="space-y-4 pb-5 border-b border-slate-200 dark:border-white/10">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Settings2 size={16} className="text-emerald-600 dark:text-amber-400" />
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Admin: Campaign Approval &amp; Queue Mode
                      </h3>
                    </div>
                    <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/15 p-1 bg-slate-100 dark:bg-white/5">
                      <button
                        type="button"
                        disabled={savingApprovalMode}
                        onClick={() => handleToggleApprovalMode('manual')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          campaignSettings.approvalMode === 'manual'
                            ? 'bg-amber-400 text-slate-950'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        Manual Review
                      </button>
                      <button
                        type="button"
                        disabled={savingApprovalMode}
                        onClick={() => handleToggleApprovalMode('auto')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          campaignSettings.approvalMode === 'auto'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        Auto-Accept
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    When <strong>Auto-Accept</strong> is active, eligible paid Premium requests enter the FIFO sequential queue automatically. In <strong>Manual Review</strong>, requests stay pending until you approve or reject them.
                  </p>

                  {/* Optional Admin tier reference */}
                  <details className="rounded-xl border border-slate-200 dark:border-white/10 p-3 text-xs">
                    <summary className="font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                      Edit display tier settings (1–7 days max)
                    </summary>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3">
                      {(['hero_featured', 'seller_spotlight'] as MarketPlacementSlotId[]).map((sid) => (
                        <div key={sid} className="p-3 rounded-xl border border-slate-200 dark:border-white/10 space-y-2.5">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            {pricing[sid].slotName}
                          </p>
                          <div className="space-y-1.5">
                            {pricingDraft[sid].map((tier, idx) => (
                              <div key={tier.days} className="grid grid-cols-3 gap-2 items-center">
                                <span className="text-slate-600 dark:text-slate-300">{tier.label}</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  aria-label={`${sid} ${tier.days} day USD`}
                                  value={tier.priceUsd}
                                  onChange={(e) => {
                                    const nextUsd = Math.max(0, Number(e.target.value) || 0);
                                    setPricingDraft((prev) => {
                                      const copy = [...prev[sid]];
                                      copy[idx] = {
                                        ...copy[idx],
                                        priceUsd: nextUsd,
                                        priceCoins: Math.round(nextUsd * 100),
                                      };
                                      return { ...prev, [sid]: copy };
                                    });
                                  }}
                                  className="h-8 px-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 tabular-nums text-slate-900 dark:text-white"
                                />
                                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 text-right">
                                  Free Premium
                                </span>
                              </div>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleSaveSlotPricing(sid)}
                            disabled={savingPricingSlot === sid}
                            className="w-full h-8 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {savingPricingSlot === sid ? 'Saving...' : 'Save Tiers'}
                          </button>
                        </div>
                      ))}
                    </div>
                  </details>
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {isAdmin ? 'All campaign requests & FIFO queue' : 'Your campaign requests'}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {manageList.length} total
                  </span>
                </div>

                {manageList.length === 0 ? (
                  <div className="py-12 px-4 text-center border-y border-slate-200 dark:border-white/10 space-y-3">
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      No campaign requests submitted yet.
                    </p>
                    <button
                      type="button"
                      onClick={() => setTab('book')}
                      className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
                    >
                      Request your first campaign
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-white/10 border-y border-slate-200 dark:border-white/10">
                    {manageList.map((item) => {
                      const statusMeta = getStatusPresentation(item);
                      const countdown =
                        item.status === 'active'
                          ? getPlacementCountdown(item.scheduledEndMs || item.endDate)
                          : item.status === 'queued'
                            ? getPlacementStartsInLabel(item.scheduledStartMs)
                            : '';

                      return (
                        <div key={item.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-3 min-w-0">
                            <img
                              src={item.imageUrl || DEFAULT_IMAGES[item.slotId]}
                              alt={item.title}
                              className="w-20 h-14 rounded-lg object-cover bg-slate-200 dark:bg-slate-900 shrink-0"
                            />
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                                <span className="font-semibold text-slate-900 dark:text-white truncate">
                                  {item.title}
                                </span>
                                <span className={`font-semibold ${statusMeta.className}`}>
                                  {statusMeta.label}
                                </span>
                              </div>
                              <p className="text-xs text-slate-600 dark:text-slate-400">
                                {item.storeName} · {item.slotId === 'hero_featured' ? 'Hero Banner' : 'Seller Spotlight'}
                                {countdown ? ` · ${countdown}` : ''}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <span className="inline-flex items-center gap-1">
                                  <Calendar size={11} />
                                  {item.durationDays}d ({formatShortDate(item.scheduledStartMs || item.startDate)} → {formatShortDate(item.scheduledEndMs || item.endDate)})
                                </span>
                                <span>·</span>
                                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                  {item.isFreePremiumCampaign || item.totalPriceUsd === 0
                                    ? 'Free (Paid Premium)'
                                    : format(item.totalPriceUsd)}
                                </span>
                                <span>·</span>
                                <span className="inline-flex items-center gap-1">
                                  <Eye size={11} />
                                  {Number(item.clicks || 0)} clicks
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {isAdmin && (item.status === 'pending' || item.status === 'paused' || item.status === 'rejected') && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const scheduled = await approveMarketPlacement(item.id);
                                    const msg =
                                      scheduled?.status === 'queued'
                                        ? `Approved "${item.title}" → queued at #${scheduled.queuePosition} (${formatShortDate(scheduled.scheduledStartMs)} → ${formatShortDate(scheduled.scheduledEndMs)}).`
                                        : `Approved "${item.title}". It is now live.`;
                                    setFeedback({ type: 'ok', text: msg });
                                    onNotify?.(msg);
                                  } catch (err: any) {
                                    setFeedback({ type: 'err', text: err?.message || 'Could not approve campaign.' });
                                  }
                                }}
                                className="h-8 px-3 rounded-lg bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <ShieldCheck size={12} />
                                <span>{item.status === 'paused' ? 'Resume' : 'Approve'}</span>
                              </button>
                            )}
                            {isAdmin && item.status === 'pending' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await updateMarketPlacementStatus(item.id, 'rejected');
                                    setFeedback({ type: 'ok', text: `Rejected "${item.title}".` });
                                  } catch (err: any) {
                                    setFeedback({ type: 'err', text: err?.message || 'Could not reject campaign.' });
                                  }
                                }}
                                className="h-8 px-3 rounded-lg border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                              >
                                <XCircle size={12} />
                                <span>Reject</span>
                              </button>
                            )}
                            {(item.status === 'active' || item.status === 'queued') && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await updateMarketPlacementStatus(item.id, 'paused');
                                    setFeedback({ type: 'ok', text: `Paused "${item.title}". Later queued campaigns moved up.` });
                                  } catch (err: any) {
                                    setFeedback({ type: 'err', text: err?.message || 'Could not pause campaign.' });
                                  }
                                }}
                                className="h-8 px-3 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Pause size={12} />
                                <span>Pause</span>
                              </button>
                            )}
                            {isAdmin && item.status === 'paused' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await approveMarketPlacement(item.id);
                                    setFeedback({ type: 'ok', text: `Re-queued "${item.title}".` });
                                  } catch (err: any) {
                                    setFeedback({ type: 'err', text: err?.message || 'Could not resume campaign.' });
                                  }
                                }}
                                className="h-8 px-3 rounded-lg border border-emerald-500/40 text-emerald-700 dark:text-emerald-400 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Play size={12} />
                                <span>Re-queue</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await deleteMarketPlacement(item.id);
                                  setFeedback({ type: 'ok', text: `Removed "${item.title}". Queue updated.` });
                                } catch (err: any) {
                                  setFeedback({ type: 'err', text: err?.message || 'Could not remove campaign.' });
                                }
                              }}
                              className="h-8 px-2.5 rounded-lg border border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer"
                              aria-label="Remove campaign"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default MarketPlacementModal;
