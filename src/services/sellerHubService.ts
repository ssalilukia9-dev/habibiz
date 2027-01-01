import {
  db,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  addDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  serverTimestamp,
} from '../lib/sanctuaryStore.ts';
import { auth } from '../lib/sanctuaryAuth.ts';
import { TERMS_OF_SALE_VERSION } from '../components/SellerTermsOfSaleModal.tsx';

export type SellerCampaignType = 'standard' | 'bundle' | 'whatsapp_card' | 'barakah_charity';
export type SeasonalBundleTemplateId =
  | 'jumuah_drop'
  | 'ramadan_eid'
  | 'umrah_essentials'
  | 'sunnah_selfcare';

export interface SeasonalBundleTemplate {
  id: SeasonalBundleTemplateId;
  name: string;
  tagline: string;
  suggestedDiscountPct: number;
  suggestedDays: number;
  suggestedCharityPct: number;
  defaultMessage: string;
}

export const SEASONAL_BUNDLE_TEMPLATES: SeasonalBundleTemplate[] = [
  {
    id: 'jumuah_drop',
    name: "Jumu'ah Drop",
    tagline: 'Friday limited release bundle',
    suggestedDiscountPct: 10,
    suggestedDays: 3,
    suggestedCharityPct: 5,
    defaultMessage: "Jumu'ah Mubarak! Explore our special Friday bundle in Habibi Market — limited stock with Barakah savings.",
  },
  {
    id: 'ramadan_eid',
    name: 'Ramadan & Eid Gift Box',
    tagline: 'Curated seasonal gifting set',
    suggestedDiscountPct: 15,
    suggestedDays: 14,
    suggestedCharityPct: 10,
    defaultMessage: 'Prepare gifts full of warmth for Ramadan & Eid. Save on our curated Halal gift box — order before the countdown ends.',
  },
  {
    id: 'umrah_essentials',
    name: 'Umrah Essentials',
    tagline: 'Travel-ready sacred journey kit',
    suggestedDiscountPct: 12,
    suggestedDays: 21,
    suggestedCharityPct: 5,
    defaultMessage: 'Traveling for Umrah soon? Everything you need packed in one blessed essentials kit at a bundle discount.',
  },
  {
    id: 'sunnah_selfcare',
    name: 'Sunnah Self-Care',
    tagline: 'Attar, miswak, honey & wellness',
    suggestedDiscountPct: 10,
    suggestedDays: 10,
    suggestedCharityPct: 10,
    defaultMessage: 'Revive timeless Sunnah wellness with our pure self-care bundle — crafted with care and Barakah.',
  },
];

export interface SellerCampaign {
  id: string;
  sellerId: string;
  title: string;
  channel: 'In-App Spotlight' | 'WhatsApp Broadcast' | 'NoorTalk Post' | 'Email & Push';
  campaignType?: SellerCampaignType;
  bundleTemplate?: SeasonalBundleTemplateId | '';
  discountPercent?: number;
  charityPledgePct?: number;
  linkedListingIds?: string[];
  clicks?: number;
  shares?: number;
  message: string;
  budgetUsd: number;
  status: 'active' | 'paused' | 'ended';
  startDate: string;
  endDate: string;
  createdAt?: any;
}

export interface SellerDiscount {
  id: string;
  sellerId: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrderUsd: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  expiresAt: string;
  createdAt?: any;
}

export interface SellerComplianceRecord {
  userId?: string;
  legalFullName: string;
  governmentIdType: string;
  governmentIdLast4: string;
  businessRegistration: string;
  taxId: string;
  emergencyPhone: string;
  complianceStatus?: 'pending' | 'verified' | 'action_required';
  submittedAt?: string;
  updatedAt?: any;
}

export interface SellerListingRecord {
  id: string;
  sellerId: string;
  title: string;
  description?: string;
  price: number;
  coinPrice?: number;
  pricingMode?: 'both' | 'coins' | 'cash';
  stockCount?: number;
  category?: string;
  aisle?: string;
  isDigital?: boolean;
  status?: 'active' | 'hidden' | 'draft' | string;
  imageUrl?: string;
  views?: number;
  rating?: number;
  charityPledgePct?: number;
  bundleDiscountPct?: number;
  bundleLabel?: string;
  bundleEndDate?: string;
  createdAt?: any;
}

const isCloudUid = (uid?: string | null) =>
  Boolean(
    uid &&
      auth.currentUser &&
      !uid.startsWith('local_') &&
      !uid.startsWith('rest_') &&
      !uid.startsWith('guest_')
  );

