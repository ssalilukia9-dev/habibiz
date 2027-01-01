import crypto from 'node:crypto';
import { getStore } from '@netlify/blobs';

export interface CheckoutSessionRecord {
  checkoutToken: string;
  planId: 'vip' | 'standard';
  tier: 'vip_yearly' | 'standard_monthly';
  amount: number;
  daysGranted: number;
  hasanatBonus: number;
  uid?: string;
  email?: string;
  platform: 'apk' | 'web';
  returnOrigin?: string;
  status: 'pending' | 'paid' | 'cancelled' | 'failed';
  transactionId?: string;
  submittedTransactionId?: string;
  submittedAt?: string;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  activatedAt?: string;
  expiresAt?: string;
  verifiedBy?: string;
  createdAt: number;
  updatedAt: number;
}

const SESSIONS_STORE_NAME = 'paytrust-sessions';
const USED_REFS_STORE_NAME = 'paytrust-used-refs';
const FIREBASE_PROJECT_ID = 'gen-lang-client-0898633710';
const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

const ADMIN_EMAILS = new Set([
  'hayatbevas3@gmail.com',
  'muslimhabibi06@gmail.com',
  'ssalilukia9@gmail.com',
]);

const ALLOWED_CORS_EXACT = new Set([
  'https://habibi-hub.netlify.app',
  'https://muslimhabibi.com',
  'https://www.muslimhabibi.com',
  'https://ais-dev-76pavphwwrsnvxct7fkfit-271069005357.europe-west3.run.app',
  'https://ais-pre-76pavphwwrsnvxct7fkfit-271069005357.europe-west3.run.app',
  'capacitor://localhost',
  'ionic://localhost',
  'https://localhost',
  'http://localhost',
  'http://127.0.0.1',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
]);

const memorySessions = new Map<string, CheckoutSessionRecord>();
const memoryUsedRefs = new Set<string>();

function getSessionsStore() {
  try {
    return getStore({ name: SESSIONS_STORE_NAME, consistency: 'strong' });
  } catch {
    return null;
  }
}

function getUsedRefsStore() {
  try {
    return getStore({ name: USED_REFS_STORE_NAME, consistency: 'strong' });
  } catch {
    return null;
  }
}

function sanitizeBlobKey(raw: string): string {
  return String(raw || '')
    .trim()
    .slice(0, 160)
    .replace(/[^A-Za-z0-9._:-]/g, '_');
}

export async function saveCheckoutSession(session: CheckoutSessionRecord): Promise<void> {
  const key = sanitizeBlobKey(session.checkoutToken);
  if (!key) return;
  memorySessions.set(session.checkoutToken, session);
  const store = getSessionsStore();
  if (store) {
    try {
      await store.setJSON(key, session);
    } catch (err) {
      console.warn('Netlify Blobs saveCheckoutSession warning:', err);
    }
  }
}

export async function getCheckoutSession(token: string): Promise<CheckoutSessionRecord | null> {
  const clean = String(token || '').trim();
  if (!clean) return null;
  const store = getSessionsStore();
  if (store) {
    try {
      const data = await store.get(sanitizeBlobKey(clean), { type: 'json' });
      if (data && typeof data === 'object' && (data as CheckoutSessionRecord).checkoutToken) {
        const record = data as CheckoutSessionRecord;
        memorySessions.set(record.checkoutToken, record);
        return record;
      }
    } catch (err) {
      console.warn('Netlify Blobs getCheckoutSession warning:', err);
    }
  }
  return memorySessions.get(clean) || null;
}

