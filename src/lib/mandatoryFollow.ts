import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
  db,
} from './sanctuaryStore.ts';

export const MANDATORY_FOLLOW_EMAIL = 'hayatbevas3@gmail.com';
const MANDATORY_CONFIG_COLLECTION = 'admin_config';
const MANDATORY_CONFIG_DOC = 'mandatory_follow';
const TARGET_CACHE_KEY = 'sanctuary_mandatory_follow_target_v1';
const FOLLOWED_FLAG_PREFIX = 'sanctuary_mandatory_followed_v1_';
const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

export interface MandatoryFollowTarget {
  uid: string;
  displayName: string;
}

const isSafeId = (val?: string | null): val is string =>
  typeof val === 'string' && VALID_ID_RE.test(val);

export function getCachedMandatoryFollowTarget(): MandatoryFollowTarget | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(TARGET_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && isSafeId(parsed.uid)) {
      return {
        uid: parsed.uid,
        displayName: String(parsed.displayName || 'Habibi Sanctuary Founder').slice(0, 120),
      };
    }
  } catch {}
  return null;
}

function cacheMandatoryFollowTarget(target: MandatoryFollowTarget) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(TARGET_CACHE_KEY, JSON.stringify(target));
  } catch {}
}

export function isMandatoryFollowTarget(
  targetId?: string | null,
  targetName?: string | null,
  targetEmail?: string | null
): boolean {
  if (targetEmail && targetEmail.trim().toLowerCase() === MANDATORY_FOLLOW_EMAIL) {
    return true;
  }
  const cleanId = (targetId || '').trim();
  if (cleanId && cleanId.toLowerCase() === MANDATORY_FOLLOW_EMAIL) {
    return true;
  }
  const cached = getCachedMandatoryFollowTarget();
  if (!cached) return false;
  if (cleanId && cleanId === cached.uid) return true;
  if (!cleanId && targetName && targetName.trim() === cached.displayName) return true;
  return false;
}

export async function resolveMandatoryFollowTarget(
  forceRefresh = false
): Promise<MandatoryFollowTarget | null> {
  if (!forceRefresh) {
    const cached = getCachedMandatoryFollowTarget();
    if (cached) return cached;
  }

  try {
    const snap = await getDoc(doc(db, MANDATORY_CONFIG_COLLECTION, MANDATORY_CONFIG_DOC));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, any>;
    const uid = String(data?.uid || '').trim();
    if (!isSafeId(uid)) return null;
    const target: MandatoryFollowTarget = {
      uid,
      displayName: String(data?.displayName || 'Habibi Sanctuary Founder').trim().slice(0, 120),
    };
    cacheMandatoryFollowTarget(target);
    return target;
  } catch (err) {
    console.warn('[mandatoryFollow] Could not read founder config:', err);
    return getCachedMandatoryFollowTarget();
  }
}

export async function ensureMandatoryFollow(fbUser: {
  uid?: string | null;
  email?: string | null;
  displayName?: string | null;
}): Promise<void> {
  const uid = fbUser?.uid?.trim();
  if (!uid || !isSafeId(uid) || uid.startsWith('local_') || uid.startsWith('rest_')) return;

  const email = (fbUser?.email || '').trim().toLowerCase();
  const displayName = (
    fbUser?.displayName?.trim() ||
    (email ? email.split('@')[0] : 'Community Member')
  ).slice(0, 120);

  // If the founder account itself signs in, publish/refresh their UID into admin_config (no email PII exposed).
  if (email === MANDATORY_FOLLOW_EMAIL) {
    const target: MandatoryFollowTarget = { uid, displayName };
    const cached = getCachedMandatoryFollowTarget();
    cacheMandatoryFollowTarget(target);
    try {
      const cfgRef = doc(db, MANDATORY_CONFIG_COLLECTION, MANDATORY_CONFIG_DOC);
      const needsCheck = !cached || cached.uid !== uid || cached.displayName !== displayName;
      if (needsCheck) {
        const snap = await getDoc(cfgRef);
        const existing = snap.exists() ? (snap.data() as Record<string, any>) : null;
        if (!existing || existing.uid !== uid || existing.displayName !== displayName) {
          await setDoc(
            cfgRef,
            {
              uid,
              displayName,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }
      }
    } catch (err) {
      console.warn('[mandatoryFollow] Founder registration notice:', err);
    }
    return;
  }

  // All other users must follow the founder account.
  const target = await resolveMandatoryFollowTarget();
  if (!target || target.uid === uid) return;

  const flagKey = `${FOLLOWED_FLAG_PREFIX}${uid}_${target.uid}`;
  const followDocId = `${uid}_${target.uid}`;

  if (!isSafeId(followDocId)) return;

  try {
    // Even if cached flag is set, verify once only when flag is missing to save Firestore reads.
    const alreadyVerifiedLocally =
      typeof window !== 'undefined' && localStorage.getItem(flagKey) === '1';
    if (alreadyVerifiedLocally) return;

    const existingSnap = await getDoc(doc(db, 'user_follows', followDocId));
    if (existingSnap.exists()) {
      try {
        localStorage.setItem(flagKey, '1');
      } catch {}
      return;
    }

    const followData = {
      followerId: uid,
      followerName: displayName,
      followingId: target.uid,
      followingName: target.displayName,
      createdAt: serverTimestamp(),
    };

    const results = await Promise.allSettled([
      setDoc(doc(db, 'user_follows', followDocId), followData),
      setDoc(doc(db, 'follows', followDocId), followData),
    ]);

    if (results[0].status === 'fulfilled') {
      try {
        localStorage.setItem(flagKey, '1');
      } catch {}
      window.dispatchEvent(new CustomEvent('sanctuary_follow_updated'));
    } else if (results[0].status === 'rejected') {
      console.warn('[mandatoryFollow] user_follows write notice:', results[0].reason);
    }
  } catch (err) {
    console.warn('[mandatoryFollow] Could not enforce mandatory follow:', err);
  }
}
