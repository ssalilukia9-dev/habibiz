import { db, doc, getDoc, setDoc, deleteDoc, serverTimestamp } from '../lib/sanctuaryStore.ts';
import { auth as firebaseAuth, onAuthStateChanged } from '../lib/sanctuaryAuth.ts';
import { PILLAR_MEDIA_GUIDES, PillarMediaGuide, VideoItem } from '../data/fivePillarsMediaData.ts';

const DOC_COLLECTION = 'admin_config';
const DOC_ID = 'five_pillars_media';
const CACHE_KEY = 'sanctuary_five_pillars_media_cache_v1';

export type FivePillarsVideosOverride = Record<string, VideoItem[]>;

export function extractYouTubeId(input: string): string {
  const trimmed = (input || '').trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube-nocookie\.com\/embed\/)([a-zA-Z0-9_-]{11})/i,
    /[?&]v=([a-zA-Z0-9_-]{11})/i,
  ];
  for (const re of patterns) {
    const match = trimmed.match(re);
    if (match?.[1]) return match[1];
  }
  return '';
}

export function normalizeYouTubeUrl(input: string, embedId: string): string {
  const trimmed = (input || '').trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  if (embedId) return `https://www.youtube.com/watch?v=${embedId}`;
  return trimmed;
}

export function parseTimeToSeconds(timeStr: string): number {
  const parts = (timeStr || '').trim().split(':').map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 1) return parts[0];
  return 0;
}

export function buildMergedGuides(overrides: FivePillarsVideosOverride | null): Record<string, PillarMediaGuide> {
  const merged: Record<string, PillarMediaGuide> = {};
  Object.entries(PILLAR_MEDIA_GUIDES).forEach(([key, baseGuide]) => {
    const customVideos = overrides?.[key];
    merged[key] = {
      ...baseGuide,
      videos: Array.isArray(customVideos) && customVideos.length > 0 ? customVideos : baseGuide.videos,
    };
  });
  return merged;
}

