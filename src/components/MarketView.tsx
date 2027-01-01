import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingBag, 
  Search, 
  Star, 
  ArrowRight, 
  Tag, 
  Filter,
  ShoppingCart,
  Heart,
  X,
  Plus,
  MessageCircle,
  Package,
  Image as ImageIcon,
  DollarSign,
  User as UserIcon,
  Trash2,
  Edit3,
  Video,
  Phone,
  LayoutGrid,
  ChevronLeft,
  Mic,
  Truck,
  Shield,
  ShieldCheck,
  Check,
  CheckCircle2,
  Info,
  Sparkles,
  Coins,
  CreditCard,
  MessageSquare,
  MapPin,
  HelpCircle,
  ExternalLink,
  Flame,
  ArrowLeft,
  Download,
  FileText,
  FileCheck,
  FolderArchive,
  Music,
  Share2,
  Flag,
  AlertTriangle,
  AlertCircle,
  Eye,
  ZoomIn,
  Store,
  Crown,
  Globe,
  Clock,
  Lock,
  ClipboardCheck,
  ArrowUpDown,
  HeartHandshake
} from 'lucide-react';
import { ReportService } from '../services/reportService.ts';
import {
  SELLER_TRIAL_DAYS,
  getSellerTrialState,
  startSellerTrial,
} from '../services/sellerTrialService.ts';
import { auth, onAuthStateChanged } from '../lib/sanctuaryAuth.ts';
import {
  db,
  collection, 
  addDoc, 
  query, 
  orderBy, 
  serverTimestamp,
  where,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getCountFromServer,
  startAfter,
  Timestamp,
  updateDoc,
  increment,
  limit
} from '../lib/sanctuaryStore.ts';
import CoinShopModal, { getStoredCoins, deductStoredCoins } from './CoinShopModal';
import { STARTER_MARKET_LISTINGS } from '../data/marketData';
import { shareService, copyTextWithDownloadLink } from '../services/shareService';
import { ActivityLoggerService } from '../services/activityLoggerService';
import { MediaLightboxModal, LightboxMediaItem } from './MediaLightboxModal';
import { notificationService } from '../services/notificationService';
import { AdminConfigService } from '../services/adminConfigService';
import {
  SellerQuestionnaireModal,
  SellerProfile,
  SUPERMARKET_AISLES,
  getLocalSellerProfile
} from './SellerQuestionnaireModal';
import { WORLD_COUNTRY_NAMES } from '../data/worldCountries.ts';
import { trialService } from '../services/trialService.ts';
import { MarketCartDrawer, CartItem } from './MarketCartDrawer';
import { MarketOrdersPanel } from './MarketOrdersPanel';
import MarketImageFrame from './MarketImageFrame';
import {
  MARKET_IMAGE_ACCEPT,
  compressMarketImage,
  estimateJsonByteSize,
  isValidMarketImageSrc,
  mergeListingsById,
  saveCompactMarketCache,
} from '../lib/marketImageUtils';
import {
  MarketplaceOrderRecord,
  subscribeMarketplaceOrders
} from '../services/marketOrdersService.ts';
import { getUserScopedItem, setUserScopedItem } from '../lib/userStorage.ts';


import { handleFirestoreError, OperationType } from '../lib/utils';
import suqHeroShowcase from '../assets/images/suq_hero_showcase_1798534630279.jpg';
import suqSellerStudio from '../assets/images/suq_seller_studio_1798534631679.jpg';
import suqFragranceCollection from '../assets/images/suq_fragrance_collection_1798534630883.jpg';
import { MarketPlacementModal } from './MarketPlacementModal.tsx';
import { useMarketCurrency } from '../services/currencyService.ts';
import {
  DEFAULT_PLACEMENT_PRICING,
  MarketPlacement,
  MarketPlacementPricing,
  MarketPlacementSlotId,
  getDiscountedPriceUsd,
  getLowestTierPrice,
  getPlacementCountdown,
  incrementMarketPlacementClick,
  pickActivePlacementForSlot,
  subscribeActivePlacements,
  subscribePlacementPricing,
} from '../services/marketPlacementsService.ts';

export interface Listing {
  id: string;
  title: string;
  description: string;
  price: number;
  coinPrice?: number;
  pricingMode?: 'both' | 'coins' | 'cash';
  category: string;
  imageUrl: string;
  images?: string[];
  videoUrl?: string;
  contactInfo?: string;
  whatsappNumber?: string;
  cityLocation?: string;
  isNegotiable?: boolean;
  halalCertified?: boolean;
  charityPledgePct?: number;
  sellerId: string;
  sellerName: string;
  sellerPhoto?: string;
  status: 'active' | 'sold' | 'deleted' | 'hidden';
  isVisible?: boolean;
  createdAt: Timestamp | any;
  rating?: number;
  condition?: 'New' | 'Like New' | 'Good' | 'Fair';
  brand?: string;
  specifications?: string;
  shippingEstimate?: string;
  features?: string[];
  isDigital?: boolean;
  downloadUrl?: string;
  downloadFormat?: string; // 'PDF' | 'MP3' | 'ZIP' | 'EPUB' | 'XLSX' | 'IMAGE'
  downloadFileName?: string;
  downloadSize?: string;
  downloadCount?: number;
  views?: number;
  aisle?: string;
  stockCount?: number;
  unitLabel?: string;
  sellerStoreName?: string;
  fulfillmentLeadTime?: string;
  shippingCountries?: string[];
  deliveryMethods?: string[];
  reviewsCount?: number;
  isFlagged?: boolean;
  flagReason?: string;
  flaggedBy?: string;
  flaggedAt?: string;
  reviews?: {
    id: string;
    reviewerName: string;
    reviewerPhoto?: string;
    rating: number;
    comment: string;
    createdAt: string;
  }[];
}

interface MarketViewProps {
  detailMode?: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  currentUser?: any;
  currentHasanat?: number;
  onHasanatDeducted?: (amount: number) => void;
  isPremium?: boolean;
  onShowPremium?: () => void;
}

const StarRating = ({ rating }: { rating: number }) => {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          size={12}
          className={`${
            s <= Math.floor(rating)
              ? 'text-amber-400 fill-amber-400'
              : 'text-slate-700'
          }`}
        />
      ))}
      <span className="text-[10px] font-black text-slate-500 ml-1.5">{rating.toFixed(1)}</span>
    </div>
  );
};

