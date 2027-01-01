import { Handler } from '@netlify/functions';
import { GoogleGenAI } from '@google/genai';

const DEFAULT_TTS_VOICE = 'Charon';
const DEFAULT_TTS_STYLE = 'Warm, calm, cinematic storyteller pacing';
const GEMINI_TTS_MODELS = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
const ALLOWED_GEMINI_VOICES = new Set([
  'Charon',
  'Kore',
  'Puck',
  'Fenrir',
  'Zephyr',
  'Aoede',
  'Leda',
  'Orus',
]);

let cachedAudioClient: GoogleGenAI | null = null;
let cachedApiKey = '';

function getAudioClient(apiKey: string): GoogleGenAI {
  if (cachedAudioClient && cachedApiKey === apiKey) {
    return cachedAudioClient;
  }
  cachedApiKey = apiKey;
  cachedAudioClient = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedAudioClient;
}

const memoryCache = new Map<string, { dataBase64: string; contentType: string; voice: string; model: string }>();
const modelCooldownUntil = new Map<string, number>();
const modelCooldownReason = new Map<string, string>();

function parseRetryAfterSeconds(message: string, err?: any): number | null {
  const headerVal = err?.headers?.get?.('retry-after') ?? err?.response?.headers?.get?.('retry-after');
  if (headerVal) {
    const numeric = Number(headerVal);
    if (Number.isFinite(numeric) && numeric > 0) return Math.ceil(numeric);
    const dateMs = Date.parse(String(headerVal));
    if (Number.isFinite(dateMs) && dateMs > Date.now()) {
      return Math.max(1, Math.ceil((dateMs - Date.now()) / 1000));
    }
  }
  const match = /retry\s+in\s+(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?/i.exec(message || '');
  if (match && (match[1] || match[2] || match[3])) {
    const total = Math.ceil(
      Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0)
    );
    if (total > 0) return total;
  }
  return null;
}

function isRateLimitError(err: any, message: string): boolean {
  const status = Number(err?.status ?? err?.statusCode ?? err?.code);
  if (status === 429) return true;
  return /\b429\b|rate\s*limit|resource_exhausted|quota/i.test(message || '');
}

function formatCooldownDuration(seconds: number): string {
  if (seconds >= 3600) {
    const h = Math.floor(seconds / 3600);
    const m = Math.round((seconds % 3600) / 60);
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  }
  if (seconds >= 60) {
    return `${Math.ceil(seconds / 60)}m`;
  }
  return `${Math.max(1, Math.ceil(seconds))}s`;
}

