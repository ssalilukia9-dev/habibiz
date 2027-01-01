/**
 * Google Play Billing 8.0.0 service wired to Android NativeAudioBridge.
 * Handles product loading, native Play Billing checkout, receipt idempotency,
 * Firestore syncing, acknowledgements, consumables, and purchase restoration.
 */

import {
  ALL_GOOGLE_PLAY_PRODUCTS,
  getGooglePlayProductById,
  PlayBillingProductConfig,
} from '../config/googlePlayBilling';
import { auth } from '../lib/sanctuaryAuth';
import { db, doc, getDoc, increment, setDoc, updateDoc } from '../lib/sanctuaryStore';
import { getUserScopedItem, resolveStorageUid, setUserScopedItem } from '../lib/userStorage';
import { NativeAudioBridge } from './nativeAudioService';

export interface GooglePlayProductInfo {
  productId: string;
  productType: string;
  title: string;
  description: string;
  formattedPrice?: string;
  priceCurrencyCode?: string;
  priceAmountMicros?: number;
}

export interface GooglePlayPurchaseResult {
  success: boolean;
  status:
    | 'purchased'
    | 'restored'
    | 'pending'
    | 'cancelled'
    | 'already_owned'
    | 'item_unavailable'
    | 'service_unavailable'
    | 'unavailable_web'
    | 'timeout'
    | string;
  productId: string;
  orderId?: string;
  purchaseToken?: string;
  purchaseTime?: number;
  acknowledged?: boolean;
  message?: string;
  alreadyApplied?: boolean;
  coinsGranted?: number;
  daysGranted?: number;
}

interface RawRestorePurchase {
  productId?: string;
  products?: string[];
  orderId?: string;
  purchaseToken?: string;
  purchaseTime?: number;
  acknowledged?: boolean;
}

const PROCESSED_ORDERS_KEY = 'sanctuary_play_processed_orders_v1';

const loadedProducts = new Map<string, GooglePlayProductInfo>();
const productListeners = new Set<(products: Map<string, GooglePlayProductInfo>) => void>();

let productsLoadedOnce = false;
let pendingLoadPromise: Promise<Map<string, GooglePlayProductInfo>> | null = null;
let pendingPurchaseResolver: ((res: GooglePlayPurchaseResult) => void) | null = null;
let pendingRestoreResolver:
  | ((res: { success: boolean; purchases: RawRestorePurchase[]; message?: string }) => void)
  | null = null;
let callbacksRegistered = false;

function sanitizeReceiptId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
}

function buildReceiptKey(productId: string, orderId?: string, purchaseToken?: string): string {
  if (orderId && orderId.trim()) return sanitizeReceiptId(orderId.trim());
  if (purchaseToken && purchaseToken.trim()) return sanitizeReceiptId(`tok_${purchaseToken.trim().slice(-40)}`);
  return sanitizeReceiptId(`ord_${productId}_${Date.now()}`);
}

