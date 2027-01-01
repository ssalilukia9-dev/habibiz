import {
  User as FirebaseUser,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  signInWithPhoneNumber,
  RecaptchaVerifier,
  type ConfirmationResult,
  signOut as firebaseSignOut,
  updateProfile as firebaseUpdateProfile,
  deleteUser as firebaseDeleteUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  FIREBASE_CONFIG,
  firebaseAuth,
  firebaseDb,
  googleAuthProvider,
  ensurePersistentAuthSession,
  testConnection as testFirebaseConnection,
} from './firebase.ts';
import { NativeAudioBridge } from '../services/nativeAudioService.ts';
import { apiFetch } from './api.ts';
import {
  clearCrossAccountSessionKeys,
  getActiveStorageUid,
  setActiveStorageUid,
} from './userStorage.ts';

export type SanctuaryUser = FirebaseUser & {
  bio?: string;
  role?: string;
  isOfflineSession?: boolean;
  isPremium?: boolean;
  subscriptionTier?: string;
  hasanat?: number;
  streak?: number;
  versesRead?: number;
  duaCount?: number;
  coins?: number;
  onboardingCompleted?: boolean;
};

export type User = SanctuaryUser;

export const auth = firebaseAuth;

const REMEMBERED_USER_KEY = 'sanctuary_remembered_user_v1';
const EXPLICIT_LOGOUT_KEY = 'sanctuary_explicit_logout_v1';

export interface RememberedUserSnapshot {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string;
  emailVerified: boolean;
  role?: string;
  isPremium?: boolean;
  subscriptionTier?: string;
  hasanat?: number;
  streak?: number;
  versesRead?: number;
  duaCount?: number;
  coins?: number;
  onboardingCompleted?: boolean;
  signedInAt: number;
  updatedAt: number;
}

export function wasExplicitlySignedOut(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (localStorage.getItem(EXPLICIT_LOGOUT_KEY) === '1') return true;
    return NativeAudioBridge.isExplicitlySignedOutNative();
  } catch {
    return false;
  }
}

export function saveRememberedUser(
  fbUser: Partial<SanctuaryUser> | null | undefined,
  extra?: Partial<RememberedUserSnapshot>
): void {
  if (typeof window === 'undefined' || !fbUser?.uid) return;
  try {
    const existingRaw =
      localStorage.getItem(REMEMBERED_USER_KEY) || NativeAudioBridge.getRememberedSessionNative();
    const existing: Partial<RememberedUserSnapshot> = existingRaw ? JSON.parse(existingRaw) : {};
    const sameUser = existing?.uid === fbUser.uid;
    const snapshot: RememberedUserSnapshot = {
      uid: fbUser.uid,
      displayName:
        extra?.displayName ??
        fbUser.displayName ??
        (sameUser ? existing.displayName : '') ??
        '',
      email:
        extra?.email ??
        fbUser.email ??
        (sameUser ? existing.email : '') ??
        '',
      photoURL:
        extra?.photoURL ??
        fbUser.photoURL ??
        (sameUser ? existing.photoURL : '') ??
        '',
      emailVerified: Boolean(
        extra?.emailVerified ??
          fbUser.emailVerified ??
          (sameUser ? existing.emailVerified : false)
      ),
      role: extra?.role ?? fbUser.role ?? (sameUser ? existing.role : undefined),
      isPremium: extra?.isPremium ?? (sameUser ? existing.isPremium : undefined),
      subscriptionTier:
        extra?.subscriptionTier ?? (sameUser ? existing.subscriptionTier : undefined),
      hasanat: extra?.hasanat ?? (sameUser ? existing.hasanat : undefined),
      streak: extra?.streak ?? (sameUser ? existing.streak : undefined),
      versesRead: extra?.versesRead ?? (sameUser ? existing.versesRead : undefined),
      duaCount: extra?.duaCount ?? (sameUser ? existing.duaCount : undefined),
      coins: extra?.coins ?? (sameUser ? existing.coins : undefined),
      onboardingCompleted:
        extra?.onboardingCompleted ?? (sameUser ? existing.onboardingCompleted : undefined),
      signedInAt: sameUser && existing.signedInAt ? existing.signedInAt : Date.now(),
      updatedAt: Date.now(),
    };
    const serialized = JSON.stringify(snapshot);
    const identityUnchanged =
      sameUser &&
      existing.displayName === snapshot.displayName &&
      existing.email === snapshot.email &&
      existing.photoURL === snapshot.photoURL &&
      Boolean(existing.emailVerified) === snapshot.emailVerified &&
      existing.role === snapshot.role &&
      !extra;
    if (identityUnchanged && existing.updatedAt && Date.now() - existing.updatedAt < 60_000) {
      return;
    }
    localStorage.setItem(REMEMBERED_USER_KEY, serialized);
    localStorage.removeItem(EXPLICIT_LOGOUT_KEY);
    NativeAudioBridge.saveRememberedSessionNative(serialized);
  } catch {
    // ignore storage errors
  }
}

