export const MARKET_IMAGE_ACCEPT =
  'image/*,.jpg,.jpeg,.png,.webp,.gif,.bmp,.svg,.avif,.heic,.heif,.jfif,.tiff,.tif,.ico';

const IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'jpe',
  'jfif',
  'png',
  'webp',
  'gif',
  'bmp',
  'svg',
  'avif',
  'heic',
  'heif',
  'tiff',
  'tif',
  'ico',
]);

export function isImageFile(file: File): boolean {
  if (!file) return false;
  if (file.type && file.type.startsWith('image/')) return true;
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  return IMAGE_EXTENSIONS.has(ext);
}

export function isValidMarketImageSrc(src: string | undefined | null): boolean {
  const trimmed = String(src || '').trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('blob:') ||
    (trimmed.startsWith('/') && !trimmed.startsWith('//'))
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () =>
      reject(
        new Error(
          'This image format could not be decoded on your device. Try PNG, JPG, or WebP, or paste an image link.'
        )
      );
    img.src = src;
  });
}

function canUseCanvasWebp(canvas: HTMLCanvasElement): boolean {
  try {
    return canvas.toDataURL('image/webp', 0.5).startsWith('data:image/webp');
  } catch {
    return false;
  }
}

export interface CompressImageOptions {
  /** Target max width or height in pixels for the first pass */
  maxDimension?: number;
  /** Target max data URL byte length (base64 string length) */
  maxDataUrlBytes?: number;
  /** Maximum raw source file size accepted before attempting compression */
  maxSourceBytes?: number;
}

/**
 * Accepts virtually any image format (JPEG, PNG, WebP, GIF, SVG, BMP, AVIF, HEIC where supported,
 * TIFF, JFIF, ICO) and safely compresses it into a crisp data URL sized to fit inside Firestore
 * documents alongside up to 4 listing photos.
 */
export async function compressMarketImage(
  file: File,
  options: CompressImageOptions = {}
): Promise<string> {
  if (!isImageFile(file)) {
    throw new Error('Please choose a valid image file (JPG, PNG, WebP, GIF, SVG, AVIF, BMP, etc.).');
  }

  const maxSourceBytes = options.maxSourceBytes ?? 25 * 1024 * 1024; // 25 MB raw allowed
  if (file.size > maxSourceBytes) {
    throw new Error('Image file is larger than 25 MB. Please choose a smaller photo.');
  }

  const maxDimension = options.maxDimension ?? 960;
  const maxDataUrlBytes = options.maxDataUrlBytes ?? 165_000; // ~165 KB base64 -> 4 photos safely < 1 MB
  const lowerType = (file.type || '').toLowerCase();
  const ext = file.name.split('.').pop()?.toLowerCase() || '';

  // Keep small SVGs and animated GIFs untouched so vectors & animations remain intact
  if (lowerType === 'image/svg+xml' || ext === 'svg') {
    if (file.size <= 120_000) {
      return readFileAsDataUrl(file);
    }
    throw new Error('This SVG is too large. Please upload an SVG under 120 KB or a PNG/WebP copy.');
  }

  if (lowerType === 'image/gif' || ext === 'gif') {
    const rawUrl = await readFileAsDataUrl(file);
    if (rawUrl.length <= maxDataUrlBytes) {
      return rawUrl;
    }
    // Larger GIFs fall through to canvas flattening so they still upload cleanly
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  // If already tiny and browser-friendly raster format, keep as-is
  if (
    rawDataUrl.length <= maxDataUrlBytes &&
    ['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(lowerType)
  ) {
    return rawDataUrl;
  }

  let bitmap: ImageBitmap | null = null;
  let imgEl: HTMLImageElement | null = null;
  let naturalWidth = 0;
  let naturalHeight = 0;

  try {
    if (typeof createImageBitmap === 'function') {
      bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
      naturalWidth = bitmap.width;
      naturalHeight = bitmap.height;
    }
  } catch {
    bitmap = null;
  }

  if (!bitmap) {
    imgEl = await loadHtmlImage(rawDataUrl);
    naturalWidth = imgEl.naturalWidth || imgEl.width;
    naturalHeight = imgEl.naturalHeight || imgEl.height;
  }

  if (!naturalWidth || !naturalHeight) {
    bitmap?.close();
    throw new Error('Could not determine image dimensions. Please try another image.');
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    bitmap?.close();
    return rawDataUrl;
  }

  const hasAlphaFormat =
    lowerType === 'image/png' ||
    lowerType === 'image/webp' ||
    lowerType === 'image/avif' ||
    lowerType === 'image/gif' ||
    lowerType === 'image/x-icon' ||
    ext === 'png' ||
    ext === 'webp' ||
    ext === 'ico';

  const supportsWebp = canUseCanvasWebp(canvas);
  const outputMime = supportsWebp ? 'image/webp' : hasAlphaFormat ? 'image/png' : 'image/jpeg';

  const dimensionSteps = [maxDimension, 800, 640, 512, 420];
  const qualitySteps = [0.84, 0.72, 0.6, 0.5, 0.4];

  let bestResult = '';
  try {
    for (const dim of dimensionSteps) {
      const scale = Math.min(1, dim / Math.max(naturalWidth, naturalHeight));
      const targetW = Math.max(1, Math.round(naturalWidth * scale));
      const targetH = Math.max(1, Math.round(naturalHeight * scale));
      canvas.width = targetW;
      canvas.height = targetH;

      ctx.clearRect(0, 0, targetW, targetH);
      if (outputMime === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
      }

      if (bitmap) {
        ctx.drawImage(bitmap, 0, 0, targetW, targetH);
      } else if (imgEl) {
        ctx.drawImage(imgEl, 0, 0, targetW, targetH);
      }

      if (outputMime === 'image/png') {
        const candidate = canvas.toDataURL('image/png');
        bestResult = candidate;
        if (candidate.length <= maxDataUrlBytes) {
          return candidate;
        }
        // If PNG is still oversized, fall back to JPEG on white at this dimension
        for (const q of qualitySteps) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, targetW, targetH);
          if (bitmap) ctx.drawImage(bitmap, 0, 0, targetW, targetH);
          else if (imgEl) ctx.drawImage(imgEl, 0, 0, targetW, targetH);
          const jpgCandidate = canvas.toDataURL('image/jpeg', q);
          bestResult = jpgCandidate;
          if (jpgCandidate.length <= maxDataUrlBytes) {
            return jpgCandidate;
          }
        }
        continue;
      }

      for (const q of qualitySteps) {
        const candidate = canvas.toDataURL(outputMime, q);
        bestResult = candidate;
        if (candidate.length <= maxDataUrlBytes) {
          return candidate;
        }
      }
    }
  } finally {
    bitmap?.close();
  }

  return bestResult || rawDataUrl;
}

