import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  setPersistence,
  GoogleAuthProvider,
  type Auth,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDocFromServer,
  type Firestore,
} from 'firebase/firestore';
import firebaseConfig from './habibi-firebase-config.json';

export const FIREBASE_CONFIG = firebaseConfig;

export const firebaseApp = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(
      firebaseApp,
      {
        experimentalAutoDetectLongPolling: true,
        ignoreUndefinedProperties: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);
  }
}

export const firebaseDb: Firestore = createFirestoreInstance();

function createPersistentAuth(): Auth {
  if (typeof window === 'undefined') {
    return getAuth(firebaseApp);
  }
  try {
    return initializeAuth(firebaseApp, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    return getAuth(firebaseApp);
  }
}

export const firebaseAuth: Auth = createPersistentAuth();

let persistencePromise: Promise<void> | null = null;

export async function ensurePersistentAuthSession(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (persistencePromise) return persistencePromise;
  persistencePromise = (async () => {
    try {
      await setPersistence(firebaseAuth, indexedDBLocalPersistence);
    } catch {
      try {
        await setPersistence(firebaseAuth, browserLocalPersistence);
      } catch {}
    }
  })();
  return persistencePromise;
}

export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

let connectionChecked = false;
let inFlightConnectionCheck: Promise<boolean> | null = null;

export async function testConnection(): Promise<boolean> {
  if (typeof window !== 'undefined' && !navigator.onLine) {
    return false;
  }
  if (connectionChecked) {
    return true;
  }
  if (inFlightConnectionCheck) {
    return inFlightConnectionCheck;
  }
  inFlightConnectionCheck = (async () => {
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        await getDocFromServer(doc(firebaseDb, 'test', 'connection'));
        connectionChecked = true;
        return true;
      } catch (error) {
        const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
        const isOffline = message.includes('the client is offline') || message.includes('could not reach cloud firestore');
        if (isOffline && attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 2500));
          continue;
        }
        if (isOffline && (typeof window === 'undefined' || navigator.onLine)) {
          console.warn('Firestore backend is temporarily unreachable; continuing with cached/offline mode until connection restores.');
        }
        return connectionChecked;
      }
    }
    return connectionChecked;
  })().finally(() => {
    inFlightConnectionCheck = null;
  });
  return inFlightConnectionCheck;
}