function readProcessedOrders(uid?: string): Set<string> {
  try {
    const raw = getUserScopedItem(PROCESSED_ORDERS_KEY, uid || undefined);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((item) => typeof item === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function markOrderProcessed(receiptKey: string, uid?: string): void {
  const existing = readProcessedOrders(uid);
  existing.add(receiptKey);
  const trimmed = Array.from(existing).slice(-150);
  setUserScopedItem(PROCESSED_ORDERS_KEY, JSON.stringify(trimmed), uid || undefined);
}

function isRealCloudUid(uid?: string | null): uid is string {
  return Boolean(uid && !uid.startsWith('local_') && !uid.startsWith('rest_') && !uid.startsWith('guest_'));
}

function ensureCallbacksRegistered(): void {
  if (typeof window === 'undefined' || callbacksRegistered) return;
  callbacksRegistered = true;

  (window as any).__onGooglePlayProducts = (payload: any) => {
    try {
      const parsed = typeof payload === 'string' ? JSON.parse(payload) : payload;
      if (parsed && Array.isArray(parsed.products)) {
        parsed.products.forEach((item: GooglePlayProductInfo) => {
          if (item && item.productId) {
            loadedProducts.set(item.productId, item);
          }
        });
        productsLoadedOnce = true;
        productListeners.forEach((listener) => {
          try {
            listener(new Map(loadedProducts));
          } catch {}
        });
      }
    } catch {}
  };

  (window as any).__onGooglePlayPurchaseResult = (payload: any) => {
    let result: GooglePlayPurchaseResult = {
      success: false,
      status: 'error',
      productId: '',
      message: 'Unexpected response from Google Play Billing.',
    };
    try {
      const parsed = typeof payload === 'string' ? JSON.parse(payload) : payload;
      if (parsed && typeof parsed === 'object') {
        result = parsed;
      }
    } catch {}
    const resolver = pendingPurchaseResolver;
    pendingPurchaseResolver = null;
    if (resolver) resolver(result);
  };

  (window as any).__onGooglePlayRestore = (payload: any) => {
    let result: { success: boolean; purchases: RawRestorePurchase[]; message?: string } = {
      success: false,
      purchases: [],
      message: 'Unexpected restore response from Google Play Billing.',
    };
    try {
      const parsed = typeof payload === 'string' ? JSON.parse(payload) : payload;
      if (parsed && typeof parsed === 'object') {
        result = {
          success: Boolean(parsed.success),
          purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [],
          message: parsed.message,
        };
      }
    } catch {}
    const resolver = pendingRestoreResolver;
    pendingRestoreResolver = null;
    if (resolver) resolver(result);
  };
}

function resolveUid(user?: any): string {
  return resolveStorageUid(user?.uid || auth.currentUser?.uid || null);
}

function applyLocalPassGrant(
  product: PlayBillingProductConfig,
  uid: string,
  priceLabel: string,
  purchaseTimeMs: number
): { expiresAtIso: string; activatedAtIso: string } {
  const days = product.daysGranted || (product.planKey === 'vip' ? 365 : 30);
  const existingExpiryRaw = getUserScopedItem('sanctuary_premium_expires_at', uid || undefined);
  const existingExpiryMs = existingExpiryRaw ? Date.parse(existingExpiryRaw) : 0;
  const baseMs = Number.isFinite(existingExpiryMs) && existingExpiryMs > Date.now()
    ? existingExpiryMs
    : purchaseTimeMs > 0
      ? purchaseTimeMs
      : Date.now();
  const expiresAtIso = new Date(baseMs + days * 86400 * 1000).toISOString();
  const activatedAtIso = new Date().toISOString();

  setUserScopedItem('sanctuary_is_premium', 'true', uid || undefined);
  setUserScopedItem('sanctuary_premium_tier', product.tier || 'standard_monthly', uid || undefined);
  setUserScopedItem('sanctuary_premium_expires_at', expiresAtIso, uid || undefined);
  setUserScopedItem('sanctuary_premium_activated_at', activatedAtIso, uid || undefined);
  setUserScopedItem('sanctuary_paid_amount', priceLabel, uid || undefined);

  const bonus = product.hasanatBonus || 0;
  if (bonus > 0) {
    const current = parseInt(getUserScopedItem('sanctuary_hasanat', uid || undefined) || '0', 10) || 0;
    setUserScopedItem('sanctuary_hasanat', String(current + bonus), uid || undefined);
  }

  window.dispatchEvent(new CustomEvent('sanctuary_user_updated'));
  window.dispatchEvent(
    new CustomEvent('sanctuary_premium_activated', {
      detail: { tier: product.tier, expiresAt: expiresAtIso, source: 'google_play_billing' },
    })
  );

  return { expiresAtIso, activatedAtIso };
}

function applyLocalCoinGrant(coinsToAdd: number, uid: string): number {
  const raw = getUserScopedItem('sanctuary_coins', uid || undefined);
  const current = raw !== null ? parseInt(raw, 10) || 0 : uid ? 500 : 0;
  const next = Math.max(0, current + coinsToAdd);
  setUserScopedItem('sanctuary_coins', String(next), uid || undefined);
  window.dispatchEvent(new CustomEvent('sanctuary_coins_updated', { detail: { coins: next, uid } }));
  return next;
}

async function grantPurchase(
  product: PlayBillingProductConfig,
  purchase: {
    productId: string;
    orderId?: string;
    purchaseToken?: string;
    purchaseTime?: number;
    acknowledged?: boolean;
  },
  status: 'purchased' | 'restored',
  user?: any
): Promise<{ alreadyApplied: boolean; coinsGranted?: number; daysGranted?: number }> {
  const uid = resolveUid(user);
  const cloudUid = auth.currentUser?.uid;
  const canSyncCloud = isRealCloudUid(cloudUid);
  const receiptKey = buildReceiptKey(product.productId, purchase.orderId, purchase.purchaseToken);

  if (readProcessedOrders(uid).has(receiptKey)) {
    if (product.kind === 'coins' && purchase.purchaseToken) {
      NativeAudioBridge.consumeGooglePlayPurchase(purchase.purchaseToken);
    } else if (product.kind === 'pass' && !purchase.acknowledged && purchase.purchaseToken) {
      NativeAudioBridge.acknowledgeGooglePlayPurchase(purchase.purchaseToken);
    }
    return { alreadyApplied: true };
  }

  if (canSyncCloud) {
    try {
      const receiptRef = doc(db, 'users', cloudUid, 'purchases', receiptKey);
      if ((await getDoc(receiptRef)).exists()) {
        markOrderProcessed(receiptKey, uid);
        if (product.kind === 'coins' && purchase.purchaseToken) {
          NativeAudioBridge.consumeGooglePlayPurchase(purchase.purchaseToken);
        } else if (product.kind === 'pass' && !purchase.acknowledged && purchase.purchaseToken) {
          NativeAudioBridge.acknowledgeGooglePlayPurchase(purchase.purchaseToken);
        }
        return { alreadyApplied: true };
      }
    } catch (e) {
      console.warn('Receipt idempotency check skipped:', e);
    }
  }

  const priceLabel = loadedProducts.get(product.productId)?.formattedPrice || product.fallbackPriceLabel;
  const purchaseTimeMs = purchase.purchaseTime && purchase.purchaseTime > 0 ? purchase.purchaseTime : Date.now();
  const orderId = purchase.orderId && purchase.orderId.trim() ? purchase.orderId.trim() : receiptKey;
  const purchaseToken =
    purchase.purchaseToken && purchase.purchaseToken.trim() ? purchase.purchaseToken.trim() : `token_${receiptKey}`;

  if (product.kind === 'pass') {
    const { expiresAtIso, activatedAtIso } = applyLocalPassGrant(product, uid, priceLabel, purchaseTimeMs);
    markOrderProcessed(receiptKey, uid);

    if (canSyncCloud) {
      const userRef = doc(db, 'users', cloudUid);
      const userUpdates: Record<string, any> = {
        isPremium: true,
        subscriptionTier: product.tier || 'standard_monthly',
        subscriptionExpired: false,
        premiumActivatedAt: activatedAtIso,
        premiumExpiresAt: expiresAtIso,
      };
      if (product.hasanatBonus && product.hasanatBonus > 0) {
        userUpdates.hasanat = increment(product.hasanatBonus);
      }
      await updateDoc(userRef, userUpdates).catch((err) => {
        console.warn('Firestore pass activation sync warning:', err);
      });

      const receiptRef = doc(db, 'users', cloudUid, 'purchases', receiptKey);
      await setDoc(receiptRef, {
        productId: product.productId,
        orderId: orderId.slice(0, 180),
        purchaseToken: purchaseToken.slice(0, 512),
        kind: 'pass',
        platform: 'android_play_billing',
        status,
        daysGranted: product.daysGranted || 30,
        amountLabel: priceLabel.slice(0, 64),
        createdAt: new Date().toISOString(),
      }).catch((err) => {
        console.warn('Firestore pass receipt write warning:', err);
      });
    }

    if (!purchase.acknowledged && purchase.purchaseToken) {
      NativeAudioBridge.acknowledgeGooglePlayPurchase(purchase.purchaseToken);
    }
    return { alreadyApplied: false, daysGranted: product.daysGranted || 30 };
  }

  const coinsToGrant = product.totalCoins || (product.coins || 0) + (product.bonusCoins || 0);
  applyLocalCoinGrant(coinsToGrant, uid);
  markOrderProcessed(receiptKey, uid);

  if (canSyncCloud) {
    const userRef = doc(db, 'users', cloudUid);
    await updateDoc(userRef, { coins: increment(coinsToGrant) }).catch((err) => {
      console.warn('Firestore coin grant sync warning:', err);
    });

    const receiptRef = doc(db, 'users', cloudUid, 'purchases', receiptKey);
    await setDoc(receiptRef, {
      productId: product.productId,
      orderId: orderId.slice(0, 180),
      purchaseToken: purchaseToken.slice(0, 512),
      kind: 'coins',
      platform: 'android_play_billing',
      status,
      coinsGranted: coinsToGrant,
      amountLabel: priceLabel.slice(0, 64),
      createdAt: new Date().toISOString(),
    }).catch((err) => {
      console.warn('Firestore coin receipt write warning:', err);
    });
  }

  if (purchase.purchaseToken) {
    NativeAudioBridge.consumeGooglePlayPurchase(purchase.purchaseToken);
  }
  return { alreadyApplied: false, coinsGranted: coinsToGrant };
}

export const googlePlayBillingService = {
  isAvailable(): boolean {
    ensureCallbacksRegistered();
    return NativeAudioBridge.isGooglePlayBillingAvailable();
  },

  onProductsChange(listener: (products: Map<string, GooglePlayProductInfo>) => void): () => void {
    ensureCallbacksRegistered();
    productListeners.add(listener);
    if (loadedProducts.size > 0) {
      try {
        listener(new Map(loadedProducts));
      } catch {}
    }
    return () => {
      productListeners.delete(listener);
    };
  },

  getDisplayPrice(productId: string, fallback: string): string {
    return loadedProducts.get(productId)?.formattedPrice || fallback;
  },

  getLoadedProduct(productId: string): GooglePlayProductInfo | null {
    return loadedProducts.get(productId) || null;
  },

  async loadProducts(force = false): Promise<Map<string, GooglePlayProductInfo>> {
    ensureCallbacksRegistered();
    if (!NativeAudioBridge.isGooglePlayBillingAvailable()) {
      return new Map(loadedProducts);
    }
    if (productsLoadedOnce && !force) {
      return new Map(loadedProducts);
    }
    if (!pendingLoadPromise || force) {
      pendingLoadPromise = new Promise((resolve) => {
        const finish = () => {
          clearTimeout(timeoutId);
          pendingLoadPromise = null;
          resolve(new Map(loadedProducts));
        };
        const unsub = this.onProductsChange(() => {
          unsub();
          finish();
        });
        const timeoutId = setTimeout(() => {
          unsub();
          finish();
        }, 6500);
        const ids = ALL_GOOGLE_PLAY_PRODUCTS.map((p) => p.productId);
        if (!NativeAudioBridge.queryGooglePlayProducts(ids)) {
          unsub();
          finish();
        }
      });
    }
    return pendingLoadPromise;
  },

  async purchase(productId: string, user?: any): Promise<GooglePlayPurchaseResult> {
    ensureCallbacksRegistered();
    const product = getGooglePlayProductById(productId);
    if (!product) {
      return {
        success: false,
        status: 'item_unavailable',
        productId,
        message: 'Unknown product ID.',
      };
    }
    if (!NativeAudioBridge.isGooglePlayBillingAvailable()) {
      return {
        success: false,
        status: 'unavailable_web',
        productId,
        message:
          'Google Play / Google Pay checkout is available inside the Habibi Sanctuary Android app installed from Google Play.',
      };
    }

    const accountUid = resolveUid(user) || '';
    const nativeResult = await new Promise<GooglePlayPurchaseResult>((resolve) => {
      const done = (res: GooglePlayPurchaseResult) => {
        clearTimeout(timeoutId);
        if (pendingPurchaseResolver === done) pendingPurchaseResolver = null;
        resolve(res);
      };
      const timeoutId = setTimeout(() => {
        done({
          success: false,
          status: 'timeout',
          productId,
          message: 'Google Play checkout timed out. If payment went through, tap Restore Purchases.',
        });
      }, 300000);
      pendingPurchaseResolver = done;
      if (!NativeAudioBridge.launchGooglePlayPurchase(product.productId, product.preferredType, accountUid)) {
        done({
          success: false,
          status: 'service_unavailable',
          productId,
          message: 'Could not launch Google Play checkout on this device.',
        });
      }
    });

    if (!nativeResult.success || nativeResult.status !== 'purchased') {
      return nativeResult;
    }

    const grant = await grantPurchase(
      product,
      {
        productId: product.productId,
        orderId: nativeResult.orderId,
        purchaseToken: nativeResult.purchaseToken,
        purchaseTime: nativeResult.purchaseTime,
        acknowledged: nativeResult.acknowledged,
      },
      'purchased',
      user
    );

    return {
      ...nativeResult,
      success: true,
      status: 'purchased',
      alreadyApplied: grant.alreadyApplied,
      coinsGranted: grant.coinsGranted,
      daysGranted: grant.daysGranted,
    };
  },

  async restorePurchases(user?: any): Promise<{
    success: boolean;
    restoredCount: number;
    message: string;
  }> {
    ensureCallbacksRegistered();
    if (!NativeAudioBridge.isGooglePlayBillingAvailable()) {
      return {
        success: false,
        restoredCount: 0,
        message: 'Restore Purchases is available in the Google Play Android app.',
      };
    }

    const restoreResult = await new Promise<{
      success: boolean;
      purchases: RawRestorePurchase[];
      message?: string;
    }>((resolve) => {
      const done = (res: { success: boolean; purchases: RawRestorePurchase[]; message?: string }) => {
        clearTimeout(timeoutId);
        if (pendingRestoreResolver === done) pendingRestoreResolver = null;
        resolve(res);
      };
      const timeoutId = setTimeout(() => {
        done({
          success: false,
          purchases: [],
          message: 'Timed out checking Google Play purchases.',
        });
      }, 15000);
      pendingRestoreResolver = done;
      if (!NativeAudioBridge.restoreGooglePlayPurchases()) {
        done({
          success: false,
          purchases: [],
          message: 'Google Play Billing is unavailable on this device.',
        });
      }
    });

    if (!restoreResult.success) {
      return {
        success: false,
        restoredCount: 0,
        message: restoreResult.message || 'Could not restore purchases from Google Play.',
      };
    }

    let restoredCount = 0;
    for (const raw of restoreResult.purchases) {
      const pid = raw.productId || (Array.isArray(raw.products) ? raw.products[0] : '');
      const product = pid ? getGooglePlayProductById(pid) : null;
      if (!product) continue;
      const grant = await grantPurchase(
        product,
        {
          productId: product.productId,
          orderId: raw.orderId,
          purchaseToken: raw.purchaseToken,
          purchaseTime: raw.purchaseTime,
          acknowledged: raw.acknowledged,
        },
        'restored',
        user
      );
      if (!grant.alreadyApplied) {
        restoredCount += 1;
      }
    }

    if (restoredCount > 0) {
      return {
        success: true,
        restoredCount,
        message: `Restored ${restoredCount} Google Play purchase${restoredCount > 1 ? 's' : ''}.`,
      };
    }
    return {
      success: true,
      restoredCount: 0,
      message:
        restoreResult.purchases.length > 0
          ? 'All active Google Play purchases are already synced to this account.'
          : 'No active Google Play purchases were found for this Google account.',
    };
  },
};
