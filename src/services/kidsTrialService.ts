/**
 * Single source of truth for the Kids Section 7-day free trial.
 * The 7-day trial automatically starts ONCE when the user enters the Kids section,
 * and is strictly persisted to Firestore (users/{uid}) + localStorage so signing out
 * and back in (or switching devices) never resets the trial clock.
 */
import { doc, getDoc, setDoc, db } from '../lib/sanctuaryStore.ts';

export const KIDS_TRIAL_DAYS = 7;
export const KIDS_TRIAL_MS = KIDS_TRIAL_DAYS * 24 * 60 * 60 * 1000;
const trialKey = (uid: string) => `sanctuary_kids_trial_started_${uid}`;
const REMINDERS_KEY = 'habibi_kids_daily_reminders';

export interface KidsTrialState {
  isPaidMember: boolean;
  hasAccess: boolean;
  trialStartedAtMs: number | null;
  trialEndsAtMs: number | null;
  trialActive: boolean;
  trialExpired: boolean;
  canStartTrial: boolean;
  daysRemaining: number;
}

export function parseKidsTimestampMs(raw: unknown): number | null {
  if (!raw) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? raw : null;
  if (raw instanceof Date) {
    const t = raw.getTime();
    return Number.isFinite(t) && t > 0 ? t : null;
  }
  if (typeof (raw as any)?.toDate === 'function') {
    const t = (raw as any).toDate().getTime();
    return Number.isFinite(t) && t > 0 ? t : null;
  }
  if (typeof (raw as any)?.seconds === 'number') {
    const t = (raw as any).seconds * 1000;
    return Number.isFinite(t) && t > 0 ? t : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const asNum = Number(trimmed);
    const t = Number.isFinite(asNum) && /^\d+$/.test(trimmed) ? asNum : new Date(trimmed).getTime();
    return Number.isFinite(t) && t > 0 ? t : null;
  }
  return null;
}

export function getStoredKidsTrialStart(uid?: string | null, remoteStartedAt?: unknown): number | null {
  const remoteMs = parseKidsTimestampMs(remoteStartedAt);
  let localMs: number | null = null;
  if (typeof localStorage !== 'undefined') {
    const resolvedUid = uid && uid.trim() ? uid.trim() : 'guest';
    try {
      const raw = localStorage.getItem(trialKey(resolvedUid));
      if (raw) {
        const ms = Number(raw);
        if (Number.isFinite(ms) && ms > 0) localMs = ms;
      }
    } catch {
      // ignore storage errors
    }
  }

  // Always honor the earliest recorded timestamp so signing out/in cannot extend or reset the trial
  if (remoteMs !== null && localMs !== null) {
    const earliest = Math.min(remoteMs, localMs);
    if (typeof localStorage !== 'undefined' && earliest !== localMs) {
      try {
        const resolvedUid = uid && uid.trim() ? uid.trim() : 'guest';
        localStorage.setItem(trialKey(resolvedUid), String(earliest));
      } catch {}
    }
    return earliest;
  }

  if (remoteMs !== null) {
    if (typeof localStorage !== 'undefined') {
      try {
        const resolvedUid = uid && uid.trim() ? uid.trim() : 'guest';
        localStorage.setItem(trialKey(resolvedUid), String(remoteMs));
      } catch {}
    }
    return remoteMs;
  }

  return localMs;
}

export function startKidsTrial(uid?: string | null, remoteStartedAt?: unknown): number {
  const existing = getStoredKidsTrialStart(uid, remoteStartedAt);
  if (existing) return existing;
  const now = Date.now();
  const resolvedUid = uid && uid.trim() ? uid.trim() : 'guest';
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(trialKey(resolvedUid), String(now));
    } catch {
      // ignore storage errors
    }
  }
  return now;
}

/**
 * Ensures the user's 7-day Kids trial is checked against Firestore and started once
 * upon entering the Kids section. Never resets an already-started trial.
 */
