/**
 * Parent Kids Lock Service
 * Lets parents lock the app to Kids AND Learn (/kids) using a 4-digit PIN
 * so children cannot accidentally open chats, marketplace, or other sections.
 */

export interface ParentKidsLockState {
  enabled: boolean;
  pinHash: string;
  lockedAt?: string;
}

const STORAGE_KEY_PREFIX = 'habibi_parent_kids_lock_';
const EVENT_NAME = 'habibi_parent_kids_lock_changed';

function getKey(uid?: string | null): string {
  return `${STORAGE_KEY_PREFIX}${uid || 'device'}`;
}

function hashPin(pin: string): string {
  const salted = `habibi_kids_salt_${pin.trim()}_v1`;
  let h1 = 0xdeadbeef ^ salted.length;
  let h2 = 0x41c6ce57 ^ salted.length;
  for (let i = 0; i < salted.length; i += 1) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(16)}${(h1 >>> 0).toString(16)}`;
}

export const parentKidsLockService = {
  getState(uid?: string | null): ParentKidsLockState {
    try {
      // Check user-specific key first, then device-wide fallback
      const raw =
        localStorage.getItem(getKey(uid)) ||
        localStorage.getItem(getKey('device'));
      if (!raw) return { enabled: false, pinHash: '' };
      const parsed = JSON.parse(raw);
      return {
        enabled: Boolean(parsed.enabled && parsed.pinHash),
        pinHash: typeof parsed.pinHash === 'string' ? parsed.pinHash : '',
        lockedAt: typeof parsed.lockedAt === 'string' ? parsed.lockedAt : undefined,
      };
    } catch {
      return { enabled: false, pinHash: '' };
    }
  },

  isLocked(uid?: string | null): boolean {
    return this.getState(uid).enabled;
  },

  enableLock(pin: string, uid?: string | null): ParentKidsLockState {
    const cleanPin = pin.replace(/\D/g, '').slice(0, 4);
    if (cleanPin.length !== 4) {
      throw new Error('Please enter a 4-digit PIN.');
    }
    const next: ParentKidsLockState = {
      enabled: true,
      pinHash: hashPin(cleanPin),
      lockedAt: new Date().toISOString(),
    };
    try {
      // Save on both uid and device so lock persists safely across refreshes
      localStorage.setItem(getKey('device'), JSON.stringify(next));
      if (uid) localStorage.setItem(getKey(uid), JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    this.notify(next);
    return next;
  },

  verifyPin(pin: string, uid?: string | null): boolean {
    const state = this.getState(uid);
    if (!state.enabled || !state.pinHash) return true;
    return hashPin(pin.replace(/\D/g, '').slice(0, 4)) === state.pinHash;
  },

  unlockWithPin(pin: string, uid?: string | null): boolean {
    if (!this.verifyPin(pin, uid)) return false;
    this.forceUnlock(uid);
    return true;
  },

  forceUnlock(uid?: string | null): void {
    const next: ParentKidsLockState = { enabled: false, pinHash: '' };
    try {
      localStorage.removeItem(getKey('device'));
      if (uid) localStorage.removeItem(getKey(uid));
    } catch {
      // Ignore storage errors
    }
    this.notify(next);
  },

  notify(state: ParentKidsLockState): void {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: state }));
    }
  },

  subscribe(callback: (state: ParentKidsLockState) => void, uid?: string | null): () => void {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<ParentKidsLockState>).detail;
      callback(detail || this.getState(uid));
    };
    const storageHandler = (e: StorageEvent) => {
      if (e.key && e.key.startsWith(STORAGE_KEY_PREFIX)) {
        callback(this.getState(uid));
      }
    };
    window.addEventListener(EVENT_NAME, handler);
    window.addEventListener('storage', storageHandler);
    return () => {
      window.removeEventListener(EVENT_NAME, handler);
      window.removeEventListener('storage', storageHandler);
    };
  },
};
