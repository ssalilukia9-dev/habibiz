import {
  db,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  writeBatch,
  collection,
  query,
  where,
  limit,
  serverTimestamp,
  increment,
} from '../lib/sanctuaryStore.ts';
import { auth } from '../lib/sanctuaryAuth.ts';

export const DAY_MS = 86_400_000;
export const MAX_CAMPAIGN_DURATION_DAYS = 7;
export const CAMPAIGN_SETTINGS_DOC_ID = 'campaign_settings';

export type MarketPlacementSlotId = 'hero_featured' | 'seller_spotlight';
export type MarketPlacementDurationDays = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type MarketPlacementStatus = 'pending' | 'queued' | 'active' | 'paused' | 'ended' | 'rejected';
export type MarketPlacementPaymentMethod =
  | 'premium_free'
  | 'coins'
  | 'paytrust'
  | 'mobile_money'
  | 'bank_transfer';
export type MarketCampaignApprovalMode = 'auto' | 'manual';

export const ALLOWED_CAMPAIGN_DURATIONS: readonly MarketPlacementDurationDays[] = [
  1, 2, 3, 4, 5, 6, 7,
];

export interface MarketCampaignSettings {
  approvalMode: MarketCampaignApprovalMode;
  maxDurationDays: number;
  freeForPaidPremiumOnly: boolean;
  updatedAt?: any;
}

export const DEFAULT_CAMPAIGN_SETTINGS: MarketCampaignSettings = {
  approvalMode: 'manual',
  maxDurationDays: MAX_CAMPAIGN_DURATION_DAYS,
  freeForPaidPremiumOnly: true,
};

export interface MarketPlacementTier {
  days: MarketPlacementDurationDays;
  label: string;
  priceUsd: number;
  priceCoins: number;
  badge?: string;
}

export interface MarketPlacementPricing {
  slotId: MarketPlacementSlotId;
  slotName: string;
  tagline: string;
  placementLocation: string;
  dimensionsHint: string;
  perks: string[];
  tiers: MarketPlacementTier[];
  updatedAt?: any;
}

export interface MarketPlacement {
  id: string;
  slotId: MarketPlacementSlotId;
  sellerId: string;
  storeName: string;
  title: string;
  message: string;
  imageUrl: string;
  listingId?: string;
  productPriceUsd: number;
  productCoinPrice: number;
  discountPercent: number;
  charityPledgePct: number;
  ctaLabel: string;
  durationDays: MarketPlacementDurationDays;
  totalPriceUsd: number;
  totalPriceCoins: number;
  paymentMethod: MarketPlacementPaymentMethod;
  paymentReference?: string;
  status: MarketPlacementStatus;
  clicks: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  submittedAtMs: number;
  scheduledStartMs?: number;
  scheduledEndMs?: number;
  queuePosition?: number;
  isFreePremiumCampaign?: boolean;
  approvalModeAtSubmit?: MarketCampaignApprovalMode;
  createdAt?: any;
  updatedAt?: any;
}

export interface QueueSchedulePreview {
  queuePosition: number;
  aheadCount: number;
  startMs: number;
  endMs: number;
  startDate: string;
  endDate: string;
  currentLive: MarketPlacement | null;
}

export const COINS_PER_USD_PLACEMENT = 100;

export function clampCampaignDurationDays(raw: number): MarketPlacementDurationDays {
  const num = Math.round(Number(raw) || 1);
  return Math.max(1, Math.min(MAX_CAMPAIGN_DURATION_DAYS, num)) as MarketPlacementDurationDays;
}

export const DEFAULT_PLACEMENT_PRICING: Record<MarketPlacementSlotId, MarketPlacementPricing> = {
  hero_featured: {
    slotId: 'hero_featured',
    slotName: 'Hero Featured Banner',
    tagline: 'Prime top-of-store showcase seen by every shopper the moment Suq Al-Mubaraki opens.',
    placementLocation: 'Top right hero card above the catalog',
    dimensionsHint: '4:3 or 16:9 landscape photo recommended',
    perks: [
      'Free for active paid Premium sellers (trials excluded)',
      'Up to 7 days maximum per campaign request',
      'Fair first-come, first-served sequential queue',
      'Live countdown timer & real click tracking',
    ],
    tiers: [
      { days: 1, label: '1 Day', priceUsd: 0, priceCoins: 0 },
      { days: 3, label: '3 Days', priceUsd: 0, priceCoins: 0 },
      { days: 5, label: '5 Days', priceUsd: 0, priceCoins: 0 },
      { days: 7, label: '7 Days (Max)', priceUsd: 0, priceCoins: 0, badge: 'Popular' },
    ],
  },
  seller_spotlight: {
    slotId: 'seller_spotlight',
    slotName: 'Seller Spotlight Showcase',
    tagline: 'Large editorial story banner highlighting your craft, brand, and signature product below the catalog.',
    placementLocation: 'Full-width editorial showcase section below the grid',
    dimensionsHint: '4:3 or square studio photo recommended',
    perks: [
      'Free for active paid Premium sellers (trials excluded)',
      'Up to 7 days maximum per campaign request',
      'Fair first-come, first-served sequential queue',
      'Live countdown timer & real click tracking',
    ],
    tiers: [
      { days: 1, label: '1 Day', priceUsd: 0, priceCoins: 0 },
      { days: 3, label: '3 Days', priceUsd: 0, priceCoins: 0 },
      { days: 5, label: '5 Days', priceUsd: 0, priceCoins: 0 },
      { days: 7, label: '7 Days (Max)', priceUsd: 0, priceCoins: 0, badge: 'Popular' },
    ],
  },
};