function buildCorsHeaders(reqOrigin: string): Record<string, string> {
  const allowedExact = new Set([
    'https://habibi-hub.netlify.app',
    'https://muslimhabibi.com',
    'https://www.muslimhabibi.com',
    'capacitor://localhost',
    'ionic://localhost',
    'https://localhost',
    'http://localhost',
    'http://127.0.0.1',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);
  const isAllowed =
    allowedExact.has(reqOrigin) ||
    /^https:\/\/deploy-preview-[0-9]+--habibi-hub\.netlify\.app$/i.test(reqOrigin);

  return {
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Range, Authorization',
    'Access-Control-Expose-Headers': 'Content-Length, Accept-Ranges, Retry-After, X-TTS-Voice, X-TTS-Provider, X-TTS-Model',
    ...(isAllowed ? { 'Access-Control-Allow-Origin': reqOrigin, Vary: 'Origin' } : {}),
  };
}

export const handler: Handler = async (event) => {
  const reqOrigin = event.headers?.origin || event.headers?.Origin || '';
  const corsHeaders = buildCorsHeaders(reqOrigin);

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders };
  }

  let text = '';
  let lang = 'en';
  let voice = DEFAULT_TTS_VOICE;
  let style = DEFAULT_TTS_STYLE;

  if (event.httpMethod === 'GET') {
    const qs = event.queryStringParameters || {};
    text = String(qs.text || '').trim();
    lang = String(qs.lang || 'en').toLowerCase();
    voice = String(qs.voice || DEFAULT_TTS_VOICE).trim();
    style = String(qs.style || DEFAULT_TTS_STYLE).trim();
  } else if (event.httpMethod === 'POST') {
    try {
      const body = JSON.parse(event.body || '{}');
      text = typeof body.text === 'string' ? body.text.trim() : '';
      lang = typeof body.lang === 'string' ? body.lang.toLowerCase() : 'en';
      voice = typeof body.voice === 'string' && body.voice.trim() ? body.voice.trim() : DEFAULT_TTS_VOICE;
      style = typeof body.style === 'string' && body.style.trim() ? body.style.trim() : DEFAULT_TTS_STYLE;
    } catch {
      return {
        statusCode: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Invalid JSON request body.' }),
      };
    }
  } else {
    return {
      statusCode: 405,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method Not Allowed' }),
    };
  }

  if (!text) {
    return {
      statusCode: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Text is required for speech synthesis.' }),
    };
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      statusCode: 503,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: 'Aliyah voice service is not configured because GEMINI_API_KEY is missing on the server.',
        code: 'MISSING_API_KEY',
      }),
    };
  }

  const cleanText = text.replace(/\s+/g, ' ').trim().slice(0, 600);
  const resolvedVoice = ALLOWED_GEMINI_VOICES.has(voice) ? voice : DEFAULT_TTS_VOICE;
  const resolvedStyle = (style || DEFAULT_TTS_STYLE).replace(/\s+/g, ' ').trim().slice(0, 160);
  const cacheKey = `${resolvedVoice}:${lang}:${resolvedStyle}:${cleanText}`;

  const cached = memoryCache.get(cacheKey);
  if (cached) {
    return {
      statusCode: 200,
      isBase64Encoded: true,
      headers: {
        ...corsHeaders,
        'Content-Type': cached.contentType,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public, max-age=604800, immutable',
        'X-TTS-Voice': cached.voice,
        'X-TTS-Provider': 'gemini-tts',
        'X-TTS-Model': cached.model,
      },
      body: cached.dataBase64,
    };
  }

  const audioAi = getAudioClient(apiKey);
  const now = Date.now();
  let allModelsRateLimited = true;
  let earliestRetryAfterSeconds: number | null = null;
  let lastErrorMessage = `Could not synthesize Aliyah's ${resolvedVoice} voice right now.`;
  let lastStatusCode = 502;

  for (const modelName of GEMINI_TTS_MODELS) {
    const cooldownUntil = modelCooldownUntil.get(modelName) || 0;
    if (cooldownUntil > now) {
      const remainingSec = Math.max(1, Math.ceil((cooldownUntil - now) / 1000));
      earliestRetryAfterSeconds =
        earliestRetryAfterSeconds === null ? remainingSec : Math.min(earliestRetryAfterSeconds, remainingSec);
      lastErrorMessage = modelCooldownReason.get(modelName) || lastErrorMessage;
      continue;
    }

    try {
      const interaction = await audioAi.interactions.create({
        model: modelName,
        input: [
          {
            type: 'text',
            text: cleanText,
            annotations: [
              {
                type: 'speech_metadata',
                style: resolvedStyle,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ voice: resolvedVoice }],
        },
        store: false,
      });

      const audioOut = interaction.output_audio;
      if (!audioOut?.data) {
        allModelsRateLimited = false;
        lastErrorMessage = `Gemini ${resolvedVoice} voice (${modelName}) returned no audio data.`;
        lastStatusCode = 502;
        continue;
      }

      const buf = Buffer.from(audioOut.data, 'base64');
      if (buf.length < 256) {
        allModelsRateLimited = false;
        lastErrorMessage = `Gemini ${resolvedVoice} voice (${modelName}) returned invalid audio data.`;
        lastStatusCode = 502;
        continue;
      }

      const contentType = (audioOut.mime_type || 'audio/wav').toLowerCase();
      modelCooldownUntil.delete(modelName);
      modelCooldownReason.delete(modelName);

      if (memoryCache.size > 300) {
        const oldest = memoryCache.keys().next().value;
        if (oldest) memoryCache.delete(oldest);
      }
      memoryCache.set(cacheKey, { dataBase64: audioOut.data, contentType, voice: resolvedVoice, model: modelName });

      return {
        statusCode: 200,
        isBase64Encoded: true,
        headers: {
          ...corsHeaders,
          'Content-Type': contentType,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'public, max-age=604800, immutable',
          'X-TTS-Voice': resolvedVoice,
          'X-TTS-Provider': 'gemini-tts',
          'X-TTS-Model': modelName,
        },
        body: audioOut.data,
      };
    } catch (err: any) {
      const msg = err?.message || lastErrorMessage;
      lastErrorMessage = msg;
      if (isRateLimitError(err, msg)) {
        const parsedRetry = parseRetryAfterSeconds(msg, err);
        const retrySec = parsedRetry ?? 60;
        const cooldownSec = Math.min(Math.max(retrySec, 60), 900);
        const wasInCooldown = (modelCooldownUntil.get(modelName) || 0) > Date.now();
        modelCooldownUntil.set(modelName, Date.now() + cooldownSec * 1000);
        modelCooldownReason.set(modelName, msg);
        earliestRetryAfterSeconds =
          earliestRetryAfterSeconds === null ? retrySec : Math.min(earliestRetryAfterSeconds, retrySec);
        if (!wasInCooldown) {
          console.warn(
            `[netlify/tts] Gemini ${resolvedVoice} (${modelName}) rate limited — pausing retries for ${formatCooldownDuration(cooldownSec)}:`,
            msg
          );
        }
        continue;
      }
      allModelsRateLimited = false;
      const status = Number(err?.status ?? err?.statusCode);
      lastStatusCode = status >= 400 && status <= 599 ? status : 502;
      console.error(`[netlify/tts] Gemini TTS (${modelName}) error:`, msg);
    }
  }

  if (allModelsRateLimited && earliestRetryAfterSeconds !== null) {
    const waitHint = formatCooldownDuration(earliestRetryAfterSeconds);
    return {
      statusCode: 429,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
        'Retry-After': String(earliestRetryAfterSeconds),
      },
      body: JSON.stringify({
        error: `Aliyah's ${resolvedVoice} voice has reached today's Gemini free-tier limit. Try again in ${waitHint}, or upgrade to a billing-enabled API key in Settings > Secrets.`,
        code: 'TTS_RATE_LIMITED',
        voice: resolvedVoice,
        retryAfterSeconds: earliestRetryAfterSeconds,
      }),
    };
  }

  return {
    statusCode: lastStatusCode,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      error: lastErrorMessage,
      code: 'TTS_VOICE_UNAVAILABLE',
      voice: resolvedVoice,
    }),
  };
};