export function estimateJsonByteSize(obj: unknown): number {
  try {
    return new Blob([JSON.stringify(obj)]).size;
  } catch {
    return JSON.stringify(obj).length;
  }
}

export function getFriendlyListingError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error || '');
  const lower = raw.toLowerCase();

  if (lower.includes('exceeds the maximum allowed size') || lower.includes('1048576') || lower.includes('longer than')) {
    return 'Your listing photos are slightly too large for storage. Remove one image or re-upload them so they auto-compress.';
  }
  if (lower.includes('quota exceeded') || lower.includes('resource-exhausted')) {
    return 'Daily database write limit has been reached. Please try again later.';
  }
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return 'Your account does not have permission to publish right now. Please sign out and back in, and make sure your account is active.';
  }
  if (lower.includes('unauthenticated') || lower.includes('auth')) {
    return 'Please sign in again before publishing your listing.';
  }
  if (lower.includes('offline') || lower.includes('network') || lower.includes('failed to fetch')) {
    return 'No internet connection detected. Check your connection and try publishing again.';
  }
  if (lower.includes('invalid-argument') || lower.includes('invalid data')) {
    return 'Some listing details were rejected. Check your title, description length, price, and image links, then try again.';
  }
  return 'Could not publish this listing right now. Please check your details and internet connection, then try again.';
}

export const MARKET_LOCAL_CACHE_KEY = 'sanctuary_local_market_listings';

/**
 * Saves a lightweight cold-start snapshot to localStorage without ever throwing
 * QuotaExceededError or losing full in-memory listings when hundreds of cards exist.
 */
export function saveCompactMarketCache(items: any[]): void {
  try {
    const compact = items.slice(0, 36).map((item, idx) => {
      if (!item || typeof item !== 'object') return item;
      const imgUrl = typeof item.imageUrl === 'string' ? item.imageUrl : '';
      const keepInline = idx < 10 || !imgUrl.startsWith('data:');
      const safeImageUrl = keepInline ? imgUrl : '';
      const safeImages = Array.isArray(item.images)
        ? item.images.filter((u: any) => typeof u === 'string' && !u.startsWith('data:')).slice(0, 4)
        : [];
      return {
        ...item,
        imageUrl: safeImageUrl,
        images: safeImages.length > 0 ? safeImages : (safeImageUrl ? [safeImageUrl] : []),
      };
    });
    localStorage.setItem(MARKET_LOCAL_CACHE_KEY, JSON.stringify(compact));
  } catch {
    try {
      // Ultra-compact fallback with metadata only (no inline base64 strings)
      const metaOnly = items.slice(0, 24).map((item) => {
        if (!item || typeof item !== 'object') return item;
        const imgUrl = typeof item.imageUrl === 'string' && !item.imageUrl.startsWith('data:') ? item.imageUrl : '';
        return {
          ...item,
          imageUrl: imgUrl,
          images: imgUrl ? [imgUrl] : [],
        };
      });
      localStorage.setItem(MARKET_LOCAL_CACHE_KEY, JSON.stringify(metaOnly));
    } catch {
      // Ignore storage failures cleanly; Firestore remains source of truth in memory
    }
  }
}

export function getListingTimestampMs(item: any): number {
  const created = item?.createdAt;
  if (!created) return 0;
  if (typeof created?.seconds === 'number') return created.seconds * 1000;
  if (typeof created?.toMillis === 'function') return created.toMillis();
  const parsed = new Date(created).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
}

export function mergeListingsById<T extends { id: string }>(...groups: T[][]): T[] {
  const map = new Map<string, T>();
  for (const group of groups) {
    for (const item of group) {
      if (!item || !item.id) continue;
      if (!map.has(item.id)) {
        map.set(item.id, item);
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => getListingTimestampMs(b) - getListingTimestampMs(a));
}
