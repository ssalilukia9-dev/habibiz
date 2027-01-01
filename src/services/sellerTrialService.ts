/**
 * Single source of truth for Habibi Shop's 7-day free seller trial.
 * Browsing and buying in the Marketplace is always free for every user.
 * Becoming a seller includes a 7-day free trial before requiring Sanctuary Pass.
 */

export const SELLER_TRIAL_DAYS = 7;
const SELLER_TRIAL_MS = SELLER_TRIAL_DAYS * 24 * 60 * 60 * 1000;
const trialKey = (uid: string) => `sanctuary_seller_trial_started_${uid}`;

export interface SellerTrialState {
  isPaidSeller: boolean;
  isEligibleSeller: boolean;
  trialStartedAtMs: number | null;
  trialEndsAtMs: number | null;
  trialActive: boolean;
  trialExpired: boolean;
  canStartTrial: boolean;
  daysRemaining: number;
}

function parseMs(raw?: string | number | null): number | null {
  if (!raw) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? raw : null;
  const parsed = new Date(raw).getTime();
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function getStoredSellerTrialStart(uid?: string | null): number | null {
  if (!uid || typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(trialKey(uid));
    if (!raw) return null;
    const ms = Number(raw);
    return Number.isFinite(ms) && ms > 0 ? ms : null;
  } catch {
    return null;
  }
}

export function startSellerTrial(uid?: string | null): number {
  const now = Date.now();
  if (!uid || typeof localStorage === 'undefined') return now;
  const existing = getStoredSellerTrialStart(uid);
  if (existing) return existing;
  try {
    localStorage.setItem(trialKey(uid), String(now));
  } catch {
    // ignore storage errors
  }
  return now;
}

export function getSellerTrialState(params: {
  uid?: string | null;
  isPremium?: boolean;
  isAdmin?: boolean;
  sellerCompletedAt?: string | null;
}): SellerTrialState {
  const isPaidSeller = Boolean(params.isPremium || params.isAdmin);
  const storedMs = getStoredSellerTrialStart(params.uid);
  const profileMs = parseMs(params.sellerCompletedAt);
  const trialStartedAtMs =
    storedMs && profileMs
      ? Math.min(storedMs, profileMs)
      : storedMs || profileMs || null;

  const trialEndsAtMs = trialStartedAtMs ? trialStartedAtMs + SELLER_TRIAL_MS : null;
  const now = Date.now();
  const trialActive = Boolean(!isPaidSeller && trialEndsAtMs && now < trialEndsAtMs);
  const trialExpired = Boolean(!isPaidSeller && trialEndsAtMs && now >= trialEndsAtMs);
  const canStartTrial = Boolean(!isPaidSeller && !trialStartedAtMs);
  const daysRemaining =
    trialActive && trialEndsAtMs
      ? Math.max(1, Math.ceil((trialEndsAtMs - now) / (24 * 60 * 60 * 1000)))
      : 0;

  return {
    isPaidSeller,
    isEligibleSeller: isPaidSeller || trialActive,
    trialStartedAtMs,
    trialEndsAtMs,
    trialActive,
    trialExpired,
    canStartTrial,
    daysRemaining,
  };
}