export function updateRememberedProfile(patch: Partial<RememberedUserSnapshot>): void {
  if (typeof window === 'undefined') return;
  try {
    const raw =
      localStorage.getItem(REMEMBERED_USER_KEY) || NativeAudioBridge.getRememberedSessionNative();
    if (!raw) return;
    const existing = JSON.parse(raw) as RememberedUserSnapshot;
    if (!existing?.uid) return;
    if (patch.uid && patch.uid !== existing.uid) return;
    const hasChanged = (Object.keys(patch) as Array<keyof RememberedUserSnapshot>).some(
      (k) => k !== 'updatedAt' && patch[k] !== undefined && existing[k] !== patch[k]
    );
    if (!hasChanged) return;
    const merged: RememberedUserSnapshot = {
      ...existing,
      ...patch,
      uid: existing.uid,
      updatedAt: Date.now(),
    };
    const serialized = JSON.stringify(merged);
    localStorage.setItem(REMEMBERED_USER_KEY, serialized);
    NativeAudioBridge.saveRememberedSessionNative(serialized);
  } catch {
    // ignore
  }
}

export function clearRememberedUser(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(REMEMBERED_USER_KEY);
    localStorage.setItem(EXPLICIT_LOGOUT_KEY, '1');
    NativeAudioBridge.clearRememberedSessionNative();
  } catch {
    // ignore
  }
}

export function getRememberedUser(): SanctuaryUser | null {
  if (typeof window === 'undefined') return null;
  if (wasExplicitlySignedOut()) return null;
  try {
    let raw = localStorage.getItem(REMEMBERED_USER_KEY);
    if (!raw) {
      // Auto-recover from native Android SharedPreferences if WebView cache was cleared
      const nativeRaw = NativeAudioBridge.getRememberedSessionNative();
      if (nativeRaw) {
        raw = nativeRaw;
        try {
          localStorage.setItem(REMEMBERED_USER_KEY, nativeRaw);
        } catch {}
      }
    }
    if (!raw) return null;
    const snap = JSON.parse(raw) as RememberedUserSnapshot;
    if (!snap?.uid) return null;
    return {
      uid: snap.uid,
      displayName: snap.displayName || (snap.email ? snap.email.split('@')[0] : 'Sanctuary Pilgrim'),
      email: snap.email || null,
      photoURL: snap.photoURL || null,
      emailVerified: Boolean(snap.emailVerified),
      isAnonymous: false,
      role: snap.role,
      isPremium: snap.isPremium,
      subscriptionTier: snap.subscriptionTier,
      hasanat: snap.hasanat,
      streak: snap.streak,
      versesRead: snap.versesRead,
      duaCount: snap.duaCount,
      coins: snap.coins,
      onboardingCompleted: snap.onboardingCompleted,
      isOfflineSession: true,
      metadata: {},
      providerData: [],
      getIdToken: async () => {
        if (firebaseAuth.currentUser?.uid === snap.uid) {
          return firebaseAuth.currentUser.getIdToken();
        }
        return '';
      },
      getIdTokenResult: async () => {
        if (firebaseAuth.currentUser?.uid === snap.uid) {
          return firebaseAuth.currentUser.getIdTokenResult();
        }
        throw new Error('Offline session');
      },
      reload: async () => {
        if (firebaseAuth.currentUser?.uid === snap.uid) {
          return firebaseAuth.currentUser.reload();
        }
      },
      delete: async () => {
        if (firebaseAuth.currentUser?.uid === snap.uid) {
          return firebaseAuth.currentUser.delete();
        }
      },
      toJSON: () => snap,
    } as unknown as SanctuaryUser;
  } catch {
    return null;
  }
}