export async function listCheckoutSessions(maxItems = 250): Promise<CheckoutSessionRecord[]> {
  const merged = new Map<string, CheckoutSessionRecord>();
  const store = getSessionsStore();
  if (store) {
    try {
      const listed = await store.list();
      const blobs = Array.isArray(listed?.blobs) ? listed.blobs.slice(0, maxItems) : [];
      const fetched = await Promise.all(
        blobs.map((b) =>
          store
            .get(b.key, { type: 'json' })
            .catch(() => null)
        )
      );
      for (const item of fetched) {
        if (item && typeof item === 'object' && (item as CheckoutSessionRecord).checkoutToken) {
          const rec = item as CheckoutSessionRecord;
          merged.set(rec.checkoutToken, rec);
        }
      }
    } catch (err) {
      console.warn('Netlify Blobs listCheckoutSessions warning:', err);
    }
  }
  for (const [token, rec] of memorySessions.entries()) {
    const existing = merged.get(token);
    if (!existing || rec.updatedAt >= existing.updatedAt) {
      merged.set(token, rec);
    }
  }
  return Array.from(merged.values()).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function isTransactionRefUsed(ref: string): Promise<boolean> {
  const clean = String(ref || '').trim();
  if (!clean) return false;
  if (memoryUsedRefs.has(clean)) return true;
  const store = getUsedRefsStore();
  if (store) {
    try {
      const existing = await store.get(sanitizeBlobKey(clean), { type: 'text' });
      if (existing) {
        memoryUsedRefs.add(clean);
        return true;
      }
    } catch {}
  }
  return false;
}

export async function markTransactionRefUsed(ref: string, checkoutToken: string): Promise<void> {
  const clean = String(ref || '').trim();
  if (!clean) return;
  memoryUsedRefs.add(clean);
  const store = getUsedRefsStore();
  if (store) {
    try {
      await store.set(sanitizeBlobKey(clean), checkoutToken);
    } catch {}
  }
}

export async function releaseTransactionRef(ref: string): Promise<void> {
  const clean = String(ref || '').trim();
  if (!clean) return;
  memoryUsedRefs.delete(clean);
  const store = getUsedRefsStore();
  if (store) {
    try {
      await store.delete(sanitizeBlobKey(clean));
    } catch {}
  }
}

export function resolveCheckoutPlan(rawAmount: unknown, rawPlan?: unknown) {
  const parsedAmount = Number(rawAmount);
  const planStr = String(rawPlan || '').toLowerCase();
  const isVip =
    Number.isFinite(parsedAmount) && parsedAmount > 0 && parsedAmount !== 300
      ? parsedAmount >= 15
      : planStr.includes('vip') || planStr === 'annual' || planStr === '21';

  return {
    planId: (isVip ? 'vip' : 'standard') as 'vip' | 'standard',
    tier: (isVip ? 'vip_yearly' : 'standard_monthly') as 'vip_yearly' | 'standard_monthly',
    amount: isVip ? 21 : 3,
    daysGranted: isVip ? 365 : 30,
    hasanatBonus: isVip ? 75 : 20,
  };
}

export function escapeHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function timingSafeMatch(a: string, b: string): boolean {
  if (!a || !b) return false;
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  return aBuf.length === bBuf.length && crypto.timingSafeEqual(aBuf, bBuf);
}

export function isPrivateOrLocalHostname(hostname: string): boolean {
  const clean = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    clean === 'localhost' ||
    clean === '127.0.0.1' ||
    clean === '0.0.0.0' ||
    clean === '::1' ||
    clean.endsWith('.local') ||
    clean.endsWith('.internal')
  ) {
    return true;
  }
  if (/^127\./.test(clean) || /^10\./.test(clean) || /^169\.254\./.test(clean) || /^192\.168\./.test(clean)) {
    return true;
  }
  const match172 = clean.match(/^172\.(\d+)\./);
  if (match172) {
    const secondOctet = Number(match172[1]);
    if (secondOctet >= 16 && secondOctet <= 31) return true;
  }
  return false;
}

