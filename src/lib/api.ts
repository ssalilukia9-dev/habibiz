/**
 * API Utility for Sanctuary (Habibi)
 * Handles environment-aware URL construction for web, Netlify, Vercel, and native (Capacitor) apps.
 * Automatically falls back to direct third-party APIs for Quran, Audio streaming, and Prayer Times.
 */

const getRawFetch = () => {
  return typeof window !== 'undefined' ? (window as any).__originalFetch || window.fetch : fetch;
};

export const DEFAULT_PRODUCTION_API_URL =
  'https://ais-pre-76pavphwwrsnvxct7fkfit-271069005357.europe-west3.run.app';

export const getProductionApiBaseUrl = () => {
  const customUrl =
    (typeof window !== 'undefined'
      ? localStorage.getItem('custom_api_base_url') || (window as any).__API_BASE_URL__
      : '') || '';
  if (customUrl) {
    return customUrl.endsWith('/') ? customUrl.slice(0, -1) : customUrl;
  }

  const productionUrl =
    import.meta.env.VITE_PRODUCTION_API_URL || import.meta.env.VITE_API_URL || '';
  if (productionUrl) {
    return productionUrl.endsWith('/') ? productionUrl.slice(0, -1) : productionUrl;
  }

  return DEFAULT_PRODUCTION_API_URL;
};

export const isStaticHostingOrigin = (hostname: string): boolean => {
  const h = (hostname || '').toLowerCase();
  return (
    h === 'habibi-hub.netlify.app' ||
    h === 'muslimhabibi.com' ||
    h.endsWith('.muslimhabibi.com') ||
    h.endsWith('.netlify.app') ||
    h.endsWith('.netlify.com') ||
    h.endsWith('.vercel.app') ||
    h.endsWith('.pages.dev') ||
    h.endsWith('.github.io') ||
    h.endsWith('.web.app') ||
    h.endsWith('.firebaseapp.com') ||
    h.endsWith('.surge.sh')
  );
};

export const getApiBaseUrl = () => {
  if (typeof window === 'undefined') return '';

  // Allow explicit runtime or build-time override on any environment
  const customUrl =
    localStorage.getItem('custom_api_base_url') || (window as any).__API_BASE_URL__ || '';
  if (customUrl) {
    return customUrl.endsWith('/') ? customUrl.slice(0, -1) : customUrl;
  }

  const configuredEnvUrl =
    import.meta.env.VITE_PRODUCTION_API_URL || import.meta.env.VITE_API_URL || '';

  // In Capacitor, the app runs on capacitor://localhost or http(s)://localhost without dev port
  const isCapacitor =
    Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
    Boolean((window as any).AndroidAudioBridge) ||
    window.location.href.startsWith('capacitor://') ||
    (window.location.hostname === 'localhost' && !window.location.port) ||
    (window.location.hostname === '127.0.0.1' && !window.location.port);

  if (isCapacitor || isStaticHostingOrigin(window.location.hostname)) {
    return configuredEnvUrl
      ? configuredEnvUrl.endsWith('/')
        ? configuredEnvUrl.slice(0, -1)
        : configuredEnvUrl
      : DEFAULT_PRODUCTION_API_URL;
  }

  if (configuredEnvUrl && !window.location.hostname.includes('run.app') && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return configuredEnvUrl.endsWith('/') ? configuredEnvUrl.slice(0, -1) : configuredEnvUrl;
  }

  // Same-origin Express dev server / Cloud Run container
  return '';
};

/**
 * Universal Secure Audio Stream URL Resolver
 * Works everywhere: Netlify, Vercel, Cloud Run, Safari, iOS, Android, and Capacitor.
 * Ensures HTTPS and reliable CDN streams.
 */
