import { doc, getDoc, updateDoc, setDoc, arrayUnion, db } from '../lib/sanctuaryStore.ts';
import {
  getUserScopedItem,
  removeUserScopedItem,
  resolveStorageUid,
  setUserScopedItem,
} from '../lib/userStorage.ts';
import { gatePassService } from './gatePassService.ts';
import { NativeAudioBridge } from './nativeAudioService.ts';

export type SubscriptionLifecyclePhase =
  | 'lifetime'
  | 'active'
  | 'half_used'
  | 'soon_done'
  | 'expired';

export interface TrialStatus {
  isPremium: boolean;
  isTrialActive: boolean;
  isTrialExpired: boolean;
  subscriptionExpired: boolean;
  trialStartMs: number;
  trialExpiresAtMs: number;
  premiumExpiresAtMs: number | null;
  totalDays: number;
  percentUsed: number;
  isHalfUsed: boolean;
  isExpiringSoon: boolean;
  lifecyclePhase: SubscriptionLifecyclePhase;
  daysRemaining: number;
  hoursRemaining: number;
  minutesRemaining: number;
  tier: string;
}

export interface SubscriptionLifecycleMessage {
  phase: SubscriptionLifecyclePhase;
  badge: string;
  headline: string;
  message: string;
  shortPillText: string;
  ctaLabel: string;
  tone: 'amber' | 'orange' | 'rose' | 'emerald';
  percentUsed: number;
  remainingLabel: string;
}

export interface PromoCodeResult {
  success: boolean;
  message: string;
  tierGranted?: string;
  daysGranted?: number;
}

// Strictly permitted free resources when trial is expired:
// 1. Qibla
// 2. Prayer Times
// 3. Tasbih
// 4. Hijri Calendar
// 5. Daily Athkar / Adhkar
export const EXPLICIT_FREE_RESOURCES = [
  'qibla',
  'prayer_times',
  'prayer-times',
  'prayers',
  'five_prayers',
  'prayers_guide',
  'five_pillars',
  'pillars',
  'arkan',
  'tasbih',
  'calendar',
  'calendar_view',
  'hijri-calendar',
  'adhkar',
  'daily_athkar',
  'athkar'
] as const;

