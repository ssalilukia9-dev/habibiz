import { db, doc, getDoc, setDoc, deleteDoc, serverTimestamp } from '../lib/sanctuaryStore.ts';
import { auth as firebaseAuth, onAuthStateChanged } from '../lib/sanctuaryAuth.ts';

const DOC_COLLECTION = 'admin_config';
const DOC_ID = 'splash_settings';
const CACHE_KEY = 'sanctuary_splash_config_cache_v1';

export type SponsorLogoStyle = 'image' | 'firdaws_emblem' | 'isis_emblem' | 'monogram';

export interface SplashSponsorConfig {
  id: string;
  name: string;
  subtitle: string;
  logoUrl: string;
  logoStyle: SponsorLogoStyle;
  bgColor: string;
  borderColor: string;
  textColor: string;
  subtitleColor: string;
  imageFit: 'cover' | 'contain';
  hideTextWhenLogo: boolean;
  enabled: boolean;
}

export interface SplashScreenConfig {
  brandLogoUrl: string;
  brandTitle: string;
  brandSubtitle: string;
  bismillahText: string;
  backgroundImageUrl: string;
  sponsorsLabel: string;
  durationMs: number;
  showBismillah: boolean;
  showSubtitle: boolean;
  showSponsorsRow: boolean;
  showSkipButton: boolean;
  showSoundToggle: boolean;
  showProgressBar: boolean;
  showOrbitalRings: boolean;
  sponsors: SplashSponsorConfig[];
}

export const DEFAULT_ALOHA_LOGO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-12-26_at_01.04.24_194993c6.jpeg';

export const DEFAULT_ISIS_WRISTS_LOGO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-12-28_at_13.55.42_1379ecb3.jpeg';

export const DEFAULT_SPLASH_CONFIG: SplashScreenConfig = {
  brandLogoUrl: '/habibi-logo.png',
  brandTitle: 'habibi',
  brandSubtitle: 'Digital Spiritual Haven',
  bismillahText: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
  backgroundImageUrl: '',
  sponsorsLabel: 'Sponsored By',
  durationMs: 1400,
  showBismillah: true,
  showSubtitle: true,
  showSponsorsRow: true,
  showSkipButton: true,
  showSoundToggle: true,
  showProgressBar: true,
  showOrbitalRings: true,
  sponsors: [
    {
      id: 'aloha',
      name: 'ALOHA',
      subtitle: 'Group of Companies',
      logoUrl: DEFAULT_ALOHA_LOGO_URL,
      logoStyle: 'image',
      bgColor: '#F6EBD4',
      borderColor: 'rgba(245, 208, 97, 0.40)',
      textColor: '#0A3656',
      subtitleColor: '#B8824A',
      imageFit: 'cover',
      hideTextWhenLogo: true,
      enabled: true,
    },
    {
      id: 'firdaws',
      name: 'Firdaws',
      subtitle: 'Charity Org',
      logoUrl: '',
      logoStyle: 'firdaws_emblem',
      bgColor: 'rgba(3, 33, 27, 0.90)',
      borderColor: 'rgba(52, 211, 153, 0.30)',
      textColor: '#FFFFFF',
      subtitleColor: '#F5D061',
      imageFit: 'contain',
      hideTextWhenLogo: false,
      enabled: true,
    },
    {
      id: 'isis-wrist',
      name: 'ISIS WRISTS',
      subtitle: 'Horology',
      logoUrl: DEFAULT_ISIS_WRISTS_LOGO_URL,
      logoStyle: 'image',
      bgColor: '#FFFFFF',
      borderColor: 'rgba(245, 208, 97, 0.45)',
      textColor: '#111111',
      subtitleColor: '#B8824A',
      imageFit: 'contain',
      hideTextWhenLogo: true,
      enabled: true,
    },
  ],
};

export function sanitizeImageUrl(url: string | undefined | null): string {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//')) ||
    /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,/i.test(trimmed)
  ) {
    return trimmed;
  }
  return '';
}

function clampDuration(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return DEFAULT_SPLASH_CONFIG.durationMs;
  return Math.max(800, Math.min(6000, Math.round(num)));
}