export const getAudioStreamUrl = (rawUrl?: string): string => {
  if (!rawUrl) return '';
  
  // Blob or Data URIs can be played immediately
  if (rawUrl.startsWith('blob:') || rawUrl.startsWith('data:')) {
    return rawUrl;
  }

  // Extract from proxy query if present
  if (rawUrl.includes('/api/proxy/audio?url=')) {
    try {
      const match = rawUrl.match(/url=([^&]+)/);
      if (match && match[1]) {
        const decoded = decodeURIComponent(match[1]);
        return decoded.replace(/^http:\/\//i, 'https://');
      }
    } catch (e) {
      // ignore
    }
  }

  // Replace obsolete or broken domains if encountered
  let secureUrl = rawUrl.replace(/^http:\/\//i, 'https://');
  
  return secureUrl;
};

export const PUBLIC_NETLIFY_HOSTS = [
  'https://habibi-hub.netlify.app',
  'https://muslimhabibi.com',
] as const;

export const isNativeShellEnv = (): boolean => {
  if (typeof window === 'undefined') return false;
  const hostname = (window.location.hostname || '').toLowerCase();
  return (
    Boolean((window as any).Capacitor?.isNativePlatform?.()) ||
    Boolean((window as any).AndroidAudioBridge) ||
    window.location.href.startsWith('capacitor://') ||
    (hostname === 'localhost' && !window.location.port) ||
    (hostname === '127.0.0.1' && !window.location.port)
  );
};

const getExplicitConfiguredApiUrl = (): string => {
  if (typeof window !== 'undefined') {
    const customUrl = localStorage.getItem('custom_api_base_url') || (window as any).__API_BASE_URL__ || '';
    if (customUrl) return customUrl.endsWith('/') ? customUrl.slice(0, -1) : customUrl;
  }
  const envUrl = import.meta.env.VITE_PRODUCTION_API_URL || import.meta.env.VITE_API_URL || '';
  return envUrl ? (envUrl.endsWith('/') ? envUrl.slice(0, -1) : envUrl) : '';
};

const LAST_OK_CHAT_KEY = 'aliyah_last_ok_endpoint';
const LAST_OK_TTS_KEY = 'aliyah_last_ok_tts_endpoint';

const getEndpointCacheStorage = (): Storage | null => {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage || window.sessionStorage;
  } catch {
    return null;
  }
};

const prioritizeCachedUrl = (candidates: string[], storageKey: string): string[] => {
  const ordered = [...candidates];
  try {
    const store = getEndpointCacheStorage();
    const cachedRaw = store ? store.getItem(storageKey) : null;
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (cached?.url && typeof cached.ts === 'number' && Date.now() - cached.ts < 30 * 60_000) {
        const idx = ordered.indexOf(cached.url);
        if (idx > 0) {
          ordered.splice(idx, 1);
          ordered.unshift(cached.url);
        }
      }
    }
  } catch {
    // ignore storage errors
  }
  return ordered;
};

const rememberWorkingUrl = (storageKey: string, url: string) => {
  try {
    getEndpointCacheStorage()?.setItem(storageKey, JSON.stringify({ url, ts: Date.now() }));
  } catch {
    // ignore storage errors
  }
};

const forgetWorkingUrl = (storageKey: string, url: string) => {
  try {
    const store = getEndpointCacheStorage();
    const raw = store?.getItem(storageKey);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed?.url === url) store?.removeItem(storageKey);
  } catch {
    // ignore storage errors
  }
};

/**
 * Ordered candidate endpoints for Aliyah's live Gemini chat backend.
 * In Android APK/AAB, prefers explicitly configured public backend first, then public custom domain / Netlify serverless endpoints,
 * avoiding silent reliance on auth-gated AI Studio preview hosts.
 */