class FivePillarsMediaServiceClass {
  private overrides: FivePillarsVideosOverride = {};
  private listeners = new Set<(guides: Record<string, PillarMediaGuide>) => void>();
  private initialized = false;
  private unsubSnapshot: (() => void) | null = null;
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
          this.overrides = parsed.guides && typeof parsed.guides === 'object' ? parsed.guides : {};
          this.lastUpdatedAt = parsed.updatedAt || null;
          this.lastUpdatedBy = parsed.updatedBy || null;
        }
      }
    } catch {
      // Ignore corrupt cache
    }

    onAuthStateChanged(firebaseAuth, async (user) => {
      if (!user) return;
      const tsKey = 'sanctuary_five_pillars_ts_v1';
      try {
        const ts = Number(localStorage.getItem(tsKey) || 0);
        if (ts > 0 && Date.now() - ts < 5 * 60 * 1000) return;
      } catch {}

      try {
        const ref = doc(db, DOC_COLLECTION, DOC_ID);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data = snap.data() as any;
          this.overrides = data?.guides && typeof data.guides === 'object' ? data.guides : {};
          this.lastUpdatedAt =
            data?.updatedAt?.toDate?.()?.toISOString?.() ||
            (typeof data?.updatedAt === 'string' ? data.updatedAt : null);
          this.lastUpdatedBy = data?.updatedBy || null;
        } else {
          this.overrides = {};
          this.lastUpdatedAt = null;
          this.lastUpdatedBy = null;
        }
        this.persistCache();
        try {
          localStorage.setItem(tsKey, String(Date.now()));
        } catch {}
        this.emit();
      } catch (err: any) {
        console.warn('[FivePillarsMediaService] Cache fetch warning:', err?.code || err?.message);
      }
    });
  }

  private persistCache() {
    try {
      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({
          guides: this.overrides,
          updatedAt: this.lastUpdatedAt,
          updatedBy: this.lastUpdatedBy,
        })
      );
    } catch {
      // Storage quota or unavailable
    }
  }

  private emit() {
    const merged = this.getGuides();
    this.listeners.forEach((fn) => fn(merged));
  }

  getOverrides(): FivePillarsVideosOverride {
    return { ...this.overrides };
  }

  getGuides(): Record<string, PillarMediaGuide> {
    return buildMergedGuides(this.overrides);
  }

  subscribe(listener: (guides: Record<string, PillarMediaGuide>) => void): () => void {
    this.listeners.add(listener);
    listener(this.getGuides());
    return () => {
      this.listeners.delete(listener);
    };
  }

  async savePillarVideos(
    pillarId: string,
    videos: VideoItem[],
    adminEmail?: string
  ): Promise<{ ok: boolean; error?: string }> {
    if (!firebaseAuth.currentUser) {
      return { ok: false, error: 'Please sign in as an admin to save video updates.' };
    }
    try {
      const cleaned: VideoItem[] = videos.map((v, idx) => {
        const embedId = extractYouTubeId(v.embedId || v.videoUrl) || v.embedId.trim();
        const videoUrl = normalizeYouTubeUrl(v.videoUrl, embedId);
        const thumbnailUrl =
          v.thumbnailUrl?.trim() ||
          (embedId ? `https://i.ytimg.com/vi/${embedId}/hqdefault.jpg` : '');
        return {
          ...v,
          id: v.id?.trim() || `${pillarId}_vid_${Date.now()}_${idx}`,
          title: v.title.trim() || `${PILLAR_MEDIA_GUIDES[pillarId]?.pillarName || pillarId} Video ${idx + 1}`,
          subtitle: v.subtitle.trim(),
          speaker: v.speaker.trim() || 'Sanctuary Guide',
          duration: v.duration.trim() || '10:00',
          videoUrl,
          embedId,
          thumbnailUrl,
          description: v.description.trim(),
          keyTimestamps: (v.keyTimestamps || [])
            .filter((ts) => ts.title.trim().length > 0 || ts.time.trim().length > 0)
            .map((ts) => ({
              time: ts.time.trim() || '00:00',
              seconds: typeof ts.seconds === 'number' && ts.seconds >= 0 ? ts.seconds : parseTimeToSeconds(ts.time),
              title: ts.title.trim() || 'Chapter',
              note: ts.note.trim(),
            })),
        };
      });

      const nextOverrides: FivePillarsVideosOverride = {
        ...this.overrides,
        [pillarId]: cleaned,
      };

      const ref = doc(db, DOC_COLLECTION, DOC_ID);
      await setDoc(
        ref,
        {
          guides: nextOverrides,
          updatedAt: serverTimestamp(),
          updatedBy: adminEmail || firebaseAuth.currentUser.email || 'admin',
        },
        { merge: true }
      );

      this.overrides = nextOverrides;
      this.lastUpdatedAt = new Date().toISOString();
      this.lastUpdatedBy = adminEmail || firebaseAuth.currentUser.email || 'admin';
      this.persistCache();
      this.emit();
      return { ok: true };
    } catch (err: any) {
      console.error('[FivePillarsMediaService] savePillarVideos error:', err);
      return {
        ok: false,
        error: err?.message || 'Permission denied or network issue while saving to Firestore.',
      };
    }
  }

  async resetPillarToDefault(pillarId: string, adminEmail?: string): Promise<{ ok: boolean; error?: string }> {
    const base = PILLAR_MEDIA_GUIDES[pillarId];
    if (!base) return { ok: false, error: 'Unknown pillar.' };
    return this.savePillarVideos(pillarId, base.videos, adminEmail);
  }

  async resetAllToDefaults(): Promise<{ ok: boolean; error?: string }> {
    if (!firebaseAuth.currentUser) {
      return { ok: false, error: 'Please sign in as an admin first.' };
    }
    try {
      await deleteDoc(doc(db, DOC_COLLECTION, DOC_ID));
      this.overrides = {};
      this.lastUpdatedAt = null;
      this.lastUpdatedBy = null;
      this.persistCache();
      this.emit();
      return { ok: true };
    } catch (err: any) {
      console.error('[FivePillarsMediaService] resetAllToDefaults error:', err);
      return { ok: false, error: err?.message || 'Could not reset Five Pillars videos.' };
    }
  }
}

export const FivePillarsMediaService = new FivePillarsMediaServiceClass();
