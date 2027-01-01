import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Gift,
  HeartHandshake,
  Home,
  Lock,
  Megaphone,
  Menu,
  Minus,
  Package,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Store,
  Tag,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { db, doc, getDoc } from '../lib/sanctuaryStore.ts';
import { auth } from '../lib/sanctuaryAuth.ts';
import { AdminConfigService } from '../services/adminConfigService.ts';
import { notificationService } from '../services/notificationService.ts';
import { useMarketCurrency } from '../services/currencyService.ts';
import {
  MarketplaceOrderRecord,
  SellerPayoutDetails,
  getLocalSellerPayout,
  hasAnyPayoutMethod,
  loadSellerPayout,
  subscribeMarketplaceOrders,
  toOrderTimeMs,
} from '../services/marketOrdersService.ts';
import {
  SEASONAL_BUNDLE_TEMPLATES,
  SeasonalBundleTemplate,
  SeasonalBundleTemplateId,
  SellerCampaign,
  SellerCampaignType,
  SellerComplianceRecord,
  SellerDiscount,
  SellerListingRecord,
  acceptSellerTermsOfSale,
  createSellerCampaign,
  createSellerDiscount,
  deleteSellerCampaign,
  deleteSellerDiscount,
  deleteSellerListing,
  exportRowsToCsv,
  getLocalSellerCompliance,
  incrementSellerCampaignStat,
  loadSellerCompliance,
  saveSellerCompliance,
  subscribeSellerCampaigns,
  subscribeSellerDiscounts,
  subscribeSellerListings,
  toggleSellerDiscount,
  toggleSellerListingVisibility,
  updateSellerCampaignStatus,
  updateSellerListingStock,
} from '../services/sellerHubService.ts';
import { SellerProfile, getLocalSellerProfile } from './SellerQuestionnaireModal.tsx';
import {
  SELLER_TRIAL_DAYS,
  getSellerTrialState,
  startSellerTrial,
} from '../services/sellerTrialService.ts';
import { CurrencySelector } from './CurrencySelector.tsx';
import { SellerRevenueChart } from './SellerRevenueChart.tsx';
import { SellerOrderDrawer } from './SellerOrderDrawer.tsx';
import SellerShareCardModal, { ShareCardSubject } from './SellerShareCardModal.tsx';
import {
  SellerTermsOfSaleModal,
  TERMS_OF_SALE_VERSION,
} from './SellerTermsOfSaleModal.tsx';
import ConfirmDialog from './ConfirmDialog.tsx';
import MarketCreateListingPage from './MarketCreateListingPage.tsx';
import MarketImageFrame from './MarketImageFrame.tsx';
import { MarketPlacementModal } from './MarketPlacementModal.tsx';
import { CountryPhoneInput } from './CountryPhoneInput.tsx';
import { trialService } from '../services/trialService.ts';
import {
  DEFAULT_PLACEMENT_PRICING,
  MarketPlacement,
  MarketPlacementPricing,
  MarketPlacementSlotId,
  getLowestTierPrice,
  getPlacementCountdown,
  pickActivePlacementForSlot,
  subscribeActivePlacements,
  subscribePlacementPricing,
  subscribeSellerPlacements,
} from '../services/marketPlacementsService.ts';

type SellerSection =
  | 'home'
  | 'orders'
  | 'products'
  | 'customers'
  | 'analytics'
  | 'marketing'
  | 'discounts'
  | 'verification';

type OrderFilterTab =
  | 'all'
  | 'open'
  | 'unfulfilled'
  | 'unpaid'
  | 'paid'
  | 'completed'
  | 'cancelled'
  | 'customers';

type ProductFilterTab = 'all' | 'active' | 'low_stock' | 'out_of_stock' | 'digital';
type CustomerFilterTab = 'all' | 'repeat' | 'pending_payment';

const VALID_SECTIONS: SellerSection[] = [
  'home',
  'orders',
  'products',
  'customers',
  'analytics',
  'marketing',
  'discounts',
  'verification',
];

const ORDERS_PER_PAGE = 8;

interface SellerHubViewProps {
  currentUser: any;
  isPremium: boolean;
  onShowPremium?: () => void;
}

const CommerceDoodles: React.FC = () => (
  <svg
    aria-hidden="true"
    viewBox="0 0 420 150"
    className="hidden md:block absolute right-4 top-2 bottom-2 w-[360px] lg:w-[420px] h-[calc(100%-16px)] pointer-events-none select-none opacity-45"
    fill="none"
  >
    {/* Soft ambient dots */}
    <circle cx="48" cy="24" r="3" fill="var(--color-brand-primary)" opacity="0.55" />
    <circle cx="152" cy="118" r="4" stroke="var(--color-brand-accent)" strokeWidth="1.4" opacity="0.65" />
    <circle cx="294" cy="28" r="3" fill="var(--color-brand-accent)" opacity="0.5" />
    <circle cx="384" cy="122" r="3.5" stroke="var(--color-brand-primary)" strokeWidth="1.4" opacity="0.55" />
    <circle cx="212" cy="18" r="2.5" fill="var(--color-brand-primary)" opacity="0.4" />

    {/* Cart doodle */}
    <g transform="translate(26 46) rotate(-10)" stroke="var(--color-brand-primary)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 2h6l3.4 16.5a2 2 0 0 0 2 1.5h13a2 2 0 0 0 2-1.6L31 7H9" fill="var(--color-brand-primary)" fillOpacity="0.08" />
      <circle cx="14" cy="25" r="2" fill="var(--color-brand-primary)" />
      <circle cx="26" cy="25" r="2" fill="var(--color-brand-primary)" />
    </g>

    {/* Receipt doodle */}
    <g transform="translate(106 20) rotate(12)" stroke="var(--color-brand-accent)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 2h22v28l-3.5-2.5L19 30l-4-2.5L11 30l-3.5-2.5L4 30V2z" fill="var(--color-brand-accent)" fillOpacity="0.08" />
      <line x1="9" y1="9" x2="21" y2="9" />
      <line x1="9" y1="14" x2="18" y2="14" />
      <line x1="9" y1="19" x2="20" y2="19" />
    </g>

    {/* Gift box doodle */}
    <g transform="translate(208 48) rotate(-8)" stroke="var(--color-brand-primary)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="14" width="28" height="22" rx="3" fill="var(--color-brand-primary)" fillOpacity="0.1" />
      <rect x="2" y="9" width="32" height="6" rx="2" fill="var(--color-brand-primary)" fillOpacity="0.08" />
      <line x1="18" y1="9" x2="18" y2="36" />
      <path d="M18 9c-4-7-10-4-7 0h7zm0 0c4-7 10-4 7 0h-7z" />
    </g>

    {/* Percent coin doodle */}
    <g transform="translate(310 38) rotate(10)" stroke="var(--color-brand-accent)" strokeWidth="1.4" strokeLinecap="round">
      <circle cx="18" cy="18" r="15" fill="var(--color-brand-accent)" fillOpacity="0.1" />
      <line x1="12" y1="24" x2="24" y2="12" />
      <circle cx="12.5" cy="12.5" r="2.2" />
      <circle cx="23.5" cy="23.5" r="2.2" />
    </g>

    {/* Basket doodle */}
    <g transform="translate(118 88) rotate(-6)" stroke="var(--color-brand-primary)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 14h28l-3 15a2 2 0 0 1-2 1.6H10a2 2 0 0 1-2-1.6L5 14z" fill="var(--color-brand-primary)" fillOpacity="0.08" />
      <path d="M11 14l5-9M27 14l-5-9" />
      <line x1="13" y1="20" x2="13" y2="25" />
      <line x1="19" y1="20" x2="19" y2="25" />
      <line x1="25" y1="20" x2="25" y2="25" />
    </g>

    {/* Discount tag doodle */}
    <g transform="translate(278 96) rotate(-14)" stroke="var(--color-brand-accent)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 10l9-8h15v14l-9 8L2 10z" fill="var(--color-brand-accent)" fillOpacity="0.08" />
      <circle cx="20" cy="8" r="1.8" fill="var(--color-brand-accent)" />
    </g>

    {/* Package doodle */}
    <g transform="translate(364 68) rotate(8)" stroke="var(--color-brand-primary)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 3l15 7.5v15L18 33 3 25.5v-15L18 3z" fill="var(--color-brand-primary)" fillOpacity="0.08" />
      <path d="M3 10.5L18 18l15-7.5M18 18v15" />
    </g>
  </svg>
);