const localKey = (kind: string, uid: string) => `sanctuary_seller_${kind}_${uid}`;

function readLocalArray<T>(kind: string, uid?: string): T[] {
  if (!uid) return [];
  try {
    const raw = localStorage.getItem(localKey(kind, uid));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalArray<T>(kind: string, uid: string, data: T[]) {
  try {
    localStorage.setItem(localKey(kind, uid), JSON.stringify(data.slice(0, 100)));
  } catch {}
}

const SELLER_CACHE_TTL_MS = 5 * 60 * 1000;
const isSellerCacheFresh = (key: string): boolean => {
  try {
    const ts = Number(localStorage.getItem(key) || 0);
    return ts > 0 && Date.now() - ts < SELLER_CACHE_TTL_MS;
  } catch {
    return false;
  }
};
const markSellerCacheFresh = (key: string) => {
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {}
};

export function getLocalSellerCompliance(uid?: string): SellerComplianceRecord | null {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(localKey('compliance', uid));
    return raw ? (JSON.parse(raw) as SellerComplianceRecord) : null;
  } catch {
    return null;
  }
}

export async function loadSellerCompliance(uid?: string): Promise<SellerComplianceRecord | null> {
  if (!uid) return null;
  const local = getLocalSellerCompliance(uid);
  if (!isCloudUid(uid)) return local;
  try {
    const snap = await getDoc(
      doc(db, 'seller_profiles', auth.currentUser!.uid, 'private', 'compliance')
    );
    if (snap.exists()) {
      const data = snap.data() as SellerComplianceRecord;
      try {
        localStorage.setItem(localKey('compliance', uid), JSON.stringify(data));
      } catch {}
      return data;
    }
  } catch {
    // Non-fatal fallback
  }
  return local;
}

export async function saveSellerCompliance(
  uid: string,
  record: SellerComplianceRecord
): Promise<SellerComplianceRecord> {
  const normalized: SellerComplianceRecord = {
    userId: uid,
    legalFullName: (record.legalFullName || '').trim().slice(0, 160),
    governmentIdType: (record.governmentIdType || 'National ID').trim().slice(0, 80),
    governmentIdLast4: (record.governmentIdLast4 || '').replace(/[^\w]/g, '').slice(-4),
    businessRegistration: (record.businessRegistration || '').trim().slice(0, 120),
    taxId: (record.taxId || '').trim().slice(0, 120),
    emergencyPhone: (record.emergencyPhone || '').trim().slice(0, 40),
    complianceStatus: record.complianceStatus || 'pending',
    submittedAt: record.submittedAt || new Date().toISOString(),
  };

  try {
    localStorage.setItem(localKey('compliance', uid), JSON.stringify(normalized));
  } catch {}

  if (isCloudUid(uid)) {
    await setDoc(doc(db, 'seller_profiles', auth.currentUser!.uid, 'private', 'compliance'), {
      ...normalized,
      userId: auth.currentUser!.uid,
      updatedAt: serverTimestamp(),
    });
  }
  return normalized;
}

export async function acceptSellerTermsOfSale(uid: string): Promise<{
  termsOfSaleAccepted: boolean;
  termsOfSaleAcceptedAt: string;
  termsOfSaleVersion: string;
}> {
  const acceptedAt = new Date().toISOString();
  const payload = {
    termsOfSaleAccepted: true,
    termsOfSaleAcceptedAt: acceptedAt,
    termsOfSaleVersion: TERMS_OF_SALE_VERSION,
  };

  try {
    const profKey = `sanctuary_seller_profile_${uid}`;
    const raw = localStorage.getItem(profKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      localStorage.setItem(profKey, JSON.stringify({ ...parsed, ...payload }));
    }
  } catch {}

  if (isCloudUid(uid)) {
    await setDoc(
      doc(db, 'seller_profiles', auth.currentUser!.uid),
      {
        userId: auth.currentUser!.uid,
        ...payload,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  try {
    window.dispatchEvent(
      new CustomEvent('sanctuary_seller_terms_updated', {
        detail: { uid, ...payload },
      })
    );
  } catch {}

  return payload;
}

export function subscribeSellerListings(
  uid: string,
  onUpdate: (listings: SellerListingRecord[]) => void,
  maxLimit = 150
): () => void {
  const readLocalListings = () => {
    try {
      const raw = localStorage.getItem('sanctuary_local_market_listings');
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr)
        ? (arr.filter((item: any) => item?.sellerId === uid) as SellerListingRecord[])
        : [];
    } catch {
      return [];
    }
  };

  onUpdate(readLocalListings());
  const onLocal = () => onUpdate(readLocalListings());
  window.addEventListener('sanctuary_market_updated', onLocal);

  const tsKey = `sanctuary_seller_listings_ts_${uid}`;
  if (!isCloudUid(uid) || isSellerCacheFresh(tsKey)) {
    return () => window.removeEventListener('sanctuary_market_updated', onLocal);
  }

  let cancelled = false;
  const q = query(
    collection(db, 'listings'),
    where('sellerId', '==', auth.currentUser!.uid),
    limit(Math.max(40, Math.min(200, maxLimit)))
  );
  void getDocs(q)
    .then((snap) => {
      if (cancelled) return;
      const cloud = snap.docs.map((d) => ({
        ...(d.data() as SellerListingRecord),
        id: d.id,
      }));
      cloud.sort((a, b) => {
        const msA = a.createdAt?.seconds ? a.createdAt.seconds * 1000 : new Date(a.createdAt || 0).getTime();
        const msB = b.createdAt?.seconds ? b.createdAt.seconds * 1000 : new Date(b.createdAt || 0).getTime();
        return msB - msA;
      });
      markSellerCacheFresh(tsKey);
      onUpdate(cloud);
    })
    .catch((err) => {
      console.warn('Seller listings cache fetch fallback:', err);
    });

  return () => {
    cancelled = true;
    window.removeEventListener('sanctuary_market_updated', onLocal);
  };
}

export async function updateSellerListingStock(
  uid: string,
  listingId: string,
  nextStock: number
): Promise<void> {
  const safeStock = Math.max(0, Math.min(99999, Math.round(nextStock)));
  try {
    const raw = localStorage.getItem('sanctuary_local_market_listings');
    if (raw) {
      const arr = JSON.parse(raw);
      localStorage.setItem(
        'sanctuary_local_market_listings',
        JSON.stringify(arr.map((it: any) => (it.id === listingId ? { ...it, stockCount: safeStock } : it)))
      );
      window.dispatchEvent(new Event('sanctuary_market_updated'));
    }
  } catch {}
  if (isCloudUid(uid) && !listingId.startsWith('item_')) {
    await updateDoc(doc(db, 'listings', listingId), {
      stockCount: safeStock,
      updatedAt: serverTimestamp(),
    });
  }
}

export async function toggleSellerListingVisibility(
  uid: string,
  listingId: string,
  nextStatus: 'active' | 'hidden'
): Promise<void> {
  try {
    const raw = localStorage.getItem('sanctuary_local_market_listings');
    if (raw) {
      const arr = JSON.parse(raw);
      localStorage.setItem(
        'sanctuary_local_market_listings',
        JSON.stringify(arr.map((it: any) => (it.id === listingId ? { ...it, status: nextStatus } : it)))
      );
      window.dispatchEvent(new Event('sanctuary_market_updated'));
    }
  } catch {}
  if (isCloudUid(uid) && !listingId.startsWith('item_')) {
    await updateDoc(doc(db, 'listings', listingId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  }
}

export async function deleteSellerListing(uid: string, listingId: string): Promise<void> {
  try {
    const raw = localStorage.getItem('sanctuary_local_market_listings');
    if (raw) {
      const arr = JSON.parse(raw);
      localStorage.setItem(
        'sanctuary_local_market_listings',
        JSON.stringify(arr.filter((it: any) => it.id !== listingId))
      );
      window.dispatchEvent(new Event('sanctuary_market_updated'));
    }
  } catch {}
  if (isCloudUid(uid) && !listingId.startsWith('item_')) {
    await deleteDoc(doc(db, 'listings', listingId));
  }
}

export function subscribeSellerCampaigns(
  uid: string,
  onUpdate: (items: SellerCampaign[]) => void
): () => void {
  onUpdate(readLocalArray<SellerCampaign>('campaigns', uid));
  const onLocal = () => onUpdate(readLocalArray<SellerCampaign>('campaigns', uid));
  window.addEventListener('sanctuary_seller_campaigns_updated', onLocal);

  const tsKey = `sanctuary_seller_campaigns_ts_${uid}`;
  if (!isCloudUid(uid) || isSellerCacheFresh(tsKey)) {
    return () => window.removeEventListener('sanctuary_seller_campaigns_updated', onLocal);
  }

  let cancelled = false;
  const q = query(
    collection(db, 'seller_profiles', auth.currentUser!.uid, 'campaigns'),
    limit(50)
  );
  void getDocs(q)
    .then((snap) => {
      if (cancelled) return;
      const items = snap.docs.map((d) => ({ ...(d.data() as SellerCampaign), id: d.id }));
      writeLocalArray('campaigns', uid, items);
      markSellerCacheFresh(tsKey);
      onUpdate(items);
    })
    .catch(() => {});

  return () => {
    cancelled = true;
    window.removeEventListener('sanctuary_seller_campaigns_updated', onLocal);
  };
}

export async function createSellerCampaign(
  uid: string,
  input: Omit<SellerCampaign, 'id' | 'sellerId' | 'createdAt'>
): Promise<SellerCampaign> {
  const clean = {
    sellerId: uid,
    title: input.title.trim().slice(0, 140),
    channel: input.channel,
    campaignType: input.campaignType || 'standard',
    bundleTemplate: (input.bundleTemplate || '') as SellerCampaign['bundleTemplate'],
    discountPercent: Math.max(0, Math.min(80, Math.round(Number(input.discountPercent) || 0))),
    charityPledgePct: Math.max(0, Math.min(100, Math.round(Number(input.charityPledgePct) || 0))),
    linkedListingIds: Array.isArray(input.linkedListingIds) ? input.linkedListingIds.slice(0, 10) : [],
    clicks: Math.max(0, Number(input.clicks) || 0),
    shares: Math.max(0, Number(input.shares) || 0),
    message: input.message.trim().slice(0, 500),
    budgetUsd: Math.max(0, Number(input.budgetUsd) || 0),
    status: input.status,
    startDate: input.startDate || new Date().toISOString().slice(0, 10),
    endDate: input.endDate || '',
  };
  let id = `camp_${Date.now()}`;
  if (isCloudUid(uid)) {
    const ref = await addDoc(collection(db, 'seller_profiles', auth.currentUser!.uid, 'campaigns'), {
      ...clean,
      sellerId: auth.currentUser!.uid,
      createdAt: serverTimestamp(),
    });
    id = ref.id;
  }
  const created: SellerCampaign = { ...clean, id, createdAt: new Date().toISOString() };
  writeLocalArray('campaigns', uid, [created, ...readLocalArray<SellerCampaign>('campaigns', uid)]);
  try {
    localStorage.removeItem(`sanctuary_seller_campaigns_ts_${uid}`);
    window.dispatchEvent(new Event('sanctuary_seller_campaigns_updated'));
  } catch {}
  return created;
}

export async function incrementSellerCampaignStat(
  uid: string,
  campaignId: string,
  field: 'clicks' | 'shares'
): Promise<void> {
  const existing = readLocalArray<SellerCampaign>('campaigns', uid);
  const target = existing.find((c) => c.id === campaignId);
  const nextVal = Math.max(0, Number(target?.[field]) || 0) + 1;
  writeLocalArray(
    'campaigns',
    uid,
    existing.map((c) => (c.id === campaignId ? { ...c, [field]: nextVal } : c))
  );
  if (isCloudUid(uid) && !campaignId.startsWith('camp_')) {
    try {
      await updateDoc(doc(db, 'seller_profiles', auth.currentUser!.uid, 'campaigns', campaignId), {
        [field]: nextVal,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore non-fatal counter error
    }
  }
}

export async function updateSellerCampaignStatus(
  uid: string,
  campaignId: string,
  status: SellerCampaign['status']
): Promise<void> {
  writeLocalArray(
    'campaigns',
    uid,
    readLocalArray<SellerCampaign>('campaigns', uid).map((c) =>
      c.id === campaignId ? { ...c, status } : c
    )
  );
  try {
    localStorage.removeItem(`sanctuary_seller_campaigns_ts_${uid}`);
    window.dispatchEvent(new Event('sanctuary_seller_campaigns_updated'));
  } catch {}
  if (isCloudUid(uid) && !campaignId.startsWith('camp_')) {
    await updateDoc(doc(db, 'seller_profiles', auth.currentUser!.uid, 'campaigns', campaignId), {
      status,
      updatedAt: serverTimestamp(),
    });
  }
}

export async function deleteSellerCampaign(uid: string, campaignId: string): Promise<void> {
  writeLocalArray(
    'campaigns',
    uid,
    readLocalArray<SellerCampaign>('campaigns', uid).filter((c) => c.id !== campaignId)
  );
  try {
    localStorage.removeItem(`sanctuary_seller_campaigns_ts_${uid}`);
    window.dispatchEvent(new Event('sanctuary_seller_campaigns_updated'));
  } catch {}
  if (isCloudUid(uid) && !campaignId.startsWith('camp_')) {
    await deleteDoc(doc(db, 'seller_profiles', auth.currentUser!.uid, 'campaigns', campaignId));
  }
}

export function subscribeSellerDiscounts(
  uid: string,
  onUpdate: (items: SellerDiscount[]) => void
): () => void {
  onUpdate(readLocalArray<SellerDiscount>('discounts', uid));
  const onLocal = () => onUpdate(readLocalArray<SellerDiscount>('discounts', uid));
  window.addEventListener('sanctuary_seller_discounts_updated', onLocal);

  const tsKey = `sanctuary_seller_discounts_ts_${uid}`;
  if (!isCloudUid(uid) || isSellerCacheFresh(tsKey)) {
    return () => window.removeEventListener('sanctuary_seller_discounts_updated', onLocal);
  }

  let cancelled = false;
  const q = query(
    collection(db, 'seller_profiles', auth.currentUser!.uid, 'discounts'),
    limit(50)
  );
  void getDocs(q)
    .then((snap) => {
      if (cancelled) return;
      const items = snap.docs.map((d) => ({ ...(d.data() as SellerDiscount), id: d.id }));
      writeLocalArray('discounts', uid, items);
      markSellerCacheFresh(tsKey);
      onUpdate(items);
    })
    .catch(() => {});

  return () => {
    cancelled = true;
    window.removeEventListener('sanctuary_seller_discounts_updated', onLocal);
  };
}

export async function createSellerDiscount(
  uid: string,
  input: Omit<SellerDiscount, 'id' | 'sellerId' | 'usedCount' | 'createdAt'>
): Promise<SellerDiscount> {
  const clean = {
    sellerId: uid,
    code: input.code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32),
    type: input.type,
    value: Math.max(0.01, Number(input.value) || 0),
    minOrderUsd: Math.max(0, Number(input.minOrderUsd) || 0),
    maxUses: Math.max(1, Math.round(Number(input.maxUses) || 100)),
    usedCount: 0,
    active: Boolean(input.active),
    expiresAt: input.expiresAt || '',
  };
  let id = `disc_${Date.now()}`;
  if (isCloudUid(uid)) {
    const ref = await addDoc(collection(db, 'seller_profiles', auth.currentUser!.uid, 'discounts'), {
      ...clean,
      sellerId: auth.currentUser!.uid,
      createdAt: serverTimestamp(),
    });
    id = ref.id;
  }
  const created: SellerDiscount = { ...clean, id, createdAt: new Date().toISOString() };
  writeLocalArray('discounts', uid, [created, ...readLocalArray<SellerDiscount>('discounts', uid)]);
  try {
    localStorage.removeItem(`sanctuary_seller_discounts_ts_${uid}`);
    window.dispatchEvent(new Event('sanctuary_seller_discounts_updated'));
  } catch {}
  return created;
}

export async function toggleSellerDiscount(
  uid: string,
  discountId: string,
  active: boolean
): Promise<void> {
  writeLocalArray(
    'discounts',
    uid,
    readLocalArray<SellerDiscount>('discounts', uid).map((d) =>
      d.id === discountId ? { ...d, active } : d
    )
  );
  try {
    localStorage.removeItem(`sanctuary_seller_discounts_ts_${uid}`);
    window.dispatchEvent(new Event('sanctuary_seller_discounts_updated'));
  } catch {}
  if (isCloudUid(uid) && !discountId.startsWith('disc_')) {
    await updateDoc(doc(db, 'seller_profiles', auth.currentUser!.uid, 'discounts', discountId), {
      active,
      updatedAt: serverTimestamp(),
    });
  }
}

export async function deleteSellerDiscount(uid: string, discountId: string): Promise<void> {
  writeLocalArray(
    'discounts',
    uid,
    readLocalArray<SellerDiscount>('discounts', uid).filter((d) => d.id !== discountId)
  );
  try {
    localStorage.removeItem(`sanctuary_seller_discounts_ts_${uid}`);
    window.dispatchEvent(new Event('sanctuary_seller_discounts_updated'));
  } catch {}
  if (isCloudUid(uid) && !discountId.startsWith('disc_')) {
    await deleteDoc(doc(db, 'seller_profiles', auth.currentUser!.uid, 'discounts', discountId));
  }
}

export function exportRowsToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