export default function MarketView({ 
  detailMode, 
  searchQuery, 
  setSearchQuery,
  currentUser,
  currentHasanat = 0,
  onHasanatDeducted,
  isPremium = false,
  onShowPremium
}: MarketViewProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { productId } = useParams<{ productId: string }>();
  const [activeTab, setActiveTab] = useState<'all' | 'digital' | 'my' | 'orders'>(() => {
    const params = new URLSearchParams(location.search);
    return params.get('tab') === 'orders' ? 'orders' : 'all';
  });
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedCountryFilter, setSelectedCountryFilter] = useState('All Countries');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'rating' | 'popular'>('newest');
  const [activeProduct, setActiveProduct] = useState<Listing | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [hasMoreListings, setHasMoreListings] = useState(false);
  const [loadingMoreListings, setLoadingMoreListings] = useState(false);
  const [totalListingsCount, setTotalListingsCount] = useState<number | null>(null);
  const livePageRef = useRef<Listing[]>([]);
  const extraPagesRef = useRef<Listing[]>([]);
  const lastCursorRef = useRef<any | null>(null);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  const fetchedSellerIdsRef = useRef<Set<string>>(new Set());
  const usingUnorderedFallbackRef = useRef(false);
  const [buyerOrders, setBuyerOrders] = useState<MarketplaceOrderRecord[]>([]);
  const [sellerOrders, setSellerOrders] = useState<MarketplaceOrderRecord[]>([]);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const MARKET_INITIAL_PAGE_SIZE = 24;
  const MARKET_LOAD_MORE_SIZE = 24;

  // 🖼️ Universal Media Lightbox Expansion State
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [lightboxMediaItems, setLightboxMediaItems] = useState<LightboxMediaItem[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const openProductGalleryLightbox = (product: Listing, startIdx: number = 0) => {
    const allPhotos = [product.imageUrl, ...(product.images || [])].filter(u => u && u.trim() !== '');
    const items: LightboxMediaItem[] = allPhotos.map((url, idx) => ({
      url,
      title: `${product.title} (Photo ${idx + 1}/${allPhotos.length})`,
      caption: `${product.description} • Price: ${product.price || (product.coinPrice ? product.coinPrice + ' Coins' : 'Free')}`,
      author: `${product.sellerName || 'Verified Suq Merchant'} • ${product.cityLocation || 'Sanctuary Marketplace'}`
    }));
    setLightboxMediaItems(items.length > 0 ? items : [{ url: product.imageUrl, title: product.title, caption: product.description }]);
    setLightboxIndex(Math.min(startIdx, Math.max(0, items.length - 1)));
    setIsLightboxOpen(true);
  };

  // State for interactive gallery, product detail tabs, and review form
  const [actionImageIndex, setActionImageIndex] = useState(0);
  const [activeDetailTab, setActiveDetailTab] = useState<'details' | 'specs' | 'reviews'>('details');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const activeUser = currentUser || auth.currentUser;
  const isAdmin = AdminConfigService.isAdminUser(activeUser);

  const [isCoinShopOpen, setIsCoinShopOpen] = useState(false);
  const [userCoins, setUserCoins] = useState<number>(() => getStoredCoins(activeUser));
  const [purchaseSuccessToast, setPurchaseSuccessToast] = useState<string | null>(null);
  const [unlockedDownloads, setUnlockedDownloads] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(getUserScopedItem('sanctuary_unlocked_downloads', activeUser) || '{}');
    } catch {
      return {};
    }
  });

  const [sellerProfilesMap, setSellerProfilesMap] = useState<Record<string, SellerProfile>>({});
  const [mySellerProfile, setMySellerProfile] = useState<SellerProfile | null>(() =>
    getLocalSellerProfile(activeUser?.uid)
  );
  const [sellerTrialTick, setSellerTrialTick] = useState(0);
  const sellerTrial = getSellerTrialState({
    uid: activeUser?.uid,
    isPremium: Boolean(isPremium || currentUser?.isPremium),
    isAdmin,
    sellerCompletedAt: mySellerProfile?.completedAt,
  });
  // Re-evaluate trial status cleanly when tick changes
  void sellerTrialTick;
  const isEligibleSeller = sellerTrial.isEligibleSeller;
  const isPaidPremiumSeller = Boolean(isAdmin || trialService.isPaidPremiumPlan(activeUser));
  const [showPremiumSellerGate, setShowPremiumSellerGate] = useState(false);
  const [showSellerQuestionnaire, setShowSellerQuestionnaire] = useState(false);
  const [pendingCreateAfterOnboarding, setPendingCreateAfterOnboarding] = useState(false);
  const [pendingDeleteListing, setPendingDeleteListing] = useState<{ id: string; title: string } | null>(null);
  const { format: formatMoney } = useMarketCurrency();

  // Featured Storefront Campaign Banner Slots (Hero + Seller Spotlight)
  const [placementPricing, setPlacementPricing] = useState<Record<MarketPlacementSlotId, MarketPlacementPricing>>(DEFAULT_PLACEMENT_PRICING);
  const [activePlacements, setActivePlacements] = useState<MarketPlacement[]>([]);
  const [placementModalOpen, setPlacementModalOpen] = useState(false);
  const [placementModalSlot, setPlacementModalSlot] = useState<MarketPlacementSlotId>('hero_featured');
  const [placementModalTab, setPlacementModalTab] = useState<'rates' | 'book' | 'manage'>('rates');

  useEffect(() => {
    const unsubPricing = subscribePlacementPricing(setPlacementPricing);
    const unsubActive = subscribeActivePlacements(setActivePlacements);
    return () => {
      unsubPricing();
      unsubActive();
    };
  }, [activeUser?.uid]);

  const heroPlacement = useMemo(
    () => pickActivePlacementForSlot(activePlacements, 'hero_featured'),
    [activePlacements]
  );
  const spotlightPlacement = useMemo(
    () => pickActivePlacementForSlot(activePlacements, 'seller_spotlight'),
    [activePlacements]
  );
  const heroLowestTier = getLowestTierPrice(placementPricing.hero_featured);
  const spotlightLowestTier = getLowestTierPrice(placementPricing.seller_spotlight);

  const openPlacementModal = (
    slot: MarketPlacementSlotId = 'hero_featured',
    nextTab: 'rates' | 'book' | 'manage' = 'rates'
  ) => {
    setPlacementModalSlot(slot);
    setPlacementModalTab(nextTab);
    setPlacementModalOpen(true);
  };

  const handlePlacementCtaClick = (placement: MarketPlacement) => {
    void incrementMarketPlacementClick(placement.id);
    if (placement.listingId) {
      const target = listings.find((l) => l.id === placement.listingId);
      if (target) {
        navigate(`/market/product/${target.id}`);
        return;
      }
      navigate(`/market/product/${placement.listingId}`);
      return;
    }
    setSearchQuery(placement.storeName || placement.title);
    const el = document.getElementById('suq-catalog-start');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const myPlacementListingOptions = useMemo(() => {
    const uid = activeUser?.uid;
    if (!uid) return [];
    return listings
      .filter((item) => item.sellerId === uid || isAdmin)
      .slice(0, 60)
      .map((item) => ({
        id: item.id,
        title: item.title,
        description: item.description,
        price: Number(item.price || 0),
        coinPrice: item.coinPrice,
        imageUrl: item.imageUrl,
        charityPledgePct: item.charityPledgePct,
        sellerStoreName: item.sellerStoreName || mySellerProfile?.storeName,
      }));
  }, [listings, activeUser?.uid, isAdmin, mySellerProfile?.storeName]);

  // Supermarket Cart State
  const cartStorageKey = `sanctuary_market_cart_${activeUser?.uid || 'guest'}`;
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(`sanctuary_market_cart_${(currentUser || auth.currentUser)?.uid || 'guest'}`);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('sanctuary_market_cart_state', { detail: { open: isCartOpen } })
    );
  }, [isCartOpen]);

  useEffect(() => {
    return () => {
      window.dispatchEvent(
        new CustomEvent('sanctuary_market_cart_state', { detail: { open: false } })
      );
    };
  }, []);

  useEffect(() => {
    setUserCoins(getStoredCoins(activeUser));
    try {
      setUnlockedDownloads(JSON.parse(getUserScopedItem('sanctuary_unlocked_downloads', activeUser) || '{}'));
    } catch {
      setUnlockedDownloads({});
    }
    try {
      const rawCart = localStorage.getItem(cartStorageKey);
      setCartItems(rawCart ? (JSON.parse(rawCart) as CartItem[]) : []);
    } catch {
      setCartItems([]);
    }
  }, [activeUser?.uid, cartStorageKey]);

  useEffect(() => {
    const onCoins = (e: any) => {
      if (e.detail?.uid && activeUser?.uid && e.detail.uid !== activeUser.uid) return;
      if (e.detail?.coins !== undefined) setUserCoins(e.detail.coins);
      else setUserCoins(getStoredCoins(activeUser));
    };
    window.addEventListener('sanctuary_coins_updated', onCoins);
    return () => window.removeEventListener('sanctuary_coins_updated', onCoins);
  }, [activeUser?.uid]);

  const canModifyListing = (item?: Listing | null) => {
    if (!item) return false;
    if (isAdmin) return true;
    const isStarter = item.id.startsWith('mock_') || item.id.startsWith('starter_');
    return !isStarter && !!activeUser?.uid && item.sellerId === activeUser.uid;
  };

  const [flaggingListing, setFlaggingListing] = useState<Listing | null>(null);
  const [flagReasonText, setFlagReasonText] = useState<string>('Inappropriate content or non-halal item');
  const [isFlagSubmitting, setIsFlagSubmitting] = useState<boolean>(false);

  // Edit Product State
  const [editingListing, setEditingListing] = useState<Listing | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editImageError, setEditImageError] = useState<string | null>(null);
  const [processingEditSlot, setProcessingEditSlot] = useState<number | null>(null);
  const [editProductForm, setEditProductForm] = useState<{
    title: string;
    description: string;
    price: number;
    coinPrice: number;
    category: string;
    brand: string;
    condition: string;
    cityLocation: string;
    stockCount: number;
    unitLabel: string;
    halalCertified: boolean;
    isDigital: boolean;
    downloadUrl: string;
    downloadFormat: string;
    imageUrl: string;
    images: string[];
  }>({
    title: '',
    description: '',
    price: 0,
    coinPrice: 0,
    category: 'Worship & Prayer',
    brand: '',
    condition: 'New',
    cityLocation: '',
    stockCount: 25,
    unitLabel: '1 unit',
    halalCertified: true,
    isDigital: false,
    downloadUrl: '',
    downloadFormat: 'PDF',
    imageUrl: '',
    images: ['', '', '']
  });

  const handleOpenEditListing = (product: Listing, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!canModifyListing(product)) {
      setPurchaseSuccessToast('Only administrators or the listing creator can edit this item.');
      setTimeout(() => setPurchaseSuccessToast(null), 3500);
      return;
    }
    const existingExtras = Array.isArray(product.images)
      ? product.images.filter((u) => u && u !== product.imageUrl)
      : [];
    setEditingListing(product);
    setEditImageError(null);
    setEditProductForm({
      title: product.title || '',
      description: product.description || '',
      price: product.price || 0,
      coinPrice: product.coinPrice || Math.round((product.price || 0) * 100),
      category: resolveListingAisle(product),
      brand: product.brand || '',
      condition: product.condition || 'New',
      cityLocation: product.cityLocation || '',
      stockCount: product.stockCount ?? (product.isDigital ? 999 : 25),
      unitLabel: product.unitLabel || (product.isDigital ? 'Digital Pack' : '1 unit'),
      halalCertified: product.halalCertified !== false,
      isDigital: !!product.isDigital,
      downloadUrl: product.downloadUrl || '',
      downloadFormat: product.downloadFormat || 'PDF',
      imageUrl: product.imageUrl || (product.images?.[0] || ''),
      images: [existingExtras[0] || '', existingExtras[1] || '', existingExtras[2] || '']
    });
    setIsEditModalOpen(true);
  };

  const setEditSlotImage = (slotIdx: number, value: string) => {
    setEditImageError(null);
    if (slotIdx === 0) {
      setEditProductForm((prev) => ({ ...prev, imageUrl: value }));
    } else {
      setEditProductForm((prev) => {
        const next = [...prev.images];
        next[slotIdx - 1] = value;
        return { ...prev, images: next };
      });
    }
  };

  const handleEditImageFile = async (file: File, slotIdx: number) => {
    setEditImageError(null);
    setProcessingEditSlot(slotIdx);
    try {
      const dataUrl = await compressMarketImage(file, {
        maxDimension: 960,
        maxDataUrlBytes: 155_000,
      });
      setEditSlotImage(slotIdx, dataUrl);
    } catch (err) {
      setEditImageError(
        err instanceof Error ? err.message : 'Could not load this image file.'
      );
    } finally {
      setProcessingEditSlot(null);
    }
  };

  const handleSaveListingEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingListing || !canModifyListing(editingListing)) {
      setIsEditModalOpen(false);
      return;
    }

    const numPrice = Number(editProductForm.price) || 0;
    const numCoins = Number(editProductForm.coinPrice) || Math.round(numPrice * 100);
    const cleanedImages = [editProductForm.imageUrl, ...editProductForm.images]
      .map((u) => (u || '').trim())
      .filter((u) => u !== '');

    if (cleanedImages.some((u) => !isValidMarketImageSrc(u))) {
      setEditImageError('One of the image links is invalid. Upload a file or paste a valid https:// URL.');
      return;
    }

    const updatedData: Partial<Listing> = {
      title: editProductForm.title.trim().slice(0, 200),
      description: editProductForm.description.trim().slice(0, 4000),
      price: numPrice,
      coinPrice: numCoins,
      category: editProductForm.category,
      aisle: editProductForm.category,
      brand: editProductForm.brand.trim().slice(0, 160),
      condition: editProductForm.condition as any,
      cityLocation: editProductForm.cityLocation.trim().slice(0, 160),
      stockCount: editProductForm.isDigital ? 999 : Math.max(0, Number(editProductForm.stockCount) || 0),
      unitLabel: (editProductForm.unitLabel.trim() || (editProductForm.isDigital ? 'Digital Pack' : '1 unit')).slice(0, 120),
      halalCertified: editProductForm.halalCertified,
      isDigital: editProductForm.isDigital,
      downloadUrl: editProductForm.downloadUrl.trim().slice(0, 1000),
      downloadFormat: editProductForm.downloadFormat,
      imageUrl: cleanedImages[0] || '',
      images: cleanedImages
    };

    if (estimateJsonByteSize(updatedData) > 900_000) {
      setEditImageError('Combined photos are too large. Remove one photo or use smaller image files.');
      return;
    }

    try {
      // 1. Update local state
      setListings(prev => prev.map(p => p.id === editingListing.id ? { ...p, ...updatedData } : p));
      if (activeProduct?.id === editingListing.id) {
        setActiveProduct(prev => prev ? { ...prev, ...updatedData } : null);
      }

      const updatedLocalList = listings.map(p => p.id === editingListing.id ? { ...p, ...updatedData } : p);
      saveCompactMarketCache(updatedLocalList);

      // 2. Update Firestore
      if (activeUser && !activeUser.uid?.startsWith('local_') && !activeUser.uid?.startsWith('rest_')) {
        try {
          await updateDoc(doc(db, 'listings', editingListing.id), {
            ...updatedData,
            updatedAt: serverTimestamp(),
            lastEditedBy: activeUser?.displayName || activeUser?.email || 'Admin/Seller'
          });
        } catch (e) {
          console.warn("Firestore updateDoc fallback:", e);
        }
      }

      // 3. Log to Firestore /activity_logs
      await ActivityLoggerService.logProductEdit({
        id: editingListing.id,
        title: editProductForm.title,
        price: numPrice,
        coinPrice: numCoins,
        category: editProductForm.category
      }, isAdmin ? (currentUser?.displayName || 'Admin') : (currentUser?.displayName || 'Seller'));

      setPurchaseSuccessToast(`✓ Updated listing "${editProductForm.title}"`);
      setTimeout(() => setPurchaseSuccessToast(null), 3500);
      setIsEditModalOpen(false);
      setEditingListing(null);
    } catch (err) {
      console.warn("Error editing listing:", err);
      setIsEditModalOpen(false);
      setEditingListing(null);
    }
  };

  const handleShareListing = (product: Listing, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const charityLine =
      product.charityPledgePct && product.charityPledgePct > 0
        ? `\nBarakah Pledge: ${product.charityPledgePct}% to Firdaus Charity Organisation`
        : '';
    shareService.open({
      title: `${product.title} • Suq Al-Mubaraki`,
      badge: product.category,
      text: `${product.title} - ${product.pricingMode === 'coins' ? `${(product.coinPrice || 100).toLocaleString()} Noor Coins` : `$${product.price}`}\n${product.description}${charityLine}`,
      source: `Listed by ${product.sellerName}`,
      author: 'Suq Al-Mubaraki',
      category: product.category,
      imageUrl: product.imageUrl,
    });
  };

  const handleSharePlacement = async (placement: MarketPlacement, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const priceSnippet =
      placement.productPriceUsd > 0
        ? ` — ${formatMoney(getDiscountedPriceUsd(placement.productPriceUsd, placement.discountPercent))}${placement.discountPercent > 0 ? ` (${placement.discountPercent}% off)` : ''}`
        : '';
    const charitySnippet =
      placement.charityPledgePct > 0
        ? `\nBarakah Pledge: ${placement.charityPledgePct}% to Firdaus Charity`
        : '';
    const text = `${placement.title} by ${placement.storeName}${priceSnippet}${placement.message ? `\n${placement.message}` : ''}${charitySnippet}\n\nShop live on Suq Al-Mubaraki inside Habibi Sanctuary.`;
    const ok = await copyTextWithDownloadLink(text, true);
    if (ok) {
      setPurchaseSuccessToast('Campaign link copied with Play Store download link!');
      setTimeout(() => setPurchaseSuccessToast(null), 3200);
    }
  };

  const handleOpenFlagModal = (product: Listing, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setFlaggingListing(product);
    setFlagReasonText('Inappropriate content or non-halal item');
  };

  const handleSubmitFlag = async () => {
    if (!flaggingListing) return;
    setIsFlagSubmitting(true);
    try {
      const updatedListings = listings.map(p => {
        if (p.id === flaggingListing.id) {
          return {
            ...p,
            isFlagged: true,
            flagReason: flagReasonText,
            flaggedBy: activeUser?.displayName || activeUser?.email || 'Community Member',
            flaggedAt: new Date().toISOString()
          };
        }
        return p;
      });
      setListings(updatedListings);
      saveCompactMarketCache(updatedListings);

      if (activeUser && !activeUser.uid?.startsWith('local_') && !activeUser.uid?.startsWith('rest_')) {
        await updateDoc(doc(db, 'listings', flaggingListing.id), {
          isFlagged: true,
          flagReason: flagReasonText,
          flaggedBy: activeUser?.displayName || activeUser?.email || 'Community Member',
          flaggedAt: serverTimestamp()
        });
      }

      await ReportService.submitReport({
        postId: flaggingListing.id,
        targetType: 'listing',
        postAuthor: flaggingListing.sellerName || 'Marketplace Seller',
        postAuthorId: flaggingListing.sellerId || '',
        postContent: `${flaggingListing.title} — ${flaggingListing.description || ''}`,
        postImage: flaggingListing.imageUrl || '',
        postCategory: `Marketplace · ${flaggingListing.category || 'Item'}`,
        reportedByUid: activeUser?.uid || 'anonymous_user',
        reportedByName: activeUser?.displayName || activeUser?.email?.split('@')[0] || 'Community Member',
        reportedByEmail: activeUser?.email || '',
        reason: flagReasonText || 'Marketplace Listing Flag',
        severity: 'high',
      });

      setPurchaseSuccessToast('Listing flagged and reported for admin review.');
      setTimeout(() => setPurchaseSuccessToast(null), 4000);
      setFlaggingListing(null);
    } catch (err) {
      console.warn('Flagging error:', err);
      setFlaggingListing(null);
    } finally {
      setIsFlagSubmitting(false);
    }
  };

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setSearchQuery(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = () => setIsListening(false);
      recognitionRef.current.onend = () => setIsListening(false);
    }
  }, [setSearchQuery]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  useEffect(() => {
    const handleSync = (e: any) => {
      if (e.detail?.coins !== undefined) {
        setUserCoins(e.detail.coins);
      }
    };
    const handleMarketSync = () => {
      const localKey = 'sanctuary_local_market_listings';
      const deletedKey = 'sanctuary_deleted_market_ids';
      let deletedIds = new Set<string>();
      try {
        const storedDeleted = localStorage.getItem(deletedKey);
        if (storedDeleted) deletedIds = new Set(JSON.parse(storedDeleted));
      } catch (e) {}

      const stored = localStorage.getItem(localKey);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            const incomingLocal = parsed.filter((p: Listing) => !deletedIds.has(p.id));
            setListings((prev) => mergeListingsById(incomingLocal, prev.filter((p) => !deletedIds.has(p.id))));
          }
        } catch (e) {}
      }
    };

    window.addEventListener('sanctuary_coins_updated', handleSync);
    window.addEventListener('sanctuary_market_updated', handleMarketSync);
    window.addEventListener('sanctuary_listing_deleted', handleMarketSync);
    window.addEventListener('storage', handleMarketSync);

    return () => {
      window.removeEventListener('sanctuary_coins_updated', handleSync);
      window.removeEventListener('sanctuary_market_updated', handleMarketSync);
      window.removeEventListener('sanctuary_listing_deleted', handleMarketSync);
      window.removeEventListener('storage', handleMarketSync);
    };
  }, []);

  // Helper for generating WhatsApp Direct Chat link
  const getWhatsAppUrl = (phone?: string, title?: string, price?: number, coinPrice?: number, pricingMode?: string) => {
    if (!phone || !phone.trim()) return null;
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    if (!cleanPhone) return null;
    
    let priceSnippet = '';
    if (pricingMode === 'coins') {
      priceSnippet = `${(coinPrice || 100).toLocaleString()} Noor Coins`;
    } else if (pricingMode === 'cash') {
      priceSnippet = `$${price || 0} USD`;
    } else {
      priceSnippet = `$${price || 0} USD / ${(coinPrice || Math.round((price || 0) * 100)).toLocaleString()} Noor Coins`;
    }

    const message = `As-salamu alaykum! I saw your listing "${title || 'item'}" on Habibi Sanctuary Suq (${priceSnippet}) and would like to purchase/ask questions. Is it currently available?`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  };

  // Instant purchase / unlock with Noor Coins (Unlocks cards and digital resources immediately without blocking alert/confirm)
  const handleBuyWithCoins = (product: Listing, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const coinCost = product.coinPrice || (product.price > 0 ? Math.round(product.price * 100) : 100);
    const currentBalance = getStoredCoins(activeUser);
    
    if (currentBalance < coinCost && coinCost > 0) {
      setPurchaseSuccessToast(`⚠️ Insufficient Noor Coins: You need ${coinCost.toLocaleString()} Coins (current balance: ${currentBalance.toLocaleString()}). Opening Coin Shop to exchange Hasanat...`);
      setIsCoinShopOpen(true);
      return;
    }

    const ok = coinCost === 0 ? true : deductStoredCoins(coinCost, activeUser);
    if (ok) {
      const updatedBalance = getStoredCoins(activeUser);
      setUserCoins(updatedBalance);
      
      // Credit seller if seller exists and is another user
      if (product.sellerId && product.sellerId !== activeUser?.uid && !product.sellerId.startsWith('mock_')) {
        try {
          const sellerRef = doc(db, 'users', product.sellerId);
          updateDoc(sellerRef, { coins: increment(coinCost) }).catch(err => console.warn("Seller coin credit:", err));
        } catch (err) {
          // ignore
        }
      }

      // Unlock card and download
      const updated = { ...unlockedDownloads, [product.id]: true };
      setUnlockedDownloads(updated);
      setUserScopedItem('sanctuary_unlocked_downloads', JSON.stringify(updated), activeUser);

      if (product.isDigital) {
        setPurchaseSuccessToast(`🎉 Card Unlocked! Deducted ${coinCost.toLocaleString()} Noor Coins (New Balance: ${updatedBalance.toLocaleString()}). "${product.downloadFileName || product.title}" is now unlocked for instant download!`);
      } else {
        setPurchaseSuccessToast(`🎉 Card Unlocked! Deducted ${coinCost.toLocaleString()} Noor Coins (New Balance: ${updatedBalance.toLocaleString()}) for "${product.title}". You now have full access to this card & seller priority!`);
      }

      // Also auto-trigger file download if digital
      if (product.isDigital && product.downloadUrl) {
        setTimeout(() => {
          try {
            const link = document.createElement('a');
            link.href = product.downloadUrl!;
            link.download = product.downloadFileName || `${product.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.${(product.downloadFormat || 'pdf').toLowerCase()}`;
            link.target = '_blank';
            link.rel = 'noreferrer';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
          } catch (e) {
            console.warn("Direct download trigger:", e);
          }
        }, 600);
      }

      setTimeout(() => setPurchaseSuccessToast(null), 6000);
    }
  };

  // Handle direct file download trigger
  const handleTriggerDownload = (product: Listing, e?: React.MouseEvent) => {
    e?.stopPropagation();

    // Check if free or owner or unlocked
    const isOwner = product.sellerId === activeUser?.uid;
    const isFree = (product.price === 0 && (product.coinPrice === 0 || !product.coinPrice));
    const isUnlocked = unlockedDownloads[product.id] || isOwner || isFree;

    if (!isUnlocked) {
      handleBuyWithCoins(product, e);
      return;
    }

    // Trigger file download
    const targetUrl = product.downloadUrl || 'https://archive.org/download/Quran-Tajweed-604-Pages/Tajweed-Quran.pdf';
    const fileName = product.downloadFileName || `${product.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.${(product.downloadFormat || 'pdf').toLowerCase()}`;

    // Create anchor link and trigger download
    const link = document.createElement('a');
    link.href = targetUrl;
    link.download = fileName;
    link.target = '_blank';
    link.rel = 'noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Increase download counter locally
    setPurchaseSuccessToast(`📥 Downloading "${fileName}" (${product.downloadFormat || 'Digital Resource'}). Alhamdulillah!`);
    setTimeout(() => setPurchaseSuccessToast(null), 5000);
  };

  // Reset indices and tabs when product changes
  useEffect(() => {
    setActionImageIndex(0);
    setActiveDetailTab('details');
  }, [activeProduct?.id]);

  // Persist supermarket cart per user
  useEffect(() => {
    try {
      localStorage.setItem(cartStorageKey, JSON.stringify(cartItems));
    } catch {}
  }, [cartItems, cartStorageKey]);

  // Load own seller profile + initial sellers directory; additional sellers load on demand as cards paginate
  useEffect(() => {
    const localProf = getLocalSellerProfile(activeUser?.uid);
    setMySellerProfile(localProf || null);
    if (localProf) {
      setSellerProfilesMap((prev) => ({ ...prev, [localProf.sellerId]: localProf }));
      fetchedSellerIdsRef.current.add(localProf.sellerId);
    }

    if (!activeUser || activeUser.uid?.startsWith('local_') || activeUser.uid?.startsWith('rest_') || !auth.currentUser) {
      return;
    }

    let cancelled = false;
    const ownUid = auth.currentUser.uid;
    getDoc(doc(db, 'seller_profiles', ownUid))
      .then((snap) => {
        if (cancelled || !snap.exists()) return;
        const own = { ...(snap.data() as SellerProfile), sellerId: snap.id };
        fetchedSellerIdsRef.current.add(own.sellerId);
        setMySellerProfile(own);
        setSellerProfilesMap((prev) => ({ ...prev, [own.sellerId]: own }));
        try {
          localStorage.setItem(`sanctuary_seller_profile_${ownUid}`, JSON.stringify(own));
        } catch {}
      })
      .catch(() => {});

    getDocs(query(collection(db, 'seller_profiles'), limit(120)))
      .then((snapshot) => {
        if (cancelled) return;
        const fetched: Record<string, SellerProfile> = {};
        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data() as SellerProfile;
          fetched[docSnap.id] = { ...data, sellerId: docSnap.id };
          fetchedSellerIdsRef.current.add(docSnap.id);
        });
        setSellerProfilesMap((prev) => ({ ...prev, ...fetched }));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [activeUser?.uid]);

  // Lazily fetch seller profiles for any seller whose listing cards just loaded (supports unlimited sellers)
  useEffect(() => {
    if (!auth.currentUser || !listings.length) return;
    const missingIds: string[] = [];
    for (const item of listings) {
      const sid = item.sellerId;
      if (
        !sid ||
        sid.startsWith('mock_') ||
        sid.startsWith('starter_') ||
        sid.startsWith('local_') ||
        sellerProfilesMap[sid] ||
        fetchedSellerIdsRef.current.has(sid)
      ) {
        continue;
      }
      fetchedSellerIdsRef.current.add(sid);
      missingIds.push(sid);
      if (missingIds.length >= 20) break;
    }
    if (missingIds.length === 0) return;

    let cancelled = false;
    Promise.all(
      missingIds.map((sid) =>
        getDoc(doc(db, 'seller_profiles', sid))
          .then((snap) => (snap.exists() ? ({ ...(snap.data() as SellerProfile), sellerId: snap.id } as SellerProfile) : null))
          .catch(() => null)
      )
    ).then((results) => {
      if (cancelled) return;
      const additions: Record<string, SellerProfile> = {};
      for (const prof of results) {
        if (prof && prof.sellerId) {
          additions[prof.sellerId] = prof;
        }
      }
      if (Object.keys(additions).length > 0) {
        setSellerProfilesMap((prev) => ({ ...prev, ...additions }));
      }
    });

    return () => {
      cancelled = true;
    };
  }, [listings, sellerProfilesMap]);

  useEffect(() => {
    if (!activeUser?.uid) {
      setBuyerOrders([]);
      setSellerOrders([]);
      return;
    }
    return subscribeMarketplaceOrders(
      activeUser.uid,
      (orders) => setBuyerOrders(orders),
      (orders) => setSellerOrders(orders)
    );
  }, [activeUser?.uid]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('tab') === 'orders') {
      setActiveTab('orders');
    }
    if (params.get('openCreate') === '1') {
      navigate('/seller-hub?section=products&create=1', { replace: true });
    }
  }, [location.search, navigate]);

  useEffect(() => {
    const state = location.state as { toast?: string } | null;
    if (state?.toast) {
      setPurchaseSuccessToast(state.toast);
      setTimeout(() => setPurchaseSuccessToast(null), 4500);
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
  }, [location.state, location.pathname, location.search, navigate]);

  // Strict Premium + Seller Onboarding Gate when trying to sell/post
  const handleBecomeSellerOrPost = () => {
    if (!isEligibleSeller) {
      setShowPremiumSellerGate(true);
      return;
    }
    if (!mySellerProfile) {
      navigate('/seller-onboarding?next=create');
      return;
    }
    navigate('/seller-hub?section=products&create=1');
  };

  const resolveListingAisle = (p: Listing): string => {
    if (p.aisle) return p.aisle;
    const mapLegacy: Record<string, string> = {
      Worship: 'Worship & Prayer',
      Books: 'Quran & Books',
      Fragrance: 'Attar & Fragrance',
      Clothing: 'Modest Fashion',
      Decor: 'Home & Decor',
      Instruments: 'Gifts & Hampers',
      Other: 'Wellness & Sunnah Care'
    };
    if (p.isDigital && p.category !== 'Books' && p.category !== 'Decor') return 'Digital Resources';
    return mapLegacy[p.category] || p.category || 'Gifts & Hampers';
  };

  const handleAddToCart = (product: Listing, qty: number = 1, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const maxStock = product.stockCount ?? (product.isDigital ? 999 : 25);
    if (maxStock <= 0) {
      setPurchaseSuccessToast(`Sorry, "${product.title}" is currently out of stock.`);
      setTimeout(() => setPurchaseSuccessToast(null), 3500);
      return;
    }

    const sellerProf = sellerProfilesMap[product.sellerId];
    const shippingCountries =
      product.shippingCountries?.length
        ? product.shippingCountries
        : sellerProf?.countriesServed?.length
          ? sellerProf.countriesServed
          : ['Worldwide'];
    const deliveryMethods =
      product.deliveryMethods?.length
        ? product.deliveryMethods
        : sellerProf?.deliveryMethods?.length
          ? sellerProf.deliveryMethods
          : [product.shippingEstimate || 'Standard Shipping'];

    setCartItems((prev) => {
      const existing = prev.find((i) => i.listingId === product.id);
      if (existing) {
        const nextQty = Math.min(maxStock, existing.quantity + qty);
        return prev.map((i) => (i.listingId === product.id ? { ...i, quantity: nextQty } : i));
      }
      return [
        ...prev,
        {
          listingId: product.id,
          title: product.title,
          price: Number(product.price || 0),
          coinPrice: Number(product.coinPrice || Math.round(Number(product.price || 0) * 100)),
          pricingMode: product.pricingMode || 'both',
          quantity: Math.min(maxStock, qty),
          stockCount: maxStock,
          unitLabel: product.unitLabel || (product.isDigital ? 'Digital License' : '1 unit'),
          aisle: resolveListingAisle(product),
          imageUrl: product.imageUrl,
          sellerId: product.sellerId,
          sellerName: product.sellerStoreName || sellerProf?.storeName || product.sellerName,
          whatsappNumber: product.whatsappNumber || product.contactInfo || sellerProf?.whatsappNumber,
          shippingCountries,
          deliveryMethods,
          isDigital: product.isDigital
        }
      ];
    });

    setPurchaseSuccessToast(`Added "${product.title}" to your Supermarket Cart.`);
    setTimeout(() => setPurchaseSuccessToast(null), 3000);
  };

  const handleUpdateCartQty = (listingId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.listingId !== listingId) return item;
          const next = item.quantity + delta;
          if (next <= 0) return null;
          return { ...item, quantity: Math.min(item.stockCount || 50, next) };
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const categories = ['All', ...SUPERMARKET_AISLES];

  useEffect(() => {
    // Load local storage first or merge with STARTER_MARKET_LISTINGS
    const localKey = 'sanctuary_local_market_listings';
    const deletedKey = 'sanctuary_deleted_market_ids';
    
    // Get deleted IDs
    let deletedIds = new Set<string>();
    try {
      const storedDeleted = localStorage.getItem(deletedKey);
      if (storedDeleted) {
        const parsedDeleted = JSON.parse(storedDeleted);
        if (Array.isArray(parsedDeleted)) {
          deletedIds = new Set(parsedDeleted);
        }
      }
    } catch (e) {}

    const stored = localStorage.getItem(localKey);
    let initialListings: Listing[] = (STARTER_MARKET_LISTINGS as Listing[]).filter(s => !deletedIds.has(s.id));
    
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Merge user-created local items on top of starter listings
          const starterIds = new Set(STARTER_MARKET_LISTINGS.map(s => s.id));
          const customLocal = parsed.filter((p: Listing) => !starterIds.has(p.id) && !deletedIds.has(p.id));
          initialListings = [...customLocal, ...(STARTER_MARKET_LISTINGS as Listing[]).filter(s => !deletedIds.has(s.id))];
        }
      } catch (e) {}
    } else {
      saveCompactMarketCache(initialListings);
    }

    setListings(initialListings);
    if (productId) {
      const found = initialListings.find(p => p.id === productId);
      if (found) setActiveProduct(found);
    }

    if (!activeUser?.uid || activeUser.uid.startsWith('local_') || activeUser.uid.startsWith('rest_')) {
      return;
    }

    let unsubFirestore: (() => void) | null = null;
    let cancelled = false;
    const readDeletedSet = (): Set<string> => {
      try {
        const storedDel = localStorage.getItem(deletedKey);
        return storedDel ? new Set(JSON.parse(storedDel)) : new Set<string>();
      } catch {
        return new Set<string>();
      }
    };

    const applyMergedCloud = (pageOneDocs: Listing[], fallbackRawCount: number) => {
      const currentDeleted = readDeletedSet();
      livePageRef.current = pageOneDocs.filter((d) => !currentDeleted.has(d.id));
      const starters = (STARTER_MARKET_LISTINGS as Listing[]).filter((s) => !currentDeleted.has(s.id));
      const merged = mergeListingsById(
        livePageRef.current,
        extraPagesRef.current.filter((d) => !currentDeleted.has(d.id)),
        starters
      );
      setListings(merged);
      saveCompactMarketCache(merged);
      if (extraPagesRef.current.length === 0 && !usingUnorderedFallbackRef.current) {
        setHasMoreListings(fallbackRawCount >= MARKET_INITIAL_PAGE_SIZE);
      }
      if (productId) {
        const found = merged.find((p) => p.id === productId);
        if (found) setActiveProduct(found);
      }
    };

    const unsubAuth = onAuthStateChanged(auth, (fbUser) => {
      if (unsubFirestore) {
        unsubFirestore();
        unsubFirestore = null;
      }
      if (!fbUser) return;

      // Reset pagination cursors on auth change
      extraPagesRef.current = [];
      lastCursorRef.current = null;
      usingUnorderedFallbackRef.current = false;

      // Lightweight one-time total count so users can see the full marketplace catalog size
      getCountFromServer(collection(db, 'listings'))
        .then((agg) => {
          if (!cancelled) setTotalListingsCount(agg.data().count);
        })
        .catch(() => {});

      const orderedQuery = query(
        collection(db, 'listings'),
        orderBy('createdAt', 'desc'),
        limit(MARKET_INITIAL_PAGE_SIZE)
      );

      // Use one-time getDocs instead of a permanent live listener to save Firestore reads.
      // Reuse local cache if refreshed within the last 3 minutes and contains non-starter items.
      const MARKET_CACHE_TS_KEY = 'suq_listings_cloud_ts_v1';
      let canReuseRecentCache = false;
      try {
        const lastTs = Number(localStorage.getItem(MARKET_CACHE_TS_KEY) || 0);
        canReuseRecentCache = lastTs > 0 && Date.now() - lastTs < 3 * 60 * 1000 && initialListings.length > 0;
      } catch {}

      if (!canReuseRecentCache) {
        getDocs(orderedQuery)
          .then((snapshot) => {
            if (cancelled) return;
            if (extraPagesRef.current.length === 0 && snapshot.docs.length > 0) {
              lastCursorRef.current = snapshot.docs[snapshot.docs.length - 1];
            }
            const docs = snapshot.docs.map((docSnap) => ({
              id: docSnap.id,
              ...docSnap.data(),
            })) as Listing[];
            try {
              localStorage.setItem(MARKET_CACHE_TS_KEY, String(Date.now()));
            } catch {}
            applyMergedCloud(docs, snapshot.docs.length);
          })
          .catch((error) => {
            console.warn('Ordered listings fetch fallback:', error);
            usingUnorderedFallbackRef.current = true;
            getDocs(query(collection(db, 'listings'), limit(120)))
              .then((snap) => {
                if (cancelled) return;
                const docs = snap.docs.map((docSnap) => ({
                  id: docSnap.id,
                  ...docSnap.data(),
                })) as Listing[];
                setHasMoreListings(false);
                applyMergedCloud(docs, snap.docs.length);
              })
              .catch((err2) => {
                console.warn('Using local marketplace listings fallback:', err2);
              });
          });
      }

      // If deep-linking to a listing outside the first page, fetch that single doc directly
      if (productId && !productId.startsWith('mock_') && !productId.startsWith('starter_')) {
        getDoc(doc(db, 'listings', productId))
          .then((snap) => {
            if (cancelled || !snap.exists()) return;
            const item = { id: snap.id, ...snap.data() } as Listing;
            setActiveProduct(item);
            setListings((prev) => mergeListingsById([item], prev));
          })
          .catch(() => {});
      }
    });

    return () => {
      cancelled = true;
      unsubAuth();
      if (unsubFirestore) unsubFirestore();
    };
  }, [productId, activeUser?.uid]);

  const loadMoreListings = async () => {
    if (
      loadingMoreListings ||
      !hasMoreListings ||
      !lastCursorRef.current ||
      !auth.currentUser ||
      usingUnorderedFallbackRef.current
    ) {
      return;
    }
    setLoadingMoreListings(true);
    try {
      const nextSnap = await getDocs(
        query(
          collection(db, 'listings'),
          orderBy('createdAt', 'desc'),
          startAfter(lastCursorRef.current),
          limit(MARKET_LOAD_MORE_SIZE)
        )
      );
      if (nextSnap.empty) {
        setHasMoreListings(false);
        return;
      }
      lastCursorRef.current = nextSnap.docs[nextSnap.docs.length - 1];
      setHasMoreListings(nextSnap.docs.length >= MARKET_LOAD_MORE_SIZE);

      let currentDeleted = new Set<string>();
      try {
        const storedDel = localStorage.getItem('sanctuary_deleted_market_ids');
        if (storedDel) currentDeleted = new Set(JSON.parse(storedDel));
      } catch {}

      const nextDocs = nextSnap.docs
        .map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as Listing))
        .filter((d) => !currentDeleted.has(d.id));

      extraPagesRef.current = mergeListingsById(extraPagesRef.current, nextDocs);
      const starters = (STARTER_MARKET_LISTINGS as Listing[]).filter((s) => !currentDeleted.has(s.id));
      const merged = mergeListingsById(livePageRef.current, extraPagesRef.current, starters);
      setListings(merged);
    } catch (err) {
      console.warn('Could not load additional marketplace listings:', err);
    } finally {
      setLoadingMoreListings(false);
    }
  };

  // Auto-load more cards as the user scrolls near the bottom of the marketplace grid
  useEffect(() => {
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel || !hasMoreListings || detailMode || activeTab === 'orders') return;
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMoreListings();
        }
      },
      { rootMargin: '420px 0px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMoreListings, loadingMoreListings, detailMode, activeTab, listings.length]);

  const recordedListingViewsRef = useRef<Set<string>>(
    (() => {
      try {
        const raw = sessionStorage.getItem('sanctuary_viewed_listings');
        return raw ? new Set<string>(JSON.parse(raw)) : new Set<string>();
      } catch {
        return new Set<string>();
      }
    })()
  );

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('sanctuary_viewed_listings');
      recordedListingViewsRef.current = raw ? new Set<string>(JSON.parse(raw)) : new Set<string>();
    } catch {
      recordedListingViewsRef.current = new Set<string>();
    }
  }, [activeUser?.uid]);

  // Record a deduplicated product view whenever product detail opens
  useEffect(() => {
    const prodId = activeProduct?.id;
    if (!prodId || recordedListingViewsRef.current.has(prodId)) return;
    recordedListingViewsRef.current.add(prodId);
    try {
      sessionStorage.setItem('sanctuary_viewed_listings', JSON.stringify(Array.from(recordedListingViewsRef.current)));
    } catch {}

    setListings(prev => {
      const updated = prev.map(item =>
        item.id === prodId ? { ...item, views: (item.views || 0) + 1 } : item
      );
      saveCompactMarketCache(updated);
      return updated;
    });
    setActiveProduct(prev => (prev && prev.id === prodId ? { ...prev, views: (prev.views || 0) + 1 } : prev));

    const isStarter = (STARTER_MARKET_LISTINGS as Listing[]).some(s => s.id === prodId);
    if (!isStarter && activeUser?.uid) {
      updateDoc(doc(db, 'listings', prodId), { views: increment(1) }).catch(() => {});
    }
  }, [activeProduct?.id]);

  const activeOrdersCount = useMemo(
    () =>
      [...buyerOrders, ...sellerOrders].filter(
        (o, idx, arr) =>
          o.status !== 'completed' &&
          o.status !== 'cancelled' &&
          arr.findIndex((x) => x.orderId === o.orderId) === idx
      ).length,
    [buyerOrders, sellerOrders]
  );

  const handleMessageSeller = async (listing: Listing) => {
    if (!activeUser || activeUser.uid === listing.sellerId) return;

    try {
      if (activeUser?.uid) {
        const roomsRef = collection(db, 'rooms');
        const q = query(
          roomsRef, 
          where('type', '==', 'private'),
          where('participants', 'array-contains', activeUser.uid)
        );
        
        const snapshot = await getDocs(q);
        const existingRoom = snapshot.docs.find(docSnap => {
          const data = docSnap.data();
          return data.participants?.includes(listing.sellerId);
        });

        if (!existingRoom) {
          await addDoc(roomsRef, {
            name: `${activeUser.displayName || 'Buyer'} & ${listing.sellerName}`,
            type: 'business',
            isBusiness: true,
            participants: [activeUser.uid, listing.sellerId],
            participantNames: {
              [activeUser.uid]: activeUser.displayName || 'Buyer',
              [listing.sellerId]: listing.sellerName
            },
            lastMessage: `Trade inquiry: "${listing.title}"`,
            updatedAt: serverTimestamp()
          });
        }

        if (listing.sellerId && listing.sellerId !== activeUser.uid) {
          void notificationService.dispatchMarketInquiryNotification({
            sellerId: listing.sellerId,
            buyerId: activeUser.uid,
            buyerName: activeUser.displayName || 'Halal Suq Buyer',
            listingTitle: listing.title,
            listingId: listing.id,
          });
        }
      }
      navigate('/chat');
    } catch (error) {
      console.error("Error starting chat:", error);
      navigate('/chat');
    }
  };

  const handleDeleteListing = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const itemToDelete = listings.find(p => p.id === id) || (activeProduct?.id === id ? activeProduct : null);
    if (!canModifyListing(itemToDelete)) {
      setPurchaseSuccessToast('Only administrators or the listing creator can delete this item.');
      setTimeout(() => setPurchaseSuccessToast(null), 3500);
      return;
    }
    const itemTitle = itemToDelete?.title || 'Market Item';
    setPendingDeleteListing({ id, title: itemTitle });
  };

  const executeConfirmDeleteListing = async () => {
    if (!pendingDeleteListing) return;
    const { id, title: itemTitle } = pendingDeleteListing;
    const itemToDelete = listings.find(p => p.id === id) || (activeProduct?.id === id ? activeProduct : null);
    setPendingDeleteListing(null);

    try {
      // 1. Mark as permanently deleted so it NEVER respawns
      const deletedKey = 'sanctuary_deleted_market_ids';
      try {
        const storedDeleted = localStorage.getItem(deletedKey);
        const parsed = storedDeleted ? JSON.parse(storedDeleted) : [];
        if (!parsed.includes(id)) {
          parsed.push(id);
          localStorage.setItem(deletedKey, JSON.stringify(parsed));
        }
      } catch (e) {}

      // 2. Remove from active state & local storage
      setListings(prev => prev.filter(p => p.id !== id));
      if (activeProduct?.id === id) {
        setActiveProduct(null);
        navigate('/market');
      }

      livePageRef.current = livePageRef.current.filter(p => p.id !== id);
      extraPagesRef.current = extraPagesRef.current.filter(p => p.id !== id);
      saveCompactMarketCache(listings.filter(p => p.id !== id));

      // 3. Delete from Firestore collection
      try {
        await deleteDoc(doc(db, 'listings', id));
      } catch (e) {
        console.warn("Firestore listing delete fallback:", e);
      }

      // 4. Log administrative / seller action to Firestore activity_logs
      await ActivityLoggerService.logProductDeletion({
        id,
        title: itemTitle,
        sellerName: itemToDelete?.sellerName
      }, isAdmin ? (currentUser?.displayName || 'Admin') : (currentUser?.displayName || 'Seller'));
      
      setPurchaseSuccessToast('Listing permanently removed from Suq Al-Mubaraki.');
      setTimeout(() => setPurchaseSuccessToast(null), 3500);
    } catch (error) {
      console.warn("Error deleting listing:", error);
    }
  };

  const handlePostReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUser || !activeProduct) return;
    if (!reviewComment.trim()) {
      setPurchaseSuccessToast("Please enter a review comment.");
      setTimeout(() => setPurchaseSuccessToast(null), 3000);
      return;
    }

    setIsSubmittingReview(true);
    try {
      const newReview = {
        id: Math.random().toString(36).substring(2, 11),
        reviewerName: activeUser.displayName || 'Verified Buyer',
        reviewerPhoto: activeUser.photoURL || '',
        rating: reviewRating,
        comment: reviewComment.trim(),
        createdAt: new Date().toISOString()
      };

      const originalReviews = activeProduct.reviews || [];
      const updatedReviews = [newReview, ...originalReviews];
      const avgRating = updatedReviews.reduce((sum, r) => sum + r.rating, 0) / updatedReviews.length;

      const updatedProduct = {
        ...activeProduct,
        reviews: updatedReviews,
        rating: avgRating
      };
      setActiveProduct(updatedProduct);
      setReviewComment('');
      setReviewRating(5);

      if (activeUser?.uid) {
        await updateDoc(doc(db, 'listings', activeProduct.id), {
          reviews: updatedReviews,
          rating: avgRating
        });
      }
    } catch (error) {
      console.error("Error posting review: ", error);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const totalCartUnits = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const filteredProducts = useMemo(() => {
    const matched = listings.filter((p) => {
      const aisle = resolveListingAisle(p);
      const matchesCategory =
        selectedCategory === 'All' ||
        aisle === selectedCategory ||
        p.category === selectedCategory;

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        p.title?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q) ||
        aisle.toLowerCase().includes(q) ||
        p.cityLocation?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q) ||
        (p.sellerStoreName && p.sellerStoreName.toLowerCase().includes(q)) ||
        (p.downloadFormat && p.downloadFormat.toLowerCase().includes(q));

      let matchesTab = true;
      if (activeTab === 'my') {
        matchesTab = p.sellerId === activeUser?.uid;
      } else if (activeTab === 'digital') {
        matchesTab = !!p.isDigital;
      }

      const sellerProf = sellerProfilesMap[p.sellerId];
      const shipCountries = p.shippingCountries?.length
        ? p.shippingCountries
        : sellerProf?.countriesServed?.length
          ? sellerProf.countriesServed
          : ['Worldwide'];
      const matchesCountry =
        selectedCountryFilter === 'All Countries' ||
        !!p.isDigital ||
        shipCountries.includes('Worldwide') ||
        shipCountries.some((c) => c.toLowerCase() === selectedCountryFilter.toLowerCase());

      return matchesCategory && matchesSearch && matchesTab && matchesCountry;
    });

    return [...matched].sort((a, b) => {
      if (sortBy === 'price_asc') return (a.price || 0) - (b.price || 0);
      if (sortBy === 'price_desc') return (b.price || 0) - (a.price || 0);
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      if (sortBy === 'popular') return (b.views || 0) - (a.views || 0);
      const tA = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : new Date(a.createdAt || 0).getTime();
      const tB = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : new Date(b.createdAt || 0).getTime();
      return tB - tA;
    });
  }, [listings, selectedCategory, searchQuery, activeTab, activeUser?.uid, sellerProfilesMap, selectedCountryFilter, sortBy]);

  const uniqueSellersCount = useMemo(() => {
    const ids = new Set<string>();
    for (const item of listings) {
      if (item.sellerId) ids.add(item.sellerId);
    }
    return ids.size;
  }, [listings]);

  // Build detail mode variables cleanly when viewing a single item
  const detailViewNode = (() => {
    if (!detailMode || !activeProduct) return null;
    const allProductPhotos = [activeProduct.imageUrl, ...(activeProduct.images || [])].filter(url => url && url.trim() !== '');
    const currentMainPhoto = allProductPhotos[actionImageIndex] || activeProduct.imageUrl || '';
    const productReviews = activeProduct.reviews || [];
    const isOwner = activeProduct.sellerId === activeUser?.uid;
    const isFree = (activeProduct.price === 0 && (activeProduct.coinPrice === 0 || !activeProduct.coinPrice));
    const isUnlocked = unlockedDownloads[activeProduct.id] || isOwner || isFree;
    
    const bulletHighlights = (activeProduct.features && activeProduct.features.length > 0)
      ? activeProduct.features
      : [
          activeProduct.isDigital 
            ? `Instant digital delivery: Verified authentic ${activeProduct.downloadFormat || 'PDF'} format.`
            : `Premium spiritual craft, designed to elevate worship and tranquility.`,
          `High-fidelity condition check: Verified ${activeProduct.condition || 'New'} halal item.`,
          `Community Trust: WhatsApp Direct & Noor Coin escrow guarantee.`
        ];

    const waUrl = getWhatsAppUrl(
      activeProduct.whatsappNumber || activeProduct.contactInfo,
      activeProduct.title,
      activeProduct.price,
      activeProduct.coinPrice,
      activeProduct.pricingMode
    );

    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.02 }}
        className="space-y-8 pb-32"
      >
        {/* Top Detail Navigation with Back Button */}
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate('/market')}
              className="w-11 h-11 bg-white/5 hover:bg-white/15 border border-white/10 rounded-2xl flex items-center justify-center text-amber-400 hover:text-white transition-all cursor-pointer group"
              title="Return to Marketplace"
            >
              <ChevronLeft size={22} className="group-hover:-translate-x-0.5 transition-transform" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-400">Suq Al-Mubaraki</span>
                <span className="text-xs text-slate-500">•</span>
                <span className="text-xs text-slate-400 font-medium">{activeProduct.category}</span>
                {activeProduct.isDigital && (
                  <>
                    <span className="text-xs text-slate-500">•</span>
                    <span className="px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 text-[9px] font-black uppercase tracking-wider border border-cyan-500/30 flex items-center gap-1">
                      <Download size={10} /> Digital Download ({activeProduct.downloadFormat || 'PDF'})
                    </span>
                  </>
                )}
              </div>
              <h2 className="text-xl md:text-2xl font-black text-white tracking-tight">{activeProduct.title}</h2>
            </div>
          </div>

          {/* Quick Action: Edit & Delete if authorized Owner/Admin, or Coin Shop */}
          <div className="flex items-center gap-2.5">
            {canModifyListing(activeProduct) && (
              <>
                <button
                  onClick={(e) => handleOpenEditListing(activeProduct, e)}
                  className="px-3.5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500 text-amber-300 hover:text-black border border-amber-500/30 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
                  title="Edit product details in Sanctuary SQL"
                >
                  <Edit3 size={14} />
                  <span className="hidden sm:inline">Edit</span>
                </button>

                <button
                  onClick={(e) => handleDeleteListing(activeProduct.id, e)}
                  className="px-3.5 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/30 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-md shadow-red-500/10"
                  title="Permanently remove item from Sanctuary SQL"
                >
                  <Trash2 size={14} />
                  <span className="hidden sm:inline">{isAdmin && !isOwner ? 'Admin Delete' : 'Delete Listing'}</span>
                </button>
              </>
            )}

            <button
              onClick={() => setIsCartOpen(true)}
              className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer tabular-nums"
              title="Open Supermarket Cart"
            >
              <ShoppingCart size={15} className="text-amber-400" />
              <span>Cart ({totalCartUnits})</span>
            </button>

            <button
              onClick={() => setIsCoinShopOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
            >
              <Coins size={14} />
              <span className="font-mono tabular-nums">{userCoins.toLocaleString()} Coins</span>
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12">
          {/* Multimedia Gallery Section (Left Panel) - lg:col-span-6 */}
          <div className="lg:col-span-6 space-y-6">
            <div 
              data-keep-dark="true"
              onClick={() => openProductGalleryLightbox(activeProduct, actionImageIndex)}
              className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/10 bg-slate-950 group cursor-pointer"
              title="Click to expand full high-res photo gallery"
            >
              {currentMainPhoto ? (
                <MarketImageFrame
                  src={currentMainPhoto}
                  alt={activeProduct.title}
                  loading="eager"
                  ambient
                  imgClassName="group-hover:scale-105 transition-transform duration-700"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-700">
                  <Package size={80} className="mb-4 opacity-20" />
                  <span className="text-xs font-black uppercase tracking-widest">No pictures available</span>
                </div>
              )}

              {/* Hover Expansion Notice Overlay */}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white text-xs font-bold backdrop-blur-[2px] pointer-events-none">
                <ZoomIn size={18} className="text-amber-400" />
                <span>Tap to Expand & Zoom Photos</span>
              </div>

              {/* Pricing Mode Indicator */}
              <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                {activeProduct.isDigital && (
                  <span className="px-2.5 py-1 rounded-lg bg-cyan-500/90 text-black text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                    <Download size={12} /> Instant Download
                  </span>
                )}

                {isFree ? (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/90 text-black text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                    Free Resource
                  </span>
                ) : activeProduct.pricingMode === 'coins' ? (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/90 text-black text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                    <Coins size={12} /> Noor Coins Only
                  </span>
                ) : activeProduct.pricingMode === 'cash' ? (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/90 text-black text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                    <DollarSign size={12} /> Real Cash Only
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-amber-500 to-emerald-500 text-black text-[10px] font-black uppercase tracking-wider flex items-center gap-1">
                    Coins & Cash
                  </span>
                )}

                {activeProduct.isNegotiable && (
                  <span className="px-2.5 py-1 rounded-lg bg-black/75 text-amber-300 text-[9px] font-black uppercase tracking-wider">
                    Negotiable
                  </span>
                )}
              </div>

              {/* Image Counter */}
              <div className="absolute bottom-3 left-3 bg-black/75 px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest text-slate-300 tabular-nums">
                 Photo {actionImageIndex + 1} of {allProductPhotos.length}
              </div>
            </div>

            {/* Gallery Thumbnail Swapping Controls */}
            {allProductPhotos.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {allProductPhotos.map((url, i) => (
                  <button 
                    key={i} 
                    onClick={() => setActionImageIndex(i)}
                    className={`w-20 h-20 rounded-2xl overflow-hidden border transition-all cursor-pointer ${actionImageIndex === i ? 'border-amber-400 ring-2 ring-amber-400/50 scale-105 bg-amber-500/10' : 'border-white/10 hover:border-white/30 opacity-70 hover:opacity-100'}`}
                  >
                    <MarketImageFrame src={url} alt="" iconSize={16} ambient />
                  </button>
                ))}
                {activeProduct.videoUrl && (
                  <a href={activeProduct.videoUrl} target="_blank" rel="noreferrer" className="w-20 h-20 rounded-2xl bg-amber-500/10 flex flex-col items-center justify-center text-amber-400 border border-amber-500/30 hover:bg-amber-400 hover:text-black transition-all group">
                     <Video size={20} className="group-hover:scale-110 transition-transform" />
                     <span className="text-[8px] font-black mt-1 uppercase">Watch Video</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Details & Shopping Sidebar (Right Panel) - lg:col-span-6 */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-black uppercase tracking-widest">
                <span className="text-amber-400">{activeProduct.category}</span>
                {activeProduct.isDigital && (
                  <>
                    <span className="text-white/20">·</span>
                    <span className="text-cyan-400 inline-flex items-center gap-1">
                      <Download size={10} /> {activeProduct.downloadFormat || 'PDF'}
                    </span>
                  </>
                )}
                {activeProduct.brand && (
                  <>
                    <span className="text-white/20">·</span>
                    <span className="text-slate-300">{activeProduct.brand}</span>
                  </>
                )}
                {activeProduct.cityLocation && (
                  <>
                    <span className="text-white/20">·</span>
                    <span className="text-slate-300 inline-flex items-center gap-1">
                      <MapPin size={10} className="text-amber-400" /> {activeProduct.cityLocation}
                    </span>
                  </>
                )}
                <span className="text-white/20">·</span>
                <span className="text-emerald-400">Verified Halal</span>
              </div>
              
              <h1 className="text-2xl md:text-4xl font-black text-white leading-tight">{activeProduct.title}</h1>
              
              <div className="flex flex-wrap items-center gap-3 tabular-nums">
                <StarRating rating={activeProduct.rating || 5.0} />
                <span className="text-xs text-slate-400 font-bold">| {productReviews.length} Community Reviews</span>
                <span className="text-xs text-slate-400 font-bold flex items-center gap-1" title="Total listing views">
                  · <Eye size={12} className="text-slate-400" /> {(activeProduct.views || 0).toLocaleString()} views
                </span>
                {activeProduct.downloadCount !== undefined && activeProduct.downloadCount > 0 && (
                  <span className="text-xs text-cyan-400 font-bold flex items-center gap-1">
                    <Download size={12} /> {activeProduct.downloadCount} Downloads
                  </span>
                )}
              </div>
            </div>

            {/* Open Price & Action Strip */}
            <div className="border-y border-white/10 py-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                    {isFree ? 'Free Community Resource' : activeProduct.pricingMode === 'coins' ? 'Noor Coins Price' : activeProduct.pricingMode === 'cash' ? 'Real Cash Price' : 'Accepted Payments'}
                  </p>
                  
                  <div className="flex flex-wrap items-baseline gap-3">
                    {isFree ? (
                      <span className="text-3xl md:text-4xl font-black text-emerald-400 font-mono">
                        $0.00 <span className="text-xs text-emerald-300 uppercase tracking-widest font-sans ml-2">100% Free / Waqf</span>
                      </span>
                    ) : (
                      <>
                        {activeProduct.pricingMode !== 'coins' && (
                          <span className="text-3xl md:text-4xl font-black text-emerald-400 font-mono">
                            ${activeProduct.price.toFixed(2)} <span className="text-xs text-slate-400">USD</span>
                          </span>
                        )}

                        {activeProduct.pricingMode !== 'cash' && (
                          <span className="text-2xl md:text-3xl font-black text-amber-400 font-mono flex items-center gap-1.5">
                            <Coins size={22} className="text-amber-400" />
                            {(activeProduct.coinPrice || Math.round(activeProduct.price * 100)).toLocaleString()} <span className="text-xs text-amber-300/80">Coins</span>
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsCoinShopOpen(true)}
                    className="text-xs font-bold text-amber-400 hover:text-amber-300 underline cursor-pointer flex items-center gap-1"
                  >
                    <Coins size={13} />
                    <span>Get Coins ({userCoins.toLocaleString()})</span>
                  </button>
                </div>
              </div>

              {/* Delivery & Assurance */}
              <div className="space-y-2 text-xs text-slate-400 font-medium">
                <div className="flex items-center gap-2">
                  {activeProduct.isDigital ? (
                    <>
                      <Download size={14} className="text-cyan-400 shrink-0" />
                      <p>Delivery: <span className="text-cyan-400 font-bold">Instant 1-Click Digital Download ({activeProduct.downloadSize || 'Direct File'})</span></p>
                    </>
                  ) : (
                    <>
                      <Truck size={14} className="text-amber-400 shrink-0" />
                      <p>Delivery: <span className="text-white font-bold">{activeProduct.shippingEstimate || 'Standard Shipping (3-5 business days)'}</span></p>
                    </>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-emerald-400 shrink-0" />
                  <p>Guaranteed: <span className="text-emerald-400 font-bold">Suq Al-Mubaraki Halal Trade Shield</span></p>
                </div>
              </div>

              {/* Action Buttons: Digital Instant Download, WhatsApp & Noor Coins & In-App Chat */}
              <div className="space-y-3 pt-2">
                
                {/* 📥 INSTANT DOWNLOAD BUTTON (If Digital Item) */}
                {activeProduct.isDigital && (
                  <button
                    onClick={(e) => handleTriggerDownload(activeProduct, e)}
                    className={`w-full h-14 rounded-2xl font-black text-xs uppercase tracking-wider shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer ${
                      isUnlocked
                        ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-black shadow-cyan-500/25 ring-2 ring-cyan-400/50'
                        : 'bg-gradient-to-r from-amber-400 to-orange-500 text-black shadow-amber-500/20'
                    }`}
                  >
                    <Download size={20} />
                    <span>
                      {isUnlocked
                        ? `Download File Now (${activeProduct.downloadFormat || 'PDF'} • ${activeProduct.downloadSize || 'Direct'})`
                        : `Unlock & Download with ${(activeProduct.coinPrice || 0).toLocaleString()} Coins`}
                    </span>
                  </button>
                )}

                {!isOwner ? (
                  <>
                    {/* Add to Supermarket Cart Primary CTA */}
                    <button
                      type="button"
                      onClick={(e) => handleAddToCart(activeProduct, 1, e)}
                      className="w-full min-h-[48px] bg-gradient-to-r from-emerald-400 to-teal-500 hover:brightness-105 text-slate-950 rounded-2xl font-black text-xs uppercase tracking-wider shadow-xl shadow-emerald-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                    >
                      <ShoppingCart size={18} />
                      <span>
                        Add to Supermarket Cart · {activeProduct.unitLabel || (activeProduct.isDigital ? 'Digital Pack' : '1 unit')}
                        {activeProduct.stockCount !== undefined && !activeProduct.isDigital
                          ? ` (${activeProduct.stockCount} in stock)`
                          : ''}
                      </span>
                    </button>

                    {/* WhatsApp 1-Tap Contact Button */}
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full bg-emerald-600 hover:bg-emerald-500 text-white h-13 rounded-2xl font-black text-xs uppercase tracking-wider shadow-xl shadow-emerald-600/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                      >
                        <Phone size={18} />
                        <span>Chat & Order on WhatsApp</span>
                        <ExternalLink size={14} />
                      </a>
                    )}

                    {/* Instant Buy with Noor Coins (if physical item or locked digital) */}
                    {(!activeProduct.isDigital || !isUnlocked) && !isFree && activeProduct.pricingMode !== 'cash' && (
                      <button 
                        onClick={() => handleBuyWithCoins(activeProduct)}
                        className="w-full bg-gradient-to-r from-amber-400 to-orange-500 text-black h-13 rounded-2xl font-black text-xs uppercase tracking-wider shadow-xl shadow-amber-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5 cursor-pointer"
                      >
                        <Coins size={18} />
                        <span>Instant Buy with {(activeProduct.coinPrice || Math.round(activeProduct.price * 100)).toLocaleString()} Noor Coins</span>
                      </button>
                    )}

                    {/* In-App Sanctuary Chat */}
                    <button 
                      onClick={() => handleMessageSeller(activeProduct)}
                      className="w-full bg-white/10 hover:bg-white/20 text-white h-12 rounded-2xl font-bold text-xs uppercase tracking-wider hover:scale-[1.01] active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer border border-white/10"
                    >
                      <MessageCircle size={16} className="text-amber-400" />
                      <span>Send Direct Message to Seller</span>
                    </button>

                    {/* Quick Action Grid: Share & Report */}
                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        onClick={(e) => handleShareListing(activeProduct, e)}
                        className="w-full py-3 px-3 rounded-2xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                        title="Share this product across platforms"
                      >
                        <Share2 size={14} />
                        <span>Share Item</span>
                      </button>

                      <button
                        onClick={(e) => handleOpenFlagModal(activeProduct, e)}
                        className="w-full py-3 px-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                        title="Flag or report this product"
                      >
                        <Flag size={14} />
                        <span>Report / Flag</span>
                      </button>
                    </div>

                    {/* Admin Moderation Action for non-owner Admins (Delete only flagged items) */}
                    {isAdmin && (
                      activeProduct.isFlagged ? (
                        <div className="py-3 border-t border-rose-500/30 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-rose-300 text-xs">
                            <AlertTriangle size={15} className="shrink-0 text-rose-400" />
                            <div>
                              <p className="font-bold text-white">Item Flagged for Review</p>
                              <p className="text-[10px] text-rose-300/80 line-clamp-1">{activeProduct.flagReason || 'Reported by community'}</p>
                            </div>
                          </div>
                          <button
                            onClick={(e) => handleDeleteListing(activeProduct.id, e)}
                            className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-[11px] uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                          >
                            <Trash2 size={13} />
                            <span>Delete Flagged</span>
                          </button>
                        </div>
                      ) : (
                        <div className="py-3 border-t border-white/10 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 text-amber-300 text-xs">
                            <Shield size={15} className="shrink-0 text-amber-400" />
                            <div>
                              <p className="font-bold text-white">Admin Policy</p>
                              <p className="text-[10px] text-slate-400">Only flagged items can be deleted</p>
                            </div>
                          </div>
                          <button
                            onClick={(e) => handleOpenFlagModal(activeProduct, e)}
                            className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500 text-rose-300 hover:text-white font-bold text-[10px] uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 shrink-0"
                            title="Flag this item to enable admin deletion"
                          >
                            <Flag size={12} />
                            <span>Flag to Audit</span>
                          </button>
                        </div>
                      )
                    )}
                  </>
                ) : (
                  <div className="py-4 border-t border-amber-500/20 text-center space-y-2">
                    <p className="text-xs font-black text-amber-300 uppercase tracking-widest">Your Active Listing</p>
                    <p className="text-[11px] text-slate-400">Buyers can download your digital resources, contact via WhatsApp, or pay using Noor coins.</p>
                    <div className="flex items-center justify-center gap-3 pt-1">
                      <button
                        onClick={(e) => handleShareListing(activeProduct, e)}
                        className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs uppercase tracking-wider transition-all cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Share2 size={13} />
                        <span>Share</span>
                      </button>
                      {canModifyListing(activeProduct) && (
                        <button
                          onClick={(e) => handleDeleteListing(activeProduct.id, e)}
                          className="px-4 py-2 rounded-xl bg-red-500/20 hover:bg-red-500 text-red-300 hover:text-white text-xs font-black uppercase tracking-wider transition-all cursor-pointer inline-flex items-center gap-2"
                        >
                          <Trash2 size={13} />
                          <span>Delete Listing</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Spec Tabs Section */}
            <div className="space-y-4">
              <div className="flex border-b border-white/10">
                {(['details', 'specs', 'reviews'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveDetailTab(tab)}
                    className={`px-5 py-2.5 text-xs font-black uppercase tracking-wider border-b-2 transition-all cursor-pointer ${
                      activeDetailTab === tab 
                        ? 'border-amber-400 text-amber-400 bg-amber-400/5' 
                        : 'border-transparent text-slate-500 hover:text-white'
                    }`}
                  >
                    {tab === 'details' ? 'About Item' : tab === 'specs' ? 'Specifications' : `Reviews (${productReviews.length})`}
                  </button>
                ))}
              </div>

              <div className="min-h-32 text-xs">
                {activeDetailTab === 'details' && (
                  <div className="space-y-4">
                    <p className="text-slate-300 text-sm leading-relaxed font-medium">
                      {activeProduct.description}
                    </p>
                    
                    <div className="space-y-2 pt-3 border-t border-white/5">
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Item Highlights:</h4>
                      <ul className="space-y-2">
                        {bulletHighlights.map((hl, index) => (
                          <li key={index} className="flex gap-2.5 text-xs text-slate-300">
                            <Sparkles size={13} className="text-amber-400 shrink-0 mt-0.5" />
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Verified Seller Order Workflow, Time-Bounds & Delivery Channels */}
                    {(() => {
                      const sellerProf = sellerProfilesMap[activeProduct.sellerId];
                      const countries = activeProduct.shippingCountries?.length
                        ? activeProduct.shippingCountries
                        : sellerProf?.countriesServed || ['Worldwide'];
                      const methods = activeProduct.deliveryMethods?.length
                        ? activeProduct.deliveryMethods
                        : sellerProf?.deliveryMethods || [activeProduct.shippingEstimate || 'Standard Shipping'];

                      return (
                        <div className="pt-4 border-t border-white/10 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-[10px] font-black text-amber-300 uppercase tracking-widest flex items-center gap-1.5">
                              <Store size={12} />
                              <span>{activeProduct.sellerStoreName || sellerProf?.storeName || activeProduct.sellerName} · Store Logistics</span>
                            </h4>
                            <span className="text-[10px] font-bold text-emerald-400">
                              {sellerProf ? 'Premium Verified Store' : 'Sanctuary Trade Shield'}
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-300">
                            <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                              <span className="text-slate-400 font-bold block">Time-Bounds & SLA</span>
                              <span className="text-white font-semibold">
                                {sellerProf
                                  ? `Confirm ${sellerProf.confirmationSla} · Prep ${sellerProf.prepTime} · Local ${sellerProf.localDeliveryTime}`
                                  : (activeProduct.fulfillmentLeadTime || activeProduct.shippingEstimate || '1–3 business days')}
                              </span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5">
                              <span className="text-slate-400 font-bold block">Countries Served</span>
                              <span className="text-white font-semibold">{countries.join(', ')}</span>
                            </div>
                          </div>

                          {sellerProf?.howOrdersMade && (
                            <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 text-[11px]">
                              <span className="text-slate-400 font-bold block">How Orders Are Made</span>
                              <span className="text-slate-200 whitespace-pre-line">{sellerProf.howOrdersMade}</span>
                            </div>
                          )}

                          <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/5 text-[11px] space-y-1">
                            <div>
                              <span className="text-slate-400 font-bold">How Goods Reach You: </span>
                              <span className="text-white font-semibold">{methods.join(' · ')}</span>
                            </div>
                            {sellerProf?.partners && (
                              <div>
                                <span className="text-slate-400 font-bold">Fulfillment Partners: </span>
                                <span className="text-slate-200">{sellerProf.partners}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {activeDetailTab === 'specs' && (
                  <div className="border-y border-white/10">
                    <table className="w-full text-left text-xs text-slate-400">
                      <tbody className="divide-y divide-white/10">
                        <tr>
                          <td className="py-3 pr-4 font-black text-slate-400 uppercase tracking-wider w-1/3">Type</td>
                          <td className="py-3 text-white font-bold">
                            {activeProduct.isDigital ? `Digital Downloadable Resource (${activeProduct.downloadFormat || 'PDF'})` : 'Physical Product'}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-3 pr-4 font-black text-slate-400 uppercase tracking-wider">Brand / Publisher</td>
                          <td className="py-3 text-white font-bold">{activeProduct.brand || 'Generic/Unbranded'}</td>
                        </tr>
                        <tr>
                          <td className="py-3 pr-4 font-black text-slate-400 uppercase tracking-wider">Condition</td>
                          <td className="py-3 text-white font-bold">{activeProduct.condition || 'New'}</td>
                        </tr>
                        <tr>
                          <td className="py-3 pr-4 font-black text-slate-400 uppercase tracking-wider">Accepted Payment</td>
                          <td className="py-3 text-amber-400 font-bold uppercase">
                            {isFree ? '100% Free Resource' : activeProduct.pricingMode === 'coins' ? 'Noor Coins Only' : activeProduct.pricingMode === 'cash' ? 'USD Cash Only' : 'Both Coins & Cash'}
                          </td>
                        </tr>
                        {activeProduct.whatsappNumber && (
                          <tr>
                            <td className="py-3 pr-4 font-black text-slate-400 uppercase tracking-wider">WhatsApp</td>
                            <td className="py-3 text-emerald-400 font-mono font-bold tabular-nums">{activeProduct.whatsappNumber}</td>
                          </tr>
                        )}
                        <tr>
                          <td className="py-3 pr-4 font-black text-slate-400 uppercase tracking-wider">Delivery Timeline</td>
                          <td className="py-3 text-white font-bold">{activeProduct.shippingEstimate || 'Instant Digital Download'}</td>
                        </tr>
                        <tr>
                          <td className="py-3 pr-4 font-black text-slate-400 uppercase tracking-wider">Specifications</td>
                          <td className="py-3 text-white font-medium">{activeProduct.specifications || 'Standard spiritual essentials'}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}

                {activeDetailTab === 'reviews' && (
                  <div className="space-y-5">
                    {/* Review Form */}
                    <form onSubmit={handlePostReview} className="pb-4 border-b border-white/10 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black text-white uppercase tracking-wider flex items-center gap-1.5">
                          <CheckCircle2 size={13} className="text-amber-400" />
                          Rate this item:
                        </span>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setReviewRating(s)}
                              className="text-amber-400 hover:scale-110 transition-transform cursor-pointer p-1"
                            >
                              <Star
                                size={16}
                                className={s <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-600'}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <input
                        required
                        type="text"
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Write a community review (e.g. 'MashaAllah, excellent quality and fast delivery!')..."
                        className="w-full bg-transparent border-b border-white/15 py-2.5 text-xs text-white focus:border-amber-400 outline-none placeholder-slate-500"
                      />

                      <button
                        type="submit"
                        disabled={isSubmittingReview}
                        className="px-4 py-2 bg-amber-400 text-black rounded-xl text-[10px] font-black uppercase tracking-wider hover:bg-amber-300 transition-all disabled:opacity-50 cursor-pointer"
                      >
                        {isSubmittingReview ? 'Posting...' : 'Post Review'}
                      </button>
                    </form>

                    {/* Customer Review List */}
                    <div className="divide-y divide-white/10 max-h-[300px] overflow-y-auto pr-2 no-scrollbar">
                      {productReviews.length > 0 ? (
                        productReviews.map((rev) => (
                          <div key={rev.id} className="py-3.5 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <p className="text-xs font-black text-white">{rev.reviewerName}</p>
                              <div className="flex gap-0.5">
                                {[1, 2, 3, 4, 5].map((s) => (
                                  <Star 
                                    key={s} 
                                    size={10} 
                                    className={s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-700'} 
                                  />
                                ))}
                              </div>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed font-medium">{rev.comment}</p>
                          </div>
                        ))
                      ) : (
                        <p className="text-center text-xs text-slate-500 py-6 uppercase tracking-widest font-bold">
                          No reviews yet. Be the first to share your experience!
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  })();

  // Unified render so all drawers, modals, lightbox, coin shop, and toasts mount in both /market and /market/:productId
  return (
    <div className="relative">
      {detailViewNode ?? (
        <div className="space-y-8 sm:space-y-10 pb-24 max-w-7xl mx-auto">
          {/* Editorial Storefront Hero */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch pt-1">
            <div className="lg:col-span-7 flex flex-col justify-center space-y-5 py-2 sm:py-4">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">Suq Al-Mubaraki</span>
                <span aria-hidden="true">·</span>
                <span>Verified Halal Marketplace</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {uniqueSellersCount.toLocaleString()} {uniqueSellersCount === 1 ? 'store' : 'stores'}
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.08] [text-wrap:balance] max-w-xl">
                Curated halal goods, direct from trusted makers.
              </h1>

              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Discover fragrances, modest fashion, books, foods, and digital resources—always free to browse. Ready to sell? Open your own storefront free for {SELLER_TRIAL_DAYS} days with built-in bundles and WhatsApp share cards.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleBecomeSellerOrPost}
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-400 hover:bg-slate-800 dark:hover:bg-amber-300 text-white dark:text-slate-950 font-semibold text-sm flex items-center gap-2 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  {!isEligibleSeller ? <Store size={16} /> : !mySellerProfile ? <ClipboardCheck size={16} /> : <Plus size={16} />}
                  <span>
                    {!isEligibleSeller
                      ? sellerTrial.canStartTrial
                        ? `Open Shop Free (${SELLER_TRIAL_DAYS} Days)`
                        : 'Upgrade to Sell'
                      : !mySellerProfile
                        ? 'Finish Store Setup'
                        : 'Post Product'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('suq-catalog-start');
                    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl border border-slate-300 dark:border-white/20 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  Browse Catalog
                </button>

                {isEligibleSeller && mySellerProfile && (
                  <button
                    type="button"
                    onClick={() => navigate('/seller-hub')}
                    className="min-h-[44px] px-4 py-2.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Store size={15} />
                    <span>Seller Hub</span>
                  </button>
                )}
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
                <span>Free to browse &amp; buy</span>
                <span aria-hidden="true">·</span>
                <span>{SELLER_TRIAL_DAYS}-day free seller trial</span>
                <span aria-hidden="true">·</span>
                <span>Multi-vendor cart</span>
                <span aria-hidden="true">·</span>
                <span>Firdaus Charity pledges</span>
              </div>
            </div>

            <div className="lg:col-span-5 relative rounded-2xl overflow-hidden bg-slate-200 dark:bg-slate-900 min-h-[260px] sm:min-h-[320px] lg:min-h-[380px] group">
              {heroPlacement ? (
                <>
                  <img
                    src={heroPlacement.imageUrl || suqHeroShowcase}
                    alt={`${heroPlacement.title} by ${heroPlacement.storeName}`}
                    loading="eager"
                    decoding="async"
                    className="w-full h-full lg:h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-4 sm:p-5 flex flex-col gap-2 text-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/85">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-semibold text-amber-300">Sponsored · {heroPlacement.storeName}</span>
                        {getPlacementCountdown(heroPlacement.scheduledEndMs || heroPlacement.endDate) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{getPlacementCountdown(heroPlacement.scheduledEndMs || heroPlacement.endDate)}</span>
                          </>
                        )}
                        {heroPlacement.charityPledgePct > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-300 inline-flex items-center gap-1">
                              <HeartHandshake size={11} />
                              {heroPlacement.charityPledgePct}% to Firdaus
                            </span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => openPlacementModal('hero_featured', 'rates')}
                        className="text-white/75 hover:text-amber-200 underline underline-offset-2 whitespace-nowrap cursor-pointer"
                      >
                        From {formatMoney(heroLowestTier.priceUsd)}
                      </button>
                    </div>
                    <p className="text-base sm:text-lg font-bold tracking-tight leading-snug line-clamp-1">
                      {heroPlacement.title}
                    </p>
                    {heroPlacement.message && (
                      <p className="text-xs text-white/80 line-clamp-1">{heroPlacement.message}</p>
                    )}
                    <div className="flex items-end justify-between gap-3 pt-1">
                      <div className="tabular-nums">
                        {heroPlacement.productPriceUsd > 0 ? (
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="text-lg font-bold text-amber-300">
                              {formatMoney(getDiscountedPriceUsd(heroPlacement.productPriceUsd, heroPlacement.discountPercent))}
                            </span>
                            {heroPlacement.discountPercent > 0 && (
                              <>
                                <span className="text-xs text-white/60 line-through">
                                  {formatMoney(heroPlacement.productPriceUsd)}
                                </span>
                                <span className="text-xs font-semibold text-emerald-300">
                                  -{heroPlacement.discountPercent}%
                                </span>
                              </>
                            )}
                            <span className="text-[11px] text-white/75">
                              · {(heroPlacement.productCoinPrice || Math.round(heroPlacement.productPriceUsd * 100)).toLocaleString()} coins
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-white/80">Featured store campaign</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => void handleSharePlacement(heroPlacement, e)}
                          className="min-h-[36px] min-w-[36px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 backdrop-blur-sm transition-colors cursor-pointer"
                          title="Share campaign"
                          aria-label="Share campaign"
                        >
                          <Share2 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePlacementCtaClick(heroPlacement)}
                          className="min-h-[36px] px-4 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                        >
                          {heroPlacement.ctaLabel || 'Shop Now'}
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <img
                    src={suqHeroShowcase}
                    alt="Curated halal artisan fragrances, modest linen shawl, leather-bound Quran gift box, and Ajwa dates on travertine stone"
                    loading="eager"
                    decoding="async"
                    className="w-full h-full lg:h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-4 sm:p-5 flex flex-col gap-2 text-white">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-white/85">
                      <span>Featured Campaign Spot</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-300 font-semibold">Top of Store · Instant Go-Live</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-amber-300 tabular-nums">
                        {placementPricing.hero_featured.tiers.map((t) => `${formatMoney(t.priceUsd)}/${t.days}d`).join(' · ')}
                      </span>
                    </div>
                    <div className="flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm sm:text-base font-semibold tracking-tight truncate">
                          Oud, Sunnah Gifts &amp; Essentials
                        </p>
                        <p className="text-[11px] text-white/75 tabular-nums">
                          Open to sellers · from {heroLowestTier.priceCoins.toLocaleString()} Noor Coins
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openPlacementModal('hero_featured', 'rates')}
                        className="min-h-[36px] px-3.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                      >
                        Book this spot
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Clean Hairline Discovery & Action Toolbar */}
          <section id="suq-catalog-start" className="space-y-4 border-y border-slate-200 dark:border-white/10 py-4 scroll-mt-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Search input */}
              <div className="relative flex-1 max-w-xl">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search fragrances, mushaf, modest wear, books, PDFs..."
                  className="w-full min-h-[42px] bg-slate-100/80 dark:bg-white/[0.06] rounded-xl pl-9 pr-16 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600/40 dark:focus:ring-amber-400/50 placeholder:text-slate-500 dark:placeholder:text-slate-400 transition-shadow"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-9 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white p-1 cursor-pointer"
                    title="Clear Search"
                  >
                    <X size={14} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={toggleListening}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors cursor-pointer ${isListening ? 'text-amber-500' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                  title="Voice Search"
                >
                  <Mic size={15} />
                </button>
              </div>

              {/* Cart, Coins & Hasanat Exchange */}
              <div className="flex items-center flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsCartOpen(true)}
                  className="min-h-[42px] px-4 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-900 dark:text-white font-semibold text-xs flex items-center gap-2 transition-colors cursor-pointer tabular-nums whitespace-nowrap"
                  title="Open Supermarket Cart"
                >
                  <ShoppingCart size={15} className="text-emerald-600 dark:text-emerald-400" />
                  <span>Cart ({totalCartUnits})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsCoinShopOpen(true)}
                  className="min-h-[42px] px-4 rounded-xl bg-amber-400/20 dark:bg-amber-400/15 hover:bg-amber-400/30 text-amber-900 dark:text-amber-300 font-semibold text-xs flex items-center gap-2 transition-colors cursor-pointer tabular-nums whitespace-nowrap"
                  title="Open Noor Coin Shop & Hasanat Exchange"
                >
                  <Coins size={15} className="text-amber-600 dark:text-amber-400" />
                  <span>{userCoins.toLocaleString()} Coins</span>
                </button>

                {currentHasanat > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsCoinShopOpen(true)}
                    className="min-h-[40px] px-2 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer whitespace-nowrap tabular-nums"
                  >
                    <span>Swap {currentHasanat.toLocaleString()} Hasanat</span>
                    <ArrowRight size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* Underline Navigation Tabs + Shipping & Sort */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setActiveTab('all')}
                  className={`py-1.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'all' ? 'border-slate-900 dark:border-amber-400 text-slate-900 dark:text-white' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                >
                  All Items
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('digital')}
                  className={`py-1.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${activeTab === 'digital' ? 'border-slate-900 dark:border-cyan-400 text-slate-900 dark:text-cyan-300' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                >
                  <Download size={13} />
                  <span>Digital</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('my')}
                  className={`py-1.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${activeTab === 'my' ? 'border-slate-900 dark:border-amber-400 text-slate-900 dark:text-white' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                >
                  My Listings
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className={`py-1.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 tabular-nums ${activeTab === 'orders' ? 'border-emerald-600 dark:border-emerald-400 text-emerald-700 dark:text-emerald-300' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'}`}
                >
                  <Truck size={13} />
                  <span>Orders{activeOrdersCount > 0 ? ` (${activeOrdersCount})` : ''}</span>
                </button>
              </div>

              {activeTab !== 'orders' && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 bg-slate-100/80 dark:bg-white/[0.06] rounded-lg px-2.5 py-1.5">
                    <Globe size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <select
                      value={selectedCountryFilter}
                      onChange={(e) => setSelectedCountryFilter(e.target.value)}
                      aria-label="Filter by delivery country"
                      className="bg-transparent text-xs font-medium text-slate-800 dark:text-white outline-none cursor-pointer"
                    >
                      <option value="All Countries" className="bg-white dark:bg-slate-950 text-slate-900 dark:text-white">All Countries</option>
                      {WORLD_COUNTRY_NAMES.map((c) => (
                        <option key={c} value={c} className="bg-white dark:bg-slate-950 text-slate-900 dark:text-white">{c}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5 bg-slate-100/80 dark:bg-white/[0.06] rounded-lg px-2.5 py-1.5">
                    <ArrowUpDown size={13} className="text-slate-500 dark:text-amber-400 shrink-0" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      aria-label="Sort products"
                      className="bg-transparent text-xs font-medium text-slate-800 dark:text-white outline-none cursor-pointer"
                    >
                      <option value="newest" className="bg-white dark:bg-slate-950 text-slate-900 dark:text-white">Newest</option>
                      <option value="popular" className="bg-white dark:bg-slate-950 text-slate-900 dark:text-white">Most Viewed</option>
                      <option value="rating" className="bg-white dark:bg-slate-950 text-slate-900 dark:text-white">Top Rated</option>
                      <option value="price_asc" className="bg-white dark:bg-slate-950 text-slate-900 dark:text-white">Price: Low to High</option>
                      <option value="price_desc" className="bg-white dark:bg-slate-950 text-slate-900 dark:text-white">Price: High to Low</option>
                    </select>
                  </div>
                </div>
              )}
            </div>

            {/* Clean Aisles Underline Row */}
            {activeTab !== 'orders' && (
              <div className="flex items-center gap-4 overflow-x-auto pb-0.5 no-scrollbar">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`py-1 text-xs whitespace-nowrap transition-colors border-b-2 cursor-pointer shrink-0 ${
                      selectedCategory === cat
                        ? 'border-emerald-600 dark:border-amber-400 text-emerald-700 dark:text-amber-300 font-semibold'
                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-medium'
                    }`}
                  >
                    {cat === 'All' ? 'All Aisles' : cat}
                  </button>
                ))}
              </div>
            )}
          </section>

      {/* Orders Panel OR Clean Spacious Product Grid */}
      {activeTab === 'orders' ? (
        <MarketOrdersPanel
          currentUser={activeUser}
          buyerOrders={buyerOrders}
          sellerOrders={sellerOrders}
          onOpenStoreProfile={() => navigate('/seller-onboarding')}
          onNotify={(msg) => {
            setPurchaseSuccessToast(msg);
            setTimeout(() => setPurchaseSuccessToast(null), 4500);
          }}
        />
      ) : filteredProducts.length > 0 ? (
        <>
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {filteredProducts.map((p) => {
            const isOwner = p.sellerId === activeUser?.uid;
            const isFree = (p.price === 0 && (p.coinPrice === 0 || !p.coinPrice));
            const isUnlocked = unlockedDownloads[p.id] || isOwner || isFree;
            const waUrl = getWhatsAppUrl(
              p.whatsappNumber || p.contactInfo,
              p.title,
              p.price,
              p.coinPrice,
              p.pricingMode
            );
            const coinCost = p.coinPrice || (p.price > 0 ? Math.round(p.price * 100) : 100);
            const isOutOfStock = !p.isDigital && typeof p.stockCount === 'number' && p.stockCount <= 0;

            return (
              <div
                key={p.id}
                className="group rounded-2xl border border-slate-200 dark:border-white/10 hover:border-slate-400 dark:hover:border-amber-400/50 overflow-hidden flex flex-col h-full bg-white dark:bg-slate-900/60 cursor-pointer shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 relative [content-visibility:auto] [contain-intrinsic-size:320px]"
                onClick={() => navigate(`/market/${p.id}`)}
              >
                {/* Clean Leading Media Frame — fast single-image render fitting any ratio without cropping */}
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100 dark:bg-slate-900 shrink-0">
                  <MarketImageFrame
                    src={p.imageUrl}
                    alt={p.title}
                    iconSize={28}
                    ambient={false}
                    imgClassName="group-hover:scale-[1.03] transition-transform duration-300 ease-out"
                  />

                  {/* Subtle top-right action controls (appear prominently on hover) */}
                  <div
                    className="absolute top-2 right-2 flex items-center gap-1 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {p.imageUrl && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openProductGalleryLightbox(p, 0);
                        }}
                        className="w-7 h-7 rounded-full bg-black/65 hover:bg-black/90 text-white backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
                        title="Zoom Photo"
                        aria-label="Zoom product photo"
                      >
                        <ZoomIn size={12} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleShareListing(p, e)}
                      className="w-7 h-7 rounded-full bg-black/65 hover:bg-brand-primary hover:text-on-primary text-white backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
                      title="Share listing"
                      aria-label="Share listing"
                    >
                      <Share2 size={12} />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleOpenFlagModal(p, e)}
                      className={`w-7 h-7 rounded-full backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer ${
                        p.isFlagged
                          ? 'bg-rose-600 text-white'
                          : 'bg-black/65 hover:bg-rose-500 text-white/90 hover:text-white'
                      }`}
                      title={p.isFlagged ? `Flagged: ${p.flagReason || 'Under Review'}` : 'Flag item'}
                      aria-label="Flag listing"
                    >
                      <Flag size={12} />
                    </button>
                  </div>

                  {/* Owner quick edit/delete bar bottom-left on hover */}
                  {canModifyListing(p) && (
                    <div
                      className="absolute bottom-2 left-2 flex items-center gap-1 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-200"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={(e) => handleOpenEditListing(p, e)}
                        className="w-7 h-7 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center shadow cursor-pointer"
                        title="Edit listing"
                        aria-label="Edit listing"
                      >
                        <Edit3 size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteListing(p.id, e)}
                        className="w-7 h-7 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center shadow cursor-pointer"
                        title="Delete listing"
                        aria-label="Delete listing"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  )}

                  {/* Minimal single status scrim only when flagged or out of stock */}
                  {(p.isFlagged || isOutOfStock) && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-2.5 py-2 flex items-center justify-end pointer-events-none">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-200 flex items-center gap-1">
                        {p.isFlagged ? (
                          <>
                            <AlertTriangle size={10} /> Flagged
                          </>
                        ) : (
                          'Out of stock'
                        )}
                      </span>
                    </div>
                  )}
                </div>

                {/* Clean Editorial Card Body */}
                <div className="p-3.5 sm:p-4 flex-1 flex flex-col gap-2">
                  {/* Unboxed Eyebrow Metadata */}
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-emerald-700 dark:text-amber-300 truncate">
                      {p.category}
                    </span>
                    <span className="shrink-0">
                      {p.isDigital ? (p.downloadFormat || 'Digital') : (p.condition || 'New')}
                    </span>
                  </div>

                  {/* Product Title (aligned 2-line max height) */}
                  <h3 className="text-sm sm:text-[15px] font-semibold text-slate-900 dark:text-white line-clamp-2 min-h-[2.5em] leading-snug group-hover:text-emerald-700 dark:group-hover:text-amber-300 transition-colors">
                    {p.title}
                  </h3>

                  {/* Seller & Rating Meta Row */}
                  <div className="flex items-center justify-between gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      {p.sellerStoreName || p.sellerName}
                    </span>
                    <span className="shrink-0 font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                      ★ {p.rating || 5}
                    </span>
                  </div>
                  {p.charityPledgePct && p.charityPledgePct > 0 ? (
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      {p.charityPledgePct}% to Firdaus Charity
                    </p>
                  ) : null}

                  {/* Price & Availability Baseline Row */}
                  <div className="mt-auto pt-3 border-t border-slate-100 dark:border-white/10 space-y-2.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="font-mono font-bold tabular-nums leading-none">
                        {isFree ? (
                          <span className="text-sm text-emerald-700 dark:text-emerald-400">Free</span>
                        ) : p.pricingMode === 'coins' ? (
                          <span className="text-sm text-amber-600 dark:text-amber-400 inline-flex items-center gap-1">
                            <Coins size={12} />
                            {coinCost.toLocaleString()}
                          </span>
                        ) : (
                          <span className="text-base text-slate-900 dark:text-white">
                            ${Number(p.price || 0).toFixed(2)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums shrink-0" onClick={(e) => e.stopPropagation()}>
                        <span className="inline-flex items-center gap-1" title="Total views">
                          <Eye size={11} /> {(p.views || 0).toLocaleString()}
                        </span>
                        {waUrl && !p.isDigital && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-emerald-700 dark:text-emerald-400 hover:underline font-medium inline-flex items-center gap-0.5 transition-colors"
                            title="Message seller on WhatsApp"
                            aria-label="Message seller on WhatsApp"
                          >
                            <Phone size={11} />
                            <span className="hidden sm:inline">Chat</span>
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Primary Action CTA */}
                    <div onClick={(e) => e.stopPropagation()}>
                      {p.isDigital ? (
                        <button
                          type="button"
                          onClick={(e) => handleTriggerDownload(p, e)}
                          className={`w-full min-h-[38px] py-2 px-3 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.98] ${
                            isUnlocked
                              ? 'bg-cyan-500/15 hover:bg-cyan-500 text-cyan-800 dark:text-cyan-300 hover:text-slate-950 border border-cyan-500/35'
                              : 'bg-slate-900 dark:bg-amber-400 hover:bg-slate-800 dark:hover:bg-amber-300 text-white dark:text-slate-950'
                          }`}
                        >
                          <Download size={13} />
                          <span className="truncate">{isUnlocked ? 'Download' : `Unlock · ${coinCost}`}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isOutOfStock}
                          onClick={(e) => handleAddToCart(p, 1, e)}
                          className="w-full min-h-[38px] py-2 px-3 rounded-xl bg-slate-900 dark:bg-amber-400 hover:bg-slate-800 dark:hover:bg-amber-300 disabled:opacity-40 disabled:cursor-not-allowed text-white dark:text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.98]"
                        >
                          <ShoppingCart size={13} />
                          <span className="truncate">{isOutOfStock ? 'Unavailable' : 'Add to Cart'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Scalable Multi-Seller Pagination Footer */}
        {(hasMoreListings || loadingMoreListings || listings.length > 0) && (
          <div className="pt-2 pb-2 flex flex-col items-center gap-3">
            <div ref={loadMoreSentinelRef} className="h-px w-full" aria-hidden="true" />
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              Showing {filteredProducts.length.toLocaleString()}
              {totalListingsCount && totalListingsCount > listings.length
                ? ` of ${totalListingsCount.toLocaleString()}+`
                : ''}{' '}
              listings from {uniqueSellersCount.toLocaleString()}{' '}
              {uniqueSellersCount === 1 ? 'seller' : 'sellers'}
            </p>
            {hasMoreListings && (
              <button
                type="button"
                onClick={loadMoreListings}
                disabled={loadingMoreListings}
                className="min-h-[42px] px-6 rounded-xl border border-slate-300 dark:border-white/20 hover:bg-slate-900 hover:text-white dark:hover:bg-amber-400 dark:hover:text-slate-950 text-slate-800 dark:text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center gap-2"
              >
                {loadingMoreListings ? (
                  <>
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-current/30 border-t-current animate-spin" />
                    <span>Loading more cards...</span>
                  </>
                ) : (
                  <span>Load more listings</span>
                )}
              </button>
            )}
          </div>
        )}
      </>
      ) : (
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center border-y border-slate-200 dark:border-white/10">
          <ShoppingBag size={36} className="text-emerald-600 dark:text-amber-400 mb-4 opacity-80" />
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">No listings match yet</h3>
          <p className="text-slate-600 dark:text-slate-400 max-w-sm mx-auto text-sm leading-relaxed mb-6">
            {searchQuery
              ? `No listings match "${searchQuery}" in Suq Al-Mubaraki.`
              : 'Be the first verified maker to stock this aisle and reach the Sanctuary community.'}
          </p>
          <button
            type="button"
            onClick={handleBecomeSellerOrPost}
            className="min-h-[44px] px-6 py-2.5 bg-slate-900 dark:bg-amber-400 text-white dark:text-slate-950 rounded-xl font-semibold text-sm hover:opacity-95 transition-opacity cursor-pointer"
          >
            {!isEligibleSeller
              ? sellerTrial.canStartTrial
                ? `Start ${SELLER_TRIAL_DAYS}-Day Free Seller Trial`
                : 'Upgrade to Keep Selling'
              : !mySellerProfile
                ? 'Complete Seller Onboarding'
                : 'Create First Listing'}
          </button>
        </div>
      )}

          {/* Editorial Seller Attraction Band */}
          {activeTab !== 'orders' && (
            <section className="pt-10 border-t border-slate-200 dark:border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 relative rounded-2xl overflow-hidden bg-slate-200 dark:bg-slate-900 min-h-[280px] sm:min-h-[320px] group">
                {spotlightPlacement ? (
                  <>
                    <img
                      src={spotlightPlacement.imageUrl || suqSellerStudio}
                      alt={`${spotlightPlacement.title} by ${spotlightPlacement.storeName}`}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full lg:h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-4 sm:p-5 flex flex-col gap-2 text-white">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/85">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-semibold text-amber-300">Spotlight · {spotlightPlacement.storeName}</span>
                          {getPlacementCountdown(spotlightPlacement.scheduledEndMs || spotlightPlacement.endDate) && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{getPlacementCountdown(spotlightPlacement.scheduledEndMs || spotlightPlacement.endDate)}</span>
                            </>
                          )}
                          {spotlightPlacement.charityPledgePct > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-emerald-300 inline-flex items-center gap-1">
                                <HeartHandshake size={11} />
                                {spotlightPlacement.charityPledgePct}% to Firdaus
                              </span>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => openPlacementModal('seller_spotlight', 'rates')}
                          className="text-white/75 hover:text-amber-200 underline underline-offset-2 whitespace-nowrap cursor-pointer"
                        >
                          From {formatMoney(spotlightLowestTier.priceUsd)}
                        </button>
                      </div>
                      <p className="text-base sm:text-xl font-bold tracking-tight leading-snug line-clamp-1">
                        {spotlightPlacement.title}
                      </p>
                      {spotlightPlacement.message && (
                        <p className="text-xs text-white/80 line-clamp-2">{spotlightPlacement.message}</p>
                      )}
                      <div className="flex items-end justify-between gap-3 pt-1">
                        <div className="tabular-nums">
                          {spotlightPlacement.productPriceUsd > 0 ? (
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="text-lg font-bold text-amber-300">
                                {formatMoney(getDiscountedPriceUsd(spotlightPlacement.productPriceUsd, spotlightPlacement.discountPercent))}
                              </span>
                              {spotlightPlacement.discountPercent > 0 && (
                                <>
                                  <span className="text-xs text-white/60 line-through">
                                    {formatMoney(spotlightPlacement.productPriceUsd)}
                                  </span>
                                  <span className="text-xs font-semibold text-emerald-300">
                                    -{spotlightPlacement.discountPercent}%
                                  </span>
                                </>
                              )}
                              <span className="text-[11px] text-white/75">
                                · {(spotlightPlacement.productCoinPrice || Math.round(spotlightPlacement.productPriceUsd * 100)).toLocaleString()} coins
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs text-white/80">Featured seller spotlight</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => void handleSharePlacement(spotlightPlacement, e)}
                            className="min-h-[36px] min-w-[36px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 backdrop-blur-sm transition-colors cursor-pointer"
                            title="Share spotlight campaign"
                            aria-label="Share spotlight campaign"
                          >
                            <Share2 size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePlacementCtaClick(spotlightPlacement)}
                            className="min-h-[36px] px-4 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                          >
                            {spotlightPlacement.ctaLabel || 'Shop Now'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <img
                      src={suqSellerStudio}
                      alt="Boutique artisan carefully wrapping an order gift box beside handmade oud oils"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full lg:h-full object-cover"
                    />
                    <div className="hidden sm:block absolute top-4 right-4 w-32 aspect-[4/3] rounded-xl overflow-hidden shadow-2xl border-2 border-white/80 dark:border-slate-950">
                      <img
                        src={suqFragranceCollection}
                        alt="Minimalist glass attar and oud bottles on limestone"
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-4 sm:p-5 flex flex-col gap-2 text-white">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-white/85">
                        <span>Seller Spotlight Slot</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-300 font-semibold">High-Visibility Slot · Open</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-300 tabular-nums">
                          {placementPricing.seller_spotlight.tiers.map((t) => `${formatMoney(t.priceUsd)}/${t.days}d`).join(' · ')}
                        </span>
                      </div>
                      <div className="flex items-end justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm sm:text-base font-semibold tracking-tight">
                            Feature your brand &amp; top product here
                          </p>
                          <p className="text-[11px] text-white/75 tabular-nums">
                            From {formatMoney(spotlightLowestTier.priceUsd)} or {spotlightLowestTier.priceCoins.toLocaleString()} Noor Coins
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openPlacementModal('seller_spotlight', 'rates')}
                          className="min-h-[36px] px-3.5 rounded-xl bg-amber-300 hover:bg-amber-200 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                        >
                          See prices
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    For makers, artisans &amp; small businesses
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
                    Build your halal storefront in minutes and grow with built-in marketing.
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                    Every buyer browses Suq Al-Mubaraki for free. Launch your shop with a full {SELLER_TRIAL_DAYS}-day free trial, reach engaged Muslim shoppers, and manage every order from one clean Seller Hub.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5 pt-2 border-t border-slate-200 dark:border-white/10">
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">01. Start free for {SELLER_TRIAL_DAYS} days</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Publish physical products or instant digital downloads with any image format—pay nothing to test your store.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">02. Bundles &amp; share cards</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Launch Seasonal &amp; Sunnah Bundles with countdowns and generate square WhatsApp share cards in one tap.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">03. Barakah charity pledges</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Pledge an optional % of any listing or campaign to Firdaus Charity so buyers see your impact directly.
                    </p>
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">04. Direct orders &amp; analytics</h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Take orders via WhatsApp, cash, or Noor Coins with 2-way delivery confirmation, cancellations, and revenue charts.
                    </p>
                  </div>
                </div>

                {/* Quick Campaign Slot Comparison Strip */}
                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Compare Campaign Slots
                    </p>
                    <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      Free for Paid Premium · Max 7 days
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => openPlacementModal('hero_featured', 'rates')}
                      className="text-left p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] hover:border-amber-400/70 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">Hero Featured</span>
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {heroLowestTier.priceUsd > 0 ? `From ${formatMoney(heroLowestTier.priceUsd)}` : 'FREE · Premium'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        Top of store · Fair FIFO queue · Max 7 days
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => openPlacementModal('seller_spotlight', 'rates')}
                      className="text-left p-3 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.04] hover:border-amber-400/70 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white">Seller Spotlight</span>
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          {spotlightLowestTier.priceUsd > 0 ? `From ${formatMoney(spotlightLowestTier.priceUsd)}` : 'FREE · Premium'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">
                        High-visibility showcase · Max 7 days
                      </p>
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleBecomeSellerOrPost}
                    className="min-h-[44px] px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>
                      {isEligibleSeller && mySellerProfile
                        ? 'Add Another Product'
                        : sellerTrial.canStartTrial
                          ? `Start ${SELLER_TRIAL_DAYS}-Day Free Trial`
                          : 'Open Seller Hub'}
                    </span>
                    <ArrowRight size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/seller-onboarding')}
                    className="min-h-[44px] px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white underline underline-offset-4 cursor-pointer"
                  >
                    See seller setup guide
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Create Listing now lives on its own dedicated page (/market/create) */}

      {/* Order Confirmed / Notification Toast */}
      <AnimatePresence>
        {purchaseSuccessToast && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[250] bg-emerald-500 text-slate-950 px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-wider shadow-2xl flex items-center gap-3 border-2 border-emerald-300"
          >
            <Sparkles size={18} />
            <span>{purchaseSuccessToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Listing Modal */}
      <AnimatePresence>
        {isEditModalOpen && editingListing && (
          <div className="fixed inset-0 z-[125] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsEditModalOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-xl bg-slate-950 border border-amber-500/40 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-white/10 flex items-center justify-between bg-black/40 shrink-0">
                <div>
                  <span className="text-[9px] font-black text-amber-400 uppercase tracking-widest">Suq Al-Mubaraki Management</span>
                  <h3 className="text-lg md:text-xl font-black text-white">Edit Marketplace Listing</h3>
                </div>
                <button 
                  onClick={() => setIsEditModalOpen(false)} 
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                >
                  <X size={18}/>
                </button>
              </div>

              {/* Modal Form */}
              <div className="overflow-y-auto p-6 md:p-8 no-scrollbar space-y-6">
                <form onSubmit={handleSaveListingEdit} className="space-y-5">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Product Title *</label>
                    <input 
                      type="text" 
                      required
                      value={editProductForm.title || ''}
                      onChange={(e) => setEditProductForm({...editProductForm, title: e.target.value})}
                      className="w-full bg-black/50 border border-white/10 rounded-xl py-3 px-4 text-xs text-white outline-none focus:border-amber-400/60 font-bold"
                    />
                  </div>

                  {/* Pricing Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-emerald-400 uppercase tracking-widest px-1">Cash Price ($ USD)</label>
                      <input 
                        type="number" 
                        min="0"
                        step="0.01"
                        value={editProductForm.price ?? 0}
                        onChange={(e) => setEditProductForm({...editProductForm, price: parseFloat(e.target.value) || 0})}
                        className="w-full bg-black/50 border border-white/10 rounded-xl py-3 px-4 text-xs text-white outline-none focus:border-emerald-400/60 font-mono"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-amber-400 uppercase tracking-widest px-1">Noor Coins Price</label>
                      <input 
                        type="number" 
                        min="0"
                        step="1"
                        value={editProductForm.coinPrice ?? 0}
                        onChange={(e) => setEditProductForm({...editProductForm, coinPrice: parseInt(e.target.value, 10) || 0})}
                        className="w-full bg-black/50 border border-white/10 rounded-xl py-3 px-4 text-xs text-white outline-none focus:border-amber-400/60 font-mono"
                      />
                    </div>
                  </div>

                  {/* Category & Condition & City */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Supermarket Aisle</label>
                      <select 
                        value={editProductForm.category || 'Worship & Prayer'}
                        onChange={(e) => setEditProductForm({...editProductForm, category: e.target.value})}
                        className="w-full bg-black/50 border border-white/10 rounded-xl py-3 px-3 text-xs text-white outline-none focus:border-amber-400/50"
                      >
                        {SUPERMARKET_AISLES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Condition</label>
                      <select 
                        value={editProductForm.condition || 'New'}
                        onChange={(e) => setEditProductForm({...editProductForm, condition: e.target.value as any})}
                        className="w-full bg-black/50 border border-white/10 rounded-xl py-3 px-3 text-xs text-white outline-none focus:border-amber-400/50"
                      >
                        {['New', 'Like New', 'Good', 'Fair'].map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">City / Region</label>
                      <input 
                        type="text" 
                        value={editProductForm.cityLocation || ''}
                        onChange={(e) => setEditProductForm({...editProductForm, cityLocation: e.target.value})}
                        className="w-full bg-black/50 border border-white/10 rounded-xl py-3 px-3 text-xs text-white outline-none focus:border-amber-400/50"
                      />
                    </div>
                  </div>

                  {!editProductForm.isDigital && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Stock Available</label>
                        <input
                          type="number"
                          min="0"
                          value={editProductForm.stockCount ?? 25}
                          onChange={(e) => setEditProductForm({...editProductForm, stockCount: parseInt(e.target.value, 10) || 0})}
                          className="w-full bg-black/50 border border-white/10 rounded-xl py-3 px-3 text-xs text-white font-mono outline-none focus:border-amber-400/50"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">Unit Size / Label</label>
                        <input
                          type="text"
                          value={editProductForm.unitLabel || ''}
                          onChange={(e) => setEditProductForm({...editProductForm, unitLabel: e.target.value})}
                          placeholder="e.g. 1 kg box, 1 piece"
                          className="w-full bg-black/50 border border-white/10 rounded-xl py-3 px-3 text-xs text-white outline-none focus:border-amber-400/50"
                        />
                      </div>
                    </div>
                  )}

                  {/* Halal Certified Checkbox */}
                  <label className="flex items-center gap-2 p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!editProductForm.halalCertified}
                      onChange={(e) => setEditProductForm(prev => ({ ...prev, halalCertified: e.target.checked }))}
                      className="rounded accent-emerald-400"
                    />
                    <span className="text-xs text-emerald-300 font-bold">✓ Halal Certified & Ethically Sourced Standard</span>
                  </label>

                  {/* Digital download fields if digital */}
                  {editProductForm.isDigital && (
                    <div className="p-4 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 space-y-3">
                      <div className="space-y-1.5">
                        <label className="text-[9px] font-bold text-cyan-300 uppercase tracking-wider">
                          Download URL *
                        </label>
                        <input
                          type="url"
                          value={editProductForm.downloadUrl || ''}
                          onChange={(e) => setEditProductForm(prev => ({ ...prev, downloadUrl: e.target.value }))}
                          className="w-full bg-black/60 border border-cyan-500/30 rounded-xl py-2 px-3 text-xs text-white outline-none focus:border-cyan-400 font-mono"
                        />
                      </div>
                    </div>
                  )}

                  {/* Description */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Description *</label>
                    <textarea 
                      required
                      maxLength={4000}
                      rows={3}
                      value={editProductForm.description || ''}
                      onChange={(e) => setEditProductForm({...editProductForm, description: e.target.value})}
                      className="w-full bg-black/50 border border-white/10 rounded-2xl py-3 px-4 text-xs text-white outline-none focus:border-amber-400/50 resize-none leading-relaxed"
                    />
                  </div>

                  {/* Product Photos Editor */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                        Photos (All formats &amp; shapes supported)
                      </label>
                    </div>
                    {editImageError && (
                      <p className="text-[11px] text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-3 py-2">
                        {editImageError}
                      </p>
                    )}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {[0, 1, 2, 3].map((idx) => {
                        const isMain = idx === 0;
                        const val = isMain ? editProductForm.imageUrl : editProductForm.images[idx - 1];
                        const isBusy = processingEditSlot === idx;
                        return (
                          <div key={idx} className="space-y-1.5">
                            <div className="relative aspect-[4/3] rounded-xl overflow-hidden border border-dashed border-white/20 bg-black/50 flex items-center justify-center">
                              {isBusy ? (
                                <div className="w-4 h-4 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
                              ) : val ? (
                                <>
                                  <MarketImageFrame src={val} alt={`Photo ${idx + 1}`} iconSize={16} ambient />
                                  <button
                                    type="button"
                                    onClick={() => setEditSlotImage(idx, '')}
                                    aria-label="Remove photo"
                                    className="absolute top-1 right-1 w-6 h-6 rounded-md bg-black/75 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer z-20"
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                </>
                              ) : (
                                <div className="text-center text-slate-500 pointer-events-none">
                                  <ImageIcon size={15} className="mx-auto mb-0.5" />
                                  <span className="text-[9px] font-bold block">{isMain ? 'Cover' : `Photo ${idx + 1}`}</span>
                                </div>
                              )}
                              <input
                                type="file"
                                accept={MARKET_IMAGE_ACCEPT}
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  e.target.value = '';
                                  if (f) handleEditImageFile(f, idx);
                                }}
                                className="absolute inset-0 opacity-0 cursor-pointer z-10"
                                title="Upload or replace image"
                              />
                            </div>
                            <input
                              type="text"
                              inputMode="url"
                              value={val && val.startsWith('data:') ? '' : val || ''}
                              onChange={(e) => setEditSlotImage(idx, e.target.value)}
                              placeholder={val && val.startsWith('data:') ? 'Uploaded' : 'Image URL'}
                              className="w-full min-h-[30px] bg-black/50 border border-white/10 rounded-lg px-2 text-[10px] text-white outline-none focus:border-amber-400/50"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3 pt-4 border-t border-white/10">
                    <button 
                      type="button" 
                      onClick={() => setIsEditModalOpen(false)}
                      className="flex-1 py-3.5 rounded-2xl bg-white/5 hover:bg-white/10 text-slate-300 font-black text-xs uppercase tracking-wider transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="flex-1 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 text-black font-black text-xs uppercase tracking-widest shadow-xl shadow-amber-400/20 hover:scale-[1.02] active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                    >
                      <Check size={16} />
                      <span>Save Changes</span>
                    </button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Report / Flag Listing Modal */}
      <AnimatePresence>
        {flaggingListing && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-slate-900 border border-rose-500/30 rounded-3xl p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5 text-rose-400">
                  <div className="p-2 rounded-xl bg-rose-500/20">
                    <Flag size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-white">Report Listing</h3>
                    <p className="text-[11px] text-slate-400">Submit for admin review and moderation</p>
                  </div>
                </div>
                <button
                  onClick={() => setFlaggingListing(null)}
                  className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/5 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-3.5 rounded-2xl bg-black/40 border border-white/5 space-y-1">
                <p className="text-xs font-bold text-white line-clamp-1">{flaggingListing.title}</p>
                <p className="text-[10px] text-slate-400">Seller: {flaggingListing.sellerName} &bull; Category: {flaggingListing.category}</p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-300">Reason for Reporting:</label>
                <select
                  value={flagReasonText}
                  onChange={(e) => setFlagReasonText(e.target.value)}
                  className="w-full bg-black/50 border border-white/10 rounded-xl py-2.5 px-3 text-xs text-white outline-none focus:border-rose-400"
                >
                  <option value="Non-Halal / Forbidden Content">Non-Halal / Forbidden Item</option>
                  <option value="Fraud / Scam / Misleading Information">Fraud / Scam / Misleading Information</option>
                  <option value="Inappropriate Images or Description">Inappropriate Images or Description</option>
                  <option value="Counterfeit / Unauthorized Product">Counterfeit / Unauthorized Product</option>
                  <option value="Defective / Broken Download File">Defective / Broken Download File</option>
                  <option value="Other Policy Violation">Other Policy Violation</option>
                </select>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFlaggingListing(null)}
                  className="flex-1 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs uppercase tracking-wider transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isFlagSubmitting}
                  onClick={handleSubmitFlag}
                  className="flex-1 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs uppercase tracking-wider transition-all cursor-pointer shadow-lg shadow-rose-600/30 flex items-center justify-center gap-1.5"
                >
                  <Flag size={14} />
                  <span>{isFlagSubmitting ? 'Submitting...' : 'Submit Flag'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Coin Shop Modal */}
      <CoinShopModal
        isOpen={isCoinShopOpen}
        onClose={() => setIsCoinShopOpen(false)}
        currentUser={activeUser}
        currentHasanat={currentHasanat}
        onHasanatDeducted={onHasanatDeducted}
        onCoinsPurchased={() => {
          setUserCoins(getStoredCoins(activeUser));
        }}
      />

      {/* Universal Media Lightbox Expansion Modal */}
      <MediaLightboxModal
        isOpen={isLightboxOpen}
        onClose={() => setIsLightboxOpen(false)}
        media={lightboxMediaItems}
        initialIndex={lightboxIndex}
      />

      {/* Premium Seller Upgrade Gate Modal */}
      <AnimatePresence>
        {showPremiumSellerGate && (
          <div className="fixed inset-0 z-[210] flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-slate-950 border border-amber-500/40 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-400/30 text-amber-300 flex items-center justify-center shrink-0">
                    <Crown size={22} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-amber-400 uppercase tracking-widest">
                      {sellerTrial.canStartTrial ? `${SELLER_TRIAL_DAYS}-Day Free Seller Trial` : 'Seller Subscription Required'}
                    </p>
                    <h3 className="text-lg font-black text-white">Become a Verified Seller</h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPremiumSellerGate(false)}
                  className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/5 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">
                {sellerTrial.canStartTrial ? (
                  <>
                    Browsing and buying on Habibi Shop is always <strong className="text-white">free</strong>. Ready to sell? Open your storefront free for <strong className="text-white">{SELLER_TRIAL_DAYS} days</strong>, then continue with Sanctuary Pass.
                  </>
                ) : (
                  <>
                    Your {SELLER_TRIAL_DAYS}-day free seller trial has ended. Browsing and buying stay <strong className="text-white">free</strong>—upgrade to Sanctuary Pass to keep publishing and managing your storefront.
                  </>
                )}
              </p>

              <ul className="space-y-2 text-xs text-slate-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                  <span>Complete the Storefront Onboarding & Fulfillment Questionnaire</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                  <span>Set delivery countries, SLA time-bounds & optional partners</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                  <span>Receive supermarket cart orders, Noor Coins & WhatsApp leads</span>
                </li>
              </ul>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPremiumSellerGate(false)}
                  className="flex-1 min-h-[44px] rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 font-bold text-xs uppercase tracking-wider cursor-pointer"
                >
                  Keep Browsing
                </button>
                {sellerTrial.canStartTrial ? (
                  <button
                    type="button"
                    onClick={() => {
                      startSellerTrial(activeUser?.uid);
                      setSellerTrialTick((t) => t + 1);
                      setShowPremiumSellerGate(false);
                      navigate(mySellerProfile ? '/seller-hub?section=products&create=1' : '/seller-onboarding?next=create');
                    }}
                    className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg cursor-pointer"
                  >
                    Start Free Trial
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShowPremiumSellerGate(false);
                      onShowPremium?.();
                    }}
                    className="flex-1 min-h-[44px] rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg cursor-pointer"
                  >
                    Upgrade to Sell
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* In-UI Delete Confirmation Modal */}
      <AnimatePresence>
        {pendingDeleteListing && (
          <div className="fixed inset-0 z-[215] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-sm bg-slate-950 border border-rose-500/35 rounded-3xl p-6 shadow-2xl space-y-4 text-center"
            >
              <AlertTriangle size={28} className="text-rose-400 mx-auto" />
              <div className="space-y-1">
                <h4 className="text-base font-black text-white">Remove Product Listing?</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Are you sure you want to permanently remove <strong className="text-white">"{pendingDeleteListing.title}"</strong> from Suq Al-Mubaraki?
                </p>
              </div>
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingDeleteListing(null)}
                  className="flex-1 min-h-[42px] rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={executeConfirmDeleteListing}
                  className="flex-1 min-h-[42px] rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs cursor-pointer"
                >
                  Remove Item
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Seller Onboarding Questionnaire Modal */}
      <SellerQuestionnaireModal
        isOpen={showSellerQuestionnaire}
        onClose={() => {
          setShowSellerQuestionnaire(false);
          setPendingCreateAfterOnboarding(false);
        }}
        currentUser={activeUser}
        isPremiumUser={isEligibleSeller}
        isAdmin={isAdmin}
        existingProfile={mySellerProfile}
        onCompleted={(profile) => {
          setMySellerProfile(profile);
          setSellerProfilesMap((prev) => ({ ...prev, [profile.sellerId]: profile }));
          setShowSellerQuestionnaire(false);
          setPurchaseSuccessToast(`Storefront "${profile.storeName}" verified! You can now publish products.`);
          setTimeout(() => setPurchaseSuccessToast(null), 4000);
          if (pendingCreateAfterOnboarding) {
            setPendingCreateAfterOnboarding(false);
            navigate('/market/create');
          }
        }}
      />

      {/* Supermarket Cart & Checkout Slide-Over Drawer */}
      <MarketCartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        currentUser={activeUser}
        userCoins={userCoins}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={(listingId) => setCartItems((prev) => prev.filter((i) => i.listingId !== listingId))}
        onClearCart={() => setCartItems([])}
        onOrderCompleted={(summary) => {
          setUserCoins(getStoredCoins(activeUser));
          setListings((prev) =>
            prev.map((item) => {
              const upd = summary.stockUpdates.find((u) => u.listingId === item.id);
              if (!upd || item.isDigital) return item;
              return { ...item, stockCount: Math.max(0, (item.stockCount ?? 25) - upd.qty) };
            })
          );
          setPurchaseSuccessToast(
            `Order #${summary.orderId.slice(-6).toUpperCase()} placed! Track delivery in Orders.`
          );
          setTimeout(() => setPurchaseSuccessToast(null), 5000);
        }}
        onViewOrders={() => setActiveTab('orders')}
      />

      {/* Featured Storefront Banner Campaign Booking & Rates Modal */}
      <MarketPlacementModal
        isOpen={placementModalOpen}
        onClose={() => setPlacementModalOpen(false)}
        initialSlotId={placementModalSlot}
        initialTab={placementModalTab}
        pricing={placementPricing}
        activePlacements={activePlacements}
        currentUser={activeUser}
        sellerListings={myPlacementListingOptions}
        sellerStoreName={mySellerProfile?.storeName}
        isPaidPremium={isPaidPremiumSeller}
        isAdmin={isAdmin}
        onUpgradePremium={onShowPremium}
        onOpenCoinShop={() => {
          setPlacementModalOpen(false);
          setIsCoinShopOpen(true);
        }}
        onNotify={(msg) => {
          setPurchaseSuccessToast(msg);
          setTimeout(() => setPurchaseSuccessToast(null), 4500);
        }}
      />
    </div>
  );
}