export const resolveAliyahChatEndpoints = (path = '/api/ai/chat'): string[] => {
  const baseUrl = getApiBaseUrl();
  const explicitUrl = getExplicitConfiguredApiUrl();
  const prodBaseUrl = getProductionApiBaseUrl();
  const hostname = typeof window !== 'undefined' ? (window.location.hostname || '').toLowerCase() : '';
  const isNativeShell = isNativeShellEnv();
  const isStaticHost = isStaticHostingOrigin(hostname);

  const candidateUrls: string[] = [];
  const pushUnique = (u: string) => {
    if (u && !candidateUrls.includes(u)) candidateUrls.push(u);
  };

  if (isStaticHost && typeof window !== 'undefined') {
    if (explicitUrl && !explicitUrl.includes('ais-pre-')) {
      pushUnique(`${explicitUrl}${path}`);
    }
    pushUnique(`${window.location.origin}/.netlify/functions/chat`);
    pushUnique(`${window.location.origin}${path}`);
    for (const host of PUBLIC_NETLIFY_HOSTS) {
      pushUnique(`${host}/.netlify/functions/chat`);
    }
    pushUnique(`${prodBaseUrl}${path}`);
  } else if (isNativeShell) {
    if (explicitUrl && !explicitUrl.includes('ais-pre-')) {
      pushUnique(`${explicitUrl}${path}`);
    }
    for (const host of PUBLIC_NETLIFY_HOSTS) {
      pushUnique(`${host}/.netlify/functions/chat`);
    }
    if (prodBaseUrl) {
      pushUnique(`${prodBaseUrl}${path}`);
    }
  } else {
    pushUnique(`${baseUrl}${path}`);
    if (explicitUrl && !`${baseUrl}${path}`.startsWith(explicitUrl)) {
      pushUnique(`${explicitUrl}${path}`);
    }
  }

  return prioritizeCachedUrl(candidateUrls, LAST_OK_CHAT_KEY);
};

/**
 * Ordered candidate endpoints for Aliyah's exact Gemini Charon TTS backend.
 */
export const resolveAliyahTtsEndpoints = (): string[] => {
  const baseUrl = getApiBaseUrl();
  const explicitUrl = getExplicitConfiguredApiUrl();
  const prodBaseUrl = getProductionApiBaseUrl();
  const hostname = typeof window !== 'undefined' ? (window.location.hostname || '').toLowerCase() : '';
  const isNativeShell = isNativeShellEnv();
  const isStaticHost = isStaticHostingOrigin(hostname);

  const candidateUrls: string[] = [];
  const pushUnique = (u: string) => {
    if (u && !candidateUrls.includes(u)) candidateUrls.push(u);
  };

  if (isStaticHost && typeof window !== 'undefined') {
    if (explicitUrl && !explicitUrl.includes('ais-pre-')) {
      pushUnique(`${explicitUrl}/api/tts`);
    }
    pushUnique(`${window.location.origin}/.netlify/functions/tts`);
    pushUnique(`${window.location.origin}/api/tts`);
    for (const host of PUBLIC_NETLIFY_HOSTS) {
      pushUnique(`${host}/.netlify/functions/tts`);
    }
    pushUnique(`${prodBaseUrl}/api/tts`);
  } else if (isNativeShell) {
    if (explicitUrl && !explicitUrl.includes('ais-pre-')) {
      pushUnique(`${explicitUrl}/api/tts`);
    }
    for (const host of PUBLIC_NETLIFY_HOSTS) {
      pushUnique(`${host}/.netlify/functions/tts`);
    }
    if (prodBaseUrl) {
      pushUnique(`${prodBaseUrl}/api/tts`);
    }
  } else {
    pushUnique(`${baseUrl}/api/tts`);
    if (explicitUrl && !`${baseUrl}/api/tts`.startsWith(explicitUrl)) {
      pushUnique(`${explicitUrl}/api/tts`);
    }
  }

  return prioritizeCachedUrl(candidateUrls, LAST_OK_TTS_KEY);
};

export interface AliyahBackendHealth {
  online: boolean;
  aiConfigured: boolean;
  endpoint: string;
  streaming: boolean;
  ttsVoice: string;
  latencyMs: number;
  error?: string;
}

/**
 * Performs a real, lightweight reachability check against Aliyah's live backend.
 * Never returns fake online status — verifies HTTP 200 JSON (rejects 302 auth HTML walls).
 */