export function sanitizeWebReturnOrigin(rawOrigin: unknown): string | null {
  const trimmed = String(rawOrigin || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const h = parsed.hostname.toLowerCase();
    const extraAllowed = String(process.env.ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const allowed =
      h === 'habibi-hub.netlify.app' ||
      h.endsWith('.netlify.app') ||
      h === 'muslimhabibi.com' ||
      h.endsWith('.muslimhabibi.com') ||
      h.endsWith('.run.app') ||
      h === 'localhost' ||
      h === '127.0.0.1' ||
      extraAllowed.includes(parsed.origin.toLowerCase()) ||
      extraAllowed.includes(h);
    return allowed ? parsed.origin : null;
  } catch {
    return null;
  }
}

export function buildCorsHeaders(reqOrigin?: string): Record<string, string> {
  const origin = String(reqOrigin || '').trim();
  const extraAllowed = String(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const isAllowed =
    ALLOWED_CORS_EXACT.has(origin) ||
    extraAllowed.includes(origin) ||
    /^https:\/\/[a-z0-9-]+--[a-z0-9-]+\.netlify\.app$/i.test(origin) ||
    /^https:\/\/[a-z0-9-]+\.netlify\.app$/i.test(origin) ||
    /^https:\/\/[a-z0-9.-]+\.muslimhabibi\.com$/i.test(origin);

  return {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    ...(isAllowed ? { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' } : {}),
  };
}

function parsePaytrustVerifyUrl(rawUrl: string): URL | null {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed.replace(/\{reference\}/gi, 'PLACEHOLDER'));
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    if (!parsed.hostname || isPrivateOrLocalHostname(parsed.hostname)) return null;
    return new URL(trimmed);
  } catch {
    return null;
  }
}

export function resolvePaytrustVerifyConfig(): {
  apiKey: string;
  publicKey: string;
  verifyUrl: URL;
  rawTemplate: string;
} | null {
  const rawApiKey = (process.env.PAYTRUST_SECRET_KEY || process.env.PAYTRUST_API_KEY || '').trim();
  const rawPublicKey = (process.env.PAYTRUST_PUBLIC_KEY || '').trim();
  const rawVerifyUrl = (process.env.PAYTRUST_VERIFY_URL || '').trim();

  const parsedVerifyUrl = parsePaytrustVerifyUrl(rawVerifyUrl);
  if (parsedVerifyUrl && rawApiKey) {
    return {
      apiKey: rawApiKey,
      publicKey: rawPublicKey,
      verifyUrl: parsedVerifyUrl,
      rawTemplate: rawVerifyUrl,
    };
  }

  const parsedFromApiKey = parsePaytrustVerifyUrl(rawApiKey);
  if (parsedFromApiKey && rawVerifyUrl && !parsePaytrustVerifyUrl(rawVerifyUrl)) {
    return {
      apiKey: rawVerifyUrl,
      publicKey: rawPublicKey,
      verifyUrl: parsedFromApiKey,
      rawTemplate: rawApiKey,
    };
  }

  return null;
}

export function isWebhookConfigured(): boolean {
  const secret = (process.env.PAYTRUST_WEBHOOK_SECRET || '').trim();
  const rawApiKey = (process.env.PAYTRUST_SECRET_KEY || process.env.PAYTRUST_API_KEY || '').trim();
  return Boolean(secret || (rawApiKey && !/^https?:\/\//i.test(rawApiKey)));
}

export function isValidPaytrustAmount(
  rawPaidAmount: unknown,
  expectedUsd: number,
  currencyHint?: unknown
): boolean {
  if (rawPaidAmount === undefined || rawPaidAmount === null || String(rawPaidAmount).trim() === '') {
    return true;
  }
  const cleaned = Number(String(rawPaidAmount).replace(/[^0-9.-]/g, ''));
  if (!Number.isFinite(cleaned) || cleaned <= 0) {
    return false;
  }
  const currency = String(currencyHint || '').trim().toUpperCase();
  if (currency === 'UGX' || (!currency && cleaned >= 5000)) {
    const minUgx = expectedUsd >= 15 ? 60000 : 9000;
    return cleaned >= minUgx;
  }
  if (cleaned >= 100 && cleaned % 100 === 0 && cleaned >= expectedUsd * 100 - 25) {
    return true;
  }
  return cleaned >= expectedUsd - 0.25;
}

export const PAYTRUST_PAID_STATUSES = new Set([
  'paid',
  'success',
  'succeeded',
  'successful',
  'completed',
  'approved',
  'captured',
  'confirmed',
]);

export const PAYTRUST_FAILED_STATUSES = new Set([
  'failed',
  'fail',
  'declined',
  'rejected',
  'error',
  'expired',
  'voided',
  'reversed',
  'unpaid',
  'not_paid',
  'incomplete',
]);

export const PAYTRUST_CANCELLED_STATUSES = new Set([
  'cancelled',
  'canceled',
  'cancel',
  'abandoned',
]);

export const PAYTRUST_PENDING_STATUSES = new Set([
  'pending',
  'processing',
  'initiated',
  'created',
  'open',
  'waiting',
]);

export async function verifyPaytrustRemoteTransaction(
  referenceOrToken: string,
  expectedAmountUsd?: number,
  options?: { allowNotFoundAsPending?: boolean }
): Promise<{
  verified: boolean;
  pending: boolean;
  failed?: boolean;
  transactionId?: string;
  message?: string;
}> {
  const config = resolvePaytrustVerifyConfig();
  if (!config || !referenceOrToken) {
    return { verified: false, pending: true };
  }
  try {
    let targetUrl: URL;
    if (/\{reference\}/i.test(config.rawTemplate)) {
      targetUrl = new URL(
        config.rawTemplate.replace(/\{reference\}/gi, encodeURIComponent(referenceOrToken))
      );
    } else {
      targetUrl = new URL(config.verifyUrl.toString());
      targetUrl.searchParams.set('reference', referenceOrToken);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const requestHeaders: Record<string, string> = {
      'X-Secret-Key': config.apiKey,
      Authorization: `Bearer ${config.apiKey}`,
      'x-api-key': config.apiKey,
      Accept: 'application/json',
    };
    if (config.publicKey) {
      requestHeaders['X-Public-Key'] = config.publicKey;
    }
    const verifyResp = await fetch(targetUrl.toString(), {
      headers: requestHeaders,
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!verifyResp.ok) {
      if (verifyResp.status === 404 || verifyResp.status === 400 || verifyResp.status === 422) {
        return {
          verified: false,
          pending: true,
          failed: false,
          message: options?.allowNotFoundAsPending
            ? 'PayTrust has not settled this transaction yet. Waiting for confirmation before Premium activates.'
            : 'PayTrust could not verify that reference yet. Please double-check your receipt ID or try again shortly.',
        };
      }
      return { verified: false, pending: true };
    }
    const verifyData: any = await verifyResp.json();
    const nested = verifyData?.data || verifyData?.transaction || verifyData?.payment || {};
    const rawStatus = String(
      verifyData?.status ||
        verifyData?.payment_status ||
        nested?.status ||
        nested?.payment_status ||
        nested?.state ||
        ''
    )
      .trim()
      .toLowerCase();
    const paidFlag = verifyData?.paid === true || nested?.paid === true;
    const failedFlag = verifyData?.paid === false || nested?.paid === false;

    if (!failedFlag && (paidFlag || PAYTRUST_PAID_STATUSES.has(rawStatus))) {
      const reportedAmount =
        verifyData?.amount ?? nested?.amount ?? nested?.paid_amount ?? verifyData?.paid_amount;
      const reportedCurrency = verifyData?.currency ?? nested?.currency;
      if (expectedAmountUsd && !isValidPaytrustAmount(reportedAmount, expectedAmountUsd, reportedCurrency)) {
        return {
          verified: false,
          pending: false,
          failed: true,
          message:
            'PayTrust reported a payment amount that does not match this plan. Premium was not activated.',
        };
      }
      const txnId = String(
        verifyData?.transaction_id ||
          verifyData?.payment_id ||
          nested?.transaction_id ||
          nested?.payment_id ||
          nested?.reference ||
          nested?.id ||
          referenceOrToken
      ).trim();
      return { verified: true, pending: false, failed: false, transactionId: txnId };
    }

    if (
      failedFlag ||
      PAYTRUST_FAILED_STATUSES.has(rawStatus) ||
      PAYTRUST_CANCELLED_STATUSES.has(rawStatus)
    ) {
      return {
        verified: false,
        pending: false,
        failed: true,
        message:
          'PayTrust confirmed this payment was not completed, failed, or declined. Premium was not activated.',
      };
    }

    return {
      verified: false,
      pending: true,
      failed: false,
      message:
        'PayTrust reports this transaction is still pending confirmation. Premium has not been activated yet.',
    };
  } catch (err) {
    console.warn('Netlify PayTrust verify API warning:', err);
    return { verified: false, pending: true };
  }
}

export async function markCheckoutSessionPaid(
  session: CheckoutSessionRecord,
  transactionId: string,
  verifiedBy: string
): Promise<CheckoutSessionRecord> {
  if (session.status === 'paid' && session.activatedAt && session.expiresAt) {
    return session;
  }
  const now = new Date();
  const expiresDate = new Date(now.getTime() + session.daysGranted * 24 * 60 * 60 * 1000);
  session.status = 'paid';
  session.transactionId = transactionId;
  session.rejectionReason = undefined;
  session.activatedAt = now.toISOString();
  session.expiresAt = expiresDate.toISOString();
  session.verifiedBy = verifiedBy;
  session.updatedAt = Date.now();
  await saveCheckoutSession(session);
  if (transactionId) {
    await markTransactionRefUsed(transactionId, session.checkoutToken);
  }
  return session;
}

export async function markCheckoutSessionNotPaid(
  session: CheckoutSessionRecord,
  nextStatus: 'failed' | 'cancelled',
  reason?: string,
  opts?: { allowOverridePaid?: boolean; reviewedBy?: string }
): Promise<CheckoutSessionRecord> {
  if (session.status === 'paid' && !opts?.allowOverridePaid) {
    return session;
  }
  if (session.status === 'paid' && opts?.allowOverridePaid && session.transactionId) {
    await releaseTransactionRef(session.transactionId);
  }
  session.status = nextStatus;
  if (reason) {
    session.rejectionReason = String(reason).slice(0, 240);
  }
  if (opts?.reviewedBy) {
    session.reviewedBy = opts.reviewedBy;
    session.reviewedAt = new Date().toISOString();
    session.verifiedBy = `admin_paytrust_rejected:${opts.reviewedBy}`;
  }
  if (opts?.allowOverridePaid) {
    session.activatedAt = undefined;
    session.expiresAt = undefined;
  }
  session.updatedAt = Date.now();
  await saveCheckoutSession(session);
  return session;
}

let cachedCerts: Record<string, string> | null = null;
let cachedCertsExpiry = 0;

async function getFirebasePublicCerts(forceRefresh = false): Promise<Record<string, string> | null> {
  if (!forceRefresh && cachedCerts && cachedCertsExpiry > Date.now()) {
    return cachedCerts;
  }
  try {
    const resp = await fetch(FIREBASE_CERTS_URL);
    if (!resp.ok) return cachedCerts;
    const data = (await resp.json()) as Record<string, string>;
    if (data && typeof data === 'object') {
      cachedCerts = data;
      const cacheControl = resp.headers.get('cache-control') || '';
      const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
      const maxAgeMs = maxAgeMatch ? Math.max(60, Number(maxAgeMatch[1])) * 1000 : 3_600_000;
      cachedCertsExpiry = Date.now() + maxAgeMs;
      return cachedCerts;
    }
  } catch {}
  return cachedCerts;
}

export async function verifyAdminFromAuthHeader(
  authHeader?: string
): Promise<{ uid: string; email?: string; isAdmin: boolean } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3 || parts.some((p) => !p || !/^[A-Za-z0-9_-]+$/.test(p))) {
    return null;
  }
  const [encodedHeader, encodedPayload, encodedSig] = parts;
  let header: any;
  let payload: any;
  try {
    header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8'));
    payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
  if (!header || header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    return null;
  }
  let certs = await getFirebasePublicCerts(false);
  if (!certs || !Object.prototype.hasOwnProperty.call(certs, header.kid)) {
    certs = await getFirebasePublicCerts(true);
  }
  if (!certs || !Object.prototype.hasOwnProperty.call(certs, header.kid)) {
    return null;
  }
  try {
    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${encodedHeader}.${encodedPayload}`);
    verifier.end();
    if (!verifier.verify(certs[header.kid], Buffer.from(encodedSig, 'base64url'))) {
      return null;
    }
  } catch {
    return null;
  }
  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;
  if (!payload || typeof payload !== 'object') return null;
  if (payload.aud !== FIREBASE_PROJECT_ID) return null;
  if (payload.iss !== expectedIssuer) return null;
  if (typeof payload.sub !== 'string' || !payload.sub.trim() || payload.sub.length > 128) return null;
  if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp) || payload.exp <= nowSec - 30) {
    return null;
  }
  if (typeof payload.iat !== 'number' || !Number.isFinite(payload.iat) || payload.iat > nowSec + 300) {
    return null;
  }
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : undefined;
  const emailVerified = payload.email_verified === true;
  const isAdmin = Boolean(emailVerified && email && ADMIN_EMAILS.has(email));
  return { uid: payload.sub.trim(), email, isAdmin };
}
