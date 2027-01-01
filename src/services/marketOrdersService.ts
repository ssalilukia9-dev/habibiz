import {
  db,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  limit,
  onSnapshot,
  arrayUnion,
  serverTimestamp,
} from '../lib/sanctuaryStore.ts';
import { auth } from '../lib/sanctuaryAuth.ts';
import { handleFirestoreError, OperationType } from '../lib/utils.ts';

export const MOBILE_MONEY_PROVIDERS = [
  'MTN Mobile Money',
  'Airtel Money',
  'M-Pesa',
  'Wave',
  'Orange Money',
  'EcoCash',
  'Cash App',
  'Zelle',
  'Bank Transfer',
  'Other',
] as const;

export interface SellerPayoutDetails {
  userId?: string;
  paymentLink: string;
  mobileMoneyProvider: string;
  mobileMoneyNumber: string;
  otherPaymentDetails: string;
  updatedAt?: string;
}

export type MarketplaceOrderStatus =
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'ready_to_pay'
  | 'payment_sent'
  | 'completed'
  | 'cancelled';

export interface MarketplaceOrderItem {
  listingId: string;
  title: string;
  quantity: number;
  price: number;
  coinPrice?: number;
  sellerId: string;
  sellerName: string;
  isDigital?: boolean;
  imageUrl?: string;
}

export interface MarketplaceOrderRecord {
  orderId: string;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  deliveryCountry: string;
  deliveryCity: string;
  deliveryAddress: string;
  paymentMethod: 'cash_delivery' | 'coins' | 'whatsapp_escrow';
  totalUsd: number;
  totalCoins: number;
  status: MarketplaceOrderStatus;
  sellerIds: string[];
  items: MarketplaceOrderItem[];
  hasPhysicalItems?: boolean;
  trackingNumber?: string;
  carrier?: string;
  estimatedDelivery?: string;
  buyerConfirmedReceived?: boolean;
  buyerConfirmedAt?: string;
  sellerConfirmedDelivered?: boolean;
  sellerConfirmedAt?: string;
  buyerMarkedPaid?: boolean;
  buyerPaidAt?: string;
  paymentReference?: string;
  paymentMessage?: string;
  buyerReviewed?: boolean;
  buyerRating?: number;
  buyerReviewComment?: string;
  buyerReviewedAt?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface SellerOrderReview {
  orderId: string;
  sellerId: string;
  buyerId: string;
  buyerName: string;
  rating: number;
  comment: string;
  itemTitles: string[];
  createdAt?: any;
}

const payoutLocalKey = (uid: string) => `sanctuary_seller_payout_${uid}`;
const ordersLocalKey = (uid: string) => `sanctuary_market_orders_${uid}`;
const settlementLocalKey = (orderId: string) => `sanctuary_order_settlement_${orderId}`;

export function hasAnyPayoutMethod(payout?: SellerPayoutDetails | null): boolean {
  if (!payout) return false;
  return Boolean(
    payout.paymentLink?.trim() ||
      payout.mobileMoneyNumber?.trim() ||
      payout.otherPaymentDetails?.trim()
  );
}

export function sanitizePayoutUrl(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withScheme);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function getLocalSellerPayout(uid?: string): SellerPayoutDetails | null {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(payoutLocalKey(uid));
    return raw ? (JSON.parse(raw) as SellerPayoutDetails) : null;
  } catch {
    return null;
  }
}

function isCloudUid(uid?: string | null): boolean {
  return Boolean(
    uid &&
      auth.currentUser &&
      !uid.startsWith('local_') &&
      !uid.startsWith('rest_') &&
      !uid.startsWith('guest_')
  );
}

export async function loadSellerPayout(uid?: string): Promise<SellerPayoutDetails | null> {
  if (!uid) return null;
  const local = getLocalSellerPayout(uid);
  if (!isCloudUid(uid)) return local;

  try {
    const snap = await getDoc(doc(db, 'seller_profiles', auth.currentUser!.uid, 'private', 'payout'));
    if (snap.exists()) {
      const data = snap.data() as Partial<SellerPayoutDetails>;
      const normalized: SellerPayoutDetails = {
        userId: data.userId || auth.currentUser!.uid,
        paymentLink: String(data.paymentLink || '').slice(0, 500),
        mobileMoneyProvider: String(data.mobileMoneyProvider || 'MTN Mobile Money').slice(0, 80),
        mobileMoneyNumber: String(data.mobileMoneyNumber || '').slice(0, 60),
        otherPaymentDetails: String(data.otherPaymentDetails || '').slice(0, 600),
        updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString(),
      };
      try {
        localStorage.setItem(payoutLocalKey(uid), JSON.stringify(normalized));
      } catch {}
      return normalized;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `seller_profiles/${uid}/private/payout`);
  }
  return local;
}