const BOOTSTRAP_ADMIN_EMAILS = new Set([
  'hayatbevas3@gmail.com',
  'muslimhabibi06@gmail.com',
  'ssalilukia9@gmail.com',
]);

export function normalizeEmailInput(rawEmail: string): string {
  return String(rawEmail || '')
    .replace(/[\u200B-\u200D\uFEFF\u00A0]/g, '')
    .trim()
    .replace(/^<(.+)>$/, '$1')
    .replace(/\s*@\s*/g, '@')
    .trim();
}

export function isValidEmailAddress(rawEmail: string): boolean {
  const clean = normalizeEmailInput(rawEmail);
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean) && !clean.includes('..');
}

export function mapFirebaseAuthError(err: any, context: 'auth' | 'reset' = 'auth'): string {
  const code = String(err?.code || '').toLowerCase();
  if (context === 'reset' && code === 'auth/user-not-found') {
    return 'No account is registered with that email address yet. Check the spelling or create a new account first.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Incorrect email or password. Double-check your details or reset your password.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Switch to Sign In instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password is too weak. Use at least 6 characters with a mix of letters and numbers.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address (for example, name@domain.com).';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Wait a moment before trying again.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network connection error. Check your internet and try again.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'This sign-in method needs to be enabled in Firebase Console -> Authentication -> Sign-in method (project gen-lang-client-0898633710).';
  }
  if (code === 'auth/user-disabled') {
    return 'This account has been disabled. Please contact support.';
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return 'An account with this credential already exists using a different sign-in method. Sign in with Google, Phone, or Email & Password instead.';
  }
  if (code === 'auth/invalid-phone-number') {
    return 'Please enter a valid phone number including your country code (for example, +14155550123).';
  }
  if (code === 'auth/missing-phone-number') {
    return 'Please enter your phone number first.';
  }
  if (code === 'auth/invalid-verification-code') {
    return 'That verification code does not match. Check the SMS and try again.';
  }
  if (code === 'auth/code-expired') {
    return 'That verification code has expired. Tap Resend Code for a new SMS.';
  }
  if (code === 'auth/captcha-check-failed') {
    return 'Security verification failed. Please refresh and try sending the SMS code again.';
  }
  if (code === 'auth/missing-app-credential' || code === 'auth/invalid-app-credential') {
    return 'Phone verification could not complete. Make sure Phone sign-in is enabled and this domain is authorized in Firebase Console (gen-lang-client-0898633710).';
  }
  if (code === 'auth/billing-not-enabled') {
    return 'Live SMS delivery requires enabling billing (Blaze plan) in Firebase Console project gen-lang-client-0898633710, or adding a Test Phone Number under Phone sign-in.';
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Sign-in is not yet authorized for ${host}. Add ${host} in Firebase Console -> Authentication -> Settings -> Authorized domains (project gen-lang-client-0898633710).`;
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the sign-in pop-up. Please allow pop-ups for this site and tap the button again.';
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Sign-in was closed before finishing. Tap the button again to continue.';
  }
  if (code === 'auth/missing-email') {
    return 'Please enter your email address first.';
  }
  if (code === 'auth/invalid-recipient-email') {
    return 'That email address could not be reached. Please check the spelling and try again.';
  }
  if (code === 'auth/quota-exceeded') {
    return 'SMS or email sending limit reached temporarily. Please wait a few minutes and try again.';
  }
  if (code === 'auth/unauthorized-continue-uri' || code === 'auth/invalid-continue-uri' || code === 'auth/missing-continue-uri') {
    return 'Could not validate the redirect link. Please try again.';
  }
  return err?.message || 'Authentication failed. Please try again.';
}

function isFreshFirebaseAccount(fbUser: FirebaseUser | null | undefined): boolean {
  const createdMs = fbUser?.metadata?.creationTime ? new Date(fbUser.metadata.creationTime).getTime() : NaN;
  const lastSignInMs = fbUser?.metadata?.lastSignInTime ? new Date(fbUser.metadata.lastSignInTime).getTime() : NaN;
  if (!Number.isFinite(createdMs)) return false;
  const recentlyCreated = Date.now() - createdMs <= 5 * 60 * 1000;
  const firstSession = !Number.isFinite(lastSignInMs) || Math.abs(lastSignInMs - createdMs) <= 60 * 1000;
  return recentlyCreated && firstSession;
}

function queueNewUserTourIfEligible(uid?: string): void {
  if (!uid || typeof window === 'undefined') return;
  try {
    if (localStorage.getItem(`sanctuary_tour_completed_${uid}`) === 'true') return;
    localStorage.setItem(`sanctuary_is_new_user_${uid}`, 'true');
    localStorage.setItem(`sanctuary_tour_pending_${uid}`, 'true');
    window.dispatchEvent(new CustomEvent('sanctuary_tour_ready', { detail: { uid } }));
  } catch {}
}

export function getAuthProviderKind(user: FirebaseUser | null | undefined): 'google' | 'phone' | 'password' {
  const providers = user?.providerData || [];
  if (providers.some((p) => p?.providerId === 'phone')) {
    return 'phone';
  }
  if (providers.some((p) => p?.providerId === 'google.com')) {
    return 'google';
  }
  return 'password';
}

export function onAuthStateChanged(
  authObj: typeof firebaseAuth,
  callback: (user: SanctuaryUser | null) => void
): () => void {
  return firebaseOnAuthStateChanged(authObj, (fbUser) => {
    if (!fbUser) {
      // Remember-me guarantee: never log out a remembered user automatically when offline
      // or when WebView IndexedDB fails to hydrate transiently. Only explicit signOut()/deleteUser() clears it.
      const remembered = getRememberedUser();
      if (remembered && !wasExplicitlySignedOut()) {
        if (getActiveStorageUid() !== remembered.uid) {
          setActiveStorageUid(remembered.uid);
        }
        callback(remembered);
        return;
      }
      const prevUid = getActiveStorageUid();
      if (prevUid) {
        setActiveStorageUid('');
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('sanctuary_account_switched', { detail: { prevUid, nextUid: '' } }));
        }
      }
      callback(null);
      return;
    }

    const prevUid = getActiveStorageUid();
    const nextUid = fbUser.uid;
    if (prevUid !== nextUid) {
      if (prevUid && nextUid) {
        clearCrossAccountSessionKeys();
      }
      setActiveStorageUid(nextUid);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sanctuary_account_switched', { detail: { prevUid, nextUid } }));
      }
    }
    const emailLower = (fbUser.email || '').trim().toLowerCase();
    const enriched = fbUser as SanctuaryUser;
    if (fbUser.emailVerified && emailLower && BOOTSTRAP_ADMIN_EMAILS.has(emailLower)) {
      enriched.role = 'superadmin';
    }
    saveRememberedUser(enriched);
    callback(enriched);
  });
}

export async function provisionUserInFirestore(fbUser: FirebaseUser): Promise<{ isNewUser: boolean }> {
  const uid = fbUser.uid;
  const userRef = doc(firebaseDb, 'users', uid);
  const privateRef = doc(firebaseDb, 'users', uid, 'private', 'info');

  const existingSnap = await getDoc(userRef);
  const displayName =
    fbUser.displayName?.trim() ||
    (fbUser.email ? fbUser.email.split('@')[0] : '') ||
    fbUser.phoneNumber ||
    'Sanctuary Pilgrim';
  const photoURL =
    fbUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${uid}`;

  let isNewUser = false;
  if (!existingSnap.exists()) {
    isNewUser = true;
    queueNewUserTourIfEligible(uid);
    await setDoc(userRef, {
      uid,
      displayName,
      photoURL,
      bio: '',
      status: 'active',
      hasanat: 0,
      streak: 1,
      versesRead: 0,
      duaCount: 0,
      isPremium: false,
      subscriptionTier: 'free',
      onboardingCompleted: false,
      tourCompleted: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastSeen: serverTimestamp(),
    });
  } else {
    await updateDoc(userRef, {
      lastSeen: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  // Strictly isolate PII (email) in /users/{uid}/private/info
  await setDoc(
    privateRef,
    {
      uid,
      email: fbUser.email || '',
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return { isNewUser };
}

async function provisionUserInFirestoreSafe(fbUser: FirebaseUser): Promise<{ isNewUser: boolean }> {
  const timeoutError = new Error('Firestore user provisioning timed out');
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      provisionUserInFirestore(fbUser),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => reject(timeoutError), 4500);
      }),
    ]);
  } catch (err: any) {
    const code = String(err?.code || '').toLowerCase();
    const message = String(err?.message || '').toLowerCase();
    const isTransient =
      err === timeoutError ||
      code === 'unavailable' ||
      code === 'deadline-exceeded' ||
      code === 'aborted' ||
      message.includes('offline') ||
      message.includes('network') ||
      message.includes('timed out');

    if (!isTransient) {
      throw err;
    }

    // Never block an already-authenticated APK/AAB user on spotty mobile data; retry quietly once connected.
    const retryProvision = () => {
      provisionUserInFirestore(fbUser).catch(() => {});
    };
    if (typeof window !== 'undefined') {
      if (navigator.onLine) {
        setTimeout(retryProvision, 5000);
      } else {
        window.addEventListener('online', retryProvision, { once: true });
      }
    }
    const fresh = isFreshFirebaseAccount(fbUser);
    if (fresh) queueNewUserTourIfEligible(fbUser.uid);
    return { isNewUser: fresh };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<{ user: SanctuaryUser; isNewUser: boolean }> {
  const cleanEmail = email.trim();
  const cleanName = (displayName || '').trim() || cleanEmail.split('@')[0] || 'Sanctuary Pilgrim';
  await ensurePersistentAuthSession();
  const userCred = await createUserWithEmailAndPassword(firebaseAuth, cleanEmail, password);
  queueNewUserTourIfEligible(userCred.user.uid);

  try {
    await firebaseUpdateProfile(userCred.user, {
      displayName: cleanName.slice(0, 120),
      photoURL: userCred.user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userCred.user.uid}`,
    });
  } catch (e) {
    console.warn('Initial profile name update notice:', e);
  }

  try {
    await sendEmailVerification(userCred.user);
  } catch (e) {
    console.warn('Verification email notice:', e);
  }

  saveRememberedUser(userCred.user as SanctuaryUser, { displayName: cleanName.slice(0, 120) });
  await provisionUserInFirestoreSafe(userCred.user);
  return { user: userCred.user as SanctuaryUser, isNewUser: true };
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ user: SanctuaryUser; isNewUser: boolean }> {
  const cleanEmail = email.trim();
  await ensurePersistentAuthSession();
  const userCred = await signInWithEmailAndPassword(firebaseAuth, cleanEmail, password);
  saveRememberedUser(userCred.user as SanctuaryUser);
  const { isNewUser } = await provisionUserInFirestoreSafe(userCred.user);
  return { user: userCred.user as SanctuaryUser, isNewUser };
}

export async function resetPasswordWithEmail(email: string): Promise<void> {
  const cleanEmail = normalizeEmailInput(email);
  if (!cleanEmail) {
    const missingErr: any = new Error('Please enter your email address.');
    missingErr.code = 'auth/missing-email';
    throw missingErr;
  }
  if (!isValidEmailAddress(cleanEmail)) {
    const invalidErr: any = new Error('Please enter a valid email address.');
    invalidErr.code = 'auth/invalid-email';
    throw invalidErr;
  }

  try {
    firebaseAuth.useDeviceLanguage?.();
  } catch {}

  let continueUrl: string | null = null;
  if (typeof window !== 'undefined') {
    const origin = window.location.origin || '';
    const hostname = (window.location.hostname || '').toLowerCase();
    const isLocalOrNative =
      !origin ||
      origin.startsWith('capacitor://') ||
      origin.startsWith('file://') ||
      hostname === 'localhost' ||
      hostname === '127.0.0.1';
    if (!isLocalOrNative && (origin.startsWith('https://') || origin.startsWith('http://'))) {
      continueUrl = `${origin}/`;
    }
  }

  if (continueUrl) {
    try {
      await sendPasswordResetEmail(firebaseAuth, cleanEmail, {
        url: continueUrl,
        handleCodeInApp: false,
      });
      return;
    } catch (err: any) {
      const code = String(err?.code || '').toLowerCase();
      const nonFallbackErrors = new Set([
        'auth/missing-email',
        'auth/invalid-email',
        'auth/invalid-recipient-email',
        'auth/user-not-found',
        'auth/user-disabled',
        'auth/too-many-requests',
        'auth/network-request-failed',
        'auth/quota-exceeded',
      ]);
      if (!nonFallbackErrors.has(code)) {
        // Fallback immediately to default Firebase hosted action handler (works on any domain/device)
        await sendPasswordResetEmail(firebaseAuth, cleanEmail);
        return;
      }
      throw err;
    }
  }

  await sendPasswordResetEmail(firebaseAuth, cleanEmail);
}

export async function resendVerificationEmail(user?: FirebaseUser | null): Promise<void> {
  const activeUser = user || firebaseAuth.currentUser;
  if (!activeUser) return;
  await sendEmailVerification(activeUser);
}

export async function signInWithGoogle(): Promise<{ user: SanctuaryUser; isNewUser: boolean }> {
  // 1. Inside Android APK/AAB (Capacitor WebView): exclusively use native Google Sign-In
  // (no Chrome browser redirect, zero origin_mismatch errors)
  if (NativeAudioBridge.hasGoogleSignIn()) {
    await ensurePersistentAuthSession();
    const res = await NativeAudioBridge.signInWithGoogleNative(FIREBASE_CONFIG.oAuthClientId);
    if (res.cancelled) {
      const err: any = new Error('Google Sign-In was cancelled.');
      err.cancelled = true;
      throw err;
    }
    if (!res.success || !res.idToken) {
      const err: any = new Error(
        res.errorCode === 10
          ? 'This Android build signing certificate needs to be added in Firebase Console for Google Sign-In.'
          : (res.message || 'Android Google Sign-In failed.')
      );
      err.errorCode = res.errorCode;
      err.sha1 = res.sha1 || NativeAudioBridge.getAppSigningSha1();
      err.sha256 = res.sha256 || NativeAudioBridge.getAppSigningSha256();
      err.packageName = res.packageName || 'com.habibisanctuary.app';
      throw err;
    }

    const credential = GoogleAuthProvider.credential(res.idToken);
    const userCred = await signInWithCredential(firebaseAuth, credential);
    saveRememberedUser(userCred.user as SanctuaryUser);
    const freshAccount = isFreshFirebaseAccount(userCred.user);
    if (freshAccount) queueNewUserTourIfEligible(userCred.user.uid);
    const { isNewUser } = await provisionUserInFirestoreSafe(userCred.user);
    const resolvedNew = isNewUser || freshAccount;
    if (resolvedNew) queueNewUserTourIfEligible(userCred.user.uid);
    return { user: userCred.user as SanctuaryUser, isNewUser: resolvedNew };
  }

  // 2. Desktop / Web Preview fallback: Firebase signInWithPopup (never signInWithRedirect)
  await ensurePersistentAuthSession();
  const userCred = await signInWithPopup(firebaseAuth, googleAuthProvider);
  saveRememberedUser(userCred.user as SanctuaryUser);
  const freshAccount = isFreshFirebaseAccount(userCred.user);
  if (freshAccount) queueNewUserTourIfEligible(userCred.user.uid);
  const { isNewUser } = await provisionUserInFirestoreSafe(userCred.user);
  const resolvedNew = isNewUser || freshAccount;
  if (resolvedNew) queueNewUserTourIfEligible(userCred.user.uid);
  return { user: userCred.user as SanctuaryUser, isNewUser: resolvedNew };
}

export type PhoneConfirmationResult = ConfirmationResult;

const phoneRecaptchaVerifiers = new Map<string, RecaptchaVerifier>();

export function normalizePhoneInput(rawPhone: string): string {
  const trimmed = String(rawPhone || '').trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  return hasPlus ? `+${digits}` : `+${digits}`;
}

export function isValidPhoneNumber(rawPhone: string): boolean {
  const clean = normalizePhoneInput(rawPhone);
  return /^\+[1-9]\d{6,14}$/.test(clean);
}

export function clearPhoneRecaptcha(containerId?: string): void {
  if (containerId) {
    const existing = phoneRecaptchaVerifiers.get(containerId);
    if (existing) {
      try {
        existing.clear();
      } catch {}
      phoneRecaptchaVerifiers.delete(containerId);
    }
    return;
  }
  phoneRecaptchaVerifiers.forEach((verifier) => {
    try {
      verifier.clear();
    } catch {}
  });
  phoneRecaptchaVerifiers.clear();
}

export async function sendPhoneVerificationCode(
  phoneNumber: string,
  recaptchaContainerId: string
): Promise<ConfirmationResult> {
  const cleanPhone = normalizePhoneInput(phoneNumber);
  if (!cleanPhone) {
    const missingErr: any = new Error('Please enter your phone number.');
    missingErr.code = 'auth/missing-phone-number';
    throw missingErr;
  }
  if (!isValidPhoneNumber(cleanPhone)) {
    const invalidErr: any = new Error('Please enter a valid phone number with country code.');
    invalidErr.code = 'auth/invalid-phone-number';
    throw invalidErr;
  }

  await ensurePersistentAuthSession();
  clearPhoneRecaptcha(recaptchaContainerId);

  const verifier = new RecaptchaVerifier(firebaseAuth, recaptchaContainerId, {
    size: 'invisible',
    callback: () => {},
  });
  phoneRecaptchaVerifiers.set(recaptchaContainerId, verifier);

  try {
    return await signInWithPhoneNumber(firebaseAuth, cleanPhone, verifier);
  } catch (err) {
    clearPhoneRecaptcha(recaptchaContainerId);
    throw err;
  }
}

export async function confirmPhoneVerificationCode(
  confirmation: ConfirmationResult,
  code: string
): Promise<{ user: SanctuaryUser; isNewUser: boolean }> {
  const cleanCode = String(code || '').replace(/\D/g, '').trim();
  if (cleanCode.length < 6) {
    const err: any = new Error('Please enter the 6-digit SMS verification code.');
    err.code = 'auth/invalid-verification-code';
    throw err;
  }
  await ensurePersistentAuthSession();
  const userCred = await confirmation.confirm(cleanCode);
  saveRememberedUser(userCred.user as SanctuaryUser, {
    displayName: userCred.user.displayName || userCred.user.phoneNumber || 'Sanctuary Pilgrim',
  });
  const freshAccount = isFreshFirebaseAccount(userCred.user);
  if (freshAccount) queueNewUserTourIfEligible(userCred.user.uid);
  const { isNewUser } = await provisionUserInFirestoreSafe(userCred.user);
  const resolvedNew = isNewUser || freshAccount;
  if (resolvedNew) queueNewUserTourIfEligible(userCred.user.uid);
  return { user: userCred.user as SanctuaryUser, isNewUser: resolvedNew };
}

export async function signOut(_authObj?: typeof firebaseAuth): Promise<void> {
  const activeUser = firebaseAuth.currentUser;
  const prevUid = activeUser?.uid || '';

  // Fire-and-forget remote push cleanup so sign-out never hangs on slow networks
  if (NativeAudioBridge.isAndroidNative()) {
    NativeAudioBridge.clearBackgroundPushSync();
    const deviceId = localStorage.getItem('sanctuary_android_device_id') || '';
    if (activeUser && deviceId) {
      void activeUser.getIdToken().then((idToken) => {
        if (!idToken) return;
        return apiFetch('/api/push/unregister-android-device', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ deviceId }),
        });
      }).catch(() => {});
    }
  }
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    void navigator.serviceWorker.getRegistration().then(async (reg) => {
      const sub = reg?.pushManager ? await reg.pushManager.getSubscription().catch(() => null) : null;
      if (sub?.endpoint || prevUid) {
        await apiFetch('/api/push/unsubscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: sub?.endpoint, userId: prevUid }),
        }).catch(() => {});
      }
    }).catch(() => {});
  }

  clearRememberedUser();
  if (NativeAudioBridge.hasGoogleSignIn()) {
    NativeAudioBridge.signOutGoogleNative(FIREBASE_CONFIG.oAuthClientId);
  }
  setActiveStorageUid('');
  clearCrossAccountSessionKeys();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sanctuary_account_switched', { detail: { prevUid, nextUid: '' } }));
  }
  await firebaseSignOut(firebaseAuth).catch(() => {});
}

export async function updateProfile(
  user: FirebaseUser,
  patch: { displayName?: string | null; photoURL?: string | null; bio?: string | null }
): Promise<void> {
  const activeUser = firebaseAuth.currentUser || user;
  const authPatch: { displayName?: string; photoURL?: string } = {};
  if (typeof patch.displayName === 'string' && patch.displayName.trim()) {
    authPatch.displayName = patch.displayName.trim().slice(0, 120);
  }
  if (
    typeof patch.photoURL === 'string' &&
    patch.photoURL.startsWith('http') &&
    patch.photoURL.length <= 2000
  ) {
    authPatch.photoURL = patch.photoURL;
  }

  if (activeUser && (authPatch.displayName || authPatch.photoURL)) {
    try {
      await firebaseUpdateProfile(activeUser, authPatch);
    } catch (e) {
      console.warn('Firebase Auth updateProfile notice:', e);
    }
  }

  if (activeUser?.uid) {
    const docPatch: Record<string, any> = {
      updatedAt: serverTimestamp(),
      lastSeen: serverTimestamp(),
    };
    if (typeof patch.displayName === 'string' && patch.displayName.trim()) {
      docPatch.displayName = patch.displayName.trim().slice(0, 120);
    }
    if (typeof patch.photoURL === 'string') {
      docPatch.photoURL = patch.photoURL.slice(0, 290000);
    }
    if (typeof patch.bio === 'string') {
      docPatch.bio = patch.bio.slice(0, 600);
    }
    await updateDoc(doc(firebaseDb, 'users', activeUser.uid), docPatch);
  }
}

export async function deleteUser(user: FirebaseUser): Promise<void> {
  const activeUser = firebaseAuth.currentUser || user;
  if (!activeUser?.uid) return;
  const uid = activeUser.uid;

  // Fire-and-forget push cleanup so account deletion doesn't stall on slow networks
  if (NativeAudioBridge.isAndroidNative()) {
    NativeAudioBridge.clearBackgroundPushSync();
    const deviceId = localStorage.getItem('sanctuary_android_device_id') || '';
    if (deviceId) {
      void activeUser.getIdToken().then((idToken) => {
        if (!idToken) return;
        return apiFetch('/api/push/unregister-android-device', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({ deviceId }),
        });
      }).catch(() => {});
    }
  }
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    void navigator.serviceWorker.getRegistration().then(async (reg) => {
      const sub = reg?.pushManager ? await reg.pushManager.getSubscription().catch(() => null) : null;
      await apiFetch('/api/push/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: sub?.endpoint, userId: uid }),
      }).catch(() => {});
    }).catch(() => {});
  }

  try {
    await deleteDoc(doc(firebaseDb, 'users', uid, 'private', 'info'));
  } catch {}
  try {
    await deleteDoc(doc(firebaseDb, 'users', uid));
  } catch {}
  await firebaseDeleteUser(activeUser);
  clearRememberedUser();
  if (NativeAudioBridge.hasGoogleSignIn()) {
    NativeAudioBridge.signOutGoogleNative(FIREBASE_CONFIG.oAuthClientId);
  }
  setActiveStorageUid('');
  clearCrossAccountSessionKeys();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('sanctuary_account_switched', { detail: { prevUid: uid, nextUid: '' } }));
  }
}

export async function completeAuthWithSessionToken(_token: string): Promise<SanctuaryUser | null> {
  return (firebaseAuth.currentUser as SanctuaryUser) || null;
}

export async function testConnection(): Promise<boolean> {
  return testFirebaseConnection();
}
