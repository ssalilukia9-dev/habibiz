import { initializeApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithCredential,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signInAnonymously,
  User
} from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  setLogLevel,
  doc,
  getDocFromServer
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { Capacitor } from '@capacitor/core';
import firebaseConfigRaw from '../../firebase-applet-config.json';

// Use environment variables if present, fallback to json config
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || firebaseConfigRaw.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || firebaseConfigRaw.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || firebaseConfigRaw.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || firebaseConfigRaw.storageBucket,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || firebaseConfigRaw.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || firebaseConfigRaw.appId,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || firebaseConfigRaw.measurementId,
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_DATABASE_ID || (firebaseConfigRaw as any).firestoreDatabaseId
};

if (!firebaseConfig.apiKey) {
  console.warn("Firebase API Key is missing. This will cause a crash unless provided via environment variables.");
  if (import.meta.env.PROD) {
    throw new Error("Critical Configuration Leak: Firebase Sacred Key missing. Please ensure VITE_FIREBASE_API_KEY is set in your deployment environment.");
  }
}

const app = initializeApp(firebaseConfig);

// Synchronously configure multi-layer persistence (IndexedDB + LocalStorage fallback) so sessions survive WebView / APK / AAB restarts
export const auth = (() => {
  try {
    return initializeAuth(app, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence],
      popupRedirectResolver: browserPopupRedirectResolver
    });
  } catch {
    return getAuth(app);
  }
})();

export const storage = getStorage(app);

// Silence internal transport / offline fallback warnings from polluting console
setLogLevel('silent');

// Initialize Firestore with forced long polling and persistent local cache for immediate, zero-delay sync
export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  })
}, firebaseConfig.firestoreDatabaseId || '(default)');

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

const isMobileBrowser = () => {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
};

const createAuthError = (message: string, code?: string) => {
  const err: any = new Error(message);
  if (code) err.code = code;
  return err;
};

export const testConnection = async () => {
  try {
    if (typeof window !== 'undefined' && !navigator.onLine) {
      return;
    }
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && (error.message.includes('the client is offline') || error.message.includes('Could not reach Cloud Firestore') || error.message.includes('timeout'))) {
      console.info("Firestore: Operating with local persistent offline cache.");
    }
  }
};

export const signInWithGoogle = async (): Promise<User | null> => {
  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
  const isNative = Capacitor.isNativePlatform();
  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  // Inside Capacitor Android APK/AAB: embedded WebViews are blocked by Google OAuth (403 disallowed_useragent).
  if (isNative) {
    try {
      const nativeAuthPlugin = (window as any)?.Capacitor?.Plugins?.FirebaseAuthentication;
      if (nativeAuthPlugin?.signInWithGoogle) {
        const res = await nativeAuthPlugin.signInWithGoogle();
        const idToken = res?.credential?.idToken;
        if (idToken) {
          const cred = GoogleAuthProvider.credential(idToken);
          const userCred = await signInWithCredential(auth, cred);
          return userCred.user;
        }
      }
    } catch (nativeErr: any) {
      console.warn("Native Google Sign-In unavailable:", nativeErr);
    }
    throw createAuthError(
      "Google popup sign-in is blocked inside Android WebViews by Google security policy (403 disallowed_useragent) unless your APK/AAB keystore SHA-1 is linked in Firebase Console. Please sign in or register with Email & Password below — it connects to the exact same Firebase cloud account.",
      "auth/native-webview-google-blocked"
    );
  }

  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error: any) {
    if (
      error?.code === 'auth/popup-closed-by-user' ||
      error?.code === 'auth/cancelled-popup-request' ||
      error?.message?.includes('popup-closed-by-user') ||
      error?.message?.includes('closed-by-user')
    ) {
      throw createAuthError("Sign-in was cancelled.", "auth/popup-closed-by-user");
    }

    if (error?.code === 'auth/unauthorized-domain') {
      throw createAuthError(
        `This domain (${currentHost || 'current host'}) is not yet added to Firebase Console > Authentication > Settings > Authorized domains. Add "${currentHost || 'dulcet-taffy-dd152b.netlify.app'}" in Firebase Console for Google Sign-In, or use Email & Password below.`,
        'auth/unauthorized-domain'
      );
    }

    if (
      !isInIframe &&
      (error?.code === 'auth/popup-blocked' ||
        error?.code === 'auth/operation-not-supported-in-this-environment' ||
        isMobileBrowser())
    ) {
      try {
        await signInWithRedirect(auth, googleProvider);
        return null;
      } catch (redirectErr: any) {
        if (redirectErr?.code === 'auth/unauthorized-domain') {
          throw createAuthError(
            `This domain (${currentHost}) must be added under Firebase Console > Authentication > Settings > Authorized domains.`,
            'auth/unauthorized-domain'
          );
        }
        throw redirectErr;
      }
    }

    if (error?.code === 'auth/popup-blocked' && isInIframe) {
      throw createAuthError(
        "Google Sign-In popup was blocked inside the embedded preview. Please allow popups or sign in with Email & Password below.",
        'auth/popup-blocked'
      );
    }

    if (error?.code === 'auth/internal-error' || error?.code === 'auth/operation-not-allowed') {
      throw createAuthError(
        "Google Sign-In is not enabled in Firebase Console > Authentication > Sign-in method. Please enable Google or use Email & Password below.",
        error.code
      );
    }

    if (error?.code === 'auth/network-request-failed') {
      throw createAuthError(
        "Network error reaching Firebase Auth. Please check your internet connection and try again.",
        'auth/network-request-failed'
      );
    }

    console.warn("Google signInWithPopup error:", error);
    throw error;
  }
};