export async function saveSellerPayout(
  uid: string,
  payout: SellerPayoutDetails
): Promise<SellerPayoutDetails> {
  const normalized: SellerPayoutDetails = {
    userId: uid,
    paymentLink: (payout.paymentLink || '').trim().slice(0, 500),
    mobileMoneyProvider: (payout.mobileMoneyProvider || 'MTN Mobile Money').trim().slice(0, 80),
    mobileMoneyNumber: (payout.mobileMoneyNumber || '').trim().slice(0, 60),
    otherPaymentDetails: (payout.otherPaymentDetails || '').trim().slice(0, 600),
    updatedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(payoutLocalKey(uid), JSON.stringify(normalized));
  } catch {}

  if (isCloudUid(uid)) {
    await setDoc(
      doc(db, 'seller_profiles', auth.currentUser!.uid, 'private', 'payout'),
      {
        userId: auth.currentUser!.uid,
        paymentLink: normalized.paymentLink,
        mobileMoneyProvider: normalized.mobileMoneyProvider,
        mobileMoneyNumber: normalized.mobileMoneyNumber,
        otherPaymentDetails: normalized.otherPaymentDetails,
        updatedAt: serverTimestamp(),
      }
    );
  }

  return normalized;
}

export function getLocalOrders(uid?: string): MarketplaceOrderRecord[] {
  if (!uid) return [];
  try {
    const raw = localStorage.getItem(ordersLocalKey(uid));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalOrderUpdate(uid: string, updated: MarketplaceOrderRecord): void {
  try {
    const existing = getLocalOrders(uid);
    const idx = existing.findIndex((o) => o.orderId === updated.orderId);
    const next =
      idx >= 0
        ? existing.map((o) => (o.orderId === updated.orderId ? { ...o, ...updated } : o))
        : [updated, ...existing];
    localStorage.setItem(ordersLocalKey(uid), JSON.stringify(next.slice(0, 100)));
  } catch {}
}

export function toOrderTimeMs(val: any): number {
  if (!val) return 0;
  if (val instanceof Date) return Number.isFinite(val.getTime()) ? val.getTime() : 0;
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val === 'string') {
    const ms = new Date(val).getTime();
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof val.toMillis === 'function') {
    const ms = val.toMillis();
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof val.seconds === 'number') return val.seconds * 1000;
  if (typeof val._seconds === 'number') return val._seconds * 1000;
  return 0;
}

export function subscribeMarketplaceOrders(
  uid: string,
  onBuyerOrders: (orders: MarketplaceOrderRecord[]) => void,
  onSellerOrders: (orders: MarketplaceOrderRecord[]) => void
): () => void {
  const local = getLocalOrders(uid);
  onBuyerOrders(local.filter((o) => !o.buyerId || o.buyerId === uid));
  onSellerOrders(local.filter((o) => Array.isArray(o.sellerIds) && o.sellerIds.includes(uid)));

  if (!isCloudUid(uid)) {
    return () => {};
  }

  const buyerQuery = query(
    collection(db, 'marketplace_orders'),
    where('buyerId', '==', auth.currentUser!.uid),
    limit(60)
  );
  const sellerQuery = query(
    collection(db, 'marketplace_orders'),
    where('sellerIds', 'array-contains', auth.currentUser!.uid),
    limit(60)
  );

  const unsubBuyer = onSnapshot(
    buyerQuery,
    (snap) => {
      const cloud = snap.docs.map((d) => ({
        ...(d.data() as MarketplaceOrderRecord),
        orderId: d.id,
      }));
      cloud.sort((a, b) => toOrderTimeMs(b.createdAt) - toOrderTimeMs(a.createdAt));
      onBuyerOrders(cloud);
    },
    (err) => {
      console.warn('Buyer orders listener fallback:', err);
    }
  );

  const unsubSeller = onSnapshot(
    sellerQuery,
    (snap) => {
      const cloud = snap.docs.map((d) => ({
        ...(d.data() as MarketplaceOrderRecord),
        orderId: d.id,
      }));
      cloud.sort((a, b) => toOrderTimeMs(b.createdAt) - toOrderTimeMs(a.createdAt));
      onSellerOrders(cloud);
    },
    (err) => {
      console.warn('Seller orders listener fallback:', err);
    }
  );

  return () => {
    unsubBuyer();
    unsubSeller();
  };
}

export async function updateOrderStatusBySeller(
  uid: string,
  order: MarketplaceOrderRecord,
  updates: {
    status: MarketplaceOrderStatus;
    trackingNumber?: string;
    carrier?: string;
    estimatedDelivery?: string;
  }
): Promise<MarketplaceOrderRecord> {
  const cleanUpdates: Partial<MarketplaceOrderRecord> = {
    status: updates.status,
    ...(updates.trackingNumber !== undefined
      ? { trackingNumber: updates.trackingNumber.trim().slice(0, 120) }
      : {}),
    ...(updates.carrier !== undefined
      ? { carrier: updates.carrier.trim().slice(0, 100) }
      : {}),
    ...(updates.estimatedDelivery !== undefined
      ? { estimatedDelivery: updates.estimatedDelivery.trim().slice(0, 100) }
      : {}),
  };

  if (isCloudUid(uid)) {
    await updateDoc(doc(db, 'marketplace_orders', order.orderId), {
      ...cleanUpdates,
      updatedAt: serverTimestamp(),
    });
  }

  const next: MarketplaceOrderRecord = { ...order, ...cleanUpdates };
  saveLocalOrderUpdate(uid, next);
  return next;
}

export async function sellerConfirmOrderDelivered(
  uid: string,
  order: MarketplaceOrderRecord,
  payout: SellerPayoutDetails
): Promise<MarketplaceOrderRecord> {
  const nowIso = new Date().toISOString();
  const nextStatus: MarketplaceOrderStatus = order.buyerConfirmedReceived
    ? order.buyerMarkedPaid
      ? 'payment_sent'
      : 'ready_to_pay'
    : 'shipped';

  const normalizedPayout: SellerPayoutDetails = {
    userId: uid,
    paymentLink: (payout.paymentLink || '').trim().slice(0, 500),
    mobileMoneyProvider: (payout.mobileMoneyProvider || 'MTN Mobile Money').trim().slice(0, 80),
    mobileMoneyNumber: (payout.mobileMoneyNumber || '').trim().slice(0, 60),
    otherPaymentDetails: (payout.otherPaymentDetails || '').trim().slice(0, 600),
    updatedAt: nowIso,
  };

  try {
    localStorage.setItem(settlementLocalKey(order.orderId), JSON.stringify(normalizedPayout));
  } catch {}

  if (isCloudUid(uid)) {
    // 1. Store payout instructions in protected settlement doc (only readable by buyer after 2-way confirmation)
    await setDoc(doc(db, 'marketplace_orders', order.orderId, 'settlement', 'payment'), {
      sellerId: auth.currentUser!.uid,
      paymentLink: normalizedPayout.paymentLink,
      mobileMoneyProvider: normalizedPayout.mobileMoneyProvider,
      mobileMoneyNumber: normalizedPayout.mobileMoneyNumber,
      otherPaymentDetails: normalizedPayout.otherPaymentDetails,
      updatedAt: serverTimestamp(),
    });

    // 2. Mark seller delivery confirmation on order doc
    await updateDoc(doc(db, 'marketplace_orders', order.orderId), {
      sellerConfirmedDelivered: true,
      sellerConfirmedAt: nowIso,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  }

  const next: MarketplaceOrderRecord = {
    ...order,
    sellerConfirmedDelivered: true,
    sellerConfirmedAt: nowIso,
    status: nextStatus,
  };
  saveLocalOrderUpdate(uid, next);
  return next;
}

export async function buyerConfirmOrderReceived(
  uid: string,
  order: MarketplaceOrderRecord
): Promise<MarketplaceOrderRecord> {
  const nowIso = new Date().toISOString();
  const nextStatus: MarketplaceOrderStatus = order.sellerConfirmedDelivered
    ? order.buyerMarkedPaid
      ? 'payment_sent'
      : 'ready_to_pay'
    : order.status;

  if (isCloudUid(uid)) {
    await updateDoc(doc(db, 'marketplace_orders', order.orderId), {
      buyerConfirmedReceived: true,
      buyerConfirmedAt: nowIso,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  }

  const next: MarketplaceOrderRecord = {
    ...order,
    buyerConfirmedReceived: true,
    buyerConfirmedAt: nowIso,
    status: nextStatus,
  };
  saveLocalOrderUpdate(uid, next);
  return next;
}

export async function readOrderSettlementPayment(
  uid: string,
  order: MarketplaceOrderRecord
): Promise<SellerPayoutDetails | null> {
  const isSeller = Array.isArray(order.sellerIds) && order.sellerIds.includes(uid);
  const isUnlocked = Boolean(order.buyerConfirmedReceived && order.sellerConfirmedDelivered);
  if (!isSeller && !isUnlocked) return null;

  if (isCloudUid(uid)) {
    try {
      const snap = await getDoc(
        doc(db, 'marketplace_orders', order.orderId, 'settlement', 'payment')
      );
      if (snap.exists()) {
        const data = snap.data() as Partial<SellerPayoutDetails>;
        const normalized: SellerPayoutDetails = {
          userId: data.userId,
          paymentLink: String(data.paymentLink || ''),
          mobileMoneyProvider: String(data.mobileMoneyProvider || 'Mobile Money'),
          mobileMoneyNumber: String(data.mobileMoneyNumber || ''),
          otherPaymentDetails: String(data.otherPaymentDetails || ''),
          updatedAt: typeof data.updatedAt === 'string' ? data.updatedAt : undefined,
        };
        try {
          localStorage.setItem(settlementLocalKey(order.orderId), JSON.stringify(normalized));
        } catch {}
        return normalized;
      }
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.GET,
        `marketplace_orders/${order.orderId}/settlement/payment`
      );
    }
  }

  try {
    const cached = localStorage.getItem(settlementLocalKey(order.orderId));
    return cached ? (JSON.parse(cached) as SellerPayoutDetails) : null;
  } catch {
    return null;
  }
}

export async function markBuyerPaymentSent(
  uid: string,
  order: MarketplaceOrderRecord,
  paymentReference: string,
  paymentMessage: string = ''
): Promise<MarketplaceOrderRecord> {
  const nowIso = new Date().toISOString();
  const cleanRef = paymentReference.trim().slice(0, 120);
  const cleanMsg = paymentMessage.trim().slice(0, 600);

  if (isCloudUid(uid)) {
    await updateDoc(doc(db, 'marketplace_orders', order.orderId), {
      buyerMarkedPaid: true,
      buyerPaidAt: nowIso,
      paymentReference: cleanRef,
      paymentMessage: cleanMsg,
      status: 'payment_sent',
      updatedAt: serverTimestamp(),
    });
  }

  const next: MarketplaceOrderRecord = {
    ...order,
    buyerMarkedPaid: true,
    buyerPaidAt: nowIso,
    paymentReference: cleanRef,
    paymentMessage: cleanMsg,
    status: 'payment_sent',
  };
  saveLocalOrderUpdate(uid, next);
  return next;
}

export async function sellerConfirmPaymentCompleted(
  uid: string,
  order: MarketplaceOrderRecord
): Promise<MarketplaceOrderRecord> {
  if (isCloudUid(uid)) {
    await updateDoc(doc(db, 'marketplace_orders', order.orderId), {
      status: 'completed',
      updatedAt: serverTimestamp(),
    });
  }
  const next: MarketplaceOrderRecord = { ...order, status: 'completed' };
  saveLocalOrderUpdate(uid, next);
  return next;
}

export async function cancelMarketplaceOrder(
  uid: string,
  order: MarketplaceOrderRecord
): Promise<MarketplaceOrderRecord> {
  if (isCloudUid(uid)) {
    await updateDoc(doc(db, 'marketplace_orders', order.orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  }
  const next: MarketplaceOrderRecord = { ...order, status: 'cancelled' };
  saveLocalOrderUpdate(uid, next);
  return next;
}

export async function submitSellerOrderReview(params: {
  uid: string;
  buyerName: string;
  order: MarketplaceOrderRecord;
  rating: number;
  comment: string;
}): Promise<MarketplaceOrderRecord> {
  const { uid, buyerName, order } = params;
  if (!order.buyerConfirmedReceived) {
    throw new Error('Confirm that you received your order before leaving a review.');
  }

  const cleanRating = Math.max(1, Math.min(5, Math.round(Number(params.rating) || 0)));
  const cleanComment = String(params.comment || '').trim().slice(0, 1000);
  if (cleanComment.length < 3) {
    throw new Error('Please write a brief review (at least 3 characters).');
  }

  const nowIso = new Date().toISOString();
  const cleanBuyerName = String(buyerName || order.buyerName || 'Verified Buyer').trim().slice(0, 100);
  const itemTitles = Array.from(
    new Set((order.items || []).map((i) => String(i.title || '').trim()).filter(Boolean))
  ).slice(0, 10);

  const uniqueSellerIds = Array.from(
    new Set(
      (Array.isArray(order.sellerIds) && order.sellerIds.length > 0
        ? order.sellerIds
        : (order.items || []).map((i) => i.sellerId)
      ).filter((sid) => Boolean(sid && String(sid).trim()))
    )
  );

  if (isCloudUid(uid)) {
    const authUid = auth.currentUser!.uid;
    const reviewDocId = `${order.orderId}_${authUid}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);

    // 1. Save verified review per seller under seller_profiles/{sellerId}/reviews/{reviewDocId}
    await Promise.all(
      uniqueSellerIds.map(async (sellerId) => {
        await setDoc(doc(db, 'seller_profiles', sellerId, 'reviews', reviewDocId), {
          orderId: order.orderId,
          sellerId,
          buyerId: authUid,
          buyerName: cleanBuyerName,
          rating: cleanRating,
          comment: cleanComment,
          itemTitles,
          createdAt: serverTimestamp(),
        });

        // Recompute seller rating & reviewsCount safely (non-fatal if seller profile doc doesn't exist yet)
        try {
          const revSnap = await getDocs(
            query(collection(db, 'seller_profiles', sellerId, 'reviews'), limit(200))
          );
          if (!revSnap.empty) {
            let total = 0;
            revSnap.docs.forEach((d) => {
              total += Number((d.data() as any)?.rating || 0);
            });
            const avg = Math.round((total / revSnap.size) * 10) / 10;
            await updateDoc(doc(db, 'seller_profiles', sellerId), {
              rating: avg,
              reviewsCount: revSnap.size,
            });
          }
        } catch {
          // Non-fatal: verified review subcollection doc is already persisted
        }
      })
    );

    // 2. Also append verified buyer review to each purchased listing (non-fatal if listing removed)
    const uniqueListingIds = Array.from(
      new Set((order.items || []).map((i) => i.listingId).filter(Boolean))
    );
    await Promise.all(
      uniqueListingIds.map(async (listingId) => {
        try {
          const listingRef = doc(db, 'listings', listingId);
          const listingSnap = await getDoc(listingRef);
          if (!listingSnap.exists()) return;
          const existingData = listingSnap.data() as any;
          const existingReviews = Array.isArray(existingData?.reviews) ? existingData.reviews : [];
          const newEntry = {
            id: `rev_ord_${order.orderId}_${authUid}`.slice(0, 80),
            userId: authUid,
            userName: cleanBuyerName,
            rating: cleanRating,
            comment: cleanComment,
            verifiedPurchase: true,
            createdAt: nowIso,
          };
          const count = existingReviews.length + 1;
          const sum =
            existingReviews.reduce((acc: number, r: any) => acc + Number(r?.rating || 0), 0) +
            cleanRating;
          await updateDoc(listingRef, {
            reviews: arrayUnion(newEntry),
            rating: Math.round((sum / count) * 10) / 10,
          });
        } catch {
          // Non-fatal
        }
      })
    );

    // 3. Record review metadata on the order document
    await updateDoc(doc(db, 'marketplace_orders', order.orderId), {
      buyerReviewed: true,
      buyerRating: cleanRating,
      buyerReviewComment: cleanComment,
      buyerReviewedAt: nowIso,
      updatedAt: serverTimestamp(),
    });
  }

  const next: MarketplaceOrderRecord = {
    ...order,
    buyerReviewed: true,
    buyerRating: cleanRating,
    buyerReviewComment: cleanComment,
    buyerReviewedAt: nowIso,
  };
  saveLocalOrderUpdate(uid, next);
  return next;
}