export const checkAliyahBackendHealth = async (timeoutMs = 7000): Promise<AliyahBackendHealth> => {
  const originalFetch = getRawFetch();
  const isNativeShell = isNativeShellEnv();
  const hostname = typeof window !== 'undefined' ? (window.location.hostname || '').toLowerCase() : '';
  const isStaticHost = isStaticHostingOrigin(hostname);
  const explicitUrl = getExplicitConfiguredApiUrl();

  const probeUrls: string[] = [];
  const pushUnique = (u: string) => {
    if (u && !probeUrls.includes(u)) probeUrls.push(u);
  };

  if (isStaticHost && typeof window !== 'undefined') {
    if (explicitUrl && !explicitUrl.includes('ais-pre-')) {
      pushUnique(`${explicitUrl}/api/ai/health`);
    }
    pushUnique(`${window.location.origin}/.netlify/functions/chat`);
    for (const host of PUBLIC_NETLIFY_HOSTS) {
      pushUnique(`${host}/.netlify/functions/chat`);
    }
  } else if (isNativeShell) {
    if (explicitUrl && !explicitUrl.includes('ais-pre-')) {
      pushUnique(`${explicitUrl}/api/ai/health`);
    }
    for (const host of PUBLIC_NETLIFY_HOSTS) {
      pushUnique(`${host}/.netlify/functions/chat`);
    }
    const prodBase = getProductionApiBaseUrl();
    if (prodBase) pushUnique(`${prodBase}/api/ai/health`);
  } else {
    pushUnique(`${getApiBaseUrl()}/api/ai/health`);
  }

  let lastError = 'No AI backend endpoint responded.';

  for (const url of prioritizeCachedUrl(probeUrls, LAST_OK_CHAT_KEY)) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const t0 = Date.now();
    try {
      const res = await originalFetch(url, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });

      // Live Netlify chat functions that predate the GET health route respond with 405 Method Not Allowed.
      // Verify reachability with a zero-token POST {} check (returns 400 JSON when online & CORS-enabled).
      if (res.status === 405 && url.includes('/.netlify/functions/chat')) {
        const postRes = await originalFetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: '{}',
          cache: 'no-store',
          signal: controller.signal,
        });
        const postCt = (postRes.headers.get('content-type') || '').toLowerCase();
        const postData = postCt.includes('application/json') ? await postRes.json().catch(() => null) : null;
        if (postRes.status === 503 && postData?.code === 'MISSING_API_KEY') {
          lastError = 'Server is reachable, but GEMINI_API_KEY is missing.';
          return {
            online: false,
            aiConfigured: false,
            endpoint: url,
            streaming: false,
            ttsVoice: 'Charon',
            latencyMs: Date.now() - t0,
            error: lastError,
          };
        }
        if (postRes.status === 400 && postCt.includes('application/json')) {
          rememberWorkingUrl(LAST_OK_CHAT_KEY, url);
          return {
            online: true,
            aiConfigured: true,
            endpoint: url,
            streaming: false,
            ttsVoice: 'Charon',
            latencyMs: Date.now() - t0,
          };
        }
        lastError = postData?.error || `Backend returned status ${postRes.status}.`;
        continue;
      }

      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!ct.includes('application/json')) {
        lastError = `Endpoint returned unexpected content (${res.status}).`;
        continue;
      }
      const data = await res.json().catch(() => null);
      if (res.ok && data && data.aiConfigured !== false) {
        rememberWorkingUrl(LAST_OK_CHAT_KEY, url);
        return {
          online: true,
          aiConfigured: Boolean(data.aiConfigured ?? true),
          endpoint: url,
          streaming: Boolean(data.streaming),
          ttsVoice: typeof data.ttsVoice === 'string' ? data.ttsVoice : 'Charon',
          latencyMs: Date.now() - t0,
        };
      }
      if (data && data.aiConfigured === false) {
        lastError = 'Server is reachable, but GEMINI_API_KEY is missing.';
        return {
          online: false,
          aiConfigured: false,
          endpoint: url,
          streaming: Boolean(data.streaming),
          ttsVoice: typeof data.ttsVoice === 'string' ? data.ttsVoice : 'Charon',
          latencyMs: Date.now() - t0,
          error: lastError,
        };
      }
      lastError = data?.error || `Backend returned status ${res.status}.`;
    } catch (err: any) {
      lastError = err?.name === 'AbortError' ? 'Health check timed out.' : (err?.message || 'Network unreachable.');
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    online: false,
    aiConfigured: false,
    endpoint: probeUrls[0] || '',
    streaming: false,
    ttsVoice: 'Charon',
    latencyMs: 0,
    error: lastError,
  };
};

