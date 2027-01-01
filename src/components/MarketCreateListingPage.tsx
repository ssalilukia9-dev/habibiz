import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ClipboardCheck,
  Coins,
  Crown,
  DollarSign,
  Download,
  Image as ImageIcon,
  Lock,
  Package,
  Phone,
  ShieldCheck,
  Store,
  Trash2,
} from 'lucide-react';
import {
  db,
  collection,
  addDoc,
  doc,
  getDoc,
  serverTimestamp,
} from '../lib/sanctuaryStore.ts';
import { auth } from '../lib/sanctuaryAuth.ts';
import {
  MARKET_IMAGE_ACCEPT,
  compressMarketImage,
  estimateJsonByteSize,
  getFriendlyListingError,
  isValidMarketImageSrc,
  saveCompactMarketCache,
} from '../lib/marketImageUtils.ts';
import { AdminConfigService } from '../services/adminConfigService.ts';
import { notificationService } from '../services/notificationService.ts';
import {
  SUPERMARKET_AISLES,
  SellerProfile,
  getLocalSellerProfile,
} from './SellerQuestionnaireModal.tsx';
import { getLocalSellerPayout, hasAnyPayoutMethod } from '../services/marketOrdersService.ts';
import { acceptSellerTermsOfSale } from '../services/sellerHubService.ts';
import {
  SELLER_TRIAL_DAYS,
  getSellerTrialState,
  startSellerTrial,
} from '../services/sellerTrialService.ts';
import {
  SellerTermsOfSaleModal,
  TERMS_OF_SALE_VERSION,
} from './SellerTermsOfSaleModal.tsx';
import MarketImageFrame from './MarketImageFrame.tsx';
import type { Listing } from './MarketView.tsx';

interface MarketCreateListingPageProps {
  currentUser: any;
  isPremium: boolean;
  onShowPremium?: () => void;
  embedded?: boolean;
  onPublished?: (listingId: string) => void;
  onCancel?: () => void;
  onOpenTerms?: () => void;
}