export async function ensureKidsTrialStartedOnEntry(params: {
  uid?: string | null;
  currentUser?: any;
  isPaidMember: boolean;
}): Promise<{ startedAtMs: number | null; startedNow: boolean }> {
  const { uid, currentUser, isPaidMember } = params;
  if (isPaidMember) {
    return {
      startedAtMs: getStoredKidsTrialStart(uid, currentUser?.kidsTrialStartedAt),
      startedNow: false,
    };
  }

  const resolvedUid = uid && uid.trim() ? uid.trim() : '';
  const isRemoteUser = Boolean(
    resolvedUid &&
    !resolvedUid.startsWith('local_') &&
    !resolvedUid.startsWith('guest_') &&
    resolvedUid !== 'guest'
  );

  // 1. Check Firestore first so sign-out/re-login or new devices see the exact original timestamp
  let remoteStartMs = parseKidsTimestampMs(currentUser?.kidsTrialStartedAt);
  if (isRemoteUser) {
    try {
      const snap = await getDoc(doc(db, 'users', resolvedUid));
      if (snap.exists()) {
        const data = snap.data() as Record<string, any>;
        const fetchedMs = parseKidsTimestampMs(data?.kidsTrialStartedAt);
        if (fetchedMs !== null) {
          remoteStartMs = remoteStartMs !== null ? Math.min(remoteStartMs, fetchedMs) : fetchedMs;
        }
      }
    } catch (err) {
      console.warn('Firestore kids trial read warning:', err);
    }
  }

  const existingLocalOrRemote = getStoredKidsTrialStart(resolvedUid || 'guest', remoteStartMs);
  if (existingLocalOrRemote) {
    // If local had a timestamp that Firestore lacked, mirror it to Firestore once
    if (isRemoteUser && remoteStartMs === null) {
      const startedIso = new Date(existingLocalOrRemote).toISOString();
      const endsIso = new Date(existingLocalOrRemote + KIDS_TRIAL_MS).toISOString();
      try {
        await setDoc(
          doc(db, 'users', resolvedUid),
          {
            uid: resolvedUid,
            displayName: currentUser?.displayName || 'Sanctuary Member',
            kidsTrialStartedAt: startedIso,
            kidsTrialEndsAt: endsIso,
          },
          { merge: true }
        );
      } catch {}
    }
    return { startedAtMs: existingLocalOrRemote, startedNow: false };
  }

  // 2. First-ever entry into Kids section — start strictly 7-day trial right now!
  const startedAtMs = startKidsTrial(resolvedUid || 'guest', null);
  const startedIso = new Date(startedAtMs).toISOString();
  const endsIso = new Date(startedAtMs + KIDS_TRIAL_MS).toISOString();

  if (isRemoteUser) {
    try {
      await setDoc(
        doc(db, 'users', resolvedUid),
        {
          uid: resolvedUid,
          displayName: currentUser?.displayName || 'Sanctuary Member',
          kidsTrialStartedAt: startedIso,
          kidsTrialEndsAt: endsIso,
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Firestore kids trial start sync warning:', err);
    }
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('sanctuary_user_updated', {
        detail: {
          uid: resolvedUid || 'guest',
          kidsTrialStartedAt: startedIso,
          kidsTrialEndsAt: endsIso,
        },
      })
    );
  }

  return { startedAtMs, startedNow: true };
}

export function getKidsTrialState(params: {
  uid?: string | null;
  isPremium?: boolean;
  isAdmin?: boolean;
  remoteStartedAt?: unknown;
}): KidsTrialState {
  const isPaidMember = Boolean(params.isPremium || params.isAdmin);
  const trialStartedAtMs = getStoredKidsTrialStart(params.uid, params.remoteStartedAt);
  const trialEndsAtMs = trialStartedAtMs ? trialStartedAtMs + KIDS_TRIAL_MS : null;
  const now = Date.now();
  const trialActive = Boolean(!isPaidMember && trialEndsAtMs && now < trialEndsAtMs);
  const trialExpired = Boolean(!isPaidMember && trialEndsAtMs && now >= trialEndsAtMs);
  const canStartTrial = Boolean(!isPaidMember && !trialStartedAtMs);
  const daysRemaining =
    trialActive && trialEndsAtMs
      ? Math.max(1, Math.ceil((trialEndsAtMs - now) / (24 * 60 * 60 * 1000)))
      : 0;

  return {
    isPaidMember,
    hasAccess: isPaidMember || trialActive,
    trialStartedAtMs,
    trialEndsAtMs,
    trialActive,
    trialExpired,
    canStartTrial,
    daysRemaining,
  };
}

export function isKidsDailyRemindersEnabled(): boolean {
  if (typeof localStorage === 'undefined') return true;
  try {
    return localStorage.getItem(REMINDERS_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setKidsDailyRemindersEnabled(enabled: boolean): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(REMINDERS_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}