export class AliyahTtsError extends Error {
  status?: number;
  code?: string;
  retryAfterSeconds?: number;

  constructor(message: string, opts?: { status?: number; code?: string; retryAfterSeconds?: number }) {
    super(message);
    this.name = 'AliyahTtsError';
    this.status = opts?.status;
    this.code = opts?.code;
    this.retryAfterSeconds = opts?.retryAfterSeconds;
  }
}

/**
 * Fetches genuine Gemini Charon TTS audio via POST across allowlisted endpoints.
 * Strictly validates audio/* response and never silently substitutes a different voice.
 */
export const fetchAliyahTtsAudio = async (params: {
  text: string;
  lang: 'en' | 'ar';
  voice: string;
  style: string;
  signal?: AbortSignal;
  timeoutMs?: number;
}): Promise<{ blob: Blob; contentType: string; voice: string; provider: string; endpoint: string }> => {
  const originalFetch = getRawFetch();
  const candidates = resolveAliyahTtsEndpoints();
  const timeoutMs = params.timeoutMs ?? 20000;
  let lastError = 'Could not reach the Aliyah voice service.';
  let lastRateLimitError: AliyahTtsError | null = null;

  for (const url of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onUpstreamAbort = () => controller.abort();
    if (params.signal) {
      if (params.signal.aborted) {
        clearTimeout(timer);
        throw new DOMException('Aborted', 'AbortError');
      }
      params.signal.addEventListener('abort', onUpstreamAbort, { once: true });
    }

    try {
      const res = await originalFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: params.text,
          lang: params.lang,
          voice: params.voice,
          style: params.style,
          strict: true,
          allowFallback: false,
        }),
        signal: controller.signal,
      });

      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (res.ok && ct.startsWith('audio/')) {
        const provider = (res.headers.get('x-tts-provider') || 'gemini-tts').toLowerCase();
        const returnedVoice = res.headers.get('x-tts-voice') || params.voice;
        const blob = await res.blob();
        if (blob.size >= 256) {
          rememberWorkingUrl(LAST_OK_TTS_KEY, url);
          return {
            blob,
            contentType: ct,
            voice: returnedVoice,
            provider,
            endpoint: url,
          };
        }
        lastError = `Aliyah's ${params.voice} voice returned an empty audio clip.`;
        continue;
      }

      if (ct.includes('application/json')) {
        const errBody = await res.json().catch(() => null);
        if (errBody?.error) lastError = String(errBody.error);
        if (res.status === 400) {
          throw new AliyahTtsError(lastError, { status: 400, code: errBody?.code });
        }
        if (res.status === 429 || errBody?.code === 'TTS_RATE_LIMITED') {
          const retryHeader = Number(res.headers.get('retry-after'));
          const retryAfterSeconds = Number.isFinite(Number(errBody?.retryAfterSeconds)) && Number(errBody.retryAfterSeconds) > 0
            ? Number(errBody.retryAfterSeconds)
            : Number.isFinite(retryHeader) && retryHeader > 0
              ? retryHeader
              : undefined;
          // Endpoint is reachable, just quota-limited — keep LAST_OK_TTS_KEY intact.
          rememberWorkingUrl(LAST_OK_TTS_KEY, url);
          lastRateLimitError = new AliyahTtsError(lastError, {
            status: 429,
            code: 'TTS_RATE_LIMITED',
            retryAfterSeconds,
          });
          // Stop immediately so we don't hammer duplicate endpoints sharing the same quota.
          throw lastRateLimitError;
        }
      } else if (res.status === 404 || res.status === 302) {
        lastError = `Aliyah's ${params.voice} voice service is not deployed or unreachable right now.`;
      } else {
        lastError = `Aliyah's ${params.voice} voice service returned HTTP ${res.status}.`;
      }
      forgetWorkingUrl(LAST_OK_TTS_KEY, url);
    } catch (err: any) {
      if (params.signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }
      if (err instanceof AliyahTtsError) {
        throw err;
      }
      const rawMsg = String(err?.message || '');
      if (err?.name === 'AbortError') {
        lastError = `Aliyah's ${params.voice} voice request timed out.`;
      } else if (/failed to fetch|networkerror|load failed/i.test(rawMsg)) {
        lastError = `Aliyah's ${params.voice} voice service could not be reached. Check your connection or ensure the voice endpoint is deployed.`;
      } else if (rawMsg) {
        lastError = rawMsg;
      }
      forgetWorkingUrl(LAST_OK_TTS_KEY, url);
    } finally {
      clearTimeout(timer);
      if (params.signal) {
        params.signal.removeEventListener('abort', onUpstreamAbort);
      }
    }
  }

  if (lastRateLimitError) throw lastRateLimitError;
  throw new AliyahTtsError(lastError);
};