export const PLACEMENT_PAYMENT_OPTIONS: Array<{
  id: MarketPlacementPaymentMethod;
  label: string;
  subtitle: string;
  instant: boolean;
}> = [
  {
    id: 'premium_free',
    label: 'Paid Premium Seller (Free)',
    subtitle: 'Included free for active paid Premium sellers. Free trials do not qualify.',
    instant: true,
  },
  {
    id: 'coins',
    label: 'Noor Coins',
    subtitle: 'Optional paid slot request using your Noor Coins balance.',
    instant: false,
  },
  {
    id: 'paytrust',
    label: 'Card / PayTrust Checkout',
    subtitle: 'Submit request & complete payment online.',
    instant: false,
  },
  {
    id: 'mobile_money',
    label: 'Mobile Money (MTN / Airtel)',
    subtitle: 'Submit request with your transaction reference.',
    instant: false,
  },
  {
    id: 'bank_transfer',
    label: 'Bank / Cash Transfer',
    subtitle: 'Submit request and share your payment reference.',
    instant: false,
  },
];

const LOCAL_PLACEMENTS_KEY = 'sanctuary_market_placements_v2';
const LOCAL_PRICING_KEY = 'sanctuary_market_placement_pricing_v2';
const LOCAL_SETTINGS_KEY = 'sanctuary_market_campaign_settings_v1';
const PLACEMENTS_CACHE_TTL_MS = 60 * 1000;

const isPlacementCacheFresh = (key: string): boolean => {
  try {
    const ts = Number(localStorage.getItem(key) || 0);
    return ts > 0 && Date.now() - ts < PLACEMENTS_CACHE_TTL_MS;
  } catch {
    return false;
  }
};
const markPlacementCacheFresh = (key: string) => {
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {}
};
const clearPlacementCacheTs = (key: string) => {
  try {
    localStorage.removeItem(key);
  } catch {}
};

const isSignedInCloud = () => Boolean(auth.currentUser && auth.currentUser.uid);

function readLocalPlacements(): MarketPlacement[] {
  try {
    const raw = localStorage.getItem(LOCAL_PLACEMENTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as MarketPlacement[]) : [];
    }
    // Migrate v1 cache once if present
    const legacy = localStorage.getItem('sanctuary_market_placements_v1');
    if (legacy) {
      const parsed = JSON.parse(legacy);
      return Array.isArray(parsed) ? (parsed as MarketPlacement[]) : [];
    }
    return [];
  } catch {
    return [];
  }
}

function writeLocalPlacements(items: MarketPlacement[], broadcast = false) {
  try {
    const compact = items.slice(0, 80).map((item) => {
      if (typeof item.imageUrl === 'string' && item.imageUrl.startsWith('data:') && item.imageUrl.length > 120_000) {
        return { ...item, imageUrl: '' };
      }
      return item;
    });
    localStorage.setItem(LOCAL_PLACEMENTS_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota errors
  }
  if (broadcast) {
    try {
      window.dispatchEvent(new Event('sanctuary_placements_updated'));
    } catch {
      // Ignore dispatch errors
    }
  }
}

function readLocalPricing(): Record<MarketPlacementSlotId, MarketPlacementPricing> {
  try {
    const raw = localStorage.getItem(LOCAL_PRICING_KEY);
    if (!raw) return DEFAULT_PLACEMENT_PRICING;
    const parsed = JSON.parse(raw) as Partial<Record<MarketPlacementSlotId, Partial<MarketPlacementPricing>>>;
    return {
      hero_featured: mergePricing('hero_featured', parsed.hero_featured),
      seller_spotlight: mergePricing('seller_spotlight', parsed.seller_spotlight),
    };
  } catch {
    return DEFAULT_PLACEMENT_PRICING;
  }
}

function writeLocalPricing(pricing: Record<MarketPlacementSlotId, MarketPlacementPricing>, broadcast = false) {
  try {
    localStorage.setItem(LOCAL_PRICING_KEY, JSON.stringify(pricing));
  } catch {}
  if (broadcast) {
    try {
      window.dispatchEvent(new Event('sanctuary_placements_pricing_updated'));
    } catch {}
  }
}

function readLocalCampaignSettings(): MarketCampaignSettings {
  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (!raw) return DEFAULT_CAMPAIGN_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<MarketCampaignSettings>;
    return {
      approvalMode: parsed.approvalMode === 'auto' ? 'auto' : 'manual',
      maxDurationDays: MAX_CAMPAIGN_DURATION_DAYS,
      freeForPaidPremiumOnly: true,
      updatedAt: parsed.updatedAt,
    };
  } catch {
    return DEFAULT_CAMPAIGN_SETTINGS;
  }
}