function sanitizeSponsor(raw: any, idx: number): SplashSponsorConfig {
  const fallback = DEFAULT_SPLASH_CONFIG.sponsors[idx];
  const logoStyle: SponsorLogoStyle =
    raw?.logoStyle === 'image' ||
    raw?.logoStyle === 'firdaws_emblem' ||
    raw?.logoStyle === 'isis_emblem' ||
    raw?.logoStyle === 'monogram'
      ? raw.logoStyle
      : fallback?.logoStyle || 'monogram';

  const id = String(raw?.id || fallback?.id || `sponsor_${Date.now()}_${idx}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || `sponsor_${idx}`;
  const rawLogoUrl = sanitizeImageUrl(raw?.logoUrl ?? '');
  const upgradeLegacyIsis = id === 'isis-wrist' && !rawLogoUrl && raw?.logoStyle === 'isis_emblem';

  return {
    id,
    name: upgradeLegacyIsis ? 'ISIS WRISTS' : String(raw?.name ?? fallback?.name ?? 'Sponsor').slice(0, 48),
    subtitle: String(raw?.subtitle ?? fallback?.subtitle ?? '').slice(0, 48),
    logoUrl: upgradeLegacyIsis ? DEFAULT_ISIS_WRISTS_LOGO_URL : rawLogoUrl,
    logoStyle: upgradeLegacyIsis ? 'image' : logoStyle,
    bgColor: upgradeLegacyIsis ? '#FFFFFF' : String(raw?.bgColor || fallback?.bgColor || 'rgba(6, 28, 34, 0.90)').slice(0, 48),
    borderColor: String(raw?.borderColor || fallback?.borderColor || 'rgba(245, 208, 97, 0.35)').slice(0, 48),
    textColor: upgradeLegacyIsis ? '#111111' : String(raw?.textColor || fallback?.textColor || '#FFFFFF').slice(0, 48),
    subtitleColor: String(raw?.subtitleColor || fallback?.subtitleColor || '#F5D061').slice(0, 48),
    imageFit: upgradeLegacyIsis ? 'contain' : (raw?.imageFit === 'cover' ? 'cover' : 'contain'),
    hideTextWhenLogo: upgradeLegacyIsis ? true : Boolean(raw?.hideTextWhenLogo),
    enabled: raw?.enabled !== false,
  };
}

export function normalizeSplashConfig(raw: any): SplashScreenConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_SPLASH_CONFIG,
      sponsors: DEFAULT_SPLASH_CONFIG.sponsors.map((s) => ({ ...s })),
    };
  }

  const rawSponsors = Array.isArray(raw.sponsors) ? raw.sponsors.slice(0, 6) : DEFAULT_SPLASH_CONFIG.sponsors;

  return {
    brandLogoUrl: sanitizeImageUrl(raw.brandLogoUrl) || DEFAULT_SPLASH_CONFIG.brandLogoUrl,
    brandTitle: String(raw.brandTitle ?? DEFAULT_SPLASH_CONFIG.brandTitle).slice(0, 40),
    brandSubtitle: String(raw.brandSubtitle ?? DEFAULT_SPLASH_CONFIG.brandSubtitle).slice(0, 80),
    bismillahText: String(raw.bismillahText ?? DEFAULT_SPLASH_CONFIG.bismillahText).slice(0, 120),
    backgroundImageUrl: sanitizeImageUrl(raw.backgroundImageUrl),
    sponsorsLabel: String(raw.sponsorsLabel ?? DEFAULT_SPLASH_CONFIG.sponsorsLabel).slice(0, 40),
    durationMs: clampDuration(raw.durationMs),
    showBismillah: raw.showBismillah !== false,
    showSubtitle: raw.showSubtitle !== false,
    showSponsorsRow: raw.showSponsorsRow !== false,
    showSkipButton: raw.showSkipButton !== false,
    showSoundToggle: raw.showSoundToggle !== false,
    showProgressBar: raw.showProgressBar !== false,
    showOrbitalRings: raw.showOrbitalRings !== false,
    sponsors: rawSponsors.map((s: any, idx: number) => sanitizeSponsor(s, idx)),
  };
}

/**
 * Compresses an uploaded logo/image client-side so Firestore admin_config stays small & fast.
 */
export async function compressLogoFile(file: File, maxDim = 420, maxBytes = 140_000): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, WebP, or SVG).');
  }

  if (file.type === 'image/svg+xml') {
    if (file.size > 60_000) {
      throw new Error('SVG logo is too large (max 60 KB).');
    }
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read SVG file.'));
      reader.readAsDataURL(file);
    });
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode image file.'));
    el.src = dataUrl;
  });

  const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
  const targetW = Math.max(1, Math.round((img.width || 1) * scale));
  const targetH = Math.max(1, Math.round((img.height || 1) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable for image compression.');
  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  // Preserve transparency via WebP first, fall back to PNG / JPEG to fit maxBytes
  let out = canvas.toDataURL('image/webp', 0.86);
  if (out.length > maxBytes) {
    out = canvas.toDataURL('image/webp', 0.72);
  }
  if (out.length > maxBytes) {
    out = canvas.toDataURL('image/jpeg', 0.76);
  }
  if (out.length > maxBytes) {
    throw new Error('Image is still too large after compression. Please upload a smaller logo or paste an HTTPS URL.');
  }
  return out;
}

class SplashConfigServiceClass {
  private config: SplashScreenConfig = normalizeSplashConfig(null);
  private listeners = new Set<(cfg: SplashScreenConfig) => void>();
  private initialized = false;
  public lastUpdatedAt: string | null = null;
  public lastUpdatedBy: string | null = null;

  constructor() {
    this.init();
  }

  private init() {
    if (this.initialized) return;
    this.initialized = true;

    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && typeof parsed === 'object') {
          this.config = normalizeSplashConfig(parsed.config || parsed);
          this.lastUpdatedAt = parsed.updatedAt || null;
          this.lastUpdatedBy = parsed.updatedBy || null;
        }
      }
    } catch {
      // Ignore corrupt cache
    }

    // One-time read after sign-in (quota-efficient; no permanent listener on every user session)
    onAuthStateChanged(firebaseAuth, (user) => {
      if (!user) return;
      this.refreshFromServer().catch(() => {});
    });
  }

  private persistCache() {
    try {
      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({
          config: this.config,
          updatedAt: this.lastUpdatedAt,
          updatedBy: this.lastUpdatedBy,
        })
      );
    } catch {
      // Ignore storage quota issues
    }
  }

  private emit() {
    const snapshot = this.getConfig();
    this.listeners.forEach((fn) => {
      try {
        fn(snapshot);
      } catch {}
    });
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('sanctuary_splash_config_updated', { detail: snapshot }));
    }
  }

  getConfig(): SplashScreenConfig {
    return {
      ...this.config,
      sponsors: this.config.sponsors.map((s) => ({ ...s })),
    };
  }

  subscribe(listener: (cfg: SplashScreenConfig) => void): () => void {
    this.listeners.add(listener);
    listener(this.getConfig());
    return () => {
      this.listeners.delete(listener);
    };
  }

  async refreshFromServer(): Promise<SplashScreenConfig> {
    if (!firebaseAuth.currentUser) return this.getConfig();
    try {
      const snap = await getDoc(doc(db, DOC_COLLECTION, DOC_ID));
      if (snap.exists()) {
        const data = snap.data() as any;
        this.config = normalizeSplashConfig(data?.config || data);
        this.lastUpdatedAt =
          data?.updatedAt?.toDate?.()?.toISOString?.() ||
          (typeof data?.updatedAt === 'string' ? data.updatedAt : null);
        this.lastUpdatedBy = data?.updatedBy || null;
        this.persistCache();
        this.emit();
      }
    } catch (err: any) {
      console.warn('[SplashConfigService] Could not load splash_settings:', err?.code || err?.message);
    }
    return this.getConfig();
  }

  async saveConfig(
    nextRaw: SplashScreenConfig,
    adminEmail?: string
  ): Promise<{ ok: boolean; error?: string }> {
    if (!firebaseAuth.currentUser) {
      return { ok: false, error: 'Please sign in with a verified admin account to save splash settings.' };
    }

    const cleaned = normalizeSplashConfig(nextRaw);
    try {
      const serializedSize = JSON.stringify(cleaned).length;
      if (serializedSize > 700_000) {
        return { ok: false, error: 'Splash settings payload is too large. Please use smaller logos or HTTPS image URLs.' };
      }

      const updatedBy = adminEmail || firebaseAuth.currentUser.email || 'admin';
      await setDoc(
        doc(db, DOC_COLLECTION, DOC_ID),
        {
          config: cleaned,
          updatedAt: serverTimestamp(),
          updatedBy,
        },
        { merge: true }
      );

      this.config = cleaned;
      this.lastUpdatedAt = new Date().toISOString();
      this.lastUpdatedBy = updatedBy;
      this.persistCache();
      this.emit();
      return { ok: true };
    } catch (err: any) {
      console.error('[SplashConfigService] saveConfig error:', err);
      return {
        ok: false,
        error: err?.message || 'Permission denied or network issue while saving splash settings.',
      };
    }
  }

  async resetToDefaults(): Promise<{ ok: boolean; error?: string }> {
    if (!firebaseAuth.currentUser) {
      return { ok: false, error: 'Please sign in with a verified admin account first.' };
    }
    try {
      await deleteDoc(doc(db, DOC_COLLECTION, DOC_ID));
      this.config = normalizeSplashConfig(null);
      this.lastUpdatedAt = null;
      this.lastUpdatedBy = null;
      this.persistCache();
      this.emit();
      return { ok: true };
    } catch (err: any) {
      console.error('[SplashConfigService] resetToDefaults error:', err);
      return { ok: false, error: err?.message || 'Could not reset splash screen settings.' };
    }
  }
}

export const SplashConfigService = new SplashConfigServiceClass();