export function isPermittedFreeResource(resourceIdOrPath: string): boolean {
  if (!resourceIdOrPath) return false;
  const clean = resourceIdOrPath.toLowerCase().replace(/^\//, '').replace(/-/g, '_').trim();
  const rawClean = resourceIdOrPath.toLowerCase().replace(/^\//, '').trim();
  return EXPLICIT_FREE_RESOURCES.some(f => {
    const fClean = f.toLowerCase().replace(/-/g, '_');
    return clean === fClean || rawClean === f || clean === f;
  });
}

export const HABIBI_KING_FREE_DAYS = 30;
const TRIAL_DURATION_DAYS = 3;
const TRIAL_DURATION_MS = TRIAL_DURATION_DAYS * 24 * 60 * 60 * 1000;
const STORAGE_TRIAL_START_KEY = 'sanctuary_trial_start_timestamp';
const STORAGE_PROMO_REDEEMED_KEY = 'sanctuary_promo_redeemed_list';
const STORAGE_PREMIUM_KEY = 'sanctuary_is_premium';
const STORAGE_PREMIUM_UID_KEY = 'sanctuary_premium_uid';
const STORAGE_PREMIUM_TIER_KEY = 'sanctuary_premium_tier';
const STORAGE_PREMIUM_EXPIRES_KEY = 'sanctuary_premium_expires_at';
const STORAGE_PREMIUM_STARTED_KEY = 'sanctuary_premium_started_at';
const STORAGE_PAID_AMOUNT_KEY = 'sanctuary_paid_amount';
const STORAGE_SUBSCRIPTION_EXPIRED_KEY = 'sanctuary_subscription_expired';
const CONFIRMED_PAYMENT_SYNC_KEY = 'sanctuary_confirmed_payment_sync';

function parseTimestampMs(raw: unknown): number | null {
  if (!raw) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (raw instanceof Date) {
    const t = raw.getTime();
    return Number.isFinite(t) ? t : null;
  }
  if (typeof (raw as any)?.toDate === 'function') {
    const t = (raw as any).toDate().getTime();
    return Number.isFinite(t) ? t : null;
  }
  if (typeof (raw as any)?.seconds === 'number') {
    const t = (raw as any).seconds * 1000;
    return Number.isFinite(t) ? t : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const asNum = Number(trimmed);
    const t = Number.isFinite(asNum) && /^\d+$/.test(trimmed) ? asNum : new Date(trimmed).getTime();
    return Number.isFinite(t) ? t : null;
  }
  return null;
}

// Team inserted promo & VIP activation codes
const SYSTEM_PROMO_CODES: Record<string, { tier: string; days: number; desc: string }> = {
  'MH-VIP-2214': { tier: 'lifetime', days: 36500, desc: 'Master Sanctuary VIP - Permanent Unlimited Lifetime Access' },
  'MH-VIP2214': { tier: 'lifetime', days: 36500, desc: 'Master Sanctuary VIP - Permanent Unlimited Lifetime Access' },
  'MHVIP2214': { tier: 'lifetime', days: 36500, desc: 'Master Sanctuary VIP - Permanent Unlimited Lifetime Access' },
  'UMMAH2026': { tier: 'vip_yearly', days: 365, desc: '1 Year Free Ummah Global Access' },
  'RAMADAN': { tier: 'lifetime', days: 3650, desc: 'Ramadan Mubarak Lifetime Haven Access' },
  'BARAKAH': { tier: 'lifetime', days: 3650, desc: 'Lifetime Divine Barakah Pass' },
  'VIPPASS': { tier: 'vip_yearly', days: 365, desc: '365 Days (1 Full Year) Elite Sanctuary VIP Pass' },
  'ISLAMICHERO': { tier: 'lifetime', days: 3650, desc: 'Spiritual Champion Lifetime Access' },
  'SPECIALGUEST': { tier: 'lifetime', days: 3650, desc: 'VIP Honored Guest Pass' },
  'SALAM2026': { tier: 'lifetime', days: 3650, desc: 'Salam Peace Lifetime Access' },
  'DEEN2026': { tier: 'vip_yearly', days: 365, desc: '1 Year Deen Spiritual Pass' },
  'ALHAMDULILLAH': { tier: 'lifetime', days: 3650, desc: 'Gratitude Lifetime Access' },
  'HABIBI2026': { tier: 'lifetime', days: 3650, desc: 'Deen Habibi Special Lifetime Pass' },
  'TEST30': { tier: 'standard_monthly', days: 30, desc: '30 Days Sanctuary Standard Pass' }
};

class TrialService {
  /**
   * All new users earn strictly 3 days of free Premium access across Web and Android APK/AAB.
   */
  public isFreeTrialEligiblePlatform(): boolean {
    return true;
  }

  /**
   * Initializes or returns the per-user trial start timestamp (strictly 3-day trial from account creation)
   */
  public getTrialStartTime(currentUser?: any): number {
    const uid = resolveStorageUid(currentUser);
    const firestoreTrialMs = parseTimestampMs(currentUser?.trialStartedAt);
    const accountCreatedMs =
      parseTimestampMs(currentUser?.createdAt) ??
      parseTimestampMs(currentUser?.metadata?.creationTime);

    // Always prefer the earliest authoritative timestamp so sign-out/in can never reset the 3-day trial
    const remoteMs =
      firestoreTrialMs !== null && accountCreatedMs !== null
        ? Math.min(firestoreTrialMs, accountCreatedMs)
        : (firestoreTrialMs ?? accountCreatedMs);

    try {
      const userStored = getUserScopedItem(STORAGE_TRIAL_START_KEY, uid);
      const localMs = userStored ? parseInt(userStored, 10) : NaN;
      const validLocalMs = !isNaN(localMs) && localMs > 0 ? localMs : null;

      if (remoteMs !== null && remoteMs > 0) {
        const resolved = validLocalMs !== null ? Math.min(remoteMs, validLocalMs) : remoteMs;
        if (uid) setUserScopedItem(STORAGE_TRIAL_START_KEY, String(resolved), uid);
        return resolved;
      }

      if (validLocalMs !== null) {
        return validLocalMs;
      }

      const now = Date.now();
      if (uid) setUserScopedItem(STORAGE_TRIAL_START_KEY, now.toString(), uid);
      return now;
    } catch {
      return remoteMs ?? Date.now();
    }
  }

  /**
   * Clears cached local premium flags whenever a subscription period expires.
   */
  public clearExpiredLocalPremium(uid?: string): void {
    const resolvedUid = resolveStorageUid(uid);
    try {
      removeUserScopedItem(STORAGE_PREMIUM_KEY, resolvedUid);
      removeUserScopedItem(STORAGE_PREMIUM_UID_KEY, resolvedUid);
      removeUserScopedItem(STORAGE_PREMIUM_TIER_KEY, resolvedUid);
      removeUserScopedItem(STORAGE_PREMIUM_EXPIRES_KEY, resolvedUid);
      removeUserScopedItem(STORAGE_PREMIUM_STARTED_KEY, resolvedUid);
      removeUserScopedItem(STORAGE_PAID_AMOUNT_KEY, resolvedUid);
      removeUserScopedItem(CONFIRMED_PAYMENT_SYNC_KEY, resolvedUid);
      setUserScopedItem(STORAGE_SUBSCRIPTION_EXPIRED_KEY, 'true', resolvedUid);

      const updateCachedProfile = (key: string) => {
        const raw = localStorage.getItem(key);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && parsed.isPremium) {
          parsed.isPremium = false;
          parsed.subscriptionTier = 'free';
          localStorage.setItem(key, JSON.stringify(parsed));
        }
      };

      if (resolvedUid) updateCachedProfile(`sanctuary_profile_${resolvedUid}`);
    } catch {
      // ignore storage errors
    }
  }

  /**
   * Computes the current trial and premium status including lifecycle phase
   */
  public getStatus(currentUser?: any): TrialStatus {
    const trialStartMs = this.getTrialStartTime(currentUser);
    const trialExpiresAtMs = trialStartMs + TRIAL_DURATION_MS;
    const now = Date.now();

    const currentUid = resolveStorageUid(currentUser);
    const storedPremiumUid = getUserScopedItem(STORAGE_PREMIUM_UID_KEY, currentUid) || '';
    const belongsToOtherAccount = Boolean(currentUid && storedPremiumUid && storedPremiumUid !== currentUid);

    const isLocalPremium =
      Boolean(currentUid) &&
      !belongsToOtherAccount &&
      getUserScopedItem(STORAGE_PREMIUM_KEY, currentUid) === 'true';
    const localTier = belongsToOtherAccount
      ? 'free'
      : (getUserScopedItem(STORAGE_PREMIUM_TIER_KEY, currentUid) || 'free');
    const localExpiresMs = belongsToOtherAccount
      ? null
      : parseTimestampMs(getUserScopedItem(STORAGE_PREMIUM_EXPIRES_KEY, currentUid));
    const userExpiresMs = parseTimestampMs(currentUser?.premiumExpiresAt);

    let hasPendingConfirmedSync = false;
    let confirmedSyncExpMs: number | null = null;
    let confirmedSyncTier: string | null = null;
    try {
      const rawSync = currentUid ? getUserScopedItem(CONFIRMED_PAYMENT_SYNC_KEY, currentUid) : null;
      if (rawSync) {
        const parsedSync = JSON.parse(rawSync);
        const syncExp = parseTimestampMs(parsedSync?.expiresAt);
        const syncMatchesUser = Boolean(parsedSync?.uid && currentUid && parsedSync.uid === currentUid);
        if (syncMatchesUser && syncExp !== null && syncExp > now) {
          // Once Firestore matches or exceeds the synced expiration, clear the pending guard
          if (currentUser?.isPremium === true && userExpiresMs !== null && userExpiresMs >= syncExp - 60_000) {
            removeUserScopedItem(CONFIRMED_PAYMENT_SYNC_KEY, currentUid);
          } else {
            hasPendingConfirmedSync = true;
            confirmedSyncExpMs = syncExp;
            if (typeof parsedSync?.tier === 'string' && parsedSync.tier) {
              confirmedSyncTier = parsedSync.tier;
            }
          }
        } else if (syncExp !== null && syncExp <= now) {
          removeUserScopedItem(CONFIRMED_PAYMENT_SYNC_KEY, currentUid);
        }
      }
    } catch {
      hasPendingConfirmedSync = false;
    }

    const explicitlyLockedServerSide =
      currentUser &&
      currentUser.isPremium === false &&
      (currentUser.subscriptionTier === 'free' ||
        currentUser.subscriptionTier === 'habibi_king_expired' ||
        currentUser.subscriptionExpired === true ||
        !storedPremiumUid ||
        storedPremiumUid !== currentUid) &&
      !hasPendingConfirmedSync;

    let isPremium = explicitlyLockedServerSide
      ? false
      : hasPendingConfirmedSync || isLocalPremium || (currentUser && currentUser.isPremium === true);
    let tier = explicitlyLockedServerSide
      ? 'free'
      : hasPendingConfirmedSync
      ? (confirmedSyncTier || localTier || currentUser?.subscriptionTier || 'standard_monthly')
      : (currentUser && currentUser.subscriptionTier) || localTier || 'free';

    if ((explicitlyLockedServerSide || belongsToOtherAccount) && getUserScopedItem(STORAGE_PREMIUM_KEY, currentUid) === 'true') {
      try {
        removeUserScopedItem(STORAGE_PREMIUM_KEY, currentUid);
        removeUserScopedItem(STORAGE_PREMIUM_UID_KEY, currentUid);
        removeUserScopedItem(STORAGE_PREMIUM_TIER_KEY, currentUid);
        removeUserScopedItem(STORAGE_PREMIUM_EXPIRES_KEY, currentUid);
        removeUserScopedItem(STORAGE_PREMIUM_STARTED_KEY, currentUid);
        removeUserScopedItem(STORAGE_PAID_AMOUNT_KEY, currentUid);
      } catch {}
    }

    const lowerTier = String(tier).toLowerCase();
    const isHabibiKingTier = lowerTier.includes('habibi_king') || lowerTier === 'king_monthly';
    const storedPaidAmount = (() => {
      if (currentUser?.paidAmount !== undefined && currentUser?.paidAmount !== null) {
        return Number(currentUser.paidAmount);
      }
      if (belongsToOtherAccount || !currentUid) return NaN;
      try {
        const raw = getUserScopedItem(STORAGE_PAID_AMOUNT_KEY, currentUid);
        return raw ? Number(raw) : NaN;
      } catch {
        return NaN;
      }
    })();

    const isLifetimeTier =
      !explicitlyLockedServerSide &&
      !isHabibiKingTier &&
      (lowerTier === 'lifetime' ||
        lowerTier.includes('lifetime') ||
        lowerTier.includes('barakah') ||
        lowerTier.includes('special') ||
        currentUser?.unlimitedVip === true);

    const isExplicitStandard30 =
      isHabibiKingTier ||
      (Number.isFinite(storedPaidAmount) && storedPaidAmount > 0 && storedPaidAmount < 15) ||
      lowerTier.includes('standard') ||
      lowerTier.includes('monthly') ||
      lowerTier.includes('30');

    const inferredDays = isExplicitStandard30
      ? HABIBI_KING_FREE_DAYS
      : lowerTier.includes('vip') ||
        lowerTier.includes('annual') ||
        lowerTier.includes('yearly') ||
        lowerTier.includes('365')
      ? 365
      : 30;
    const totalMs = inferredDays * 86400000;

    const storedStartedMs = currentUid
      ? parseTimestampMs(getUserScopedItem(STORAGE_PREMIUM_STARTED_KEY, currentUid))
      : null;
    const userActivatedMs = parseTimestampMs(currentUser?.premiumActivatedAt);
    const resolvedStartedMs = userActivatedMs ?? storedStartedMs;

    // Prefer explicit expiry timestamp; never let a stale older expiry overwrite a freshly activated code/payment
    let premiumExpiresAtMs: number | null = hasPendingConfirmedSync && confirmedSyncExpMs !== null
      ? Math.max(confirmedSyncExpMs, userExpiresMs ?? 0, localExpiresMs ?? 0)
      : (userExpiresMs ?? localExpiresMs);
    if (premiumExpiresAtMs === null && isPremium && !isLifetimeTier && resolvedStartedMs !== null) {
      premiumExpiresAtMs = resolvedStartedMs + totalMs;
    }

    let subscriptionExpired = false;
    if (!hasPendingConfirmedSync) {
      try {
        subscriptionExpired = getUserScopedItem(STORAGE_SUBSCRIPTION_EXPIRED_KEY, currentUid) === 'true';
      } catch {
        subscriptionExpired = false;
      }

      if (currentUser?.subscriptionExpired === true) {
        subscriptionExpired = true;
      }
    }

    // Strict expiration lock: once the given plan period has elapsed, lock immediately
    if (isPremium && !isLifetimeTier && premiumExpiresAtMs !== null && now >= premiumExpiresAtMs) {
      isPremium = false;
      tier = 'free';
      subscriptionExpired = true;
      this.clearExpiredLocalPremium(currentUser?.uid);
    } else if (!isPremium && premiumExpiresAtMs !== null && now >= premiumExpiresAtMs && !isLifetimeTier) {
      subscriptionExpired = true;
    }

    if (isPremium) {
      if (isLifetimeTier || (premiumExpiresAtMs && premiumExpiresAtMs - now > 730 * 86400000)) {
        return {
          isPremium: true,
          isTrialActive: false,
          isTrialExpired: false,
          subscriptionExpired: false,
          trialStartMs,
          trialExpiresAtMs,
          premiumExpiresAtMs,
          totalDays: 3650,
          percentUsed: 0,
          isHalfUsed: false,
          isExpiringSoon: false,
          lifecyclePhase: 'lifetime',
          daysRemaining: 999,
          hoursRemaining: 23,
          minutesRemaining: 59,
          tier: tier || 'lifetime'
        };
      }

      const resolvedExpiresAtMs =
        premiumExpiresAtMs ??
        (resolvedStartedMs !== null ? resolvedStartedMs + totalMs : now + totalMs);
      const resolvedStartMs = resolvedStartedMs ?? (resolvedExpiresAtMs - totalMs);
      const durationMs = Math.max(60000, resolvedExpiresAtMs - resolvedStartMs);
      const remainingMs = Math.max(0, resolvedExpiresAtMs - now);
      const elapsedMs = Math.max(0, durationMs - remainingMs);
      const percentUsed = Math.min(100, Math.max(0, Math.round((elapsedMs / durationMs) * 100)));

      const daysRemaining = Math.max(0, Math.floor(remainingMs / 86400000));
      const hoursRemaining = Math.max(0, Math.floor((remainingMs % 86400000) / 3600000));
      const minutesRemaining = Math.max(0, Math.floor((remainingMs % 3600000) / 60000));

      const soonThresholdMs = inferredDays >= 365 ? 14 * 86400000 : 5 * 86400000;
      const isExpiringSoon = remainingMs > 0 && remainingMs <= soonThresholdMs;
      const isHalfUsed = percentUsed >= 50 && remainingMs > 0;
      const lifecyclePhase: SubscriptionLifecyclePhase =
        remainingMs <= 0
          ? 'expired'
          : isExpiringSoon
          ? 'soon_done'
          : isHalfUsed
          ? 'half_used'
          : 'active';

      return {
        isPremium: remainingMs > 0,
        isTrialActive: false,
        isTrialExpired: remainingMs <= 0,
        subscriptionExpired: remainingMs <= 0,
        trialStartMs,
        trialExpiresAtMs,
        premiumExpiresAtMs: resolvedExpiresAtMs,
        totalDays: Math.max(1, Math.round(durationMs / 86400000)),
        percentUsed,
        isHalfUsed,
        isExpiringSoon,
        lifecyclePhase,
        daysRemaining,
        hoursRemaining,
        minutesRemaining,
        tier: tier || (inferredDays >= 365 ? 'annual' : 'monthly')
      };
    }

    // Strictly 3-day free Premium trial for all new users from account creation
    const diffMs = trialExpiresAtMs - now;
    const isTrialActive = !subscriptionExpired && diffMs > 0;
    const isTrialExpired = subscriptionExpired || diffMs <= 0;

    const daysRemaining = isTrialExpired ? 0 : Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
    const hoursRemaining = isTrialExpired ? 0 : Math.max(0, Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)));
    const minutesRemaining = isTrialExpired ? 0 : Math.max(0, Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60)));

    const elapsedMs = isTrialExpired ? TRIAL_DURATION_MS : Math.min(TRIAL_DURATION_MS, Math.max(0, now - trialStartMs));
    const percentUsed = isTrialExpired
      ? 100
      : Math.min(99, Math.max(0, Math.round((elapsedMs / TRIAL_DURATION_MS) * 100)));
    const isExpiringSoon = isTrialActive && diffMs <= 24 * 60 * 60 * 1000;
    const isHalfUsed = isTrialActive && percentUsed >= 50;
    const lifecyclePhase: SubscriptionLifecyclePhase = isTrialExpired
      ? 'expired'
      : isExpiringSoon
      ? 'soon_done'
      : isHalfUsed
      ? 'half_used'
      : 'active';

    return {
      isPremium: false,
      isTrialActive,
      isTrialExpired,
      subscriptionExpired,
      trialStartMs,
      trialExpiresAtMs,
      premiumExpiresAtMs,
      totalDays: TRIAL_DURATION_DAYS,
      percentUsed,
      isHalfUsed,
      isExpiringSoon,
      lifecyclePhase,
      daysRemaining,
      hoursRemaining,
      minutesRemaining,
      tier: isTrialExpired ? 'free' : 'free_trial'
    };
  }

  /**
   * Returns true ONLY when the user has an active, non-expired PAID / unlocked Premium plan.
   * Strictly returns false during free trials (3-day new-user trial, 7-day Kids trial, 7-day Seller trial).
   */
  public isPaidPremiumPlan(currentUser?: any): boolean {
    const status = this.getStatus(currentUser);
    if (!status.isPremium || status.isTrialActive || status.subscriptionExpired) {
      return false;
    }
    const lowerTier = String(status.tier || '').toLowerCase().trim();
    if (
      !lowerTier ||
      lowerTier === 'free' ||
      lowerTier === 'free_trial' ||
      lowerTier === 'trial' ||
      lowerTier === 'seller_trial' ||
      lowerTier === 'kids_trial' ||
      lowerTier === 'habibi_king_expired'
    ) {
      return false;
    }
    return true;
  }

  /**
   * Synchronizes expired subscription lock back to Firestore and dispatches UI refresh if needed.
   */
  public async syncExpiration(currentUser?: any): Promise<TrialStatus> {
    const hadRemotePremium = Boolean(currentUser?.isPremium);
    const status = this.getStatus(currentUser);

    if (hadRemotePremium && !status.isPremium) {
      this.clearExpiredLocalPremium(currentUser?.uid);
      const wasHabibiKing = String(currentUser?.subscriptionTier || '').toLowerCase().includes('habibi_king');
      const nextExpiredTier = wasHabibiKing ? 'habibi_king_expired' : 'free';
      if (currentUser?.uid && !currentUser.uid.startsWith('local_') && !currentUser.uid.startsWith('guest_')) {
        try {
          await updateDoc(doc(db, 'users', currentUser.uid), {
            isPremium: false,
            subscriptionTier: nextExpiredTier,
            subscriptionExpired: true
          });
        } catch (err) {
          console.warn('Firestore auto-expiration sync warning:', err);
        }
      }
      window.dispatchEvent(new CustomEvent('sanctuary_user_updated', {
        detail: {
          uid: currentUser?.uid,
          isPremium: false,
          subscriptionTier: nextExpiredTier,
          subscriptionExpired: true
        }
      }));
    }

    return status;
  }

  /**
   * Returns user-facing lifecycle messaging (Pay Premium, Soon Getting Done, Use Half of Subscription)
   */
  public getLifecycleMessage(currentUser?: any): SubscriptionLifecycleMessage {
    const status = this.getStatus(currentUser);
    const remainingLabel =
      status.lifecyclePhase === 'lifetime'
        ? 'Unlimited'
        : status.daysRemaining > 0
        ? `${status.daysRemaining}d ${status.hoursRemaining}h left`
        : status.hoursRemaining > 0 || status.minutesRemaining > 0
        ? `${status.hoursRemaining}h ${status.minutesRemaining}m left`
        : 'Ended';

    if (status.lifecyclePhase === 'lifetime') {
      return {
        phase: 'lifetime',
        badge: 'Master VIP',
        headline: 'Permanent Sanctuary VIP Active',
        message: 'Your lifetime Sanctuary pass is active across Quran audio, Aliyah AI, Khatam Journey, and all sacred tools.',
        shortPillText: 'Master VIP Active',
        ctaLabel: 'View Pass',
        tone: 'amber',
        percentUsed: 0,
        remainingLabel
      };
    }

    if (status.lifecyclePhase === 'expired') {
      if (status.subscriptionExpired) {
        return {
          phase: 'expired',
          badge: 'Plan Expired',
          headline: 'Your Subscription Period Has Ended',
          message: 'Your subscription period has ended and premium plans are now locked. Renew ($3.00 or $21.00 USD) or redeem a valid pass to unlock VIP access again.',
          shortPillText: 'Plan Expired • Renew',
          ctaLabel: 'Renew Premium',
          tone: 'rose',
          percentUsed: 100,
          remainingLabel: '0d left'
        };
      }
      return {
        phase: 'expired',
        badge: 'Pay Premium',
        headline: 'Pay Premium to Unlock All Sanctuary Features',
        message: 'Your 3-day free trial has ended. Pay Premium now ($3.00 or $21.00 USD) or redeem a valid pass to restore Aliyah AI, Khatam Journey, Hifz Studio, and VIP streams.',
        shortPillText: 'Pay Premium • Trial Ended',
        ctaLabel: 'Pay Premium',
        tone: 'rose',
        percentUsed: 100,
        remainingLabel: '0d left'
      };
    }

    if (status.lifecyclePhase === 'soon_done') {
      return {
        phase: 'soon_done',
        badge: 'Soon Getting Done',
        headline: status.isPremium
          ? 'Your Subscription Is Soon Getting Done'
          : 'Your Free Trial Is Soon Getting Done',
        message: `Only ${remainingLabel} (${status.percentUsed}% used). Pay Premium now so your Khatam tracking, Aliyah AI, and VIP streams stay active without interruption.`,
        shortPillText: `Soon Getting Done • ${remainingLabel}`,
        ctaLabel: 'Pay Premium',
        tone: 'orange',
        percentUsed: status.percentUsed,
        remainingLabel
      };
    }

    if (status.lifecyclePhase === 'half_used') {
      return {
        phase: 'half_used',
        badge: 'Half Used',
        headline: status.isPremium
          ? `You've Used Half of Your Subscription (${status.percentUsed}%)`
          : `You've Used Half of Your Free Trial (${status.percentUsed}%)`,
        message: status.isPremium
          ? `You are halfway through your ${status.totalDays}-day Sanctuary subscription (${remainingLabel}). Make full use of Khatam, Hifz & Aliyah AI, or extend anytime.`
          : `Half of your 3-day free trial is used (${remainingLabel}). Enjoy every sacred tool now or choose a 30-day ($3) or 365-day ($21) pass.`,
        shortPillText: `Half Used (${status.percentUsed}%) • ${remainingLabel}`,
        ctaLabel: status.isPremium ? 'Extend Pass' : 'Pay Premium',
        tone: 'amber',
        percentUsed: status.percentUsed,
        remainingLabel
      };
    }

    const isHabibiKingPass = status.isPremium && String(status.tier || '').toLowerCase().includes('habibi_king');

    return {
      phase: 'active',
      badge: isHabibiKingPass ? 'Habibi King Pass' : status.isPremium ? 'Premium Active' : 'Trial Active',
      headline: isHabibiKingPass
        ? `Habibi King 1-Month Free Pass (${remainingLabel})`
        : status.isPremium
        ? `Sanctuary Subscription Active (${remainingLabel})`
        : `3-Day Free Trial Active (${remainingLabel})`,
      message: isHabibiKingPass
        ? `As Habibi King, you have 1 full month (30 days) of free Premium access (${status.percentUsed}% used).`
        : status.isPremium
        ? `Your ${status.totalDays}-day pass is active (${status.percentUsed}% used). All VIP Quran, AI & Khatam features are unlocked.`
        : `All Sanctuary tools are open during your 3-day free trial (${status.percentUsed}% used). Choose the $3 (30-day) or $21 (365-day) pass anytime.`,
      shortPillText: isHabibiKingPass
        ? `King Pass • ${remainingLabel}`
        : status.isPremium
        ? `Premium • ${remainingLabel}`
        : `Trial • ${remainingLabel}`,
      ctaLabel: status.isPremium ? 'Manage Pass' : 'Pay Premium',
      tone: 'emerald',
      percentUsed: status.percentUsed,
      remainingLabel
    };
  }

  /**
   * Redeems a promo or activation code
   */
  public async redeemCode(rawCode: string, currentUser?: any): Promise<PromoCodeResult> {
    const code = (rawCode || '').trim().toUpperCase().replace(/\s+/g, '');

    if (!code) {
      return {
        success: false,
        message: 'Please enter a valid activation or promo code.'
      };
    }

    const targetUid = resolveStorageUid(currentUser);

    // Check if it's an MH Gate Pass code (15-char MH-... or MH-VIP...)
    if (gatePassService.isValidCodeFormat(code) || code.startsWith('MH-VIP') || code.startsWith('MHVIP')) {
      const result = await gatePassService.redeemGatePass(code, currentUser);
      const days = result.daysGranted ?? 30;
      const isMaster = gatePassService.isMasterCode(code) || days > 365;
      const tier = isMaster ? 'lifetime' : days >= 365 ? 'vip_yearly' : 'standard_monthly';
      if (result.success) {
        this.applyPremium(tier, days, undefined, targetUid, code);
      }
      return {
        success: result.success,
        message: result.message,
        tierGranted: tier,
        daysGranted: days
      };
    }

    // Check if it matches our system promo codes
    const promo = SYSTEM_PROMO_CODES[code];
    if (!promo) {
      return {
        success: false,
        message: `Invalid code "${code}". Please check your code or contact support.`
      };
    }

    if (!targetUid) {
      return {
        success: false,
        message: 'Please sign in to your account before redeeming a promo code.'
      };
    }

    // Check if THIS account already redeemed this promo code (both locally AND strictly on Firestore users/{uid})
    const isRemoteAuthUser = Boolean(
      currentUser &&
      currentUser.uid &&
      !currentUser.uid.startsWith('local_') &&
      !currentUser.uid.startsWith('guest_')
    );

    const knownRedeemedSet = new Set<string>();
    try {
      const localList = JSON.parse(getUserScopedItem(STORAGE_PROMO_REDEEMED_KEY, targetUid) || '[]');
      if (Array.isArray(localList)) {
        for (const item of localList) knownRedeemedSet.add(String(item).toUpperCase().trim());
      }
    } catch {}
    if (currentUser?.promoCodeUsed) {
      knownRedeemedSet.add(String(currentUser.promoCodeUsed).toUpperCase().trim());
    }
    if (Array.isArray(currentUser?.promoCodesRedeemed)) {
      for (const item of currentUser.promoCodesRedeemed) {
        knownRedeemedSet.add(String(item).toUpperCase().trim());
      }
    }
    if (Array.isArray(currentUser?.redeemedPasses)) {
      for (const item of currentUser.redeemedPasses) {
        knownRedeemedSet.add(String(item).toUpperCase().trim());
      }
    }

    if (isRemoteAuthUser) {
      try {
        const userSnap = await getDoc(doc(db, 'users', currentUser.uid));
        if (userSnap.exists()) {
          const userData = userSnap.data() as Record<string, any>;
          if (userData.promoCodeUsed) {
            knownRedeemedSet.add(String(userData.promoCodeUsed).toUpperCase().trim());
          }
          if (Array.isArray(userData.promoCodesRedeemed)) {
            for (const item of userData.promoCodesRedeemed) {
              knownRedeemedSet.add(String(item).toUpperCase().trim());
            }
          }
          if (Array.isArray(userData.redeemedPasses)) {
            for (const item of userData.redeemedPasses) {
              knownRedeemedSet.add(String(item).toUpperCase().trim());
            }
          }
        }
      } catch (readErr) {
        console.warn('Firestore promo history check warning:', readErr);
      }
    }

    if (knownRedeemedSet.has(code)) {
      try {
        setUserScopedItem(STORAGE_PROMO_REDEEMED_KEY, JSON.stringify(Array.from(knownRedeemedSet)), targetUid);
      } catch {}
      return {
        success: false,
        message: `Code "${code}" has already been redeemed on this account and cannot be used again.`
      };
    }

    knownRedeemedSet.add(code);
    try {
      setUserScopedItem(STORAGE_PROMO_REDEEMED_KEY, JSON.stringify(Array.from(knownRedeemedSet)), targetUid);
    } catch {}

    // Apply Premium strictly to this account UID for the EXACT allocated duration (e.g., 30 days / 1 month)
    const nowMs = Date.now();
    const activatedIso = new Date(nowMs).toISOString();
    const expiresIso = promo.tier === 'lifetime'
      ? '2099-12-31T23:59:59.999Z'
      : new Date(nowMs + promo.days * 86400000).toISOString();

    // Persist directly to Firestore so promo remains strictly linked to this account even when signed out
    if (isRemoteAuthUser) {
      const promoFields = {
        isPremium: true,
        subscriptionExpired: false,
        subscriptionTier: promo.tier,
        unlimitedVip: promo.tier === 'lifetime',
        premiumActivatedAt: activatedIso,
        premiumExpiresAt: expiresIso,
        promoCodeUsed: code,
        promoCodesRedeemed: arrayUnion(code),
        redeemedPasses: arrayUnion(code)
      };
      try {
        const userRef = doc(db, 'users', currentUser.uid);
        await updateDoc(userRef, promoFields);
      } catch (err: any) {
        if (err?.code === 'not-found') {
          try {
            await setDoc(doc(db, 'users', currentUser.uid), {
              uid: currentUser.uid,
              displayName: currentUser.displayName || (currentUser.email ? currentUser.email.split('@')[0] : 'Sanctuary Member'),
              ...promoFields,
              promoCodesRedeemed: [code],
              redeemedPasses: [code]
            }, { merge: true });
          } catch (setErr) {
            console.warn("Firestore promo setDoc warning:", setErr);
          }
        } else {
          console.warn("Firestore promo sync warning:", err);
        }
      }
    }

    this.applyPremium(promo.tier, promo.days, undefined, targetUid, code);

    return {
      success: true,
      message: `Masha'Allah! Code "${code}" verified and linked to your account for strictly ${promo.days} days (${promo.desc}).`,
      tierGranted: promo.tier,
      daysGranted: promo.days
    };
  }

  /**
   * Applies premium status locally (strictly scoped by UID) and dispatches UI event
   */
  public applyPremium(tier: string = 'standard_monthly', days: number = 30, paidAmount?: number, uid?: string, code?: string): void {
    const resolvedUid = resolveStorageUid(uid);
    if (!resolvedUid) return;
    const now = Date.now();
    const startedIso = new Date(now).toISOString();
    const isLifetime = tier === 'lifetime' || days > 3650;
    const expiresDate = isLifetime
      ? '2099-12-31T23:59:59.999Z'
      : new Date(now + days * 86400000).toISOString();
    removeUserScopedItem(STORAGE_SUBSCRIPTION_EXPIRED_KEY, resolvedUid);
    setUserScopedItem(STORAGE_PREMIUM_KEY, 'true', resolvedUid);
    setUserScopedItem(STORAGE_PREMIUM_UID_KEY, resolvedUid, resolvedUid);
    setUserScopedItem(STORAGE_PREMIUM_TIER_KEY, tier, resolvedUid);
    setUserScopedItem(STORAGE_PREMIUM_EXPIRES_KEY, expiresDate, resolvedUid);
    setUserScopedItem(STORAGE_PREMIUM_STARTED_KEY, now.toString(), resolvedUid);
    setUserScopedItem(CONFIRMED_PAYMENT_SYNC_KEY, JSON.stringify({
      uid: resolvedUid,
      tier,
      days,
      expiresAt: expiresDate,
      ...(code ? { code } : {}),
    }), resolvedUid);
    if (typeof paidAmount === 'number' && Number.isFinite(paidAmount) && paidAmount > 0) {
      setUserScopedItem(STORAGE_PAID_AMOUNT_KEY, String(paidAmount), resolvedUid);
    } else {
      removeUserScopedItem(STORAGE_PAID_AMOUNT_KEY, resolvedUid);
    }

    // Dispatch global event for immediate reactivity
    window.dispatchEvent(new CustomEvent('sanctuary_user_updated', {
      detail: {
        uid: resolvedUid,
        isPremium: true,
        subscriptionExpired: false,
        subscriptionTier: tier,
        paidAmount,
        premiumActivatedAt: startedIso,
        premiumExpiresAt: expiresDate,
        ...(code ? { promoCodeUsed: code } : {})
      }
    }));

    window.dispatchEvent(new CustomEvent('sanctuary_premium_activated', {
      detail: {
        uid: resolvedUid,
        tier,
        days,
        paidAmount,
        expiresAt: expiresDate
      }
    }));
  }

  /**
   * Helper to reset trial for testing or demonstration
   */
  public resetTrialForTesting(uid?: string): void {
    const resolvedUid = resolveStorageUid(uid);
    removeUserScopedItem(STORAGE_SUBSCRIPTION_EXPIRED_KEY, resolvedUid);
    removeUserScopedItem(STORAGE_PREMIUM_KEY, resolvedUid);
    removeUserScopedItem(STORAGE_PREMIUM_UID_KEY, resolvedUid);
    removeUserScopedItem(STORAGE_PREMIUM_TIER_KEY, resolvedUid);
    removeUserScopedItem(STORAGE_PREMIUM_EXPIRES_KEY, resolvedUid);
    removeUserScopedItem(STORAGE_PREMIUM_STARTED_KEY, resolvedUid);
    setUserScopedItem(STORAGE_TRIAL_START_KEY, Date.now().toString(), resolvedUid);
    window.dispatchEvent(new CustomEvent('sanctuary_user_updated', {
      detail: { uid: resolvedUid, isPremium: false, subscriptionTier: 'free' }
    }));
  }

  /**
   * Helper to force expire trial for testing paywall lock screen
   */
  public forceExpireTrialForTesting(uid?: string): void {
    const resolvedUid = resolveStorageUid(uid);
    this.clearExpiredLocalPremium(resolvedUid);
    // Set trial start to 4 days ago
    const past = Date.now() - (4 * 24 * 60 * 60 * 1000);
    setUserScopedItem(STORAGE_TRIAL_START_KEY, past.toString(), resolvedUid);
    window.dispatchEvent(new CustomEvent('sanctuary_user_updated', {
      detail: { uid: resolvedUid, isPremium: false, subscriptionTier: 'free' }
    }));
  }
}

export const trialService = new TrialService();