export const handleRedirectResult = async (): Promise<User | null> => {
  try {
    const result = await getRedirectResult(auth);
    return result?.user || null;
  } catch (err: any) {
    if (
      err?.code !== 'auth/no-current-user' &&
      err?.code !== 'auth/popup-closed-by-user'
    ) {
      console.warn("Firebase redirect result notice:", err?.code || err?.message);
    }
    return null;
  }
};

export const signInWithEmail = async (email: string, pass: string) => {
  try {
    const result = await signInWithEmailAndPassword(auth, email, pass);
    return result.user;
  } catch (err: any) {
    if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
      throw createAuthError("Invalid email or password. Double-check your password, switch to 'Create Account' if you are new, or tap 'Forgot Password?'.", err.code);
    } else if (err.code === 'auth/invalid-email') {
      throw createAuthError("Please enter a valid email address.", err.code);
    } else if (err.code === 'auth/user-disabled') {
      throw createAuthError("This user account has been disabled. Please contact support.", err.code);
    } else if (err.code === 'auth/too-many-requests') {
      throw createAuthError("Too many failed attempts. Please reset your password or try again in a few minutes.", err.code);
    } else if (err.code === 'auth/network-request-failed') {
      throw createAuthError("Unable to reach Firebase Auth servers. Please check your connection or use Instant Offline Mode.", err.code);
    } else if (err.code === 'auth/internal-error' || err.code === 'auth/operation-not-allowed') {
      throw createAuthError("Email/Password provider is not enabled in Firebase Console > Authentication > Sign-in method.", err.code);
    }
    throw err;
  }
};

export const signUpWithEmail = async (email: string, pass: string, displayName?: string) => {
  try {
    const result = await createUserWithEmailAndPassword(auth, email, pass);
    if (displayName && result.user) {
      await updateProfile(result.user, { displayName });
    }
    return result.user;
  } catch (err: any) {
    if (err.code === 'auth/email-already-in-use') {
      throw createAuthError("An account already exists with this email address. Please switch to Sign In instead.", err.code);
    } else if (err.code === 'auth/weak-password') {
      throw createAuthError("Password should be at least 6 characters long.", err.code);
    } else if (err.code === 'auth/invalid-email') {
      throw createAuthError("Please enter a valid email address.", err.code);
    } else if (err.code === 'auth/network-request-failed') {
      throw createAuthError("Unable to reach Firebase Auth servers. Please check your connection.", err.code);
    } else if (err.code === 'auth/internal-error' || err.code === 'auth/operation-not-allowed') {
      throw createAuthError("Account creation requires Email/Password provider enabled in Firebase Console > Authentication > Sign-in method.", err.code);
    }
    throw err;
  }
};

export const sendPasswordReset = async (email: string) => {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (err: any) {
    if (err.code === 'auth/user-not-found') {
      throw createAuthError("No account was found with this email address.", err.code);
    } else if (err.code === 'auth/invalid-email') {
      throw createAuthError("Please enter a valid email address.", err.code);
    } else if (err.code === 'auth/internal-error' || err.code === 'auth/operation-not-allowed') {
      throw createAuthError("Password reset requires Email/Password provider enabled in Firebase Console > Authentication > Sign-in method.", err.code);
    }
    throw err;
  }
};

export const signInAnon = async () => {
  try {
    const result = await signInAnonymously(auth);
    return result.user;
  } catch (err: any) {
    console.warn("Anonymous sign-in not available in Firebase, falling back to instant local guest session.", err);
    return null;
  }
};