/**
 * Enhanced fetch that automatically handles absolute URLs, proxy bypasses, audio streams, and AI failover.
 */
export const apiFetch = async (path: string, options: RequestInit = {}): Promise<Response> => {
  const originalFetch = getRawFetch();

  // 1. Intercept Audio Proxy Calls
  if (path.startsWith('/api/proxy/audio')) {
    try {
      const parsed = new URL(path, 'https://localhost');
      const targetUrl = parsed.searchParams.get('url');
      if (targetUrl) {
        const secureTarget = getAudioStreamUrl(targetUrl);
        return originalFetch(secureTarget, {
          ...options,
          mode: 'cors'
        });
      }
    } catch (e) {
      console.warn('Audio proxy intercept failed:', e);
    }
  }

  // 2. Intercept Alquran and Aladhan Proxy Calls with upstream fallbacks
  if (path.startsWith('/api/proxy/alquran/')) {
    const subPath = path.replace(/^\/api\/proxy\/alquran\//, '');
    const upstreamUrl = `https://api.alquran.cloud/v1/${subPath}`;
    
    try {
      const baseUrl = getApiBaseUrl();
      const localUrl = `${baseUrl}${path}`;
      const res = await originalFetch(localUrl, options);
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        throw new Error('Local proxy route not matched, falling back to upstream');
      }
      return res;
    } catch (err) {
      console.warn('Local Alquran proxy fallback to direct fetch:', err);
      return originalFetch(upstreamUrl, options);
    }
  }

  if (path.startsWith('/api/proxy/aladhan/')) {
    const subPath = path.replace(/^\/api\/proxy\/aladhan\//, '');
    const upstreamUrl = `https://api.aladhan.com/v1/${subPath}`;

    try {
      const baseUrl = getApiBaseUrl();
      const localUrl = `${baseUrl}${path}`;
      const res = await originalFetch(localUrl, options);
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('text/html')) {
        throw new Error('Local proxy route not matched, falling back to upstream');
      }
      return res;
    } catch (err) {
      console.warn('Local Aladhan proxy fallback to direct fetch:', err);
      return originalFetch(upstreamUrl, options);
    }
  }

  // 3. Server-Side AI Endpoints (works across Cloud Run, Netlify, muslimhabibi.com, and compiled Android APK/AAB)
  if (path === '/api/ai/chat' || path.startsWith('/api/ai/chat')) {
    const isNativeShell = isNativeShellEnv();
    const candidateUrls = resolveAliyahChatEndpoints(path);

    const fetchWithHeaderTimeout = async (targetUrl: string): Promise<Response> => {
      const controller = new AbortController();
      // Give mobile cold-starts & web-grounded queries sufficient time to return first bytes,
      // and clear the timer as soon as headers arrive so active NDJSON streams are never killed mid-sentence.
      const timeoutMs = isNativeShell ? 25000 : 30000;
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
      const upstreamSignal = options.signal;
      const onUpstreamAbort = () => controller.abort();
      if (upstreamSignal) {
        if (upstreamSignal.aborted) {
          controller.abort();
        } else {
          upstreamSignal.addEventListener('abort', onUpstreamAbort, { once: true });
        }
      }
      try {
        const res = await originalFetch(targetUrl, {
          ...options,
          signal: controller.signal
        });
        return res;
      } finally {
        clearTimeout(timeoutId);
        if (upstreamSignal) {
          upstreamSignal.removeEventListener('abort', onUpstreamAbort);
        }
      }
    };

    let lastResponse: Response | null = null;
    let lastError: unknown = null;

    for (const targetUrl of candidateUrls) {
      try {
        const serverRes = await fetchWithHeaderTimeout(targetUrl);
        const contentType = (serverRes.headers.get('content-type') || '').toLowerCase();
        const isJson = contentType.includes('application/json');
        const isNdjson = contentType.includes('application/x-ndjson');

        // Return immediately on valid NDJSON stream or JSON reply (including definitive 400/429 responses)
        if ((isNdjson && serverRes.ok) || (isJson && (serverRes.ok || serverRes.status === 400 || serverRes.status === 429))) {
          if (serverRes.ok) {
            rememberWorkingUrl(LAST_OK_CHAT_KEY, targetUrl);
          }
          return serverRes;
        }

        // Forget stale cached endpoint if it now returns HTML auth wall, 404, 502, 503
        forgetWorkingUrl(LAST_OK_CHAT_KEY, targetUrl);
        lastResponse = serverRes;
      } catch (err) {
        forgetWorkingUrl(LAST_OK_CHAT_KEY, targetUrl);
        lastError = err;
        if (options.signal?.aborted) {
          throw err;
        }
      }
    }

    if (lastResponse) return lastResponse;
    throw lastError || new Error('Could not reach Aliyah AI servers.');
  }

  // 4. Default API / auth / push fetch with automatic production backend fallback
  // (Handles custom domains on Netlify/Vercel where relative /api/* returns SPA HTML or 404/405)
  const baseUrl = getApiBaseUrl();
  const prodBaseUrl = getProductionApiBaseUrl();
  const url = path.startsWith('http') ? path : `${baseUrl}${path}`;

  try {
    const res = await originalFetch(url, options);
    const contentType = res.headers.get('content-type') || '';
    const isApiPath = path.startsWith('/api/');
    const canRetryRemote =
      isApiPath &&
      prodBaseUrl &&
      !url.startsWith(prodBaseUrl) &&
      (contentType.includes('text/html') || res.status === 404 || res.status === 405);

    if (canRetryRemote) {
      return originalFetch(`${prodBaseUrl}${path}`, options);
    }
    return res;
  } catch (err) {
    if (path.startsWith('/api/') && prodBaseUrl && !url.startsWith(prodBaseUrl)) {
      return originalFetch(`${prodBaseUrl}${path}`, options);
    }
    throw err;
  }
};