export default function SellerHubView({
  currentUser,
  isPremium,
  onShowPremium,
}: SellerHubViewProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const activeUser = currentUser || auth.currentUser;
  const uid: string | undefined = activeUser?.uid;
  const isAdmin = AdminConfigService.isAdminUser(activeUser);
  const [sellerTrialTick, setSellerTrialTick] = useState(0);
  void sellerTrialTick;

  const { currencyCode, setCurrencyCode, format, isUsd, formatUsdRef } = useMarketCurrency();

  const [activeSection, setActiveSection] = useState<SellerSection>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showCreateListing, setShowCreateListing] = useState(false);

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
  const isPaidPremiumSeller = Boolean(isAdmin || trialService.isPaidPremiumPlan(activeUser));
  const [sellerPayout, setSellerPayout] = useState<SellerPayoutDetails | null>(() =>
    getLocalSellerPayout(uid)
  );
  const [compliance, setCompliance] = useState<SellerComplianceRecord | null>(() =>
    getLocalSellerCompliance(uid)
  );
  const [editingCompliance, setEditingCompliance] = useState(false);
  const [complianceDraft, setComplianceDraft] = useState<SellerComplianceRecord>({
    legalFullName: '',
    governmentIdType: 'National ID',
    governmentIdLast4: '',
    businessRegistration: '',
    taxId: '',
    emergencyPhone: '',
    complianceStatus: 'pending',
  });
  const [savingCompliance, setSavingCompliance] = useState(false);

  const [sellerOrders, setSellerOrders] = useState<MarketplaceOrderRecord[]>([]);
  const [listings, setListings] = useState<SellerListingRecord[]>([]);
  const [campaigns, setCampaigns] = useState<SellerCampaign[]>([]);
  const [discounts, setDiscounts] = useState<SellerDiscount[]>([]);
  const [placementPricing, setPlacementPricing] = useState<Record<MarketPlacementSlotId, MarketPlacementPricing>>(DEFAULT_PLACEMENT_PRICING);
  const [activePlacements, setActivePlacements] = useState<MarketPlacement[]>([]);
  const [myPlacements, setMyPlacements] = useState<MarketPlacement[]>([]);
  const [placementModalOpen, setPlacementModalOpen] = useState(false);
  const [placementModalSlot, setPlacementModalSlot] = useState<MarketPlacementSlotId>('hero_featured');
  const [placementModalTab, setPlacementModalTab] = useState<'rates' | 'book' | 'manage'>('rates');

  useEffect(() => {
    const unsubPricing = subscribePlacementPricing(setPlacementPricing);
    const unsubActive = subscribeActivePlacements(setActivePlacements);
    const unsubMine = subscribeSellerPlacements(uid, setMyPlacements);
    return () => {
      unsubPricing();
      unsubActive();
      unsubMine();
    };
  }, [uid]);

  // Global search & toast
  const [globalSearch, setGlobalSearch] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Notification permission state for real off-app Order Alerts toggle
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );
  const [requestingAlerts, setRequestingAlerts] = useState(false);

  // Orders view state
  const [orderTab, setOrderTab] = useState<OrderFilterTab>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderCountryFilter, setOrderCountryFilter] = useState('ALL');
  const [orderPage, setOrderPage] = useState(1);
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(new Set());
  const [activeOrderDrawer, setActiveOrderDrawer] = useState<MarketplaceOrderRecord | null>(null);

  // Products view state
  const [productTab, setProductTab] = useState<ProductFilterTab>('all');
  const [productSearch, setProductSearch] = useState('');
  const [deleteListingTarget, setDeleteListingTarget] = useState<SellerListingRecord | null>(null);
  const [deletingListing, setDeletingListing] = useState(false);

  // Customers view state
  const [customerTab, setCustomerTab] = useState<CustomerFilterTab>('all');
  const [customerSearch, setCustomerSearch] = useState('');

  // Analytics state
  const [analyticsDays, setAnalyticsDays] = useState<7 | 14 | 30>(14);

  // Marketing form state
  const [campTitle, setCampTitle] = useState('');
  const [campChannel, setCampChannel] = useState<SellerCampaign['channel']>('In-App Spotlight');
  const [campType, setCampType] = useState<SellerCampaignType>('bundle');
  const [campBundleTemplate, setCampBundleTemplate] = useState<SeasonalBundleTemplateId | ''>('');
  const [campDiscountPct, setCampDiscountPct] = useState('10');
  const [campCharityPct, setCampCharityPct] = useState('0');
  const [campMessage, setCampMessage] = useState('');
  const [campBudget, setCampBudget] = useState('25');
  const [campEndDate, setCampEndDate] = useState('');
  const [savingCamp, setSavingCamp] = useState(false);
  const [deleteCampTarget, setDeleteCampTarget] = useState<SellerCampaign | null>(null);
  const [shareCardSubject, setShareCardSubject] = useState<ShareCardSubject | null>(null);
  const [shareCardCampaignId, setShareCardCampaignId] = useState<string | null>(null);

  // Discounts form state
  const [discCode, setDiscCode] = useState('');
  const [discType, setDiscType] = useState<'percent' | 'fixed'>('percent');
  const [discValue, setDiscValue] = useState('10');
  const [discMinOrder, setDiscMinOrder] = useState('20');
  const [discMaxUses, setDiscMaxUses] = useState('50');
  const [discExpiresAt, setDiscExpiresAt] = useState('');
  const [savingDisc, setSavingDisc] = useState(false);
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [deleteDiscTarget, setDeleteDiscTarget] = useState<SellerDiscount | null>(null);

  // Terms modal
  const [termsModalOpen, setTermsModalOpen] = useState(false);
  const [termsReadOnly, setTermsReadOnly] = useState(false);
  const [savingTerms, setSavingTerms] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3600);
  };

  // Sync URL query params (?section=orders&create=1)
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const sec = params.get('section') as SellerSection | null;
    if (sec && VALID_SECTIONS.includes(sec)) {
      setActiveSection(sec);
    }
    if (params.get('create') === '1') {
      setActiveSection('products');
      setShowCreateListing(true);
    }
  }, [location.search]);

  // Show incoming route toast if any
  useEffect(() => {
    const state = location.state as { toast?: string } | null;
    if (state?.toast) {
      showToast(state.toast);
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
  }, [location.state, location.pathname, location.search, navigate]);

  const navigateSection = (sec: SellerSection, opts?: { create?: boolean; orderTab?: OrderFilterTab }) => {
    setActiveSection(sec);
    setMobileMenuOpen(false);
    if (opts?.orderTab) {
      setOrderTab(opts.orderTab);
      setOrderPage(1);
    }
    if (sec === 'products' && opts?.create) {
      setShowCreateListing(true);
    } else if (sec !== 'products') {
      setShowCreateListing(false);
    }
    const nextParams = new URLSearchParams();
    if (sec !== 'home') nextParams.set('section', sec);
    if (sec === 'products' && opts?.create) nextParams.set('create', '1');
    const searchStr = nextParams.toString();
    navigate(`/seller-hub${searchStr ? `?${searchStr}` : ''}`, { replace: true });
  };

  // Load seller profile, payout, and compliance
  useEffect(() => {
    if (!uid) {
      setSellerProfile(null);
      setSellerPayout(null);
      setCompliance(null);
      return;
    }

    const localProf = getLocalSellerProfile(uid);
    if (localProf) setSellerProfile(localProf);

    loadSellerPayout(uid).then((p) => {
      if (p) setSellerPayout(p);
    });

    loadSellerCompliance(uid).then((c) => {
      if (c) {
        setCompliance(c);
        setComplianceDraft(c);
      }
    });

    if (
      auth.currentUser &&
      !uid.startsWith('local_') &&
      !uid.startsWith('rest_') &&
      !uid.startsWith('guest_')
    ) {
      getDoc(doc(db, 'seller_profiles', auth.currentUser.uid))
        .then((snap) => {
          if (snap.exists()) {
            const data = snap.data() as SellerProfile;
            const normalized = { ...data, sellerId: snap.id };
            setSellerProfile(normalized);
            try {
              localStorage.setItem(`sanctuary_seller_profile_${uid}`, JSON.stringify(normalized));
            } catch {}
          }
        })
        .catch(() => {});
    }
  }, [uid]);

  // Real-time subscriptions: orders, listings, campaigns, discounts
  useEffect(() => {
    if (!uid) {
      setSellerOrders([]);
      setListings([]);
      setCampaigns([]);
      setDiscounts([]);
      return;
    }
    const unsubOrders = subscribeMarketplaceOrders(
      uid,
      () => {},
      (orders) => {
        setSellerOrders(orders);
        setActiveOrderDrawer((prev) =>
          prev ? orders.find((o) => o.orderId === prev.orderId) || prev : null
        );
      }
    );
    const unsubListings = subscribeSellerListings(uid, setListings);
    const unsubCampaigns = subscribeSellerCampaigns(uid, setCampaigns);
    const unsubDiscounts = subscribeSellerDiscounts(uid, setDiscounts);

    return () => {
      unsubOrders();
      unsubListings();
      unsubCampaigns();
      unsubDiscounts();
    };
  }, [uid]);

  // Live notification permission check
  const handleToggleOrderAlerts = async () => {
    if (notifPermission === 'unsupported') {
      showToast('Push notifications are not supported in this browser.');
      return;
    }
    if (notifPermission === 'granted') {
      showToast('Order alerts are active on this device.');
      return;
    }
    if (notifPermission === 'denied') {
      showToast('Notifications are blocked in browser/device settings. Enable them to receive order alerts.');
      return;
    }
    setRequestingAlerts(true);
    try {
      const granted = await notificationService.requestPermission();
      const next =
        typeof window !== 'undefined' && 'Notification' in window
          ? Notification.permission
          : granted
            ? 'granted'
            : 'denied';
      setNotifPermission(next);
      showToast(
        next === 'granted'
          ? 'Order alerts enabled! You will be alerted when buyers place or pay orders.'
          : 'Notifications were not enabled. You can enable them anytime in settings.'
      );
    } catch {
      showToast('Could not request notification permission right now.');
    } finally {
      setRequestingAlerts(false);
    }
  };

  // Derived metrics & pipeline counts
  const metrics = useMemo(() => {
    const validOrders = sellerOrders.filter((o) => o.status !== 'cancelled');
    const totalRevenueUsd = validOrders.reduce((sum, o) => sum + Number(o.totalUsd || 0), 0);
    const openOrders = validOrders.filter((o) => o.status !== 'completed');
    const unfulfilledOrders = validOrders.filter(
      (o) =>
        o.status === 'confirmed' ||
        o.status === 'processing' ||
        (o.status === 'shipped' && !o.sellerConfirmedDelivered)
    );
    const activeProducts = listings.filter(
      (l) => (l.status || 'active') !== 'hidden' && (l.isDigital || (l.stockCount ?? 0) > 0)
    );
    const customerKeys = new Set(
      validOrders.map((o) => o.buyerId || o.buyerPhone || o.buyerName).filter(Boolean)
    );

    const pipeline = {
      newCount: validOrders.filter((o) => o.status === 'confirmed').length,
      preparingCount: validOrders.filter((o) => o.status === 'processing').length,
      shippedCount: validOrders.filter(
        (o) => o.status === 'shipped' || o.status === 'ready_to_pay'
      ).length,
      paymentSentCount: validOrders.filter((o) => o.status === 'payment_sent').length,
      completedCount: validOrders.filter((o) => o.status === 'completed').length,
    };

    return {
      totalRevenueUsd,
      openCount: openOrders.length,
      unfulfilledCount: unfulfilledOrders.length,
      activeProductsCount: activeProducts.length,
      customersCount: customerKeys.size,
      pipeline,
    };
  }, [sellerOrders, listings]);

  const termsUpToDate = Boolean(
    sellerProfile?.termsOfSaleAccepted &&
      sellerProfile?.termsOfSaleVersion === TERMS_OF_SALE_VERSION
  );

  // Countries list for Orders filter
  const orderCountries = useMemo(() => {
    const set = new Set<string>();
    sellerOrders.forEach((o) => {
      if (o.deliveryCountry) set.add(o.deliveryCountry);
    });
    return Array.from(set).sort();
  }, [sellerOrders]);

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    const q = (orderSearch || globalSearch).trim().toLowerCase();
    return sellerOrders.filter((o) => {
      if (orderCountryFilter !== 'ALL' && o.deliveryCountry !== orderCountryFilter) return false;
      switch (orderTab) {
        case 'open':
          if (o.status === 'completed' || o.status === 'cancelled') return false;
          break;
        case 'unfulfilled':
          if (!['confirmed', 'processing'].includes(o.status)) return false;
          break;
        case 'unpaid':
          if (o.buyerMarkedPaid || o.status === 'completed' || o.status === 'cancelled') return false;
          break;
        case 'paid':
          if (!o.buyerMarkedPaid && o.status !== 'payment_sent' && o.status !== 'completed') return false;
          break;
        case 'completed':
          if (o.status !== 'completed') return false;
          break;
        case 'cancelled':
          if (o.status !== 'cancelled') return false;
          break;
        default:
          break;
      }
      if (!q) return true;
      const haystack = [
        o.orderId,
        o.buyerName,
        o.buyerPhone,
        o.deliveryCountry,
        o.deliveryCity,
        o.paymentReference,
        ...(o.items || []).map((it) => it.title),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [sellerOrders, orderTab, orderSearch, globalSearch, orderCountryFilter]);

  const totalOrderPages = Math.max(1, Math.ceil(filteredOrders.length / ORDERS_PER_PAGE));
  const pagedOrders = useMemo(() => {
    const clamped = Math.min(orderPage, totalOrderPages);
    const start = (clamped - 1) * ORDERS_PER_PAGE;
    return filteredOrders.slice(start, start + ORDERS_PER_PAGE);
  }, [filteredOrders, orderPage, totalOrderPages]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    const q = (productSearch || globalSearch).trim().toLowerCase();
    return listings.filter((item) => {
      const stock = item.isDigital ? 999 : Number(item.stockCount ?? 0);
      const status = item.status || 'active';
      switch (productTab) {
        case 'active':
          if (status === 'hidden') return false;
          break;
        case 'low_stock':
          if (item.isDigital || stock <= 0 || stock > 5) return false;
          break;
        case 'out_of_stock':
          if (item.isDigital || stock > 0) return false;
          break;
        case 'digital':
          if (!item.isDigital) return false;
          break;
        default:
          break;
      }
      if (!q) return true;
      return `${item.title} ${item.category || ''} ${item.aisle || ''}`.toLowerCase().includes(q);
    });
  }, [listings, productTab, productSearch, globalSearch]);

  // Derived Customers directory
  const customers = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        phone: string;
        country: string;
        ordersCount: number;
        totalSpentUsd: number;
        pendingPayment: boolean;
        lastOrderMs: number;
      }
    >();

    for (const o of sellerOrders) {
      if (o.status === 'cancelled') continue;
      const key = o.buyerId || o.buyerPhone || o.buyerName || o.orderId;
      const ms = toOrderTimeMs(o.createdAt);
      const existing = map.get(key);
      if (existing) {
        existing.ordersCount += 1;
        existing.totalSpentUsd += Number(o.totalUsd || 0);
        existing.pendingPayment = existing.pendingPayment || (!o.buyerMarkedPaid && o.status !== 'completed');
        if (ms > existing.lastOrderMs) existing.lastOrderMs = ms;
        if (!existing.phone && o.buyerPhone) existing.phone = o.buyerPhone;
        if (!existing.country && o.deliveryCountry) existing.country = o.deliveryCountry;
      } else {
        map.set(key, {
          key,
          name: o.buyerName || 'Customer',
          phone: o.buyerPhone || '',
          country: o.deliveryCountry || '—',
          ordersCount: 1,
          totalSpentUsd: Number(o.totalUsd || 0),
          pendingPayment: !o.buyerMarkedPaid && o.status !== 'completed',
          lastOrderMs: ms,
        });
      }
    }

    const q = (customerSearch || globalSearch).trim().toLowerCase();
    return Array.from(map.values())
      .filter((c) => {
        if (customerTab === 'repeat' && c.ordersCount < 2) return false;
        if (customerTab === 'pending_payment' && !c.pendingPayment) return false;
        if (!q) return true;
        return `${c.name} ${c.phone} ${c.country}`.toLowerCase().includes(q);
      })
      .sort((a, b) => b.totalSpentUsd - a.totalSpentUsd);
  }, [sellerOrders, customerTab, customerSearch, globalSearch]);

  // Analytics breakdowns
  const analyticsBreakdown = useMemo(() => {
    const valid = sellerOrders.filter((o) => o.status !== 'cancelled');
    const cancelledCount = sellerOrders.filter((o) => o.status === 'cancelled').length;
    const totalCount = Math.max(1, sellerOrders.length);
    const statusCounts: { label: string; count: number; colorClass: string }[] = [
      { label: 'New', count: metrics.pipeline.newCount, colorClass: 'bg-brand-accent' },
      { label: 'Preparing', count: metrics.pipeline.preparingCount, colorClass: 'bg-sky-400' },
      { label: 'Shipped', count: metrics.pipeline.shippedCount, colorClass: 'bg-indigo-400' },
      { label: 'Payment Sent', count: metrics.pipeline.paymentSentCount, colorClass: 'bg-amber-400' },
      { label: 'Completed', count: metrics.pipeline.completedCount, colorClass: 'bg-emerald-400' },
      { label: 'Cancelled', count: cancelledCount, colorClass: 'bg-rose-400' },
    ];

    const byCountryMap = new Map<string, { country: string; revenueUsd: number; orders: number }>();
    const byProductMap = new Map<string, { title: string; units: number; revenueUsd: number }>();
    for (const o of valid) {
      const country = o.deliveryCountry || 'Unknown';
      const cEntry = byCountryMap.get(country) || { country, revenueUsd: 0, orders: 0 };
      cEntry.revenueUsd += Number(o.totalUsd || 0);
      cEntry.orders += 1;
      byCountryMap.set(country, cEntry);

      for (const item of o.items || []) {
        const key = item.listingId || item.title;
        const pEntry = byProductMap.get(key) || { title: item.title, units: 0, revenueUsd: 0 };
        pEntry.units += Number(item.quantity || 1);
        pEntry.revenueUsd += Number(item.price || 0) * Number(item.quantity || 1);
        byProductMap.set(key, pEntry);
      }
    }

    return {
      totalCount,
      statusCounts,
      countries: Array.from(byCountryMap.values())
        .sort((a, b) => b.revenueUsd - a.revenueUsd)
        .slice(0, 6),
      topProducts: Array.from(byProductMap.values())
        .sort((a, b) => b.revenueUsd - a.revenueUsd)
        .slice(0, 6),
    };
  }, [sellerOrders, metrics.pipeline]);

  const handleAcceptTerms = async () => {
    if (!uid) return;
    setSavingTerms(true);
    try {
      const payload = await acceptSellerTermsOfSale(uid);
      setSellerProfile((prev) => (prev ? { ...prev, ...payload } : prev));
      setTermsModalOpen(false);
      showToast(`Terms & Conditions of Sale (${TERMS_OF_SALE_VERSION}) accepted.`);
    } finally {
      setSavingTerms(false);
    }
  };

  const applyBundleTemplate = (tpl: SeasonalBundleTemplate) => {
    const end = new Date();
    end.setDate(end.getDate() + tpl.suggestedDays);
    setCampTitle(tpl.name);
    setCampType('bundle');
    setCampBundleTemplate(tpl.id);
    setCampDiscountPct(String(tpl.suggestedDiscountPct));
    setCampCharityPct(String(tpl.suggestedCharityPct));
    setCampMessage(tpl.defaultMessage);
    setCampEndDate(end.toISOString().slice(0, 10));
    setCampChannel('WhatsApp Broadcast');
  };

  const formatCountdownLabel = (endDate?: string): string => {
    if (!endDate) return '';
    const endMs = new Date(`${endDate}T23:59:59`).getTime();
    if (!Number.isFinite(endMs)) return '';
    const diff = endMs - Date.now();
    if (diff <= 0) return 'Ended';
    const days = Math.floor(diff / 86_400_000);
    const hours = Math.floor((diff % 86_400_000) / 3_600_000);
    return days > 0 ? `${days}d ${hours}h left` : `${hours}h left`;
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !campTitle.trim() || !campMessage.trim()) return;
    setSavingCamp(true);
    try {
      const charityPct = Math.max(0, Math.min(100, parseInt(campCharityPct, 10) || 0));
      const discPct = Math.max(0, Math.min(80, parseInt(campDiscountPct, 10) || 0));
      const resolvedType: SellerCampaignType =
        campType === 'bundle'
          ? 'bundle'
          : charityPct > 0
            ? 'barakah_charity'
            : campChannel === 'WhatsApp Broadcast'
              ? 'whatsapp_card'
              : campType;
      const created = await createSellerCampaign(uid, {
        title: campTitle,
        channel: campChannel,
        campaignType: resolvedType,
        bundleTemplate: campBundleTemplate,
        discountPercent: discPct,
        charityPledgePct: charityPct,
        message: campMessage,
        budgetUsd: parseFloat(campBudget) || 0,
        status: 'active',
        startDate: new Date().toISOString().slice(0, 10),
        endDate: campEndDate,
      });
      setCampTitle('');
      setCampMessage('');
      setCampEndDate('');
      setCampBundleTemplate('');
      setCampDiscountPct('10');
      setCampCharityPct('0');
      showToast('Campaign launched.');
      if (campChannel === 'WhatsApp Broadcast') {
        setShareCardCampaignId(created.id);
        setShareCardSubject({
          title: created.title,
          message: created.message,
          storeName: sellerProfile?.storeName || currentUser?.displayName || 'Habibi Seller',
          discountPercent: created.discountPercent,
          bundleLabel: created.campaignType === 'bundle' ? 'Seasonal Bundle' : undefined,
          charityPledgePct: created.charityPledgePct,
          endDate: created.endDate,
          trackingCode: created.id.slice(-6).toUpperCase(),
        });
      }
    } catch {
      showToast('Could not create campaign right now.');
    } finally {
      setSavingCamp(false);
    }
  };

  const handleCreateDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !discCode.trim()) return;
    setSavingDisc(true);
    try {
      await createSellerDiscount(uid, {
        code: discCode,
        type: discType,
        value: parseFloat(discValue) || 5,
        minOrderUsd: parseFloat(discMinOrder) || 0,
        maxUses: parseInt(discMaxUses, 10) || 50,
        active: true,
        expiresAt: discExpiresAt,
      });
      setDiscCode('');
      setDiscExpiresAt('');
      showToast('Discount code created.');
    } catch {
      showToast('Could not create discount code right now.');
    } finally {
      setSavingDisc(false);
    }
  };

  const handleSaveCompliance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid) return;
    setSavingCompliance(true);
    try {
      const saved = await saveSellerCompliance(uid, complianceDraft);
      setCompliance(saved);
      setEditingCompliance(false);
      showToast('Private compliance details saved securely.');
    } catch {
      showToast('Could not save compliance details right now.');
    } finally {
      setSavingCompliance(false);
    }
  };

  const navItems: { id: SellerSection; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'home', label: 'Home', icon: <Home size={18} /> },
    {
      id: 'orders',
      label: 'Orders',
      icon: <ShoppingBag size={18} />,
      badge: metrics.unfulfilledCount > 0 ? metrics.unfulfilledCount : undefined,
    },
    { id: 'products', label: 'Products', icon: <Package size={18} /> },
    { id: 'customers', label: 'Customers', icon: <Users size={18} /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={18} /> },
    { id: 'marketing', label: 'Marketing', icon: <Megaphone size={18} /> },
    { id: 'discounts', label: 'Discounts', icon: <Tag size={18} /> },
    { id: 'verification', label: 'Verification', icon: <ShieldCheck size={18} /> },
  ];

  const getStatusColorClass = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-emerald-400';
      case 'payment_sent':
      case 'ready_to_pay':
        return 'text-sky-400';
      case 'shipped':
        return 'text-indigo-400';
      case 'processing':
        return 'text-amber-400';
      case 'cancelled':
        return 'text-rose-400';
      default:
        return 'text-brand-accent';
    }
  };

  const renderSoftAccessBanner = () => {
    if (!activeUser) {
      return (
        <div className="rounded-2xl border border-brand-border bg-brand-sidebar p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Lock size={19} className="text-brand-accent shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-app-text">Sign in to manage your storefront</p>
              <p className="text-xs text-app-text-muted mt-0.5">
                Browse Habibi Shop freely, or sign in with a Premium account to sell and track orders.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/home')}
            className="min-h-[40px] px-4 rounded-xl bg-brand-primary text-on-primary text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign in
          </button>
        </div>
      );
    }

    if (!isEligibleSeller) {
      return (
        <div className="rounded-2xl border border-brand-border bg-brand-sidebar p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <Crown size={19} className="text-brand-accent shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-app-text">
                {sellerTrial.canStartTrial
                  ? `Start selling free for ${SELLER_TRIAL_DAYS} days`
                  : 'Free seller trial ended — upgrade to keep selling'}
              </p>
              <p className="text-xs text-app-text-muted mt-0.5">
                {sellerTrial.canStartTrial
                  ? `Browsing Habibi Shop is always free. Activate your ${SELLER_TRIAL_DAYS}-day free seller trial to list products, run campaigns, and manage orders.`
                  : 'Browsing Habibi Shop stays free. Upgrade to Sanctuary Pass to continue selling and managing orders here.'}
              </p>
            </div>
          </div>
          {sellerTrial.canStartTrial ? (
            <button
              type="button"
              onClick={() => {
                startSellerTrial(uid);
                setSellerTrialTick((t) => t + 1);
                showToast(`${SELLER_TRIAL_DAYS}-day free seller trial started!`);
              }}
              className="min-h-[40px] px-4 rounded-xl bg-emerald-400 text-slate-950 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start {SELLER_TRIAL_DAYS}-Day Trial
            </button>
          ) : (
            <button
              type="button"
              onClick={() => (onShowPremium ? onShowPremium() : navigate('/premium'))}
              className="min-h-[40px] px-4 rounded-xl bg-brand-primary text-on-primary text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Upgrade to Sell
            </button>
          )}
        </div>
      );
    }

    if (sellerTrial.trialActive) {
      return (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <p className="text-emerald-200 font-medium">
            Free seller trial · <strong className="text-white">{sellerTrial.daysRemaining} day{sellerTrial.daysRemaining === 1 ? '' : 's'} left</strong> before Sanctuary Pass is required to keep selling.
          </p>
          <button
            type="button"
            onClick={() => (onShowPremium ? onShowPremium() : navigate('/premium'))}
            className="text-emerald-300 font-semibold hover:underline self-start sm:self-auto cursor-pointer whitespace-nowrap"
          >
            Upgrade now
          </button>
        </div>
      );
    }

    if (!sellerProfile) {
      return (
        <div className="rounded-2xl border border-brand-border bg-brand-sidebar p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ClipboardCheck size={19} className="text-brand-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-app-text">Complete your seller profile</p>
              <p className="text-xs text-app-text-muted mt-0.5">
                Finish the 12-section storefront questionnaire once to unlock live listings and two-way protected payouts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/seller-onboarding')}
            className="min-h-[40px] px-4 rounded-xl bg-brand-primary text-on-primary text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open Questionnaire
          </button>
        </div>
      );
    }

    return null;
  };

  const renderTermsReminderBanner = () => {
    if (!isEligibleSeller || !sellerProfile || termsUpToDate) return null;
    return (
      <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <FileText size={18} className="text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-app-text">
              Action required: Accept updated Terms &amp; Conditions of Sale ({TERMS_OF_SALE_VERSION})
            </p>
            <p className="text-xs text-app-text-muted mt-0.5">
              Review authenticity, Halal standards, fulfillment rules, and enforcement policies before publishing new items.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setTermsReadOnly(false);
            setTermsModalOpen(true);
          }}
          className="min-h-[38px] px-4 rounded-xl bg-brand-primary text-on-primary text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
        >
          Review &amp; Accept
        </button>
      </div>
    );
  };

  const renderOrdersSection = () => {
    const tabs: { id: OrderFilterTab; label: string }[] = [
      { id: 'all', label: 'All Orders' },
      { id: 'open', label: 'Open' },
      { id: 'unfulfilled', label: 'Unfulfilled' },
      { id: 'unpaid', label: 'Unpaid' },
      { id: 'paid', label: 'Paid Orders' },
      { id: 'completed', label: 'Completed' },
      { id: 'cancelled', label: 'Cancelled' },
      { id: 'customers', label: 'Customers' },
    ];

    const allVisibleSelected =
      pagedOrders.length > 0 && pagedOrders.every((o) => selectedOrderIds.has(o.orderId));

    return (
      <div className="space-y-5">
        {/* Underlined horizontal tabs matching reference */}
        <div className="border-b border-brand-border overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-6 min-w-max">
            {tabs.map((tab) => {
              const active = orderTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (tab.id === 'customers') {
                      navigateSection('customers');
                      return;
                    }
                    setOrderTab(tab.id);
                    setOrderPage(1);
                  }}
                  className={`pb-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-brand-primary text-app-text'
                      : 'border-transparent text-app-text-muted hover:text-app-text'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bordered Table Card */}
        <div className="rounded-2xl border border-brand-border bg-brand-sidebar/90 overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 border-b border-brand-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-app-text-dim"
                />
                <input
                  type="text"
                  value={orderSearch}
                  onChange={(e) => {
                    setOrderSearch(e.target.value);
                    setOrderPage(1);
                  }}
                  placeholder="Search orders, buyers, ref..."
                  className="w-full h-9 pl-9 pr-3 rounded-lg bg-brand-depth border border-brand-border text-xs text-app-text placeholder:text-app-text-dim outline-none focus:border-brand-primary"
                />
              </div>

              <select
                value={orderCountryFilter}
                onChange={(e) => {
                  setOrderCountryFilter(e.target.value);
                  setOrderPage(1);
                }}
                aria-label="Filter orders by delivery country"
                className="h-9 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs text-app-text outline-none focus:border-brand-primary"
              >
                <option value="ALL">All countries</option>
                {orderCountries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  exportRowsToCsv(
                    'habibi-shop-orders-usd.csv',
                    ['Order ID', 'Date', 'Customer', 'Phone', 'Country', 'Payment Status', 'Fulfillment Status', 'Total (USD)', 'Payment Reference'],
                    filteredOrders.map((o) => [
                      o.orderId,
                      new Date(toOrderTimeMs(o.createdAt) || Date.now()).toISOString(),
                      o.buyerName || '',
                      o.buyerPhone || '',
                      o.deliveryCountry || '',
                      o.buyerMarkedPaid ? 'Paid' : 'Unpaid',
                      o.status,
                      Number(o.totalUsd || 0).toFixed(2),
                      o.paymentReference || '',
                    ])
                  );
                  showToast('Orders exported to CSV (USD).');
                }}
                className="h-9 px-3 rounded-lg border border-brand-border bg-brand-depth hover:bg-white/10 text-xs font-medium text-app-text inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download size={14} />
                <span>Download CSV</span>
              </button>
            </div>

            {/* Pagination */}
            <div className="flex items-center gap-2 text-xs text-app-text-muted shrink-0">
              <button
                type="button"
                disabled={orderPage <= 1}
                onClick={() => setOrderPage((p) => Math.max(1, p - 1))}
                aria-label="Previous orders page"
                className="w-8 h-8 rounded-lg border border-brand-border bg-brand-depth flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="font-mono tabular-nums">
                Page {Math.min(orderPage, totalOrderPages)} of {totalOrderPages}
              </span>
              <button
                type="button"
                disabled={orderPage >= totalOrderPages}
                onClick={() => setOrderPage((p) => Math.min(totalOrderPages, p + 1))}
                aria-label="Next orders page"
                className="w-8 h-8 rounded-lg border border-brand-border bg-brand-depth flex items-center justify-center disabled:opacity-35 cursor-pointer"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          {pagedOrders.length === 0 ? (
            <div className="py-16 px-6 text-center space-y-2">
              <ShoppingBag size={30} className="text-app-text-dim mx-auto opacity-60" />
              <p className="text-sm font-semibold text-app-text">No matching orders</p>
              <p className="text-xs text-app-text-muted">
                Orders placed for your listings appear here in real time.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-brand-border text-[11px] font-semibold uppercase tracking-wider text-app-text-dim bg-brand-depth/40">
                      <th className="py-3 px-4 w-10">
                        <input
                          type="checkbox"
                          checked={allVisibleSelected}
                          onChange={(e) => {
                            const next = new Set(selectedOrderIds);
                            if (e.target.checked) {
                              pagedOrders.forEach((o) => next.add(o.orderId));
                            } else {
                              pagedOrders.forEach((o) => next.delete(o.orderId));
                            }
                            setSelectedOrderIds(next);
                          }}
                          aria-label="Select all visible orders"
                          className="rounded accent-[var(--color-brand-primary)] cursor-pointer"
                        />
                      </th>
                      <th className="py-3 px-4 border-l border-brand-border/50">Order</th>
                      <th className="py-3 px-4 border-l border-brand-border/50">Date</th>
                      <th className="py-3 px-4 border-l border-brand-border/50">Customer</th>
                      <th className="py-3 px-4 border-l border-brand-border/50">Payment</th>
                      <th className="py-3 px-4 border-l border-brand-border/50">Fulfillment</th>
                      <th className="py-3 px-4 border-l border-brand-border/50 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border/60 text-xs">
                    {pagedOrders.map((o) => {
                      const ms = toOrderTimeMs(o.createdAt);
                      const dLabel = ms
                        ? new Date(ms).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })
                        : '—';
                      const tLabel = ms
                        ? new Date(ms).toLocaleTimeString(undefined, {
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : '';
                      const selected = selectedOrderIds.has(o.orderId);
                      return (
                        <tr
                          key={o.orderId}
                          onClick={() => setActiveOrderDrawer(o)}
                          className="hover:bg-white/[0.04] transition-colors cursor-pointer"
                        >
                          <td
                            className="py-3.5 px-4"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={(e) => {
                                const next = new Set(selectedOrderIds);
                                if (e.target.checked) next.add(o.orderId);
                                else next.delete(o.orderId);
                                setSelectedOrderIds(next);
                              }}
                              aria-label={`Select order ${o.orderId}`}
                              className="rounded accent-[var(--color-brand-primary)] cursor-pointer"
                            />
                          </td>
                          <td className="py-3.5 px-4 border-l border-brand-border/40 font-mono font-semibold text-brand-primary tabular-nums whitespace-nowrap">
                            #{o.orderId.slice(-6).toUpperCase()}
                          </td>
                          <td className="py-3.5 px-4 border-l border-brand-border/40 text-app-text-muted whitespace-nowrap">
                            <span className="block">{dLabel}</span>
                            {tLabel && <span className="text-[11px] text-app-text-dim">{tLabel}</span>}
                          </td>
                          <td className="py-3.5 px-4 border-l border-brand-border/40 text-app-text">
                            <span className="font-medium block truncate max-w-[180px]">
                              {o.buyerName || 'Customer'}
                            </span>
                            <span className="text-[11px] text-app-text-dim">
                              {o.deliveryCountry || 'Digital'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 border-l border-brand-border/40 whitespace-nowrap font-medium">
                            <span className={o.buyerMarkedPaid || o.status === 'completed' ? 'text-emerald-400' : 'text-amber-400'}>
                              {o.status === 'completed'
                                ? 'Verified'
                                : o.buyerMarkedPaid
                                  ? 'Payment Sent'
                                  : 'Unpaid'}
                            </span>
                          </td>
                          <td className={`py-3.5 px-4 border-l border-brand-border/40 whitespace-nowrap font-medium capitalize ${getStatusColorClass(o.status)}`}>
                            {o.status.replace(/_/g, ' ')}
                          </td>
                          <td className="py-3.5 px-4 border-l border-brand-border/40 text-right font-mono tabular-nums whitespace-nowrap">
                            <span className="font-semibold text-app-text block">
                              {format(Number(o.totalUsd || 0))}
                            </span>
                            {!isUsd && (
                              <span className="text-[10px] text-app-text-dim">
                                {formatUsdRef(Number(o.totalUsd || 0))}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-brand-border">
                {pagedOrders.map((o) => (
                  <button
                    key={o.orderId}
                    type="button"
                    onClick={() => setActiveOrderDrawer(o)}
                    className="w-full p-4 text-left space-y-2 hover:bg-white/[0.04] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-brand-primary tabular-nums">
                        #{o.orderId.slice(-6).toUpperCase()}
                      </span>
                      <span className={`text-xs font-semibold capitalize ${getStatusColorClass(o.status)}`}>
                        {o.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-app-text truncate">
                        {o.buyerName || 'Customer'}
                      </span>
                      <span className="font-mono font-semibold text-app-text tabular-nums shrink-0">
                        {format(Number(o.totalUsd || 0))}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-app-text-dim">
                      <span>{o.deliveryCountry || 'Digital'}</span>
                      <span>
                        {o.buyerMarkedPaid || o.status === 'completed' ? 'Paid' : 'Unpaid'}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  const renderProductsSection = () => {
    if (showCreateListing) {
      return (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-brand-border">
            <div>
              <h2 className="text-lg font-bold text-app-text">Add a new product</h2>
              <p className="text-xs text-app-text-muted">
                Listings publish straight into Habibi Shop once you confirm the Terms &amp; Conditions of Sale.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateSection('products')}
              className="min-h-[38px] px-3.5 rounded-xl border border-brand-border bg-brand-depth text-xs font-semibold text-app-text hover:bg-white/10 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <ArrowLeft size={14} />
              <span>Back to Products</span>
            </button>
          </div>

          <div className="rounded-2xl border border-brand-border bg-brand-sidebar/80 p-4 sm:p-6">
            <MarketCreateListingPage
              embedded
              currentUser={currentUser}
              isPremium={isPremium}
              onShowPremium={onShowPremium}
              onOpenTerms={() => {
                setTermsReadOnly(false);
                setTermsModalOpen(true);
              }}
              onCancel={() => navigateSection('products')}
              onPublished={() => {
                navigateSection('products');
                showToast('Product published and live in Habibi Shop.');
              }}
            />
          </div>
        </div>
      );
    }

    const tabs: { id: ProductFilterTab; label: string }[] = [
      { id: 'all', label: 'All' },
      { id: 'active', label: 'Active' },
      { id: 'low_stock', label: 'Low Stock' },
      { id: 'out_of_stock', label: 'Out of Stock' },
      { id: 'digital', label: 'Digital' },
    ];

    return (
      <div className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-brand-border pb-2">
          <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setProductTab(tab.id)}
                className={`pb-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  productTab === tab.id
                    ? 'border-brand-primary text-app-text'
                    : 'border-transparent text-app-text-muted hover:text-app-text'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isEligibleSeller) {
                onShowPremium?.();
                return;
              }
              navigateSection('products', { create: true });
            }}
            className="min-h-[38px] px-4 rounded-xl bg-brand-primary text-on-primary text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto shrink-0"
          >
            <Plus size={15} />
            <span>Add Product</span>
          </button>
        </div>

        <div className="rounded-2xl border border-brand-border bg-brand-sidebar/90 overflow-hidden">
          <div className="p-4 border-b border-brand-border flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-text-dim" />
              <input
                type="text"
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                placeholder="Search products or aisles..."
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-brand-depth border border-brand-border text-xs text-app-text placeholder:text-app-text-dim outline-none focus:border-brand-primary"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                exportRowsToCsv(
                  'habibi-shop-products-usd.csv',
                  ['ID', 'Title', 'Aisle', 'Type', 'Price (USD)', 'Stock', 'Status'],
                  filteredProducts.map((p) => [
                    p.id,
                    p.title,
                    p.aisle || p.category || '',
                    p.isDigital ? 'Digital' : 'Physical',
                    Number(p.price || 0).toFixed(2),
                    p.isDigital ? 'Unlimited' : Number(p.stockCount ?? 0),
                    p.status || 'active',
                  ])
                );
                showToast('Products exported to CSV (USD).');
              }}
              className="h-9 px-3 rounded-lg border border-brand-border bg-brand-depth hover:bg-white/10 text-xs font-medium text-app-text inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download size={14} />
              <span>Export CSV</span>
            </button>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="py-16 px-6 text-center space-y-3">
              <Package size={30} className="text-app-text-dim mx-auto opacity-60" />
              <p className="text-sm font-semibold text-app-text">No products here yet</p>
              <p className="text-xs text-app-text-muted max-w-xs mx-auto">
                Publish your first physical product or digital download directly inside Seller Hub.
              </p>
            </div>
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-brand-border text-[11px] font-semibold uppercase tracking-wider text-app-text-dim bg-brand-depth/40">
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4 border-l border-brand-border/50">Price</th>
                      <th className="py-3 px-4 border-l border-brand-border/50">Stock</th>
                      <th className="py-3 px-4 border-l border-brand-border/50">Visibility</th>
                      <th className="py-3 px-4 border-l border-brand-border/50 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-border/60 text-xs">
                    {filteredProducts.map((item) => {
                      const hidden = item.status === 'hidden';
                      const stock = Number(item.stockCount ?? 0);
                      return (
                        <tr key={item.id} className="hover:bg-white/[0.03]">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-11 h-11 rounded-lg bg-brand-depth border border-brand-border overflow-hidden shrink-0">
                                <MarketImageFrame
                                  src={item.imageUrl}
                                  alt={item.title}
                                  iconSize={16}
                                  ambient
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-app-text truncate max-w-[240px]">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-app-text-dim">
                                  {item.aisle || item.category || 'General'} ·{' '}
                                  {item.isDigital ? 'Digital' : 'Physical'}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 border-l border-brand-border/40 font-mono tabular-nums whitespace-nowrap">
                            <span className="font-semibold text-app-text block">
                              {format(Number(item.price || 0))}
                            </span>
                            {!isUsd && (
                              <span className="text-[10px] text-app-text-dim">
                                {formatUsdRef(Number(item.price || 0))}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 border-l border-brand-border/40">
                            {item.isDigital ? (
                              <span className="text-app-text-muted">Unlimited</span>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    uid &&
                                    updateSellerListingStock(uid, item.id, Math.max(0, stock - 1))
                                  }
                                  aria-label={`Decrease stock for ${item.title}`}
                                  className="w-7 h-7 rounded-lg border border-brand-border bg-brand-depth flex items-center justify-center hover:bg-white/10 cursor-pointer"
                                >
                                  <Minus size={12} />
                                </button>
                                <span
                                  className={`w-10 text-center font-mono font-semibold tabular-nums ${
                                    stock <= 0
                                      ? 'text-rose-400'
                                      : stock <= 5
                                        ? 'text-amber-400'
                                        : 'text-app-text'
                                  }`}
                                >
                                  {stock}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    uid && updateSellerListingStock(uid, item.id, stock + 1)
                                  }
                                  aria-label={`Increase stock for ${item.title}`}
                                  className="w-7 h-7 rounded-lg border border-brand-border bg-brand-depth flex items-center justify-center hover:bg-white/10 cursor-pointer"
                                >
                                  <Plus size={12} />
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 border-l border-brand-border/40 font-medium">
                            <span className={hidden ? 'text-app-text-dim' : 'text-emerald-400'}>
                              {hidden ? 'Hidden' : 'Active'}
                            </span>
                          </td>
                          <td className="py-3 px-4 border-l border-brand-border/40 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => navigate(`/market?product=${encodeURIComponent(item.id)}`)}
                                title="View in storefront"
                                aria-label={`View ${item.title} in storefront`}
                                className="p-2 rounded-lg border border-brand-border bg-brand-depth hover:bg-white/10 text-app-text-muted hover:text-app-text cursor-pointer"
                              >
                                <ExternalLink size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!uid) return;
                                  try {
                                    await toggleSellerListingVisibility(
                                      uid,
                                      item.id,
                                      hidden ? 'active' : 'hidden'
                                    );
                                    showToast(hidden ? 'Listing is now visible.' : 'Listing hidden.');
                                  } catch {
                                    showToast('Could not update visibility right now.');
                                  }
                                }}
                                title={hidden ? 'Show listing' : 'Hide listing'}
                                aria-label={hidden ? `Show ${item.title}` : `Hide ${item.title}`}
                                className="p-2 rounded-lg border border-brand-border bg-brand-depth hover:bg-white/10 text-app-text-muted hover:text-app-text cursor-pointer"
                              >
                                {hidden ? <Eye size={13} /> : <EyeOff size={13} />}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setShareCardCampaignId(null);
                                  setShareCardSubject({
                                    title: item.title,
                                    message: item.description || `Discover ${item.title} in our Habibi Market storefront.`,
                                    storeName: sellerProfile?.storeName || currentUser?.displayName || 'Habibi Seller',
                                    priceLabel: item.pricingMode === 'coins' ? `${(item.coinPrice || 100).toLocaleString()} Noor Coins` : format(item.price),
                                    discountPercent: item.bundleDiscountPct,
                                    bundleLabel: item.bundleLabel,
                                    charityPledgePct: item.charityPledgePct,
                                    endDate: item.bundleEndDate,
                                    trackingCode: item.id.slice(-6).toUpperCase(),
                                  });
                                }}
                                title="WhatsApp share card"
                                aria-label={`Create WhatsApp share card for ${item.title}`}
                                className="p-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 cursor-pointer"
                              >
                                <Share2 size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteListingTarget(item)}
                                title="Delete listing"
                                aria-label={`Delete ${item.title}`}
                                className="p-2 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Product Cards */}
              <div className="md:hidden divide-y divide-brand-border">
                {filteredProducts.map((item) => {
                  const hidden = item.status === 'hidden';
                  const stock = Number(item.stockCount ?? 0);
                  return (
                    <div key={item.id} className="p-4 space-y-3">
                      <div className="flex items-start gap-3">
                        <div className="w-12 h-12 rounded-lg bg-brand-depth border border-brand-border overflow-hidden shrink-0">
                          <MarketImageFrame
                            src={item.imageUrl}
                            alt={item.title}
                            iconSize={16}
                            ambient
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-app-text truncate">{item.title}</p>
                          <p className="text-xs font-mono text-brand-accent tabular-nums mt-0.5">
                            {format(Number(item.price || 0))}
                          </p>
                          <p className="text-[11px] text-app-text-dim">
                            {hidden ? 'Hidden' : 'Active'} ·{' '}
                            {item.isDigital ? 'Digital' : `${stock} in stock`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        {!item.isDigital ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                uid && updateSellerListingStock(uid, item.id, Math.max(0, stock - 1))
                              }
                              className="w-8 h-8 rounded-lg border border-brand-border bg-brand-depth flex items-center justify-center cursor-pointer"
                            >
                              <Minus size={13} />
                            </button>
                            <span className="w-8 text-center font-mono text-xs tabular-nums">
                              {stock}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                uid && updateSellerListingStock(uid, item.id, stock + 1)
                              }
                              className="w-8 h-8 rounded-lg border border-brand-border bg-brand-depth flex items-center justify-center cursor-pointer"
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-app-text-dim">Digital</span>
                        )}
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              uid &&
                              toggleSellerListingVisibility(
                                uid,
                                item.id,
                                hidden ? 'active' : 'hidden'
                              )
                            }
                            className="h-8 px-2.5 rounded-lg border border-brand-border bg-brand-depth text-xs cursor-pointer"
                          >
                            {hidden ? 'Show' : 'Hide'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShareCardCampaignId(null);
                              setShareCardSubject({
                                title: item.title,
                                message: item.description || `Discover ${item.title} in our Habibi Market storefront.`,
                                storeName: sellerProfile?.storeName || currentUser?.displayName || 'Habibi Seller',
                                priceLabel: item.pricingMode === 'coins' ? `${(item.coinPrice || 100).toLocaleString()} Noor Coins` : format(item.price),
                                charityPledgePct: item.charityPledgePct,
                                trackingCode: item.id.slice(-6).toUpperCase(),
                              });
                            }}
                            className="h-8 px-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs cursor-pointer"
                          >
                            Share
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteListingTarget(item)}
                            className="h-8 px-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 text-xs cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  const renderCustomersSection = () => (
    <div className="space-y-5">
      <div className="border-b border-brand-border flex items-center gap-6 overflow-x-auto no-scrollbar">
        {([
          { id: 'all', label: 'All Customers' },
          { id: 'repeat', label: 'Repeat Buyers' },
          { id: 'pending_payment', label: 'Pending Payment' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCustomerTab(tab.id)}
            className={`pb-3 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              customerTab === tab.id
                ? 'border-brand-primary text-app-text'
                : 'border-transparent text-app-text-muted hover:text-app-text'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-brand-border bg-brand-sidebar/90 overflow-hidden">
        <div className="p-4 border-b border-brand-border flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-app-text-dim" />
            <input
              type="text"
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              placeholder="Search customers..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-brand-depth border border-brand-border text-xs text-app-text placeholder:text-app-text-dim outline-none focus:border-brand-primary"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              exportRowsToCsv(
                'habibi-shop-customers-usd.csv',
                ['Customer', 'Phone', 'Country', 'Orders', 'Total Spent (USD)', 'Pending Payment'],
                customers.map((c) => [
                  c.name,
                  c.phone,
                  c.country,
                  c.ordersCount,
                  c.totalSpentUsd.toFixed(2),
                  c.pendingPayment ? 'Yes' : 'No',
                ])
              );
              showToast('Customers exported to CSV (USD).');
            }}
            className="h-9 px-3 rounded-lg border border-brand-border bg-brand-depth hover:bg-white/10 text-xs font-medium text-app-text inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>

        {customers.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Users size={30} className="text-app-text-dim mx-auto opacity-60" />
            <p className="text-sm font-semibold text-app-text">No customers found</p>
            <p className="text-xs text-app-text-muted">
              Buyers automatically appear here when they place orders.
            </p>
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-brand-border text-[11px] font-semibold uppercase tracking-wider text-app-text-dim bg-brand-depth/40">
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4 border-l border-brand-border/50">Country</th>
                    <th className="py-3 px-4 border-l border-brand-border/50">Orders</th>
                    <th className="py-3 px-4 border-l border-brand-border/50">Total Spent</th>
                    <th className="py-3 px-4 border-l border-brand-border/50 text-right">Contact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/60 text-xs">
                  {customers.map((c) => {
                    const cleanPhone = c.phone.replace(/[^\d]/g, '');
                    return (
                      <tr key={c.key} className="hover:bg-white/[0.03]">
                        <td className="py-3.5 px-4 font-semibold text-app-text">{c.name}</td>
                        <td className="py-3.5 px-4 border-l border-brand-border/40 text-app-text-muted">
                          {c.country}
                        </td>
                        <td className="py-3.5 px-4 border-l border-brand-border/40 font-mono tabular-nums text-app-text">
                          {c.ordersCount}
                        </td>
                        <td className="py-3.5 px-4 border-l border-brand-border/40 font-mono tabular-nums">
                          <span className="font-semibold text-app-text block">
                            {format(c.totalSpentUsd)}
                          </span>
                          {!isUsd && (
                            <span className="text-[10px] text-app-text-dim">
                              {formatUsdRef(c.totalSpentUsd)}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 border-l border-brand-border/40 text-right">
                          {cleanPhone ? (
                            <a
                              href={`https://wa.me/${cleanPhone}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-emerald-400 hover:underline font-medium"
                            >
                              <span>WhatsApp</span>
                              <ExternalLink size={12} />
                            </a>
                          ) : (
                            <span className="text-app-text-dim">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden divide-y divide-brand-border">
              {customers.map((c) => {
                const cleanPhone = c.phone.replace(/[^\d]/g, '');
                return (
                  <div key={c.key} className="p-4 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-app-text">{c.name}</span>
                      <span className="font-mono font-semibold text-app-text tabular-nums">
                        {format(c.totalSpentUsd)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-app-text-dim">
                      <span>
                        {c.country} · {c.ordersCount} order{c.ordersCount === 1 ? '' : 's'}
                      </span>
                      {cleanPhone && (
                        <a
                          href={`https://wa.me/${cleanPhone}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-emerald-400 font-medium"
                        >
                          WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );

  const renderAnalyticsSection = () => (
    <div className="space-y-6">
      <SellerRevenueChart
        orders={sellerOrders}
        days={analyticsDays}
        onDaysChange={setAnalyticsDays}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Order Status Breakdown */}
        <div className="rounded-2xl border border-brand-border bg-brand-sidebar/80 p-5 space-y-4">
          <h3 className="text-base font-bold text-app-text">Order status breakdown</h3>
          <div className="space-y-3">
            {analyticsBreakdown.statusCounts.map((row) => {
              const pct = Math.round((row.count / analyticsBreakdown.totalCount) * 100);
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-app-text-muted">{row.label}</span>
                    <span className="font-mono text-app-text tabular-nums">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-brand-depth overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.colorClass}`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sales by Country */}
        <div className="rounded-2xl border border-brand-border bg-brand-sidebar/80 p-5 space-y-4">
          <h3 className="text-base font-bold text-app-text">Sales by country</h3>
          {analyticsBreakdown.countries.length === 0 ? (
            <p className="text-xs text-app-text-muted py-6">No completed or active country sales yet.</p>
          ) : (
            <div className="space-y-3 text-xs">
              {(() => {
                const maxCountryRev = Math.max(
                  1,
                  ...analyticsBreakdown.countries.map((c) => c.revenueUsd)
                );
                return analyticsBreakdown.countries.map((row) => {
                  const widthPct = Math.max(4, Math.round((row.revenueUsd / maxCountryRev) * 100));
                  return (
                    <div key={row.country} className="space-y-1">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-medium text-app-text">{row.country}</p>
                          <p className="text-[11px] text-app-text-dim tabular-nums">
                            {row.orders} order{row.orders === 1 ? '' : 's'}
                          </p>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <p className="font-semibold text-app-text">{format(row.revenueUsd)}</p>
                          {!isUsd && (
                            <p className="text-[10px] text-app-text-dim">
                              {formatUsdRef(row.revenueUsd)}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full bg-brand-depth overflow-hidden">
                        <div
                          className="h-full rounded-full bg-brand-primary/80"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          )}
        </div>
      </div>

      {/* Top Products */}
      <div className="rounded-2xl border border-brand-border bg-brand-sidebar/80 p-5 space-y-4">
        <h3 className="text-base font-bold text-app-text">Top products</h3>
        {analyticsBreakdown.topProducts.length === 0 ? (
          <p className="text-xs text-app-text-muted">Product performance appears as orders arrive.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-brand-border text-[11px] uppercase tracking-wider text-app-text-dim">
                  <th className="py-2.5 pr-4">Product</th>
                  <th className="py-2.5 px-4 text-right">Units</th>
                  <th className="py-2.5 pl-4 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border/50">
                {(() => {
                  const maxProdRev = Math.max(
                    1,
                    ...analyticsBreakdown.topProducts.map((item) => item.revenueUsd)
                  );
                  return analyticsBreakdown.topProducts.map((p) => {
                    const widthPct = Math.max(4, Math.round((p.revenueUsd / maxProdRev) * 100));
                    return (
                      <tr key={p.title}>
                        <td className="py-3 pr-4 font-medium text-app-text">
                          <div className="space-y-1.5">
                            <span>{p.title}</span>
                            <div className="h-1.5 max-w-[200px] rounded-full bg-brand-depth overflow-hidden">
                              <div
                                className="h-full rounded-full bg-emerald-400/80"
                                style={{ width: `${widthPct}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-app-text-muted">
                          {p.units}
                        </td>
                        <td className="py-3 pl-4 text-right font-mono tabular-nums font-semibold text-app-text">
                          {format(p.revenueUsd)}
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );

  const renderMarketingSection = () => (
    <div className="space-y-6">
      {/* Paid Storefront Banner Campaign Spots (Hero & Seller Spotlight) */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-app-text">
              Featured Storefront Banner Spots
            </h3>
            <p className="text-xs text-app-text-dim">
              Book the main Hero Banner or Seller Spotlight on the Store page to showcase your product, price, and discount.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPlacementModalSlot('hero_featured');
              setPlacementModalTab(myPlacements.length > 0 ? 'manage' : 'rates');
              setPlacementModalOpen(true);
            }}
            className="text-xs text-brand-primary hover:underline font-semibold cursor-pointer whitespace-nowrap"
          >
            {myPlacements.length > 0 ? `My bookings (${myPlacements.length})` : 'Compare all prices'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {(['hero_featured', 'seller_spotlight'] as MarketPlacementSlotId[]).map((sid) => {
            const cfg = placementPricing[sid];
            const active = pickActivePlacementForSlot(activePlacements, sid);
            const lowest = getLowestTierPrice(cfg);
            const countdown = active ? getPlacementCountdown(active.endDate) : '';
            return (
              <div
                key={sid}
                className="rounded-xl border border-brand-border bg-brand-sidebar/85 p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-app-text truncate">{cfg.slotName}</p>
                    <p className="text-[11px] text-app-text-dim">{cfg.placementLocation}</p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold whitespace-nowrap ${
                      active ? 'text-amber-400' : 'text-emerald-400'
                    }`}
                  >
                    {active ? (countdown || 'Booked') : 'Open now'}
                  </span>
                </div>

                <div className="divide-y divide-brand-border/50 border-y border-brand-border/50 text-xs tabular-nums">
                  <div className="py-1.5 flex items-center justify-between gap-2">
                    <span className="text-app-text-dim">Eligibility</span>
                    <span className="font-semibold text-emerald-500">Paid Premium Only (no trials)</span>
                  </div>
                  <div className="py-1.5 flex items-center justify-between gap-2">
                    <span className="text-app-text-dim">Maximum duration</span>
                    <span className="font-semibold text-app-text">Up to 7 days</span>
                  </div>
                  <div className="py-1.5 flex items-center justify-between gap-2">
                    <span className="text-app-text-dim">Scheduling</span>
                    <span className="font-semibold text-app-text">Fair FIFO sequential queue</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setPlacementModalSlot(sid);
                    setPlacementModalTab('book');
                    setPlacementModalOpen(true);
                  }}
                  className="mt-auto w-full min-h-[38px] rounded-xl bg-brand-primary text-on-primary text-xs font-bold cursor-pointer hover:opacity-95 transition-opacity"
                >
                  {active ? 'Join Queue · Free (Premium)' : 'Request Campaign · Free (Premium)'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* One-Click Seasonal & Sunnah Bundle Templates (#3) */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-app-text flex items-center gap-2">
              <Gift size={16} className="text-amber-400" />
              <span>Seasonal &amp; Sunnah Bundle Templates</span>
            </h3>
            <p className="text-xs text-app-text-dim">
              Tap a preset to auto-fill a timed bundle discount and Firdaus Barakah pledge.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/firdaus-charity')}
            className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <HeartHandshake size={14} />
            <span>View Firdaus Charity</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {SEASONAL_BUNDLE_TEMPLATES.map((tpl) => {
            const active = campBundleTemplate === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyBundleTemplate(tpl)}
                className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                  active
                    ? 'border-amber-400/60 bg-amber-500/10'
                    : 'border-brand-border bg-brand-sidebar/80 hover:border-brand-primary/50'
                }`}
              >
                <p className="text-xs font-bold text-app-text">{tpl.name}</p>
                <p className="text-[11px] text-app-text-dim">{tpl.tagline}</p>
                <p className="text-[11px] text-emerald-400 font-mono tabular-nums pt-1">
                  {tpl.suggestedDiscountPct}% off · {tpl.suggestedDays}d · {tpl.suggestedCharityPct}% Barakah
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleCreateCampaign}
          className="lg:col-span-5 rounded-2xl border border-brand-border bg-brand-sidebar/85 p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-app-text">New campaign</h3>
            <span className="text-[11px] text-app-text-dim">Bundles · WhatsApp · Barakah</span>
          </div>

          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-brand-depth border border-brand-border">
            {(
              [
                { id: 'bundle', label: 'Bundle' },
                { id: 'whatsapp_card', label: 'WhatsApp' },
                { id: 'barakah_charity', label: 'Barakah' },
              ] as Array<{ id: SellerCampaignType; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setCampType(opt.id);
                  if (opt.id === 'whatsapp_card') setCampChannel('WhatsApp Broadcast');
                  if (opt.id === 'barakah_charity' && Number(campCharityPct) < 5) {
                    setCampCharityPct('10');
                  }
                }}
                className={`py-1.5 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  campType === opt.id
                    ? 'bg-brand-primary text-on-primary'
                    : 'text-app-text-dim hover:text-app-text'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <input
            required
            type="text"
            value={campTitle}
            onChange={(e) => setCampTitle(e.target.value)}
            placeholder="Campaign title (e.g. Ramadan Date Box Promo)"
            className="w-full h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs text-app-text outline-none focus:border-brand-primary"
          />
          <select
            value={campChannel}
            onChange={(e) => setCampChannel(e.target.value as SellerCampaign['channel'])}
            className="w-full h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs text-app-text outline-none focus:border-brand-primary"
          >
            <option value="WhatsApp Broadcast">WhatsApp Broadcast (Share Card)</option>
            <option value="In-App Spotlight">In-App Spotlight</option>
            <option value="NoorTalk Post">NoorTalk Post</option>
            <option value="Email & Push">Email &amp; Push</option>
          </select>
          <textarea
            required
            rows={3}
            value={campMessage}
            onChange={(e) => setCampMessage(e.target.value)}
            placeholder="Promotional message for buyers..."
            className="w-full p-3 rounded-lg bg-brand-depth border border-brand-border text-xs text-app-text outline-none focus:border-brand-primary resize-none"
          />

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] text-app-text-dim block mb-1">Discount (%)</label>
              <input
                type="number"
                min="0"
                max="80"
                step="1"
                value={campDiscountPct}
                onChange={(e) => setCampDiscountPct(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs font-mono text-app-text outline-none focus:border-brand-primary"
              />
            </div>
            <div>
              <label className="text-[11px] text-emerald-400 block mb-1">Firdaus Pledge (%)</label>
              <select
                value={campCharityPct}
                onChange={(e) => setCampCharityPct(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-brand-depth border border-emerald-500/30 text-xs font-mono text-app-text outline-none focus:border-emerald-400"
              >
                <option value="0">0% (None)</option>
                <option value="5">5% to Firdaus</option>
                <option value="10">10% to Firdaus</option>
                <option value="15">15% to Firdaus</option>
                <option value="20">20% to Firdaus</option>
                <option value="25">25% to Firdaus</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] text-app-text-dim block mb-1">Budget (USD)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={campBudget}
                onChange={(e) => setCampBudget(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs font-mono text-app-text outline-none focus:border-brand-primary"
              />
            </div>
            <div>
              <label className="text-[11px] text-app-text-dim block mb-1">Countdown end date</label>
              <input
                type="date"
                value={campEndDate}
                onChange={(e) => setCampEndDate(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs text-app-text outline-none focus:border-brand-primary"
              />
            </div>
          </div>

          {Number(campCharityPct) > 0 && (
            <p className="text-[11px] text-emerald-400 flex items-center gap-1.5">
              <HeartHandshake size={13} className="shrink-0" />
              <span>{campCharityPct}% of campaign sales will display as a Barakah pledge to Firdaus Charity.</span>
            </p>
          )}

          <button
            type="submit"
            disabled={savingCamp || !isEligibleSeller}
            className="w-full min-h-[42px] rounded-xl bg-brand-primary text-on-primary text-xs font-bold cursor-pointer disabled:opacity-40"
          >
            {savingCamp ? 'Launching...' : 'Launch Campaign'}
          </button>
        </form>

        <div className="lg:col-span-7 rounded-2xl border border-brand-border bg-brand-sidebar/85 overflow-hidden">
          <div className="px-5 py-4 border-b border-brand-border flex items-center justify-between gap-2">
            <h3 className="text-base font-bold text-app-text">Active &amp; past campaigns</h3>
            <span className="text-[11px] text-app-text-dim tabular-nums">
              {campaigns.length} total
            </span>
          </div>
          {campaigns.length === 0 ? (
            <div className="py-12 px-6 text-center text-xs text-app-text-muted space-y-2">
              <p>No campaigns yet. Tap a seasonal template above or launch your first campaign on the left.</p>
            </div>
          ) : (
            <div className="divide-y divide-brand-border/60">
              {campaigns.map((c) => {
                const countdown = formatCountdownLabel(c.endDate);
                return (
                  <div key={c.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <p className="font-semibold text-app-text truncate">{c.title}</p>
                        <span className={c.status === 'active' ? 'text-emerald-400 font-medium' : 'text-app-text-dim'}>
                          {c.status}
                        </span>
                        {countdown && (
                          <span className="text-[11px] text-amber-400 font-mono tabular-nums">
                            · {countdown}
                          </span>
                        )}
                      </div>
                      <p className="text-app-text-muted line-clamp-2">{c.message}</p>
                      <p className="text-[11px] text-app-text-dim font-mono tabular-nums">
                        {c.channel}
                        {c.discountPercent && c.discountPercent > 0 ? ` · ${c.discountPercent}% off` : ''}
                        {c.charityPledgePct && c.charityPledgePct > 0 ? ` · ${c.charityPledgePct}% to Firdaus` : ''}
                        {` · ${Number(c.shares || 0)} shares`}
                        {` · Budget ${format(c.budgetUsd)}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setShareCardCampaignId(c.id);
                          setShareCardSubject({
                            title: c.title,
                            message: c.message,
                            storeName: sellerProfile?.storeName || currentUser?.displayName || 'Habibi Seller',
                            discountPercent: c.discountPercent,
                            bundleLabel: c.campaignType === 'bundle' ? 'Seasonal Bundle' : undefined,
                            charityPledgePct: c.charityPledgePct,
                            endDate: c.endDate,
                            trackingCode: c.id.slice(-6).toUpperCase(),
                          });
                        }}
                        className="h-8 px-3 rounded-lg border border-emerald-500/35 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Share2 size={12} />
                        <span>Share Card</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          uid &&
                          updateSellerCampaignStatus(uid, c.id, c.status === 'active' ? 'paused' : 'active')
                        }
                        className="h-8 px-3 rounded-lg border border-brand-border bg-brand-depth text-app-text hover:bg-white/10 cursor-pointer"
                      >
                        {c.status === 'active' ? 'Pause' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteCampTarget(c)}
                        className="h-8 px-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 cursor-pointer"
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
    </div>
  );

  const renderDiscountsSection = () => (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <form
        onSubmit={handleCreateDiscount}
        className="lg:col-span-5 rounded-2xl border border-brand-border bg-brand-sidebar/85 p-5 space-y-3.5"
      >
        <h3 className="text-base font-bold text-app-text">Create discount code</h3>
        <input
          required
          type="text"
          value={discCode}
          onChange={(e) => setDiscCode(e.target.value.toUpperCase())}
          placeholder="CODE (e.g. RAMADAN15)"
          className="w-full h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs font-mono text-app-text uppercase outline-none focus:border-brand-primary"
        />
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] text-app-text-dim block mb-1">Type</label>
            <select
              value={discType}
              onChange={(e) => setDiscType(e.target.value as 'percent' | 'fixed')}
              className="w-full h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs text-app-text outline-none focus:border-brand-primary"
            >
              <option value="percent">Percent (%)</option>
              <option value="fixed">Fixed (USD)</option>
            </select>
          </div>
          <div>
            <label className="text-[11px] text-app-text-dim block mb-1">Value</label>
            <input
              required
              type="number"
              min="1"
              step="0.01"
              value={discValue}
              onChange={(e) => setDiscValue(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs font-mono text-app-text outline-none focus:border-brand-primary"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-[11px] text-app-text-dim block mb-1">Min order (USD)</label>
            <input
              type="number"
              min="0"
              value={discMinOrder}
              onChange={(e) => setDiscMinOrder(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs font-mono text-app-text outline-none focus:border-brand-primary"
            />
          </div>
          <div>
            <label className="text-[11px] text-app-text-dim block mb-1">Max uses</label>
            <input
              type="number"
              min="1"
              value={discMaxUses}
              onChange={(e) => setDiscMaxUses(e.target.value)}
              className="w-full h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs font-mono text-app-text outline-none focus:border-brand-primary"
            />
          </div>
        </div>
        <div>
          <label className="text-[11px] text-app-text-dim block mb-1">Expires (optional)</label>
          <input
            type="date"
            value={discExpiresAt}
            onChange={(e) => setDiscExpiresAt(e.target.value)}
            className="w-full h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-xs text-app-text outline-none focus:border-brand-primary"
          />
        </div>
        <button
          type="submit"
          disabled={savingDisc || !isEligibleSeller}
          className="w-full min-h-[42px] rounded-xl bg-brand-primary text-on-primary text-xs font-bold cursor-pointer disabled:opacity-40"
        >
          {savingDisc ? 'Saving...' : 'Create Discount Code'}
        </button>
      </form>

      <div className="lg:col-span-7 rounded-2xl border border-brand-border bg-brand-sidebar/85 overflow-hidden">
        <div className="px-5 py-4 border-b border-brand-border">
          <h3 className="text-base font-bold text-app-text">Store discount codes</h3>
        </div>
        {discounts.length === 0 ? (
          <div className="py-12 text-center text-xs text-app-text-muted">
            No discount codes yet. Create your first code on the left.
          </div>
        ) : (
          <div className="divide-y divide-brand-border/60">
            {discounts.map((d) => (
              <div key={d.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-brand-accent text-sm">{d.code}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(d.code);
                          setCopiedCodeId(d.id);
                          setTimeout(() => setCopiedCodeId(null), 1600);
                        } catch {}
                      }}
                      className="text-app-text-dim hover:text-app-text cursor-pointer"
                      aria-label={`Copy code ${d.code}`}
                    >
                      {copiedCodeId === d.id ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                    </button>
                    <span className={d.active ? 'text-emerald-400 font-medium' : 'text-app-text-dim'}>
                      {d.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-app-text-muted font-mono tabular-nums">
                    {d.type === 'percent' ? `${d.value}% off` : `${format(d.value)} off`} · Min{' '}
                    {format(d.minOrderUsd)} · Uses {d.usedCount}/{d.maxUses}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => uid && toggleSellerDiscount(uid, d.id, !d.active)}
                    className="h-8 px-3 rounded-lg border border-brand-border bg-brand-depth text-app-text hover:bg-white/10 cursor-pointer"
                  >
                    {d.active ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteDiscTarget(d)}
                    className="h-8 px-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-400 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  const renderVerificationSection = () => (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      {/* Public Storefront Trust Fields */}
      <div className="lg:col-span-6 rounded-2xl border border-brand-border bg-brand-sidebar/85 p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-app-text">Public storefront trust</h3>
            <p className="text-xs text-app-text-muted mt-0.5">
              Visible to buyers browsing your Habibi Shop listings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/seller-onboarding')}
            className="min-h-[36px] px-3 rounded-xl border border-brand-border bg-brand-depth hover:bg-white/10 text-xs font-semibold text-app-text cursor-pointer shrink-0"
          >
            Edit 12-section profile
          </button>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-brand-border text-xs">
          <div>
            <dt className="text-app-text-dim">Storefront name</dt>
            <dd className="font-semibold text-app-text mt-0.5">
              {sellerProfile?.storeName || 'Not completed'}
            </dd>
          </div>
          <div>
            <dt className="text-app-text-dim">Primary aisle</dt>
            <dd className="font-semibold text-app-text mt-0.5">
              {sellerProfile?.primaryAisle || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-app-text-dim">Dispatch hub</dt>
            <dd className="font-semibold text-app-text mt-0.5">
              {[sellerProfile?.dispatchCity, sellerProfile?.dispatchCountry]
                .filter(Boolean)
                .join(', ') || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-app-text-dim">Payout readiness</dt>
            <dd className={`font-semibold mt-0.5 ${hasAnyPayoutMethod(sellerPayout) ? 'text-emerald-400' : 'text-amber-400'}`}>
              {hasAnyPayoutMethod(sellerPayout) ? 'Configured (2-way locked)' : 'Missing payout method'}
            </dd>
          </div>
          <div>
            <dt className="text-app-text-dim">Halal &amp; truthfulness pledge</dt>
            <dd className={`font-semibold mt-0.5 ${sellerProfile?.halalPledgeAccepted ? 'text-emerald-400' : 'text-amber-400'}`}>
              {sellerProfile?.halalPledgeAccepted ? 'Signed & active' : 'Pending pledge'}
            </dd>
          </div>
          <div>
            <dt className="text-app-text-dim">Confirmation SLA</dt>
            <dd className="font-semibold text-app-text mt-0.5">
              {sellerProfile?.confirmationSla || '—'}
            </dd>
          </div>
        </dl>

        {/* Terms of Sale card */}
        <div className="p-4 rounded-xl border border-brand-border bg-brand-depth/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs">
            <p className="font-semibold text-app-text">
              Terms &amp; Conditions of Sale ({TERMS_OF_SALE_VERSION})
            </p>
            <p className={termsUpToDate ? 'text-emerald-400' : 'text-amber-400'}>
              {termsUpToDate
                ? `Accepted${sellerProfile?.termsOfSaleAcceptedAt ? ` on ${new Date(sellerProfile.termsOfSaleAcceptedAt).toLocaleDateString()}` : ''}`
                : 'Acceptance required before publishing new listings'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setTermsReadOnly(termsUpToDate);
              setTermsModalOpen(true);
            }}
            className="min-h-[36px] px-4 rounded-xl bg-brand-primary text-on-primary text-xs font-bold cursor-pointer shrink-0"
          >
            {termsUpToDate ? 'Read Terms' : 'Read & Accept'}
          </button>
        </div>
      </div>

      {/* Private Identity & Compliance Details */}
      <div className="lg:col-span-6 rounded-2xl border border-brand-border bg-brand-sidebar/85 p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Lock size={16} className="text-brand-accent shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-bold text-app-text">Private identity &amp; compliance</h3>
              <p className="text-xs text-app-text-muted mt-0.5">
                Stored isolated in your private seller record. Never visible to public buyers.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setEditingCompliance((v) => !v)}
            className="min-h-[34px] px-3 rounded-lg border border-brand-border bg-brand-depth text-xs font-semibold text-app-text cursor-pointer shrink-0"
          >
            {editingCompliance ? 'Cancel' : 'Update'}
          </button>
        </div>

        {editingCompliance ? (
          <form onSubmit={handleSaveCompliance} className="space-y-3 pt-2 border-t border-brand-border text-xs">
            <input
              type="text"
              value={complianceDraft.legalFullName}
              onChange={(e) => setComplianceDraft((c) => ({ ...c, legalFullName: e.target.value }))}
              placeholder="Legal full name / entity owner"
              className="w-full h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-app-text outline-none focus:border-brand-primary"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={complianceDraft.governmentIdType}
                onChange={(e) => setComplianceDraft((c) => ({ ...c, governmentIdType: e.target.value }))}
                className="h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-app-text outline-none focus:border-brand-primary"
              >
                <option value="National ID">National ID</option>
                <option value="Passport">Passport</option>
                <option value="Business License">Business License</option>
                <option value="Driver License">Driver License</option>
              </select>
              <input
                type="text"
                maxLength={4}
                value={complianceDraft.governmentIdLast4}
                onChange={(e) => setComplianceDraft((c) => ({ ...c, governmentIdLast4: e.target.value }))}
                placeholder="ID last 4 digits"
                className="h-10 px-3 rounded-lg bg-brand-depth border border-brand-border font-mono text-app-text outline-none focus:border-brand-primary"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                value={complianceDraft.businessRegistration}
                onChange={(e) => setComplianceDraft((c) => ({ ...c, businessRegistration: e.target.value }))}
                placeholder="Business reg. number (optional)"
                className="h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-app-text outline-none focus:border-brand-primary"
              />
              <input
                type="text"
                value={complianceDraft.taxId}
                onChange={(e) => setComplianceDraft((c) => ({ ...c, taxId: e.target.value }))}
                placeholder="Tax ID / TIN (optional)"
                className="h-10 px-3 rounded-lg bg-brand-depth border border-brand-border text-app-text outline-none focus:border-brand-primary"
              />
            </div>
            <CountryPhoneInput
              value={complianceDraft.emergencyPhone}
              onChange={(val) => setComplianceDraft((c) => ({ ...c, emergencyPhone: val }))}
              countryHintName={sellerProfile?.dispatchCountry}
              placeholder="Emergency / compliance phone"
              ariaLabel="Emergency compliance phone"
              variant="auto"
            />
            <button
              type="submit"
              disabled={savingCompliance}
              className="min-h-[40px] px-5 rounded-xl bg-brand-primary text-on-primary font-bold cursor-pointer disabled:opacity-40"
            >
              {savingCompliance ? 'Saving...' : 'Save Private Details'}
            </button>
          </form>
        ) : (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-brand-border text-xs">
            <div>
              <dt className="text-app-text-dim">Legal owner</dt>
              <dd className="font-semibold text-app-text mt-0.5">
                {compliance?.legalFullName || 'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="text-app-text-dim">ID on file</dt>
              <dd className="font-semibold text-app-text font-mono mt-0.5">
                {compliance?.governmentIdLast4
                  ? `${compliance.governmentIdType} ····${compliance.governmentIdLast4}`
                  : 'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="text-app-text-dim">Business registration</dt>
              <dd className="font-semibold text-app-text mt-0.5">
                {compliance?.businessRegistration || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-app-text-dim">Tax ID / TIN</dt>
              <dd className="font-semibold text-app-text mt-0.5">
                {compliance?.taxId || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-app-text-dim">Emergency contact</dt>
              <dd className="font-semibold text-app-text font-mono mt-0.5">
                {compliance?.emergencyPhone || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-app-text-dim">Compliance status</dt>
              <dd className="font-semibold text-emerald-400 capitalize mt-0.5">
                {(compliance?.complianceStatus || 'pending').replace(/_/g, ' ')}
              </dd>
            </div>
          </dl>
        )}
      </div>
    </div>
  );

  const renderHomeSection = () => (
    <div className="space-y-6">
      {/* Greeting Hero matching reference */}
      <section className="relative overflow-hidden rounded-2xl border border-brand-border bg-brand-sidebar/75 p-6 sm:p-8">
        <CommerceDoodles />
        <div className="relative z-10 max-w-xl space-y-4">
          <div className="space-y-1.5">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-app-text">
              Hi, Welcome !
            </h2>
            <p className="text-sm text-app-text-muted">
              {sellerProfile?.storeName ? `${sellerProfile.storeName} · ` : ''}
              {metrics.unfulfilledCount > 0
                ? `${metrics.unfulfilledCount} unfulfilled order${metrics.unfulfilledCount === 1 ? '' : 's'} waiting for dispatch.`
                : 'You are off to a great start. All orders are up to date.'}
            </p>
          </div>

          <div className="relative max-w-sm">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-app-text-dim" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && globalSearch.trim()) {
                  navigateSection('orders');
                }
              }}
              placeholder="Search orders, products, customers..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-brand-depth border border-brand-border text-sm text-app-text placeholder:text-app-text-dim outline-none focus:border-brand-primary"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                if (!isEligibleSeller) {
                  onShowPremium?.();
                  return;
                }
                navigateSection('products', { create: true });
              }}
              className="min-h-[40px] px-4 rounded-xl bg-brand-primary text-on-primary text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:brightness-105"
            >
              <Plus size={15} />
              <span>Add Product</span>
            </button>

            <button
              type="button"
              onClick={() => navigateSection('orders', { orderTab: 'unfulfilled' })}
              className="min-h-[40px] px-4 rounded-xl border border-brand-border bg-brand-depth hover:bg-white/10 text-app-text text-xs font-semibold cursor-pointer tabular-nums"
            >
              Process {metrics.unfulfilledCount} Unfulfilled
            </button>

            <button
              type="button"
              disabled={requestingAlerts}
              onClick={handleToggleOrderAlerts}
              className={`min-h-[40px] px-4 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                notifPermission === 'granted'
                  ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-400'
                  : notifPermission === 'denied'
                    ? 'border-rose-500/35 bg-rose-500/12 text-rose-400'
                    : 'border-brand-border bg-brand-depth hover:bg-white/10 text-app-text-muted hover:text-app-text'
              }`}
            >
              {notifPermission === 'denied' ? <BellOff size={14} /> : <Bell size={14} />}
              <span>
                {notifPermission === 'granted'
                  ? 'Order Alerts Active'
                  : notifPermission === 'denied'
                    ? 'Alerts Blocked'
                    : requestingAlerts
                      ? 'Enabling...'
                      : 'Enable Order Alerts'}
              </span>
            </button>

            {notifPermission === 'granted' && (
              <button
                type="button"
                onClick={() => {
                  notificationService.sendTestSellerHubAlert(sellerProfile?.storeName);
                  showToast('Test Seller Hub alert sent.');
                }}
                className="min-h-[40px] px-3.5 rounded-xl border border-brand-border bg-brand-depth hover:bg-white/10 text-app-text-muted hover:text-app-text text-xs font-semibold cursor-pointer"
              >
                Send Test Alert
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="rounded-2xl border border-brand-border bg-brand-sidebar/85 p-4 sm:p-5 space-y-1">
          <p className="text-xs font-medium text-app-text-dim">Total Revenue</p>
          <p className="text-xl sm:text-2xl font-mono font-bold text-app-text tabular-nums truncate">
            {format(metrics.totalRevenueUsd, { compact: currencyCode === 'UGX' || currencyCode === 'IDR' })}
          </p>
          {!isUsd && (
            <p className="text-[11px] font-mono text-app-text-dim tabular-nums">
              {formatUsdRef(metrics.totalRevenueUsd)}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => navigateSection('orders', { orderTab: 'open' })}
          className="rounded-2xl border border-brand-border bg-brand-sidebar/85 p-4 sm:p-5 space-y-1 text-left hover:border-brand-primary/60 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-app-text-dim">Open Orders</p>
          <p className="text-xl sm:text-2xl font-mono font-bold text-app-text tabular-nums">
            {metrics.openCount}
          </p>
          <p className="text-[11px] text-app-text-muted tabular-nums">
            {metrics.unfulfilledCount} unfulfilled
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigateSection('products')}
          className="rounded-2xl border border-brand-border bg-brand-sidebar/85 p-4 sm:p-5 space-y-1 text-left hover:border-brand-primary/60 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-app-text-dim">Active Products</p>
          <p className="text-xl sm:text-2xl font-mono font-bold text-app-text tabular-nums">
            {metrics.activeProductsCount}
          </p>
          <p className="text-[11px] text-app-text-muted tabular-nums">
            {listings.length} total listings
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigateSection('customers')}
          className="rounded-2xl border border-brand-border bg-brand-sidebar/85 p-4 sm:p-5 space-y-1 text-left hover:border-brand-primary/60 transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-app-text-dim">Customers</p>
          <p className="text-xl sm:text-2xl font-mono font-bold text-app-text tabular-nums">
            {metrics.customersCount}
          </p>
          <p className="text-[11px] text-app-text-muted">Unique buyers</p>
        </button>
      </section>

      {/* Clickable Order Pipeline Strip */}
      <section className="rounded-2xl border border-brand-border bg-brand-sidebar/85 p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-app-text">Order pipeline</h3>
          <button
            type="button"
            onClick={() => navigateSection('orders', { orderTab: 'all' })}
            className="text-xs font-semibold text-brand-accent hover:underline cursor-pointer"
          >
            View all orders
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {([
            { label: 'New', count: metrics.pipeline.newCount, tab: 'unfulfilled' as OrderFilterTab },
            { label: 'Preparing', count: metrics.pipeline.preparingCount, tab: 'unfulfilled' as OrderFilterTab },
            { label: 'Shipped', count: metrics.pipeline.shippedCount, tab: 'open' as OrderFilterTab },
            { label: 'Payment Sent', count: metrics.pipeline.paymentSentCount, tab: 'paid' as OrderFilterTab },
            { label: 'Completed', count: metrics.pipeline.completedCount, tab: 'completed' as OrderFilterTab },
          ]).map((stage) => (
            <button
              key={stage.label}
              type="button"
              onClick={() => navigateSection('orders', { orderTab: stage.tab })}
              className="p-3.5 rounded-xl border border-brand-border bg-brand-depth/70 hover:border-brand-primary/60 text-left transition-colors cursor-pointer"
            >
              <p className="text-[11px] font-medium text-app-text-dim">{stage.label}</p>
              <p className="text-lg font-mono font-bold text-app-text tabular-nums mt-0.5">
                {stage.count}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Orders Preview */}
      {renderOrdersSection()}
    </div>
  );

  const initials = (sellerProfile?.storeName || activeUser?.displayName || 'HS')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen w-full bg-brand-depth text-app-text p-3 sm:p-4 lg:p-5 space-y-4">
      {/* Top Bar matching reference rounded-xl bar */}
      <header className="sticky top-3 z-30 rounded-xl border border-brand-border bg-brand-sidebar/95 backdrop-blur-xl px-3 sm:px-5 h-16 flex items-center justify-between gap-2 sm:gap-4 shadow-sm">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open seller menu"
            className="lg:hidden w-9 h-9 rounded-lg border border-brand-border bg-brand-depth/70 flex items-center justify-center text-app-text shrink-0 cursor-pointer"
          >
            <Menu size={18} />
          </button>

          <div className="w-9 h-9 rounded-xl bg-brand-primary text-on-primary flex items-center justify-center shrink-0">
            <Store size={18} />
          </div>

          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-bold text-app-text truncate leading-tight">
              Habibi Shop Seller Panel
            </h1>
            <p className="text-[11px] text-app-text-dim truncate leading-tight">
              {sellerProfile?.storeName || 'Your Halal Storefront'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <CurrencySelector value={currencyCode} onChange={setCurrencyCode} />

          <button
            type="button"
            onClick={() => navigate('/market')}
            className="hidden sm:inline-flex min-h-[38px] px-3 rounded-xl border border-brand-border bg-brand-depth/70 hover:bg-brand-depth text-xs font-semibold text-app-text items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft size={14} />
            <span>Storefront</span>
          </button>

          <button
            type="button"
            onClick={() => navigateSection('verification')}
            title="Verification & Terms"
            aria-label="Open Verification section"
            className="hidden md:flex w-9 h-9 rounded-xl border border-brand-border bg-brand-depth/70 hover:bg-brand-depth items-center justify-center text-app-text-muted hover:text-app-text cursor-pointer"
          >
            <ShieldCheck size={17} />
          </button>

          <button
            type="button"
            onClick={() => navigateSection('orders', { orderTab: 'unfulfilled' })}
            title="Unfulfilled orders"
            aria-label={`View ${metrics.unfulfilledCount} unfulfilled orders`}
            className="relative w-9 h-9 rounded-xl border border-brand-border bg-brand-depth/70 hover:bg-brand-depth flex items-center justify-center text-app-text-muted hover:text-app-text cursor-pointer"
          >
            <Bell size={17} />
            {metrics.unfulfilledCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                {metrics.unfulfilledCount > 99 ? '99+' : metrics.unfulfilledCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigateSection('verification')}
            aria-label="Store profile"
            className="w-9 h-9 rounded-full overflow-hidden border border-brand-border bg-brand-primary/20 text-brand-primary font-bold text-xs flex items-center justify-center shrink-0 cursor-pointer"
          >
            {activeUser?.photoURL ? (
              <img
                src={activeUser.photoURL}
                alt={sellerProfile?.storeName || 'Store avatar'}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              initials
            )}
          </button>
        </div>
      </header>

      {/* Scrollable Mobile Quick Nav */}
      <nav
        aria-label="Seller Hub sections"
        className="lg:hidden flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {navItems.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateSection(item.id)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-brand-primary text-on-primary'
                  : 'bg-brand-sidebar border border-brand-border text-app-text-muted'
              }`}
            >
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="font-mono text-[10px] tabular-nums opacity-90">
                  ({item.badge})
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Main Split Shell: Sticky Left Sidebar + Content */}
      <div className="flex items-start gap-5">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:flex flex-col w-60 shrink-0 sticky top-24 rounded-2xl border border-brand-border bg-brand-sidebar p-3.5 space-y-1.5 min-h-[calc(100vh-120px)]">
          <div className="space-y-1 flex-1">
            {navItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateSection(item.id)}
                  className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between gap-2 text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-brand-primary/15 text-brand-primary font-semibold'
                      : 'text-app-text-muted hover:text-app-text hover:bg-white/5'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span className="min-w-[20px] h-5 px-1.5 rounded-md bg-rose-500/20 text-rose-400 font-mono text-[11px] font-bold flex items-center justify-center tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-3 border-t border-brand-border space-y-2">
            <button
              type="button"
              onClick={() => {
                if (!isEligibleSeller) {
                  onShowPremium?.();
                  return;
                }
                navigateSection('products', { create: true });
              }}
              className="w-full min-h-[42px] px-4 rounded-xl bg-brand-primary text-on-primary text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer hover:brightness-105"
            >
              <Plus size={15} />
              <span>Add Product</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/market')}
              className="w-full min-h-[38px] px-4 rounded-xl text-app-text-muted hover:text-app-text text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft size={14} />
              <span>Back to Storefront</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 min-w-0 space-y-5 pb-16">
          {renderSoftAccessBanner()}
          {renderTermsReminderBanner()}

          {activeSection === 'home' && renderHomeSection()}
          {activeSection === 'orders' && renderOrdersSection()}
          {activeSection === 'products' && renderProductsSection()}
          {activeSection === 'customers' && renderCustomersSection()}
          {activeSection === 'analytics' && renderAnalyticsSection()}
          {activeSection === 'marketing' && renderMarketingSection()}
          {activeSection === 'discounts' && renderDiscountsSection()}
          {activeSection === 'verification' && renderVerificationSection()}
        </main>
      </div>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-[10030] lg:hidden bg-black/70 backdrop-blur-sm flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[82vw] h-full bg-brand-sidebar border-r border-brand-border p-4 flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-brand-border">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-brand-primary text-on-primary flex items-center justify-center shrink-0">
                  <Store size={16} />
                </div>
                <span className="font-bold text-sm text-app-text truncate">Seller Hub</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-1.5 rounded-lg text-app-text-muted hover:text-app-text cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-1 flex-1 overflow-y-auto">
              {navItems.map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateSection(item.id)}
                    className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between text-sm font-medium cursor-pointer ${
                      active
                        ? 'bg-brand-primary/15 text-brand-primary font-semibold'
                        : 'text-app-text-muted hover:text-app-text hover:bg-white/5'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {item.badge !== undefined && (
                      <span className="font-mono text-xs text-rose-400 font-bold tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-brand-border space-y-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  if (!isEligibleSeller) {
                    onShowPremium?.();
                    return;
                  }
                  navigateSection('products', { create: true });
                }}
                className="w-full min-h-[42px] rounded-xl bg-brand-primary text-on-primary text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus size={15} />
                <span>Add Product</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/market')}
                className="w-full min-h-[38px] rounded-xl border border-brand-border text-app-text-muted text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Storefront</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Slide-Over Order Drawer */}
      <SellerOrderDrawer
        order={activeOrderDrawer}
        uid={uid || ''}
        sellerPayout={sellerPayout}
        onPayoutSaved={(p) => setSellerPayout(p)}
        onClose={() => setActiveOrderDrawer(null)}
        onNotify={showToast}
      />

      {/* Terms & Conditions of Sale Modal */}
      <SellerTermsOfSaleModal
        isOpen={termsModalOpen}
        onClose={() => setTermsModalOpen(false)}
        alreadyAccepted={termsUpToDate}
        acceptedAt={sellerProfile?.termsOfSaleAcceptedAt}
        acceptedVersion={sellerProfile?.termsOfSaleVersion}
        readOnly={termsReadOnly}
        isSaving={savingTerms}
        onAccept={handleAcceptTerms}
      />

      {/* Confirm Delete Product */}
      <ConfirmDialog
        isOpen={Boolean(deleteListingTarget)}
        title="Delete product listing?"
        message={`"${deleteListingTarget?.title || ''}" will be permanently removed from Habibi Shop.`}
        confirmLabel="Delete listing"
        cancelLabel="Keep"
        variant="danger"
        isLoading={deletingListing}
        onCancel={() => !deletingListing && setDeleteListingTarget(null)}
        onConfirm={async () => {
          if (!uid || !deleteListingTarget) return;
          setDeletingListing(true);
          try {
            await deleteSellerListing(uid, deleteListingTarget.id);
            showToast('Product deleted.');
            setDeleteListingTarget(null);
          } catch {
            showToast('Could not delete product right now.');
          } finally {
            setDeletingListing(false);
          }
        }}
      />

      {/* Confirm Delete Campaign */}
      <ConfirmDialog
        isOpen={Boolean(deleteCampTarget)}
        title="Delete campaign?"
        message={`Remove "${deleteCampTarget?.title || ''}" from your campaigns list?`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        onCancel={() => setDeleteCampTarget(null)}
        onConfirm={async () => {
          if (!uid || !deleteCampTarget) return;
          try {
            await deleteSellerCampaign(uid, deleteCampTarget.id);
            showToast('Campaign removed.');
            setDeleteCampTarget(null);
          } catch {
            showToast('Could not delete campaign.');
          }
        }}
      />

      {/* Confirm Delete Discount */}
      <ConfirmDialog
        isOpen={Boolean(deleteDiscTarget)}
        title="Delete discount code?"
        message={`Remove code "${deleteDiscTarget?.code || ''}" from your store?`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        onCancel={() => setDeleteDiscTarget(null)}
        onConfirm={async () => {
          if (!uid || !deleteDiscTarget) return;
          try {
            await deleteSellerDiscount(uid, deleteDiscTarget.id);
            showToast('Discount code removed.');
            setDeleteDiscTarget(null);
          } catch {
            showToast('Could not delete discount code.');
          }
        }}
      />

      {/* WhatsApp Broadcast Share Card Modal */}
      <SellerShareCardModal
        subject={shareCardSubject}
        onClose={() => {
          setShareCardSubject(null);
          setShareCardCampaignId(null);
        }}
        onShared={() => {
          if (uid && shareCardCampaignId) {
            void incrementSellerCampaignStat(uid, shareCardCampaignId, 'shares');
          }
        }}
      />

      {/* Featured Storefront Banner Campaign Booking Modal */}
      <MarketPlacementModal
        isOpen={placementModalOpen}
        onClose={() => setPlacementModalOpen(false)}
        initialSlotId={placementModalSlot}
        initialTab={placementModalTab}
        pricing={placementPricing}
        activePlacements={activePlacements}
        currentUser={currentUser}
        sellerListings={listings.slice(0, 60).map((item) => ({
          id: item.id,
          title: item.title,
          description: item.description,
          price: Number(item.price || 0),
          coinPrice: item.coinPrice,
          imageUrl: item.imageUrl,
          charityPledgePct: item.charityPledgePct,
          sellerStoreName: sellerProfile?.storeName,
        }))}
        sellerStoreName={sellerProfile?.storeName}
        isPaidPremium={isPaidPremiumSeller}
        isAdmin={AdminConfigService.isAdminUser(currentUser)}
        onUpgradePremium={onShowPremium}
        onNotify={(msg) => showToast(msg)}
      />

      {/* Subtle Toast */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-[10070] max-w-sm rounded-xl border border-brand-border bg-brand-sidebar shadow-2xl px-4 py-3 text-xs font-medium text-app-text flex items-center gap-2.5"
        >
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
}
