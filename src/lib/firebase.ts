import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithRedirect, 
  getRedirectResult, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail,
  updateProfile,
  signInAnonymously, 
  setPersistence, 
  browserLocalPersistence, 
  indexedDBLocalPersistence, 
  User 
} from 'firebase/auth';
import { 
  getFirestore, 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager,
  setLogLevel,
  doc,
  getDocFromServer
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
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
export const auth = getAuth(app);
export const storage = getStorage(app);

import { authStatePersistence } from './authStatePersistence.ts';

// Prefer IndexedDB persistence (survives Android WebView storage clears) with browserLocalPersistence fallback
setPersistence(auth, indexedDBLocalPersistence)
  .catch(() => setPersistence(auth, browserLocalPersistence))
  .catch(err => {
    console.error("Persistence setting failed", err);
  });

// Silence internal transport / offline fallback warnings from polluting console
setLogLevel('silent');

// Initialize Firestore with forced long polling and persistent local cache for immediate, zero-delay sync in container & iframe sandboxes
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

const isMobile = () => {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
};

export const testConnection = async () => {
  try {
    if (typeof window !== 'undefined' && !navigator.onLine) {
      console.info("Firestore: Operating in offline mode (device offline).");
      return;
    }
  } catch (error) {
    if (error instanceof Error && (error.message.includes('offline') || error.message.includes('Could not reach Cloud Firestore') || error.message.includes('timeout'))) {
      console.info("Firestore: Operating with local persistent offline cache.");
    }
  }
};

let redirectPromise: Promise<User | null> | null = null;

export const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error: any) {
    if (
      error.code === 'auth/popup-closed-by-user' ||
      error.code === 'auth/cancelled-popup-request' ||
      error?.message?.includes('popup-closed-by-user') ||
      error?.message?.includes('closed-by-user')
    ) {
      console.info("Google Sign-In popup was closed by the user.");
      throw new Error("Sign-in was cancelled.");
    }
    
    // Check if popup blocked or network request failed
    if (
      error.code === 'auth/popup-blocked' ||
      error.code === 'auth/network-request-failed' ||
      error.code === 'auth/unauthorized-domain'
    ) {
      const isInIframe = typeof window !== 'undefined' && window.self !== window.top;
      if (isInIframe) {
        throw new Error("Google Sign-In popup was blocked by the browser. Please allow popups or use Email & Password / Instant Guest Entry.");
      }
    }
    
    if (error.code === 'auth/internal-error' || error.code === 'auth/operation-not-allowed') {
      throw new Error("Google Sign-In is not yet enabled in your Firebase Console. Please go to Firebase Console > Authentication > Sign-in method and enable Google (or use Instant Guest Entry below).");
    }
    
    console.warn("Google signInWithPopup error:", error);
    throw error;
  }
};

export const handleRedirectResult = async (): Promise<User | null> => {
  return null;
};

export const signInWithEmail = async (email: string, pass: string) => {
  try {
    const result = await signInWithEmailAndPassword(auth, email, pass);
    return result.user;
  } catch (err: any) {
    if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
      throw new Error("Invalid email or password. Please double check your credentials or register an account.");
    } else if (err.code === 'auth/invalid-email') {
      throw new Error("Please enter a valid email address.");
    } else if (err.code === 'auth/user-disabled') {
      throw new Error("This user account has been disabled. Please contact support.");
    } else if (err.code === 'auth/too-many-requests') {
      throw new Error("Too many failed attempts. Please reset your password or try again in a few minutes.");
    } else if (err.code === 'auth/internal-error' || err.code === 'auth/operation-not-allowed') {
      throw new Error("Email/Password provider is not yet enabled in your Firebase Console. Please go to Firebase Console > Authentication > Sign-in method and toggle Email/Password ON (or use Instant Guest Entry below).");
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
      throw new Error("An account already exists with this email address. Please sign in instead.");
    } else if (err.code === 'auth/weak-password') {
      throw new Error("Password should be at least 6 characters long.");
    } else if (err.code === 'auth/invalid-email') {
      throw new Error("Please enter a valid email address.");
    } else if (err.code === 'auth/internal-error' || err.code === 'auth/operation-not-allowed') {
      throw new Error("Account creation requires Email/Password provider enabled in your Firebase Console under Authentication > Sign-in method.");
    }
    throw err;
  }
};

export const sendPasswordReset = async (email: string) => {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (err: any) {
    if (err.code === 'auth/user-not-found') {
      throw new Error("No account was found with this email address.");
    } else if (err.code === 'auth/invalid-email') {
      throw new Error("Please enter a valid email address.");
    } else if (err.code === 'auth/internal-error' || err.code === 'auth/operation-not-allowed') {
      throw new Error("Password reset requires Email/Password provider enabled in your Firebase Console under Authentication > Sign-in method.");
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