function writeLocalCampaignSettings(settings: MarketCampaignSettings, broadcast = false) {
  try {
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
  if (broadcast) {
    try {
      window.dispatchEvent(new Event('sanctuary_campaign_settings_updated'));
    } catch {}
  }
}

function mergePricing(
  slotId: MarketPlacementSlotId,
  override?: Partial<MarketPlacementPricing> | null
): MarketPlacementPricing {
  const base = DEFAULT_PLACEMENT_PRICING[slotId];
  if (!override) return base;
  const tiers: MarketPlacementTier[] = base.tiers.map((defaultTier) => {
    const match = Array.isArray(override.tiers)
      ? override.tiers.find((t) => Number(t?.days) === defaultTier.days)
      : undefined;
    if (!match) return defaultTier;
    const priceUsd = Math.max(0, Math.min(10000, Number(match.priceUsd) || 0));
    const priceCoins = Math.max(
      0,
      Math.min(1000000, Math.round(Number(match.priceCoins) || priceUsd * COINS_PER_USD_PLACEMENT))
    );
    return {
      ...defaultTier,
      priceUsd,
      priceCoins,
      badge: match.badge ?? defaultTier.badge,
    };
  });
  return {
    ...base,
    slotName: typeof override.slotName === 'string' && override.slotName.trim() ? override.slotName.trim() : base.slotName,
    tagline: typeof override.tagline === 'string' && override.tagline.trim() ? override.tagline.trim() : base.tagline,
    tiers,
    updatedAt: override.updatedAt,
  };
}

export function getLowestTierPrice(pricing: MarketPlacementPricing): MarketPlacementTier {
  const sorted = [...pricing.tiers].sort((a, b) => a.priceUsd - b.priceUsd);
  return sorted[0] || DEFAULT_PLACEMENT_PRICING[pricing.slotId].tiers[0];
}

export function toIsoDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDaysIso(days: number, fromDate = new Date()): string {
  const clamped = clampCampaignDurationDays(days);
  return toIsoDate(fromDate.getTime() + clamped * DAY_MS);
}

export function formatShortDate(ms?: number | string | null): string {
  if (!ms) return '—';
  const resolved = typeof ms === 'number' ? ms : new Date(ms).getTime();
  if (!Number.isFinite(resolved)) return '—';
  return new Date(resolved).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getPlacementSubmittedMs(placement: Partial<MarketPlacement>): number {
  if (typeof placement.submittedAtMs === 'number' && Number.isFinite(placement.submittedAtMs) && placement.submittedAtMs > 0) {
    return placement.submittedAtMs;
  }
  const createdAt = placement.createdAt;
  if (createdAt?.seconds) return createdAt.seconds * 1000;
  if (typeof createdAt === 'number' && Number.isFinite(createdAt) && createdAt > 0) return createdAt;
  if (typeof createdAt === 'string') {
    const parsed = new Date(createdAt).getTime();
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  if (typeof placement.scheduledStartMs === 'number' && Number.isFinite(placement.scheduledStartMs) && placement.scheduledStartMs > 0) {
    return placement.scheduledStartMs;
  }
  if (placement.startDate) {
    const parsed = new Date(`${placement.startDate}T00:00:00Z`).getTime();
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return Date.now();
}

export function getPlacementWindowMs(placement: MarketPlacement): { startMs: number; endMs: number } {
  const durMs = clampCampaignDurationDays(placement.durationDays) * DAY_MS;
  if (
    typeof placement.scheduledStartMs === 'number' &&
    Number.isFinite(placement.scheduledStartMs) &&
    placement.scheduledStartMs > 0 &&
    typeof placement.scheduledEndMs === 'number' &&
    Number.isFinite(placement.scheduledEndMs) &&
    placement.scheduledEndMs > placement.scheduledStartMs
  ) {
    return {
      startMs: placement.scheduledStartMs,
      endMs: placement.scheduledEndMs,
    };
  }
  const startMs = placement.startDate
    ? new Date(`${placement.startDate}T00:00:00Z`).getTime()
    : getPlacementSubmittedMs(placement);
  const safeStart = Number.isFinite(startMs) && startMs > 0 ? startMs : Date.now();
  const parsedEnd = placement.endDate
    ? new Date(`${placement.endDate}T23:59:59Z`).getTime()
    : safeStart + durMs;
  const endMs = Number.isFinite(parsedEnd) && parsedEnd > safeStart ? parsedEnd : safeStart + durMs;
  return { startMs: safeStart, endMs };
}

export function isPlacementExpired(placement: MarketPlacement, nowMs = Date.now()): boolean {
  if (placement.status === 'ended' || placement.status === 'rejected') return true;
  if (placement.status === 'queued' || placement.status === 'pending') return false;
  const { endMs } = getPlacementWindowMs(placement);
  return Number.isFinite(endMs) && endMs <= nowMs;
}

export function getPlacementCountdown(endDateOrMs?: string | number): string {
  if (endDateOrMs === undefined || endDateOrMs === null || endDateOrMs === '') return '';
  const endMs =
    typeof endDateOrMs === 'number'
      ? endDateOrMs
      : new Date(
          /^\d{4}-\d{2}-\d{2}$/.test(endDateOrMs) ? `${endDateOrMs}T23:59:59` : endDateOrMs
        ).getTime();
  if (!Number.isFinite(endMs)) return '';
  const diff = endMs - Date.now();
  if (diff <= 0) return 'Ended';
  const days = Math.floor(diff / DAY_MS);
  const hours = Math.floor((diff % DAY_MS) / 3_600_000);
  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h left`;
  const mins = Math.max(1, Math.floor((diff % 3_600_000) / 60_000));
  return `${mins}m left`;
}

export function getPlacementStartsInLabel(startMs?: number, nowMs = Date.now()): string {
  if (!startMs || !Number.isFinite(startMs)) return '';
  const diff = startMs - nowMs;
  if (diff <= 0) return 'Live now';
  const days = Math.floor(diff / DAY_MS);
  const hours = Math.floor((diff % DAY_MS) / 3_600_000);
  if (days > 0) return `Starts in ${days}d ${hours}h`;
  if (hours > 0) return `Starts in ${hours}h`;
  const mins = Math.max(1, Math.floor((diff % 3_600_000) / 60_000));
  return `Starts in ${mins}m`;
}

export function getDiscountedPriceUsd(priceUsd: number, discountPercent?: number): number {
  const p = Math.max(0, Number(priceUsd) || 0);
  const d = Math.max(0, Math.min(80, Number(discountPercent) || 0));
  if (d <= 0) return p;
  return Number((p * (1 - d / 100)).toFixed(2));
}

/**
 * Pure FIFO sequential scheduler for a single campaign slot.
 *
 * Rules:
 * - Only 'active' and 'queued' campaigns participate in the live queue.
 * - Sorted strictly by submission time (`submittedAtMs` ascending, tie-break by `id`).
 * - Duration is strictly clamped to 1..7 days.
 * - Head campaign preserves its start time if it has already started (unless expired);
 *   expired campaigns transition to 'ended'.
 * - Every subsequent campaign starts strictly when the previous campaign ends
 *   (`startMs = max(nowMs, prevEndMs)`), guaranteeing zero overlaps and zero gaps.
 */
export function recomputeCampaignQueue(
  allPlacements: MarketPlacement[],
  slotId: MarketPlacementSlotId,
  nowMs = Date.now()
): { updated: MarketPlacement[]; changes: MarketPlacement[] } {
  const slotQueue = allPlacements
    .filter((p) => p.slotId === slotId && (p.status === 'active' || p.status === 'queued'))
    .sort((a, b) => {
      const subDiff = getPlacementSubmittedMs(a) - getPlacementSubmittedMs(b);
      if (subDiff !== 0) return subDiff;
      return a.id.localeCompare(b.id);
    });

  const patchById = new Map<string, MarketPlacement>();
  const changes: MarketPlacement[] = [];

  let cursorEndMs: number | null = null;
  let position = 0;

  for (const item of slotQueue) {
    const durationDays = clampCampaignDurationDays(item.durationDays);
    const durMs = durationDays * DAY_MS;
    const prevStart =
      typeof item.scheduledStartMs === 'number' && Number.isFinite(item.scheduledStartMs)
        ? item.scheduledStartMs
        : null;
    const prevEnd =
      typeof item.scheduledEndMs === 'number' && Number.isFinite(item.scheduledEndMs)
        ? item.scheduledEndMs
        : null;

    // If this campaign was already running and has finished, transition it to 'ended'
    if (item.status === 'active' && prevStart !== null && prevStart <= nowMs && prevEnd !== null && prevEnd <= nowMs) {
      const endedItem: MarketPlacement = {
        ...item,
        durationDays,
        status: 'ended',
        queuePosition: 0,
      };
      patchById.set(item.id, endedItem);
      changes.push(endedItem);
      continue;
    }

    let startMs: number;
    if (position === 0) {
      // Preserve an already-active head campaign's start time so joining/leaving behind it won't reset its clock
      if (item.status === 'active' && prevStart !== null && prevStart > 0 && prevStart <= nowMs) {
        startMs = prevStart;
      } else {
        startMs = nowMs;
      }
    } else {
      startMs = Math.max(nowMs, cursorEndMs ?? nowMs);
    }

    const endMs = startMs + durMs;
    if (endMs <= nowMs) {
      const endedItem: MarketPlacement = {
        ...item,
        durationDays,
        scheduledStartMs: startMs,
        scheduledEndMs: endMs,
        startDate: toIsoDate(startMs),
        endDate: toIsoDate(endMs),
        status: 'ended',
        queuePosition: 0,
      };
      patchById.set(item.id, endedItem);
      changes.push(endedItem);
      continue;
    }

    position += 1;
    const nextStatus: MarketPlacementStatus = startMs <= nowMs && nowMs < endMs ? 'active' : 'queued';
    const nextStartDate = toIsoDate(startMs);
    const nextEndDate = toIsoDate(endMs);

    const recomputed: MarketPlacement = {
      ...item,
      durationDays,
      status: nextStatus,
      scheduledStartMs: startMs,
      scheduledEndMs: endMs,
      startDate: nextStartDate,
      endDate: nextEndDate,
      queuePosition: position,
      submittedAtMs: getPlacementSubmittedMs(item),
    };

    const changed =
      item.status !== recomputed.status ||
      item.scheduledStartMs !== recomputed.scheduledStartMs ||
      item.scheduledEndMs !== recomputed.scheduledEndMs ||
      item.startDate !== recomputed.startDate ||
      item.endDate !== recomputed.endDate ||
      item.queuePosition !== recomputed.queuePosition ||
      item.durationDays !== recomputed.durationDays;

    patchById.set(item.id, recomputed);
    if (changed) changes.push(recomputed);
    cursorEndMs = endMs;
  }

  const updated = allPlacements.map((item) => patchById.get(item.id) || item);
  return { updated, changes };
}

/**
 * Preview where a new campaign of `durationDays` (clamped 1..7) would land
 * in the FIFO sequential queue if accepted right now.
 */
export function previewNextCampaignWindow(
  allPlacements: MarketPlacement[],
  slotId: MarketPlacementSlotId,
  durationDays: number,
  nowMs = Date.now()
): QueueSchedulePreview {
  const clamped = clampCampaignDurationDays(durationDays);
  const { updated } = recomputeCampaignQueue(allPlacements, slotId, nowMs);
  const scheduled = updated
    .filter((p) => p.slotId === slotId && (p.status === 'active' || p.status === 'queued'))
    .sort((a, b) => (a.queuePosition || 999) - (b.queuePosition || 999));

  const lastEndMs = scheduled.reduce((maxEnd, item) => {
    const { endMs } = getPlacementWindowMs(item);
    return endMs > maxEnd ? endMs : maxEnd;
  }, nowMs);

  const startMs = Math.max(nowMs, lastEndMs);
  const endMs = startMs + clamped * DAY_MS;

  return {
    queuePosition: scheduled.length + 1,
    aheadCount: scheduled.length,
    startMs,
    endMs,
    startDate: toIsoDate(startMs),
    endDate: toIsoDate(endMs),
    currentLive: scheduled.find((p) => p.status === 'active') || null,
  };
}

/**
 * Returns the single live campaign whose scheduled window covers `nowMs`.
 * If multiple somehow overlap, prefers the earliest submitted campaign (FIFO).
 */
export function pickActivePlacementForSlot(
  placements: MarketPlacement[],
  slotId: MarketPlacementSlotId,
  nowMs = Date.now()
): MarketPlacement | null {
  const liveCandidates = placements.filter((p) => {
    if (p.slotId !== slotId) return false;
    if (p.status !== 'active' && p.status !== 'queued') return false;
    const { startMs, endMs } = getPlacementWindowMs(p);
    return startMs <= nowMs && nowMs < endMs;
  });

  if (liveCandidates.length === 0) return null;
  liveCandidates.sort((a, b) => {
    const subDiff = getPlacementSubmittedMs(a) - getPlacementSubmittedMs(b);
    if (subDiff !== 0) return subDiff;
    return a.id.localeCompare(b.id);
  });
  return liveCandidates[0];
}

export function getQueuedPlacementsForSlot(
  placements: MarketPlacement[],
  slotId: MarketPlacementSlotId,
  nowMs = Date.now()
): MarketPlacement[] {
  const { updated } = recomputeCampaignQueue(placements, slotId, nowMs);
  return updated
    .filter((p) => p.slotId === slotId && (p.status === 'active' || p.status === 'queued'))
    .sort((a, b) => (a.queuePosition || 999) - (b.queuePosition || 999));
}

export function subscribeCampaignSettings(
  onUpdate: (settings: MarketCampaignSettings) => void
): () => void {
  onUpdate(readLocalCampaignSettings());
  const onLocal = () => onUpdate(readLocalCampaignSettings());
  window.addEventListener('sanctuary_campaign_settings_updated', onLocal);

  if (!isSignedInCloud()) {
    return () => window.removeEventListener('sanctuary_campaign_settings_updated', onLocal);
  }

  let cancelled = false;
  void getDoc(doc(db, 'market_placement_pricing', CAMPAIGN_SETTINGS_DOC_ID))
    .then((snap) => {
      if (cancelled || !snap.exists()) return;
      const data = snap.data() as Partial<MarketCampaignSettings>;
      const next: MarketCampaignSettings = {
        approvalMode: data.approvalMode === 'auto' ? 'auto' : 'manual',
        maxDurationDays: MAX_CAMPAIGN_DURATION_DAYS,
        freeForPaidPremiumOnly: true,
        updatedAt: data.updatedAt,
      };
      writeLocalCampaignSettings(next, false);
      onUpdate(next);
    })
    .catch(() => {
      if (!cancelled) onUpdate(readLocalCampaignSettings());
    });

  return () => {
    cancelled = true;
    window.removeEventListener('sanctuary_campaign_settings_updated', onLocal);
  };
}

export async function updateCampaignSettings(
  approvalMode: MarketCampaignApprovalMode
): Promise<MarketCampaignSettings> {
  const next: MarketCampaignSettings = {
    approvalMode: approvalMode === 'auto' ? 'auto' : 'manual',
    maxDurationDays: MAX_CAMPAIGN_DURATION_DAYS,
    freeForPaidPremiumOnly: true,
  };
  writeLocalCampaignSettings(next, true);

  if (isSignedInCloud()) {
    await setDoc(doc(db, 'market_placement_pricing', CAMPAIGN_SETTINGS_DOC_ID), {
      slotId: CAMPAIGN_SETTINGS_DOC_ID,
      approvalMode: next.approvalMode,
      maxDurationDays: MAX_CAMPAIGN_DURATION_DAYS,
      freeForPaidPremiumOnly: true,
      updatedAt: serverTimestamp(),
    });
  }
  return next;
}

export function subscribePlacementPricing(
  onUpdate: (pricing: Record<MarketPlacementSlotId, MarketPlacementPricing>) => void
): () => void {
  onUpdate(readLocalPricing());

  const onLocal = () => onUpdate(readLocalPricing());
  window.addEventListener('sanctuary_placements_pricing_updated', onLocal);

  const tsKey = 'sanctuary_placements_pricing_ts_v2';
  if (!isSignedInCloud() || isPlacementCacheFresh(tsKey)) {
    return () => window.removeEventListener('sanctuary_placements_pricing_updated', onLocal);
  }

  let cancelled = false;
  const q = query(collection(db, 'market_placement_pricing'), limit(10));
  void getDocs(q)
    .then((snap) => {
      if (cancelled) return;
      const next: Record<MarketPlacementSlotId, MarketPlacementPricing> = {
        hero_featured: { ...DEFAULT_PLACEMENT_PRICING.hero_featured },
        seller_spotlight: { ...DEFAULT_PLACEMENT_PRICING.seller_spotlight },
      };
      snap.docs.forEach((d) => {
        const id = d.id;
        if (id === 'hero_featured' || id === 'seller_spotlight') {
          next[id] = mergePricing(id, d.data() as Partial<MarketPlacementPricing>);
        } else if (id === CAMPAIGN_SETTINGS_DOC_ID) {
          const data = d.data() as Partial<MarketCampaignSettings>;
          writeLocalCampaignSettings(
            {
              approvalMode: data.approvalMode === 'auto' ? 'auto' : 'manual',
              maxDurationDays: MAX_CAMPAIGN_DURATION_DAYS,
              freeForPaidPremiumOnly: true,
              updatedAt: data.updatedAt,
            },
            true
          );
        }
      });
      writeLocalPricing(next, false);
      markPlacementCacheFresh(tsKey);
      onUpdate(next);
    })
    .catch(() => {
      if (!cancelled) onUpdate(readLocalPricing());
    });

  return () => {
    cancelled = true;
    window.removeEventListener('sanctuary_placements_pricing_updated', onLocal);
  };
}

export async function updatePlacementPricing(
  slotId: MarketPlacementSlotId,
  tiers: MarketPlacementTier[]
): Promise<MarketPlacementPricing> {
  const base = DEFAULT_PLACEMENT_PRICING[slotId];
  const cleanTiers: MarketPlacementTier[] = base.tiers.map((dt) => {
    const incoming = tiers.find((t) => Number(t.days) === dt.days);
    const priceUsd = Math.max(0, Math.min(10000, Number(incoming?.priceUsd ?? dt.priceUsd)));
    const priceCoins = Math.max(
      0,
      Math.min(1000000, Math.round(Number(incoming?.priceCoins ?? priceUsd * COINS_PER_USD_PLACEMENT)))
    );
    return {
      days: dt.days,
      label: dt.label,
      priceUsd,
      priceCoins,
      ...(dt.badge ? { badge: dt.badge } : {}),
    };
  });

  const updated: MarketPlacementPricing = {
    ...base,
    tiers: cleanTiers,
  };

  const current = readLocalPricing();
  clearPlacementCacheTs('sanctuary_placements_pricing_ts_v2');
  writeLocalPricing({ ...current, [slotId]: updated }, true);

  if (isSignedInCloud()) {
    await setDoc(doc(db, 'market_placement_pricing', slotId), {
      slotId,
      slotName: updated.slotName,
      tagline: updated.tagline,
      tiers: cleanTiers.map((t) => ({
        days: t.days,
        label: t.label,
        priceUsd: t.priceUsd,
        priceCoins: t.priceCoins,
        badge: t.badge || '',
      })),
      updatedAt: serverTimestamp(),
    });
  }

  return updated;
}

export function subscribeActivePlacements(
  onUpdate: (items: MarketPlacement[]) => void
): () => void {
  const emitLocal = () => {
    const all = readLocalPlacements();
    const { updated: u1 } = recomputeCampaignQueue(all, 'hero_featured');
    const { updated: u2 } = recomputeCampaignQueue(u1, 'seller_spotlight');
    onUpdate(u2.filter((p) => p.status === 'active' || p.status === 'queued'));
  };
  emitLocal();

  const onLocal = () => emitLocal();
  window.addEventListener('sanctuary_placements_updated', onLocal);

  const tsKey = 'sanctuary_placements_active_ts_v2';
  if (!isSignedInCloud() || isPlacementCacheFresh(tsKey)) {
    return () => window.removeEventListener('sanctuary_placements_updated', onLocal);
  }

  let cancelled = false;
  const q = query(
    collection(db, 'market_placements'),
    where('status', 'in', ['active', 'queued']),
    limit(60)
  );

  void getDocs(q)
    .then((snap) => {
      if (cancelled) return;
      const cloud = snap.docs.map((d) => normalizePlacementDoc(d.id, d.data()));
      const cloudIds = new Set(cloud.map((c) => c.id));
      const cached = readLocalPlacements();
      const preserved = cached.filter(
        (l) => !cloudIds.has(l.id) && (l.id.startsWith('place_local_') || (l.status !== 'active' && l.status !== 'queued'))
      );
      const merged = [...cloud, ...preserved];
      const { updated: u1 } = recomputeCampaignQueue(merged, 'hero_featured');
      const { updated: u2 } = recomputeCampaignQueue(u1, 'seller_spotlight');
      writeLocalPlacements(u2, false);
      markPlacementCacheFresh(tsKey);
      onUpdate(u2.filter((p) => p.status === 'active' || p.status === 'queued'));
    })
    .catch(() => {
      if (!cancelled) emitLocal();
    });

  return () => {
    cancelled = true;
    window.removeEventListener('sanctuary_placements_updated', onLocal);
  };
}

export function subscribeSellerPlacements(
  uid: string | undefined,
  onUpdate: (items: MarketPlacement[]) => void
): () => void {
  if (!uid) {
    onUpdate([]);
    return () => {};
  }
  const emitLocal = () => {
    const mine = readLocalPlacements()
      .filter((p) => p.sellerId === uid)
      .sort((a, b) => getPlacementSubmittedMs(b) - getPlacementSubmittedMs(a));
    onUpdate(mine);
  };
  emitLocal();

  const onLocal = () => emitLocal();
  window.addEventListener('sanctuary_placements_updated', onLocal);

  const tsKey = `sanctuary_placements_seller_ts_${uid}`;
  if (!isSignedInCloud() || isPlacementCacheFresh(tsKey)) {
    return () => window.removeEventListener('sanctuary_placements_updated', onLocal);
  }

  let cancelled = false;
  const q = query(
    collection(db, 'market_placements'),
    where('sellerId', '==', auth.currentUser!.uid),
    limit(40)
  );

  void getDocs(q)
    .then((snap) => {
      if (cancelled) return;
      const cloud = snap.docs.map((d) => normalizePlacementDoc(d.id, d.data()));
      const byId = new Map<string, MarketPlacement>();
      readLocalPlacements().forEach((item) => byId.set(item.id, item));
      cloud.forEach((item) => byId.set(item.id, item));
      const all = Array.from(byId.values()).sort(
        (a, b) => getPlacementSubmittedMs(b) - getPlacementSubmittedMs(a)
      );
      writeLocalPlacements(all, false);
      markPlacementCacheFresh(tsKey);
      onUpdate(all.filter((p) => p.sellerId === uid || p.sellerId === auth.currentUser?.uid));
    })
    .catch(() => {
      if (!cancelled) emitLocal();
    });

  return () => {
    cancelled = true;
    window.removeEventListener('sanctuary_placements_updated', onLocal);
  };
}

export function subscribeAllPlacementsForAdmin(
  enabled: boolean,
  onUpdate: (items: MarketPlacement[]) => void
): () => void {
  if (!enabled) {
    onUpdate([]);
    return () => {};
  }
  const emitLocal = () => {
    const all = readLocalPlacements().sort(
      (a, b) => getPlacementSubmittedMs(a) - getPlacementSubmittedMs(b)
    );
    onUpdate(all);
  };
  emitLocal();

  const onLocal = () => emitLocal();
  window.addEventListener('sanctuary_placements_updated', onLocal);

  if (!isSignedInCloud()) {
    return () => window.removeEventListener('sanctuary_placements_updated', onLocal);
  }

  let cancelled = false;
  const q = query(collection(db, 'market_placements'), limit(80));
  void getDocs(q)
    .then((snap) => {
      if (cancelled) return;
      const items = snap.docs
        .map((d) => normalizePlacementDoc(d.id, d.data()))
        .sort((a, b) => getPlacementSubmittedMs(a) - getPlacementSubmittedMs(b));
      writeLocalPlacements(items, false);
      onUpdate(items);
    })
    .catch(() => {
      if (!cancelled) emitLocal();
    });

  return () => {
    cancelled = true;
    window.removeEventListener('sanctuary_placements_updated', onLocal);
  };
}

function normalizePlacementDoc(id: string, raw: any): MarketPlacement {
  const durationDays = clampCampaignDurationDays(raw?.durationDays);
  const submittedAtMs = getPlacementSubmittedMs({ ...raw, id });
  return {
    ...(raw as MarketPlacement),
    id,
    durationDays,
    submittedAtMs,
    clicks: Number(raw?.clicks) || 0,
    totalPriceUsd: Number(raw?.totalPriceUsd) || 0,
    totalPriceCoins: Number(raw?.totalPriceCoins) || 0,
    productPriceUsd: Number(raw?.productPriceUsd) || 0,
    productCoinPrice: Number(raw?.productCoinPrice) || 0,
    discountPercent: Number(raw?.discountPercent) || 0,
    charityPledgePct: Number(raw?.charityPledgePct) || 0,
  };
}

async function fetchSlotQueuePlacements(slotId: MarketPlacementSlotId): Promise<MarketPlacement[]> {
  const local = readLocalPlacements();
  if (!isSignedInCloud()) return local;
  try {
    const q = query(
      collection(db, 'market_placements'),
      where('slotId', '==', slotId),
      where('status', 'in', ['active', 'queued']),
      limit(60)
    );
    const snap = await getDocs(q);
    const byId = new Map<string, MarketPlacement>();
    local.forEach((p) => byId.set(p.id, p));
    snap.docs.forEach((d) => byId.set(d.id, normalizePlacementDoc(d.id, d.data())));
    return Array.from(byId.values());
  } catch {
    return local;
  }
}

async function commitQueueChanges(changes: MarketPlacement[]): Promise<void> {
  if (!isSignedInCloud() || changes.length === 0) return;
  const cloudChanges = changes.filter((c) => !c.id.startsWith('place_local_'));
  if (cloudChanges.length === 0) return;

  const batch = writeBatch(db);
  for (const item of cloudChanges) {
    batch.update(doc(db, 'market_placements', item.id), {
      status: item.status,
      startDate: item.startDate,
      endDate: item.endDate,
      scheduledStartMs: item.scheduledStartMs ?? getPlacementWindowMs(item).startMs,
      scheduledEndMs: item.scheduledEndMs ?? getPlacementWindowMs(item).endMs,
      queuePosition: item.queuePosition ?? 0,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export interface BookPlacementInput {
  slotId: MarketPlacementSlotId;
  sellerId: string;
  storeName: string;
  title: string;
  message: string;
  imageUrl: string;
  listingId?: string;
  productPriceUsd: number;
  productCoinPrice?: number;
  discountPercent?: number;
  charityPledgePct?: number;
  ctaLabel?: string;
  durationDays: number;
  totalPriceUsd: number;
  totalPriceCoins: number;
  paymentMethod: MarketPlacementPaymentMethod;
  paymentReference?: string;
  isPaidPremiumSeller: boolean;
  isAdmin?: boolean;
  approvalMode?: MarketCampaignApprovalMode;
}

export async function bookMarketPlacement(input: BookPlacementInput): Promise<MarketPlacement> {
  const durationDays = clampCampaignDurationDays(input.durationDays);
  const isFreeEligible = Boolean(input.isPaidPremiumSeller || input.isAdmin);

  if (input.paymentMethod === 'premium_free' && !isFreeEligible) {
    throw new Error(
      'Free market campaigns are strictly reserved for active paid Premium sellers. Free trials do not start a Premium plan.'
    );
  }

  const rawImage = (input.imageUrl || '').trim();
  if (rawImage.startsWith('data:') && rawImage.length > 350000) {
    throw new Error('Banner image is too large. Please upload a smaller photo (under 250 KB after compression).');
  }
  const safeImage = rawImage.length <= 350000 ? rawImage : '';

  const nowMs = Date.now();
  const effectiveSettings = readLocalCampaignSettings();
  let approvalMode: MarketCampaignApprovalMode = input.approvalMode || effectiveSettings.approvalMode;

  if (isSignedInCloud()) {
    try {
      const cfgSnap = await getDoc(doc(db, 'market_placement_pricing', CAMPAIGN_SETTINGS_DOC_ID));
      if (cfgSnap.exists()) {
        approvalMode = cfgSnap.data()?.approvalMode === 'auto' ? 'auto' : 'manual';
        writeLocalCampaignSettings(
          {
            approvalMode,
            maxDurationDays: MAX_CAMPAIGN_DURATION_DAYS,
            freeForPaidPremiumOnly: true,
          },
          false
        );
      }
    } catch {
      // Keep local setting fallback
    }
  }

  const shouldAutoAccept = Boolean(input.isAdmin || approvalMode === 'auto');
  const existingPool = await fetchSlotQueuePlacements(input.slotId);
  const preview = previewNextCampaignWindow(existingPool, input.slotId, durationDays, nowMs);

  const initialStatus: MarketPlacementStatus = shouldAutoAccept
    ? preview.startMs <= nowMs
      ? 'active'
      : 'queued'
    : 'pending';

  const isFreeCampaign = input.paymentMethod === 'premium_free' && isFreeEligible;

  const payload = {
    slotId: input.slotId,
    sellerId: auth.currentUser?.uid || input.sellerId,
    storeName: input.storeName.trim().slice(0, 120) || 'Verified Seller',
    title: input.title.trim().slice(0, 120),
    message: input.message.trim().slice(0, 320),
    imageUrl: safeImage,
    listingId: (input.listingId || '').trim().slice(0, 128),
    productPriceUsd: Math.max(0, Math.min(100000, Number(input.productPriceUsd) || 0)),
    productCoinPrice: Math.max(
      0,
      Math.min(
        10000000,
        Math.round(
          Number(input.productCoinPrice) || (Number(input.productPriceUsd) || 0) * COINS_PER_USD_PLACEMENT
        )
      )
    ),
    discountPercent: Math.max(0, Math.min(80, Math.round(Number(input.discountPercent) || 0))),
    charityPledgePct: Math.max(0, Math.min(100, Math.round(Number(input.charityPledgePct) || 0))),
    ctaLabel: (input.ctaLabel || 'Shop Now').trim().slice(0, 32) || 'Shop Now',
    durationDays,
    totalPriceUsd: isFreeCampaign ? 0 : Math.max(0, Math.min(10000, Number(input.totalPriceUsd) || 0)),
    totalPriceCoins: isFreeCampaign ? 0 : Math.max(0, Math.min(1000000, Math.round(Number(input.totalPriceCoins) || 0))),
    paymentMethod: input.paymentMethod,
    paymentReference: (input.paymentReference || '').trim().slice(0, 120),
    status: initialStatus,
    clicks: 0,
    startDate: preview.startDate,
    endDate: preview.endDate,
    submittedAtMs: nowMs,
    scheduledStartMs: preview.startMs,
    scheduledEndMs: preview.endMs,
    queuePosition: preview.queuePosition,
    isFreePremiumCampaign: isFreeCampaign,
    approvalModeAtSubmit: approvalMode,
  };

  let id = `place_local_${nowMs}`;
  if (isSignedInCloud()) {
    const ref = await addDoc(collection(db, 'market_placements'), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    id = ref.id;
  }

  const created: MarketPlacement = {
    ...payload,
    id,
    createdAt: new Date(nowMs).toISOString(),
  };

  const merged = [created, ...existingPool.filter((p) => p.id !== id)];
  const { updated } = shouldAutoAccept
    ? recomputeCampaignQueue(merged, input.slotId, nowMs)
    : { updated: merged };

  clearPlacementCacheTs('sanctuary_placements_active_ts_v2');
  clearPlacementCacheTs(`sanctuary_placements_seller_ts_${input.sellerId}`);
  writeLocalPlacements(updated, true);
  return updated.find((p) => p.id === id) || created;
}

/**
 * Approves a pending/paused campaign request and inserts it into the slot's
 * FIFO sequential queue ordered strictly by submission timestamp.
 */
export async function approveMarketPlacement(placementId: string): Promise<MarketPlacement | null> {
  const allLocal = readLocalPlacements();
  const target = allLocal.find((p) => p.id === placementId);
  if (!target) {
    if (isSignedInCloud() && !placementId.startsWith('place_local_')) {
      const snap = await getDoc(doc(db, 'market_placements', placementId));
      if (!snap.exists()) return null;
      const fetched = normalizePlacementDoc(snap.id, snap.data());
      return approvePlacementInternal([fetched], fetched);
    }
    return null;
  }
  const pool = await fetchSlotQueuePlacements(target.slotId);
  const poolById = new Map<string, MarketPlacement>();
  pool.forEach((p) => poolById.set(p.id, p));
  poolById.set(target.id, target);
  return approvePlacementInternal(Array.from(poolById.values()), target);
}

async function approvePlacementInternal(
  pool: MarketPlacement[],
  target: MarketPlacement
): Promise<MarketPlacement> {
  const nowMs = Date.now();
  const seed = pool.map((p) =>
    p.id === target.id
      ? {
          ...p,
          durationDays: clampCampaignDurationDays(p.durationDays),
          status: 'queued' as MarketPlacementStatus,
          scheduledStartMs: undefined,
          scheduledEndMs: undefined,
        }
      : p
  );

  const { updated, changes } = recomputeCampaignQueue(seed, target.slotId, nowMs);
  clearPlacementCacheTs('sanctuary_placements_active_ts_v2');
  writeLocalPlacements(updated, true);

  // Ensure target itself is committed even if its fields matched pre-estimate
  const targetUpdated = updated.find((p) => p.id === target.id) || target;
  const toCommit = changes.some((c) => c.id === targetUpdated.id)
    ? changes
    : [targetUpdated, ...changes];

  await commitQueueChanges(toCommit);
  return targetUpdated;
}

export async function updateMarketPlacementStatus(
  placementId: string,
  status: MarketPlacementStatus,
  _durationDays?: MarketPlacementDurationDays
): Promise<void> {
  if (status === 'active' || status === 'queued') {
    await approveMarketPlacement(placementId);
    return;
  }

  const allLocal = readLocalPlacements();
  const target = allLocal.find((p) => p.id === placementId);
  const nowMs = Date.now();

  if (target) {
    const pool = await fetchSlotQueuePlacements(target.slotId);
    const poolById = new Map<string, MarketPlacement>();
    pool.forEach((p) => poolById.set(p.id, p));
    poolById.set(target.id, { ...target, status, queuePosition: 0 });
    const { updated, changes } = recomputeCampaignQueue(Array.from(poolById.values()), target.slotId, nowMs);

    clearPlacementCacheTs('sanctuary_placements_active_ts_v2');
    writeLocalPlacements(updated, true);

    if (isSignedInCloud() && !placementId.startsWith('place_local_')) {
      await updateDoc(doc(db, 'market_placements', placementId), {
        status,
        queuePosition: 0,
        updatedAt: serverTimestamp(),
      });
    }
    await commitQueueChanges(changes.filter((c) => c.id !== placementId));
    return;
  }

  clearPlacementCacheTs('sanctuary_placements_active_ts_v2');
  writeLocalPlacements(
    allLocal.map((p) => (p.id === placementId ? { ...p, status, queuePosition: 0 } : p)),
    true
  );
  if (isSignedInCloud() && !placementId.startsWith('place_local_')) {
    await updateDoc(doc(db, 'market_placements', placementId), {
      status,
      queuePosition: 0,
      updatedAt: serverTimestamp(),
    });
  }
}

export async function deleteMarketPlacement(placementId: string): Promise<void> {
  const allLocal = readLocalPlacements();
  const target = allLocal.find((p) => p.id === placementId);
  const remaining = allLocal.filter((p) => p.id !== placementId);

  clearPlacementCacheTs('sanctuary_placements_active_ts_v2');
  if (target) {
    const { updated, changes } = recomputeCampaignQueue(remaining, target.slotId, Date.now());
    writeLocalPlacements(updated, true);
    if (isSignedInCloud() && !placementId.startsWith('place_local_')) {
      await deleteDoc(doc(db, 'market_placements', placementId));
    }
    await commitQueueChanges(changes);
    return;
  }

  writeLocalPlacements(remaining, true);
  if (isSignedInCloud() && !placementId.startsWith('place_local_')) {
    await deleteDoc(doc(db, 'market_placements', placementId));
  }
}

export async function incrementMarketPlacementClick(placementId: string): Promise<void> {
  if (!placementId) return;
  const next = readLocalPlacements().map((p) =>
    p.id === placementId ? { ...p, clicks: (Number(p.clicks) || 0) + 1 } : p
  );
  writeLocalPlacements(next, false);

  if (isSignedInCloud() && !placementId.startsWith('place_local_')) {
    try {
      await updateDoc(doc(db, 'market_placements', placementId), {
        clicks: increment(1),
      });
    } catch {
      // Non-fatal counter error
    }
  }
}