export default function MarketCreateListingPage({
  currentUser,
  isPremium,
  onShowPremium,
  embedded = false,
  onPublished,
  onCancel,
  onOpenTerms,
}: MarketCreateListingPageProps) {
  const navigate = useNavigate();
  const activeUser = currentUser || auth.currentUser;
  const uid: string | undefined = activeUser?.uid;
  const isAdmin = AdminConfigService.isAdminUser(activeUser);
  const [sellerTrialTick, setSellerTrialTick] = useState(0);
  void sellerTrialTick;

  const [sellerProfile, setSellerProfile] = useState<SellerProfile | null>(() =>
    getLocalSellerProfile(uid)
  );
  const sellerTrial = getSellerTrialState({
    uid,
    isPremium: Boolean(isPremium || currentUser?.isPremium),
    isAdmin,
    sellerCompletedAt: sellerProfile?.completedAt,
  });
  const isEligibleSeller = sellerTrial.isEligibleSeller;
  const [loadingProfile, setLoadingProfile] = useState<boolean>(Boolean(uid && !getLocalSellerProfile(uid)));
  const [hasPayout, setHasPayout] = useState<boolean>(() =>
    hasAnyPayoutMethod(getLocalSellerPayout(uid))
  );
  const [termsConfirmed, setTermsConfirmed] = useState<boolean>(() => {
    const local = getLocalSellerProfile(uid);
    return Boolean(local?.termsOfSaleAccepted && local?.termsOfSaleVersion === TERMS_OF_SALE_VERSION);
  });
  const [showInlineTermsModal, setShowInlineTermsModal] = useState(false);
  const [savingTerms, setSavingTerms] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [processingSlot, setProcessingSlot] = useState<number | null>(null);
  const [dragSlot, setDragSlot] = useState<number | null>(null);
  const errorBannerRef = useRef<HTMLDivElement | null>(null);

  const showFormError = (message: string) => {
    setFormError(message);
    window.setTimeout(() => {
      errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 30);
  };

  const [form, setForm] = useState({
    title: '',
    description: '',
    brand: '',
    pricingMode: 'both' as 'both' | 'coins' | 'cash',
    price: '',
    coinPrice: '',
    category: SUPERMARKET_AISLES[0] as string,
    stockCount: '25',
    unitLabel: '1 unit',
    imageUrl: '',
    images: ['', '', ''],
    videoUrl: '',
    whatsappNumber: '',
    cityLocation: '',
    isNegotiable: true,
    condition: 'New' as Listing['condition'],
    specifications: '',
    shippingEstimate: 'Standard Shipping (3-5 business days)',
    isDigital: false,
    downloadUrl: '',
    downloadFormat: 'PDF',
    downloadFileName: '',
    downloadSize: '',
    charityPledgePct: '0',
  });

  useEffect(() => {
    if (!uid) {
      setLoadingProfile(false);
      return;
    }

    const local = getLocalSellerProfile(uid);
    if (local) {
      setSellerProfile(local);
      setForm((prev) => ({
        ...prev,
        whatsappNumber: prev.whatsappNumber || local.whatsappNumber || '',
        cityLocation:
          prev.cityLocation ||
          [local.dispatchCity, local.dispatchCountry].filter(Boolean).join(', '),
        category: local.primaryAisle || prev.category,
        shippingEstimate:
          prev.shippingEstimate === 'Standard Shipping (3-5 business days)' && local.prepTime
            ? `${local.prepTime} prep · Local ${local.localDeliveryTime || '1–2 days'}`
            : prev.shippingEstimate,
      }));
    }
    setHasPayout(hasAnyPayoutMethod(getLocalSellerPayout(uid)));

    if (
      !auth.currentUser ||
      uid.startsWith('local_') ||
      uid.startsWith('rest_') ||
      uid.startsWith('guest_')
    ) {
      setLoadingProfile(false);
      return;
    }

    let cancelled = false;
    Promise.all([
      getDoc(doc(db, 'seller_profiles', auth.currentUser.uid)).catch(() => null),
      getDoc(doc(db, 'seller_profiles', auth.currentUser.uid, 'private', 'payout')).catch(() => null),
    ])
      .then(([profSnap, payoutSnap]) => {
        if (cancelled) return;
        if (profSnap && profSnap.exists()) {
          const data = profSnap.data() as SellerProfile;
          const normalized: SellerProfile = { ...data, sellerId: profSnap.id };
          setSellerProfile(normalized);
          if (normalized.termsOfSaleAccepted && normalized.termsOfSaleVersion === TERMS_OF_SALE_VERSION) {
            setTermsConfirmed(true);
          }
          try {
            localStorage.setItem(`sanctuary_seller_profile_${uid}`, JSON.stringify(normalized));
          } catch {}
          setForm((prev) => ({
            ...prev,
            whatsappNumber: prev.whatsappNumber || normalized.whatsappNumber || '',
            cityLocation:
              prev.cityLocation ||
              [normalized.dispatchCity, normalized.dispatchCountry].filter(Boolean).join(', '),
            category: normalized.primaryAisle || prev.category,
          }));
        }
        if (payoutSnap && payoutSnap.exists()) {
          const p = payoutSnap.data() as any;
          setHasPayout(hasAnyPayoutMethod(p));
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingProfile(false);
      });

    const onTermsUpdated = (ev: Event) => {
      const detail = (ev as CustomEvent).detail;
      if (!detail || (uid && detail.uid && detail.uid !== uid)) return;
      if (detail.termsOfSaleAccepted && detail.termsOfSaleVersion === TERMS_OF_SALE_VERSION) {
        setTermsConfirmed(true);
        setSellerProfile((prev) =>
          prev
            ? {
                ...prev,
                termsOfSaleAccepted: true,
                termsOfSaleAcceptedAt: detail.termsOfSaleAcceptedAt || new Date().toISOString(),
                termsOfSaleVersion: detail.termsOfSaleVersion,
              }
            : prev
        );
      }
    };
    window.addEventListener('sanctuary_seller_terms_updated', onTermsUpdated);

    return () => {
      cancelled = true;
      window.removeEventListener('sanctuary_seller_terms_updated', onTermsUpdated);
    };
  }, [uid]);

  const setSlotImageValue = (slotIdx: number, value: string) => {
    if (slotIdx === 0) {
      setForm((prev) => ({ ...prev, imageUrl: value }));
    } else {
      setForm((prev) => {
        const updated = [...prev.images];
        updated[slotIdx - 1] = value;
        return { ...prev, images: updated };
      });
    }
  };

  const processImageFileForSlot = async (file: File, slotIdx: number) => {
    setFormError(null);
    setProcessingSlot(slotIdx);
    try {
      const dataUrl = await compressMarketImage(file, {
        maxDimension: 960,
        maxDataUrlBytes: 155_000,
      });
      setSlotImageValue(slotIdx, dataUrl);
    } catch (err) {
      showFormError(
        err instanceof Error
          ? err.message
          : 'Could not load this image. Please try another photo or paste an image URL.'
      );
    } finally {
      setProcessingSlot(null);
    }
  };

  const handleImageUploadForSlot = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slotIdx: number
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processImageFileForSlot(file, slotIdx);
  };

  const handleSlotDrop = async (e: React.DragEvent<HTMLDivElement>, slotIdx: number) => {
    e.preventDefault();
    e.stopPropagation();
    setDragSlot(null);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processImageFileForSlot(file, slotIdx);
      return;
    }
    const droppedUrl = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
    if (droppedUrl && isValidMarketImageSrc(droppedUrl)) {
      setFormError(null);
      setSlotImageValue(slotIdx, droppedUrl.trim());
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser) return;
    setFormError(null);

    if (!isEligibleSeller) {
      onShowPremium?.();
      return;
    }
    if (!sellerProfile) {
      navigate('/seller-onboarding?next=create');
      return;
    }
    if (!form.title.trim()) {
      showFormError('Please enter a product title.');
      return;
    }
    if (!form.description.trim()) {
      showFormError('Please enter a short description so buyers know what they are ordering.');
      return;
    }

    const allImages = [form.imageUrl, ...form.images]
      .map((u) => (u || '').trim())
      .filter((u) => u !== '');

    if (allImages.length < 1) {
      showFormError(
        form.isDigital
          ? 'Please add at least 1 cover image for your digital download.'
          : 'Please add at least 1 product photo (2–4 recommended so buyers can inspect clearly).'
      );
      return;
    }
    const invalidImage = allImages.find((u) => !isValidMarketImageSrc(u));
    if (invalidImage) {
      showFormError(
        'One of your image links is not valid. Upload an image file or paste a full https:// image URL.'
      );
      return;
    }
    if (form.isDigital && !form.downloadUrl.trim()) {
      showFormError('Please provide the download file URL for your digital item.');
      return;
    }
    if (form.isDigital && form.downloadUrl.trim().length > 1000) {
      showFormError('Download URL must be 1,000 characters or fewer.');
      return;
    }
    const alreadyAcceptedLatest = Boolean(
      sellerProfile.termsOfSaleAccepted &&
        sellerProfile.termsOfSaleVersion === TERMS_OF_SALE_VERSION
    );
    if (!termsConfirmed && !alreadyAcceptedLatest) {
      showFormError(
        `Please read and confirm the Terms & Conditions of Sale (${TERMS_OF_SALE_VERSION}) before publishing.`
      );
      return;
    }

    const numericPrice = Math.max(0, parseFloat(form.price) || 0);
    const numericCoins = Math.max(0, parseInt(form.coinPrice, 10) || Math.round(numericPrice * 100));
    const numericStock = Math.max(1, parseInt(form.stockCount, 10) || (form.isDigital ? 999 : 25));
    const safeCategory = (form.category || SUPERMARKET_AISLES[0]).trim().slice(0, 64);
    const safeFormat = (form.downloadFormat || 'PDF').trim().slice(0, 64);
    const rawSellerPhoto = String(activeUser.photoURL || '');
    const safeSellerPhoto = rawSellerPhoto.length > 20_000 ? '' : rawSellerPhoto;

    setIsSubmitting(true);
    try {
      if (uid && !alreadyAcceptedLatest && termsConfirmed) {
        try {
          const acceptedPayload = await acceptSellerTermsOfSale(uid);
          setSellerProfile((prev) => (prev ? { ...prev, ...acceptedPayload } : prev));
        } catch (termsErr) {
          console.warn('Could not sync Terms acceptance to seller_profiles:', termsErr);
        }
      }

      const payload: any = {
        title: form.title.trim().slice(0, 200),
        description: form.description.trim().slice(0, 4000),
        brand: (
          form.brand.trim() ||
          sellerProfile.storeName ||
          (form.isDigital ? 'Digital Sanctuary' : 'Halal Pantry & Goods')
        ).slice(0, 160),
        price: numericPrice,
        coinPrice: numericCoins,
        pricingMode: form.pricingMode,
        category: safeCategory,
        aisle: safeCategory,
        stockCount: form.isDigital ? 999 : numericStock,
        unitLabel: (form.unitLabel.trim() || (form.isDigital ? 'Digital Resource' : '1 unit')).slice(0, 120),
        imageUrl: allImages[0] || '',
        images: allImages,
        videoUrl: form.videoUrl.trim().slice(0, 1000),
        contactInfo: (form.whatsappNumber.trim() || sellerProfile.whatsappNumber || '').slice(0, 120),
        whatsappNumber: (form.whatsappNumber.trim() || sellerProfile.whatsappNumber || '').slice(0, 40),
        cityLocation: (
          form.cityLocation.trim() ||
          [sellerProfile.dispatchCity, sellerProfile.dispatchCountry].filter(Boolean).join(', ')
        ).slice(0, 160),
        isNegotiable: form.isNegotiable,
        charityPledgePct: Math.max(0, Math.min(100, parseInt(form.charityPledgePct, 10) || 0)),
        condition: form.condition,
        specifications: (
          form.specifications.trim() ||
          (form.isDigital ? `${safeFormat} Format · Instant Download` : '')
        ).slice(0, 2000),
        shippingEstimate: (form.isDigital
          ? 'Instant Digital Download (0s)'
          : form.shippingEstimate.trim() ||
            `${sellerProfile.prepTime} prep · Local ${sellerProfile.localDeliveryTime}`
        ).slice(0, 240),
        fulfillmentLeadTime: String(form.isDigital ? 'Instant (0s)' : sellerProfile.prepTime || '').slice(0, 120),
        shippingCountries: form.isDigital
          ? ['Worldwide']
          : Array.isArray(sellerProfile.countriesServed)
            ? sellerProfile.countriesServed.slice(0, 40)
            : ['Worldwide'],
        deliveryMethods: form.isDigital
          ? ['Instant Digital Delivery (0s)']
          : Array.isArray(sellerProfile.deliveryMethods)
            ? sellerProfile.deliveryMethods.slice(0, 10)
            : ['Door-to-Door Courier'],
        isDigital: form.isDigital,
        downloadUrl: form.downloadUrl.trim().slice(0, 1000),
        downloadFormat: safeFormat,
        downloadFileName: (
          form.downloadFileName.trim() ||
          `${form.title.replace(/[^a-z0-9]/gi, '_')}.${safeFormat.toLowerCase()}`
        ).slice(0, 160),
        downloadSize: (form.downloadSize.trim() || 'Direct Download').slice(0, 80),
        downloadCount: 0,
        sellerId: activeUser.uid,
        sellerName: String(activeUser.displayName || sellerProfile.sellerName || 'Verified Merchant').slice(0, 120),
        sellerStoreName: String(sellerProfile.storeName || '').slice(0, 160),
        sellerPhoto: safeSellerPhoto,
        status: 'active',
        createdAt: serverTimestamp(),
        rating: 5.0,
        reviews: [],
      };

      // Avoid exceeding Firestore's 1 MB document limit (e.g., if user pasted raw data URLs)
      const approxBytes = estimateJsonByteSize({ ...payload, createdAt: '2026-01-01T00:00:00Z' });
      if (approxBytes > 900_000) {
        // First drop duplicate cover data URL from images[0] if needed? No, keep images consistent and guide user.
        showFormError(
          'Your photos are too large combined for a single listing. Remove 1 photo or upload smaller/JPG/WebP copies (pasted base64 links should be replaced with regular image URLs).'
        );
        return;
      }

      let createdId = 'item_' + Date.now();
      if (
        auth.currentUser &&
        activeUser?.uid &&
        !activeUser.uid.startsWith('local_') &&
        !activeUser.uid.startsWith('rest_')
      ) {
        const docRef = await addDoc(collection(db, 'listings'), payload);
        createdId = docRef.id;
      }

      const localKey = 'sanctuary_local_market_listings';
      const newLocalItem = {
        ...payload,
        id: createdId,
        createdAt: new Date().toISOString(),
      };
      try {
        const stored = localStorage.getItem(localKey);
        const list = stored ? JSON.parse(stored) : [];
        saveCompactMarketCache([newLocalItem, ...(Array.isArray(list) ? list : [])]);
      } catch {
        saveCompactMarketCache([newLocalItem]);
      }
      window.dispatchEvent(new Event('sanctuary_market_updated'));

      notificationService.notifyNewMarketProduct(
        payload.title,
        payload.price ? `$${payload.price}` : `${payload.coinPrice || 0} Coins`,
        payload.sellerStoreName || payload.sellerName || 'Verified Merchant',
        createdId
      );

      if (embedded) {
        setForm((prev) => ({
          ...prev,
          title: '',
          description: '',
          brand: '',
          price: '',
          coinPrice: '',
          imageUrl: '',
          images: ['', '', ''],
          videoUrl: '',
          specifications: '',
          downloadUrl: '',
          downloadFileName: '',
          downloadSize: '',
        }));
        onPublished?.(createdId);
      } else {
        navigate('/seller-hub?section=products', {
          replace: true,
          state: {
            toast: form.isDigital
              ? 'Your digital resource is now live in Habibi Shop.'
              : 'Your product is now live in Habibi Shop.',
          },
        });
      }
    } catch (error) {
      console.error('Failed to publish listing:', error);
      showFormError(getFriendlyListingError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const previewPrice = parseFloat(form.price) || 0;
  const previewCoins = parseInt(form.coinPrice, 10) || Math.round(previewPrice * 100);
  const photosAdded = [form.imageUrl, ...form.images].filter((u) => u && u.trim() !== '').length;

  const openTermsModal = () => {
    if (onOpenTerms) {
      onOpenTerms();
    } else {
      setShowInlineTermsModal(true);
    }
  };

  const hasAcceptedLatestTerms = Boolean(
    sellerProfile?.termsOfSaleAccepted &&
      sellerProfile?.termsOfSaleVersion === TERMS_OF_SALE_VERSION
  );

  return (
    <div
      className={
        embedded
          ? 'w-full text-app-text'
          : 'min-h-screen w-full bg-brand-depth text-app-text'
      }
    >
      {!embedded && (
        <header className="sticky top-0 z-30 border-b border-brand-border bg-brand-sidebar/95 backdrop-blur-xl">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate('/seller-hub?section=products')}
              className="inline-flex items-center gap-2 min-h-[40px] px-3 rounded-xl bg-brand-depth/70 hover:bg-brand-depth border border-brand-border text-app-text text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft size={16} />
              <span>Back to Seller Hub</span>
            </button>

            <h1 className="text-sm sm:text-base font-semibold text-app-text truncate">
              Create listing
            </h1>

            <div className="hidden sm:flex items-center gap-2 text-xs text-app-text-muted shrink-0 max-w-[200px]">
              <Store size={14} className="text-brand-accent shrink-0" />
              <span className="truncate">{sellerProfile?.storeName || 'Habibi Shop'}</span>
            </div>
          </div>
        </header>
      )}

      <main className={embedded ? 'w-full py-2' : 'max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 pb-24'}>
        {loadingProfile ? (
          <div className="py-24 flex flex-col items-center gap-3 text-slate-400 text-sm">
            <div className="w-8 h-8 rounded-full border-2 border-amber-400/20 border-t-amber-400 animate-spin" />
            <span>Loading your seller storefront...</span>
          </div>
        ) : !isEligibleSeller ? (
          <div className="max-w-lg mx-auto py-16 text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center mx-auto">
              <Crown size={26} />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">
                {sellerTrial.canStartTrial
                  ? `Start selling free for ${SELLER_TRIAL_DAYS} days`
                  : 'Seller trial ended'}
              </h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                {sellerTrial.canStartTrial
                  ? `Browsing the Market is always free. Activate your ${SELLER_TRIAL_DAYS}-day free seller trial to open your storefront and publish listings, then upgrade anytime.`
                  : 'Your 7-day free seller trial has ended. Upgrade to Sanctuary Pass to keep publishing and managing listings in the Market.'}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/market')}
                className="min-h-[44px] px-5 rounded-xl bg-white/[0.08] hover:bg-white/15 text-slate-200 text-sm font-medium cursor-pointer"
              >
                Back to Market
              </button>
              {sellerTrial.canStartTrial ? (
                <button
                  type="button"
                  onClick={() => {
                    startSellerTrial(uid);
                    setSellerTrialTick((t) => t + 1);
                  }}
                  className="min-h-[44px] px-6 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-sm font-semibold cursor-pointer"
                >
                  Start {SELLER_TRIAL_DAYS}-Day Free Trial
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => (onShowPremium ? onShowPremium() : navigate('/premium'))}
                  className="min-h-[44px] px-6 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold cursor-pointer"
                >
                  Upgrade to Sell
                </button>
              )}
            </div>
          </div>
        ) : !sellerProfile ? (
          <div className="max-w-lg mx-auto py-16 text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 flex items-center justify-center mx-auto">
              <ClipboardCheck size={26} />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-white">Finish your store profile first</h2>
              <p className="text-sm text-slate-400 leading-relaxed">
                Set up your store details, delivery countries, and protected payout link or mobile money number once before listing products.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/seller-onboarding?next=create')}
              className="min-h-[46px] px-6 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-sm font-semibold cursor-pointer"
            >
              Open Seller Profile Setup
            </button>
          </div>
        ) : (
          <form
            noValidate
            onSubmit={handleSubmit}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start"
          >
            {/* LEFT: Listing Form (8 columns) */}
            <div className="lg:col-span-8 space-y-8">
              <div className="space-y-1.5">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  List a new item
                </h2>
                <p className="text-sm text-slate-400">
                  Physical goods include two-way delivery tracking; payment details unlock only after both sides confirm.
                </p>
              </div>

              {!hasPayout && !form.isDigital && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-xs text-amber-100">
                    <Lock size={15} className="text-amber-300 shrink-0 mt-0.5" />
                    <span>
                      You have not added a payment link or mobile money number yet. Add one so buyers can pay once delivery is confirmed.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/seller-onboarding')}
                    className="min-h-[36px] px-3.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Add payout details
                  </button>
                </div>
              )}

              {formError && (
                <div
                  ref={errorBannerRef}
                  role="alert"
                  className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/40 text-xs font-medium text-rose-200 flex items-start gap-2.5"
                >
                  <AlertCircle size={16} className="text-rose-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{formError}</span>
                </div>
              )}

              {/* Section 1: Item Type */}
              <section className="space-y-4 pt-2">
                <h3 className="text-sm font-semibold text-white">1. Listing type</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, isDigital: false }))}
                    className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                      !form.isDigital
                        ? 'bg-amber-400/12 border-amber-400 text-white'
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <Package size={20} className={!form.isDigital ? 'text-amber-400 shrink-0 mt-0.5' : 'text-slate-400 shrink-0 mt-0.5'} />
                    <div>
                      <p className="text-sm font-semibold">Physical product</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Tracked shipping with 2-way delivery confirmation
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, isDigital: true }))}
                    className={`p-4 rounded-xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                      form.isDigital
                        ? 'bg-cyan-400/12 border-cyan-400 text-white'
                        : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    <Download size={20} className={form.isDigital ? 'text-cyan-400 shrink-0 mt-0.5' : 'text-slate-400 shrink-0 mt-0.5'} />
                    <div>
                      <p className="text-sm font-semibold">Digital download</p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        PDF Mushaf, audio, eBooks, templates
                      </p>
                    </div>
                  </button>
                </div>

                {form.isDigital && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    <div className="sm:col-span-3 space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">Download URL *</label>
                      <input
                        required={form.isDigital}
                        type="url"
                        value={form.downloadUrl}
                        onChange={(e) => setForm((prev) => ({ ...prev, downloadUrl: e.target.value }))}
                        placeholder="https://example.com/files/resource.pdf"
                        className="w-full min-h-[44px] bg-black/40 border border-white/15 rounded-xl px-3.5 text-sm text-white font-mono outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">File format</label>
                      <select
                        value={form.downloadFormat}
                        onChange={(e) => setForm((prev) => ({ ...prev, downloadFormat: e.target.value }))}
                        className="w-full min-h-[44px] bg-black/40 border border-white/15 rounded-xl px-3 text-sm text-white outline-none focus:border-cyan-400"
                      >
                        {['PDF', 'MP3', 'ZIP', 'EPUB', 'XLSX', 'IMAGE', 'OTHER'].map((fmt) => (
                          <option key={fmt} value={fmt} className="bg-slate-950">
                            {fmt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">File size</label>
                      <input
                        type="text"
                        value={form.downloadSize}
                        onChange={(e) => setForm((prev) => ({ ...prev, downloadSize: e.target.value }))}
                        placeholder="e.g. 15 MB"
                        className="w-full min-h-[44px] bg-black/40 border border-white/15 rounded-xl px-3.5 text-sm text-white outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">File name (optional)</label>
                      <input
                        type="text"
                        value={form.downloadFileName}
                        onChange={(e) => setForm((prev) => ({ ...prev, downloadFileName: e.target.value }))}
                        placeholder="tajweed-guide.pdf"
                        className="w-full min-h-[44px] bg-black/40 border border-white/15 rounded-xl px-3.5 text-sm text-white outline-none focus:border-cyan-400"
                      />
                    </div>
                  </div>
                )}
              </section>

              {/* Section 2: Core Details */}
              <section className="space-y-4 pt-6 border-t border-white/10">
                <h3 className="text-sm font-semibold text-white">2. Product details</h3>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Product title *</label>
                  <input
                    required
                    maxLength={200}
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                    placeholder={
                      form.isDigital
                        ? 'e.g. Noble Quran Tajweed PDF (604 Pages)'
                        : 'e.g. Handwoven Turkish Velvet Prayer Rug'
                    }
                    className="w-full min-h-[46px] bg-black/40 border border-white/15 rounded-xl px-4 text-sm text-white outline-none focus:border-amber-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">Supermarket aisle *</label>
                    <select
                      value={form.category}
                      onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                      className="w-full min-h-[44px] bg-black/40 border border-white/15 rounded-xl px-3 text-sm text-white outline-none focus:border-amber-400"
                    >
                      {SUPERMARKET_AISLES.map((c) => (
                        <option key={c} value={c} className="bg-slate-950">
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">Brand / maker</label>
                    <input
                      type="text"
                      value={form.brand}
                      onChange={(e) => setForm((prev) => ({ ...prev, brand: e.target.value }))}
                      placeholder={sellerProfile.storeName || 'Optional'}
                      className="w-full min-h-[44px] bg-black/40 border border-white/15 rounded-xl px-3.5 text-sm text-white outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">Condition</label>
                    <select
                      value={form.condition || 'New'}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, condition: e.target.value as any }))
                      }
                      className="w-full min-h-[44px] bg-black/40 border border-white/15 rounded-xl px-3 text-sm text-white outline-none focus:border-amber-400"
                    >
                      {['New', 'Like New', 'Good', 'Fair'].map((c) => (
                        <option key={c} value={c} className="bg-slate-950">
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-300">Description *</label>
                  <textarea
                    required
                    maxLength={4000}
                    rows={4}
                    value={form.description}
                    onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                    placeholder="Describe material, dimensions, contents, authenticity, and what the buyer receives..."
                    className="w-full bg-black/40 border border-white/15 rounded-xl p-3.5 text-sm text-white outline-none focus:border-amber-400 resize-y leading-relaxed"
                  />
                </div>
              </section>

              {/* Section 3: Pricing & Stock */}
              <section className="space-y-4 pt-6 border-t border-white/10">
                <h3 className="text-sm font-semibold text-white">3. Pricing &amp; inventory</h3>

                <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-black/40 border border-white/10">
                  {[
                    { id: 'both' as const, label: 'Cash & Coins' },
                    { id: 'cash' as const, label: 'Cash only' },
                    { id: 'coins' as const, label: 'Noor Coins only' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, pricingMode: opt.id }))}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        form.pricingMode === opt.id
                          ? 'bg-white text-slate-950 shadow-sm'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {form.pricingMode !== 'coins' && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">Price (USD)</label>
                      <div className="relative">
                        <DollarSign
                          size={15}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500"
                        />
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={form.price}
                          onChange={(e) => {
                            const p = e.target.value;
                            setForm((prev) => ({
                              ...prev,
                              price: p,
                              coinPrice:
                                prev.coinPrice && prev.coinPrice !== '0'
                                  ? prev.coinPrice
                                  : parseFloat(p)
                                    ? String(Math.round(parseFloat(p) * 100))
                                    : '',
                            }));
                          }}
                          placeholder="0.00"
                          className="w-full min-h-[44px] bg-black/40 border border-white/15 rounded-xl pl-9 pr-3.5 text-sm text-white font-mono tabular-nums outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>
                  )}

                  {form.pricingMode !== 'cash' && (
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">Noor Coin price</label>
                      <div className="relative">
                        <Coins
                          size={15}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-amber-400"
                        />
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={form.coinPrice}
                          onChange={(e) => setForm((prev) => ({ ...prev, coinPrice: e.target.value }))}
                          placeholder="0"
                          className="w-full min-h-[44px] bg-black/40 border border-white/15 rounded-xl pl-9 pr-3.5 text-sm text-white font-mono tabular-nums outline-none focus:border-amber-400"
                        />
                      </div>
                    </div>
                  )}

                  {!form.isDigital && (
                    <>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-300">Available stock *</label>
                        <input
                          type="number"
                          min="1"
                          value={form.stockCount}
                          onChange={(e) => setForm((prev) => ({ ...prev, stockCount: e.target.value }))}
                          className="w-full min-h-[44px] bg-black/40 border border-white/15 rounded-xl px-3.5 text-sm text-white font-mono tabular-nums outline-none focus:border-amber-400"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-300">Pack / unit label</label>
                        <input
                          type="text"
                          value={form.unitLabel}
                          onChange={(e) => setForm((prev) => ({ ...prev, unitLabel: e.target.value }))}
                          placeholder="e.g. 1 kg box, 500 ml bottle, 1 piece"
                          className="w-full min-h-[44px] bg-black/40 border border-white/15 rounded-xl px-3.5 text-sm text-white outline-none focus:border-amber-400"
                        />
                      </div>
                    </>
                  )}
                </div>

                <label className="inline-flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={form.isNegotiable}
                    onChange={(e) => setForm((prev) => ({ ...prev, isNegotiable: e.target.checked }))}
                    className="rounded accent-amber-400 w-4 h-4"
                  />
                  <span>Price is negotiable</span>
                </label>

                <div className="pt-2 space-y-1.5">
                  <label className="block text-xs font-semibold text-emerald-300">
                    Barakah Charity Pledge to Firdaus (optional)
                  </label>
                  <select
                    value={form.charityPledgePct}
                    onChange={(e) => setForm((prev) => ({ ...prev, charityPledgePct: e.target.value }))}
                    className="w-full sm:w-64 min-h-[42px] bg-black/40 border border-emerald-500/30 rounded-xl px-3.5 text-sm text-white outline-none focus:border-emerald-400"
                  >
                    <option value="0">None (0%)</option>
                    <option value="5">5% of each sale to Firdaus Charity</option>
                    <option value="10">10% of each sale to Firdaus Charity</option>
                    <option value="15">15% of each sale to Firdaus Charity</option>
                    <option value="20">20% of each sale to Firdaus Charity</option>
                    <option value="25">25% of each sale to Firdaus Charity</option>
                  </select>
                </div>
              </section>

              {/* Section 4: Photos & Video */}
              <section className="space-y-4 pt-6 border-t border-white/10">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      4. Photos (1 required, up to 4)
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Supports JPG, PNG, WebP, GIF, SVG, AVIF, BMP, HEIC &amp; URLs. Any shape fits cleanly with auto-compression.
                    </p>
                  </div>
                  <span className="text-xs text-slate-400 tabular-nums">{photosAdded} of 4 added</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  {[0, 1, 2, 3].map((idx) => {
                    const isMain = idx === 0;
                    const val = isMain ? form.imageUrl : form.images[idx - 1];
                    const isBusy = processingSlot === idx;
                    const isDragging = dragSlot === idx;
                    return (
                      <div key={idx} className="space-y-2">
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            setDragSlot(idx);
                          }}
                          onDragLeave={() => setDragSlot((prev) => (prev === idx ? null : prev))}
                          onDrop={(e) => handleSlotDrop(e, idx)}
                          className={`relative aspect-[4/3] w-full rounded-xl overflow-hidden border border-dashed bg-black/40 flex flex-col items-center justify-center group transition-colors ${
                            isDragging
                              ? 'border-amber-400 bg-amber-400/10'
                              : 'border-white/20 hover:border-amber-400/60'
                          }`}
                        >
                          {isBusy ? (
                            <div className="text-center px-2 flex flex-col items-center gap-1.5">
                              <div className="w-5 h-5 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
                              <span className="text-[10px] font-medium text-amber-300">Optimizing...</span>
                            </div>
                          ) : val ? (
                            <>
                              <MarketImageFrame
                                src={val}
                                alt={`Listing photo ${idx + 1}`}
                                iconSize={20}
                                ambient
                              />
                              <button
                                type="button"
                                onClick={() => setSlotImageValue(idx, '')}
                                aria-label="Remove photo"
                                className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-black/75 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer z-20"
                              >
                                <Trash2 size={13} />
                              </button>
                            </>
                          ) : (
                            <div className="text-center px-2 pointer-events-none">
                              <ImageIcon size={18} className="text-slate-500 mx-auto mb-1" />
                              <span className="text-[11px] font-medium text-slate-400 block">
                                {isMain ? 'Cover photo' : `Photo ${idx + 1}`}
                              </span>
                              <span className="text-[10px] text-slate-500">Tap or drop</span>
                            </div>
                          )}
                          <input
                            type="file"
                            accept={MARKET_IMAGE_ACCEPT}
                            onChange={(e) => handleImageUploadForSlot(e, idx)}
                            className="absolute inset-0 opacity-0 cursor-pointer z-10"
                            title={val ? 'Replace photo' : 'Upload photo'}
                          />
                        </div>
                        <input
                          type="text"
                          inputMode="url"
                          value={val.startsWith('data:') ? '' : val}
                          onChange={(e) => {
                            setFormError(null);
                            setSlotImageValue(idx, e.target.value);
                          }}
                          placeholder={val.startsWith('data:') ? 'Uploaded image ready' : 'Or paste image URL'}
                          className="w-full min-h-[34px] bg-black/40 border border-white/10 rounded-lg px-2.5 text-[11px] text-white outline-none focus:border-amber-400"
                        />
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Section 5: Delivery & Contact */}
              <section className="space-y-4 pt-6 border-t border-white/10">
                <h3 className="text-sm font-semibold text-white">5. Delivery &amp; buyer contact</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                      <Phone size={12} className="text-emerald-400" />
                      <span>WhatsApp / contact number</span>
                    </label>
                    <input
                      type="tel"
                      value={form.whatsappNumber}
                      onChange={(e) => setForm((prev) => ({ ...prev, whatsappNumber: e.target.value }))}
                      placeholder="+256 770 123 456"
                      className="w-full min-h-[44px] bg-black/40 border border-white/15 rounded-xl px-3.5 text-sm text-white font-mono outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-300">Dispatch city / region</label>
                    <input
                      type="text"
                      value={form.cityLocation}
                      onChange={(e) => setForm((prev) => ({ ...prev, cityLocation: e.target.value }))}
                      placeholder="e.g. Kampala, Uganda"
                      className="w-full min-h-[44px] bg-black/40 border border-white/15 rounded-xl px-3.5 text-sm text-white outline-none focus:border-amber-400"
                    />
                  </div>

                  {!form.isDigital && (
                    <div className="sm:col-span-2 space-y-1.5">
                      <label className="text-xs font-medium text-slate-300">Delivery estimate</label>
                      <input
                        type="text"
                        value={form.shippingEstimate}
                        onChange={(e) => setForm((prev) => ({ ...prev, shippingEstimate: e.target.value }))}
                        placeholder="e.g. Same-day local rider · 3–5 business days international"
                        className="w-full min-h-[44px] bg-black/40 border border-white/15 rounded-xl px-3.5 text-sm text-white outline-none focus:border-amber-400"
                      />
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* RIGHT: Sticky Live Preview & Publish Bar (4 columns) */}
            <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5">
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-slate-400">Live card preview</p>
                <div className="rounded-2xl border border-white/10 bg-slate-900/70 overflow-hidden">
                  <div className="aspect-[4/3] bg-slate-950 relative overflow-hidden">
                    {form.imageUrl || form.images.find((u) => u.trim()) ? (
                      <MarketImageFrame
                        src={form.imageUrl || form.images.find((u) => u.trim()) || ''}
                        alt="Preview cover"
                        ambient
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-600 gap-1.5">
                        <ImageIcon size={28} className="opacity-40" />
                        <span className="text-xs">Cover photo preview</span>
                      </div>
                    )}
                  </div>
                  <div className="p-4 space-y-1.5">
                    <p className="text-[11px] text-slate-400">
                      {form.category} · {form.isDigital ? form.downloadFormat : form.condition || 'New'}
                    </p>
                    <h4 className="text-base font-semibold text-white line-clamp-2 leading-snug">
                      {form.title.trim() || 'Your product title'}
                    </h4>
                    <div className="flex items-baseline justify-between pt-1 font-mono tabular-nums">
                      <span className="text-base font-semibold text-emerald-400">
                        {form.pricingMode === 'coins'
                          ? `${previewCoins.toLocaleString()} Coins`
                          : previewPrice > 0
                            ? `$${previewPrice.toFixed(2)}`
                            : 'Free'}
                      </span>
                      <span className="text-xs text-slate-400 font-sans">
                        {form.isDigital ? 'Instant download' : `${form.stockCount || 25} in stock`}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 pt-1">
                      {sellerProfile.storeName}
                    </p>
                  </div>
                </div>
              </div>

              {!form.isDigital && (
                <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-1.5 text-xs text-slate-300">
                  <div className="flex items-center gap-2 font-semibold text-white">
                    <ShieldCheck size={15} className="text-emerald-400 shrink-0" />
                    <span>Protected 2-way checkout</span>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    Every physical order tracks shipment milestones. Your payment link and mobile money details stay locked until both you confirm delivery and the buyer confirms receipt.
                  </p>
                </div>
              )}

              <div className="p-4 rounded-xl border border-brand-border bg-brand-depth/70 space-y-2.5 text-xs">
                <label className="flex items-start gap-2.5 text-app-text cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={termsConfirmed || hasAcceptedLatestTerms}
                    disabled={hasAcceptedLatestTerms}
                    onChange={(e) => setTermsConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-[var(--color-brand-primary)] shrink-0 cursor-pointer disabled:cursor-default"
                  />
                  <span className="leading-relaxed text-app-text-muted">
                    {hasAcceptedLatestTerms ? (
                      <>
                        Agreed to Terms &amp; Conditions of Sale (
                        <span className="font-mono text-app-text">{TERMS_OF_SALE_VERSION}</span>).
                      </>
                    ) : (
                      <>
                        I confirm this listing is authentic, Halal-compliant, and meets the{' '}
                        <span className="text-app-text font-medium">
                          Terms &amp; Conditions of Sale ({TERMS_OF_SALE_VERSION})
                        </span>
                        .
                      </>
                    )}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={openTermsModal}
                  className="text-[11px] font-semibold text-brand-accent hover:underline cursor-pointer"
                >
                  Read Terms &amp; Conditions of Sale
                </button>
              </div>

              <div className="space-y-2.5">
                <button
                  type="submit"
                  disabled={isSubmitting || processingSlot !== null}
                  className="w-full min-h-[48px] px-5 rounded-xl bg-brand-primary text-on-primary font-semibold text-sm flex items-center justify-center gap-2 transition-all hover:brightness-105 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <span>
                    {isSubmitting
                      ? 'Publishing listing...'
                      : processingSlot !== null
                        ? 'Optimizing image...'
                        : form.isDigital
                          ? 'Publish digital download'
                          : 'Publish listing'}
                  </span>
                  <ArrowRight size={16} />
                </button>
                {!termsConfirmed && !hasAcceptedLatestTerms && (
                  <p className="text-[11px] text-amber-300/90 text-center">
                    Tick the Terms &amp; Conditions checkbox above before publishing.
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => (onCancel ? onCancel() : navigate('/seller-hub?section=products'))}
                  className="w-full min-h-[44px] px-5 rounded-xl border border-brand-border bg-brand-depth/60 hover:bg-brand-depth text-app-text-muted hover:text-app-text font-medium text-sm transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </aside>
          </form>
        )}
      </main>

      {!onOpenTerms && (
        <SellerTermsOfSaleModal
          isOpen={showInlineTermsModal}
          onClose={() => setShowInlineTermsModal(false)}
          alreadyAccepted={hasAcceptedLatestTerms}
          acceptedAt={sellerProfile?.termsOfSaleAcceptedAt}
          acceptedVersion={sellerProfile?.termsOfSaleVersion}
          isSaving={savingTerms}
          onAccept={async () => {
            if (!uid) return;
            setSavingTerms(true);
            try {
              const accepted = await acceptSellerTermsOfSale(uid);
              setSellerProfile((prev) => (prev ? { ...prev, ...accepted } : prev));
              setTermsConfirmed(true);
              setShowInlineTermsModal(false);
            } finally {
              setSavingTerms(false);
            }
          }}
        />
      )}
    </div>
  );
}