// 5. Global monkey-patching of window.fetch to capture ALL /api/* calls automatically
if (typeof window !== 'undefined' && !(window as any).__fetchPatched) {
  try {
    const originalFetch = window.fetch;
    (window as any).__originalFetch = originalFetch;
    (window as any).__fetchPatched = true;

    const customFetch = async function (input: RequestInfo | URL, init?: RequestInit) {
      const urlString = typeof input === 'string' 
        ? input 
        : (input instanceof URL ? input.href : (input as Request).url);
        
      let path = urlString;
      let isSameOrigin = true;
      if (urlString.startsWith('http://') || urlString.startsWith('https://') || urlString.startsWith('capacitor://')) {
        try {
          const parsedUrl = new URL(urlString);
          path = parsedUrl.pathname + parsedUrl.search;
          isSameOrigin = parsedUrl.origin === window.location.origin;
        } catch (e) {
          isSameOrigin = false;
        }
      }

      if (isSameOrigin && path.startsWith('/api/')) {
        return apiFetch(path, init);
      }
      return originalFetch(input, init);
    };

    try {
      window.fetch = customFetch;
    } catch (e) {
      Object.defineProperty(window, 'fetch', {
        value: customFetch,
        configurable: true,
        writable: true
      });
    }
  } catch (error) {
    console.warn('Failed to patch global window.fetch, using direct apiFetch instead:', error);
  }
}
