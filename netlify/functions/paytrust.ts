import crypto from 'node:crypto';
import type { Handler, HandlerEvent } from '@netlify/functions';
import {
  buildCorsHeaders,
  escapeHtml,
  getCheckoutSession,
  isPrivateOrLocalHostname,
  isTransactionRefUsed,
  isValidPaytrustAmount,
  isWebhookConfigured,
  listCheckoutSessions,
  markCheckoutSessionNotPaid,
  markCheckoutSessionPaid,
  PAYTRUST_CANCELLED_STATUSES,
  PAYTRUST_FAILED_STATUSES,
  PAYTRUST_PAID_STATUSES,
  PAYTRUST_PENDING_STATUSES,
  resolveCheckoutPlan,
  resolvePaytrustVerifyConfig,
  sanitizeWebReturnOrigin,
  saveCheckoutSession,
  timingSafeMatch,
  verifyAdminFromAuthHeader,
  verifyPaytrustRemoteTransaction,
  type CheckoutSessionRecord,
} from './_paytrust';

function getHeader(event: HandlerEvent, name: string): string {
  const target = name.toLowerCase();
  const headers = event.headers || {};
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target && typeof v === 'string') {
      return v;
    }
  }
  return '';
}

function getRawBodyBuffer(event: HandlerEvent): Buffer {
  if (!event.body) return Buffer.alloc(0);
  return event.isBase64Encoded
    ? Buffer.from(event.body, 'base64')
    : Buffer.from(event.body, 'utf8');
}

function parseJsonBody(event: HandlerEvent): Record<string, any> {
  try {
    const raw = getRawBodyBuffer(event).toString('utf8');
    if (!raw.trim()) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function parseFormOrJsonBody(event: HandlerEvent): Record<string, any> {
  const contentType = getHeader(event, 'content-type').toLowerCase();
  const raw = getRawBodyBuffer(event).toString('utf8');
  if (!raw.trim()) return {};
  if (contentType.includes('application/x-www-form-urlencoded')) {
    const params = new URLSearchParams(raw);
    const out: Record<string, string> = {};
    params.forEach((v, k) => {
      out[k] = v;
    });
    return out;
  }
  return parseJsonBody(event);
}

function extractRoutePath(event: HandlerEvent): string {
  const candidates = [
    event.path || '',
    (() => {
      try {
        return event.rawUrl ? new URL(event.rawUrl).pathname : '';
      } catch {
        return '';
      }
    })(),
    getHeader(event, 'x-original-url').split('?')[0],
  ];
  for (const c of candidates) {
    if (c.includes('/api/payments/')) {
      return c.slice(c.indexOf('/api/payments/')).replace(/\/+$/, '');
    }
    if (c.includes('/.netlify/functions/paytrust/')) {
      return `/api/payments/${c.slice(c.indexOf('/.netlify/functions/paytrust/') + '/.netlify/functions/paytrust/'.length)}`.replace(/\/+$/, '');
    }
  }
  return (event.path || '').replace(/\/+$/, '');
}

function resolvePublicOrigin(event: HandlerEvent): string {
  const isPreviewHost = (value: string) => {
    try {
      const parsed = new URL(value.startsWith('http') ? value : `https://${value}`);
      return /^ais-(dev|pre)-/i.test(parsed.hostname) || isPrivateOrLocalHostname(parsed.hostname);
    } catch {
      return true;
    }
  };
  const configured = String(
    process.env.APP_URL || process.env.VITE_PRODUCTION_API_URL || process.env.PUBLIC_BACKEND_URL || ''
  )
    .trim()
    .replace(/\/+$/, '');
  if (configured && /^https?:\/\//i.test(configured) && !isPreviewHost(configured)) {
    return configured;
  }
  const proto = (getHeader(event, 'x-forwarded-proto') || 'https').split(',')[0].trim();
  const host = (getHeader(event, 'x-forwarded-host') || getHeader(event, 'host')).split(',')[0].trim();
  const hostOnly = host.replace(/:\d+$/, '');
  if (hostOnly && !isPreviewHost(hostOnly)) {
    return `${proto}://${host}`;
  }
  return 'https://habibi-hub.netlify.app';
}

function jsonResp(statusCode: number, headers: Record<string, string>, payload: unknown) {
  return {
    statusCode,
    headers,
    body: JSON.stringify(payload),
  };
}

export const handler: Handler = async (event) => {
  const corsHeaders = buildCorsHeaders(getHeader(event, 'origin'));
  const method = (event.httpMethod || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders, body: '' };
  }

  const route = extractRoutePath(event);
  const query = event.queryStringParameters || {};

  // 1. GET /api/payments/status
  if (method === 'GET' && route === '/api/payments/status') {
    return jsonResp(200, corsHeaders, {
      gateway: 'paytrust',
      runtime: 'netlify-functions',
      paytrust: {
        verifyApiConfigured: Boolean(resolvePaytrustVerifyConfig()),
        webhookConfigured: isWebhookConfigured(),
        callbackPath: '/api/payments/paytrust-callback',
        webhookPath: '/api/payments/paytrust-webhook',
      },
    });
  }

  // 2. POST /api/payments/checkout-session
  if (method === 'POST' && route === '/api/payments/checkout-session') {
    const body = parseJsonBody(event);
    const { checkoutToken, planId, amount, uid, email, platform, returnOrigin } = body;
    if (!checkoutToken || typeof checkoutToken !== 'string') {
      return jsonResp(400, corsHeaders, { error: 'checkoutToken is required' });
    }
    const plan = resolveCheckoutPlan(amount, planId);
    const safeReturnOrigin =
      sanitizeWebReturnOrigin(returnOrigin) ||
      sanitizeWebReturnOrigin(getHeader(event, 'origin')) ||
      undefined;
    const record: CheckoutSessionRecord = {
      checkoutToken: checkoutToken.trim().slice(0, 128),
      planId: plan.planId,
      tier: plan.tier,
      amount: plan.amount,
      daysGranted: plan.daysGranted,
      hasanatBonus: plan.hasanatBonus,
      uid: typeof uid === 'string' && uid.trim() ? uid.trim().slice(0, 128) : undefined,
      email: typeof email === 'string' && email.trim() ? email.trim().toLowerCase().slice(0, 254) : undefined,
      platform: platform === 'apk' ? 'apk' : 'web',
      returnOrigin: safeReturnOrigin,
      status: 'pending',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await saveCheckoutSession(record);
    return jsonResp(200, corsHeaders, { success: true, session: record });
  }

  // 3. GET /api/payments/checkout-status
  if (method === 'GET' && route === '/api/payments/checkout-status') {
    const token = String(query.token || '').trim();
    const uidHint = String(query.uid || '').trim();
    const emailHint = String(query.email || '').trim().toLowerCase();
    if (!token && !uidHint && !emailHint) {
      return jsonResp(400, corsHeaders, {
        found: false,
        paid: false,
        activated: false,
        status: 'pending',
        error: 'token is required',
      });
    }
    let session = token ? await getCheckoutSession(token) : null;
    if ((!session || session.status !== 'paid') && (uidHint || emailHint)) {
      const recentCutoff = Date.now() - 24 * 60 * 60 * 1000;
      const allSessions = await listCheckoutSessions(250);
      const matchesCaller = (s: CheckoutSessionRecord) =>
        uidHint ? s.uid === uidHint : Boolean(emailHint && s.email === emailHint);
      const paidMatch = allSessions.find(
        (s) => s.status === 'paid' && s.updatedAt >= recentCutoff && matchesCaller(s)
      );
      if (paidMatch) {
        session = paidMatch;
      }
    }
    if (!session) {
      return jsonResp(200, corsHeaders, {
        found: false,
        paid: false,
        activated: false,
        status: 'pending',
      });
    }
    if (session.status === 'pending' && resolvePaytrustVerifyConfig()) {
      const remoteCheck = await verifyPaytrustRemoteTransaction(
        session.submittedTransactionId || session.transactionId || token || session.checkoutToken,
        session.amount,
        { allowNotFoundAsPending: true }
      );
      if (remoteCheck.verified) {
        session = await markCheckoutSessionPaid(
          session,
          remoteCheck.transactionId || `PT-${session.checkoutToken.slice(-10).toUpperCase()}`,
          'paytrust_api_verify'
        );
      } else if (remoteCheck.failed) {
        session = await markCheckoutSessionNotPaid(session, 'failed', remoteCheck.message);
      }
    }
    const isPaid = session.status === 'paid';
    return jsonResp(200, corsHeaders, {
      found: true,
      paid: isPaid,
      activated: isPaid,
      uid: session.uid || undefined,
      status: session.status,
      planId: session.planId,
      tier: session.tier,
      amount: session.amount,
      daysGranted: session.daysGranted,
      hasanatBonus: session.hasanatBonus,
      activatedAt: isPaid ? session.activatedAt : undefined,
      expiresAt: isPaid ? session.expiresAt : undefined,
      transactionId: isPaid ? session.transactionId : undefined,
      submittedTransactionId: session.submittedTransactionId || undefined,
      verifiedBy: isPaid ? session.verifiedBy : undefined,
      rejectionReason: !isPaid ? session.rejectionReason : undefined,
      message: !isPaid
        ? session.rejectionReason ||
          (session.status === 'cancelled'
            ? 'PayTrust checkout was cancelled. Premium was not activated.'
            : session.status === 'failed'
              ? 'PayTrust did not confirm this payment. Premium was not activated.'
              : session.submittedTransactionId
                ? 'Receipt submitted — waiting for PayTrust confirmation before Premium activates.'
                : 'Awaiting PayTrust confirmation before Premium activates.')
        : 'PayTrust payment confirmed. Premium is active.',
    });
  }

  // 4. POST /api/payments/confirm-checkout
  if (method === 'POST' && route === '/api/payments/confirm-checkout') {
    const body = parseJsonBody(event);
    const cleanToken = String(body.checkoutToken || '').trim();
    const cleanTxn = String(body.transactionId || '').trim();
    const cleanAction = String(body.action || '').trim().toLowerCase();

    const session = cleanToken ? await getCheckoutSession(cleanToken) : null;
    if (!session) {
      return jsonResp(404, corsHeaders, {
        success: false,
        paid: false,
        activated: false,
        status: 'failed',
        message: 'Checkout session not found. Premium package was not activated.',
      });
    }

    if (session.status === 'paid') {
      return jsonResp(200, corsHeaders, {
        success: true,
        paid: true,
        activated: true,
        uid: session.uid || undefined,
        status: 'paid',
        planId: session.planId,
        tier: session.tier,
        amount: session.amount,
        daysGranted: session.daysGranted,
        hasanatBonus: session.hasanatBonus,
        activatedAt: session.activatedAt,
        expiresAt: session.expiresAt,
        transactionId: session.transactionId,
        message: 'PayTrust payment confirmed. Premium is active.',
      });
    }

    if (cleanAction === 'cancel') {
      await markCheckoutSessionNotPaid(
        session,
        'cancelled',
        'Checkout cancelled before PayTrust confirmation.'
      );
      return jsonResp(200, corsHeaders, {
        success: false,
        paid: false,
        activated: false,
        status: 'cancelled',
        message: 'PayTrust checkout cancelled. Premium was not activated.',
      });
    }

    if (session.status === 'cancelled' || (session.status === 'failed' && session.reviewedBy)) {
      return jsonResp(200, corsHeaders, {
        success: false,
        paid: false,
        activated: false,
        status: session.status,
        rejectionReason: session.rejectionReason,
        message:
          session.rejectionReason ||
          'This PayTrust checkout was not confirmed or was cancelled. Premium package was not activated.',
      });
    }

    if (!cleanTxn || !/^[A-Za-z0-9._:-]{6,128}$/.test(cleanTxn)) {
      return jsonResp(200, corsHeaders, {
        success: false,
        paid: false,
        activated: false,
        status: session.status,
        message: 'Please enter a valid PayTrust transaction / receipt reference (6+ letters or digits).',
      });
    }

    if (await isTransactionRefUsed(cleanTxn)) {
      return jsonResp(409, corsHeaders, {
        success: false,
        paid: false,
        activated: false,
        status: session.status,
        message: 'This transaction reference has already been used.',
      });
    }

    if (session.status === 'failed' && !session.reviewedBy) {
      session.status = 'pending';
      session.rejectionReason = undefined;
    }
    session.submittedTransactionId = cleanTxn;
    session.submittedAt = new Date().toISOString();
    session.updatedAt = Date.now();
    await saveCheckoutSession(session);

    if (resolvePaytrustVerifyConfig()) {
      const remoteCheck = await verifyPaytrustRemoteTransaction(cleanTxn, session.amount);
      if (remoteCheck.verified) {
        const paidSession = await markCheckoutSessionPaid(
          session,
          remoteCheck.transactionId || cleanTxn,
          'paytrust_api_verify'
        );
        return jsonResp(200, corsHeaders, {
          success: true,
          paid: true,
          activated: true,
          uid: paidSession.uid || undefined,
          status: paidSession.status,
          planId: paidSession.planId,
          tier: paidSession.tier,
          amount: paidSession.amount,
          daysGranted: paidSession.daysGranted,
          hasanatBonus: paidSession.hasanatBonus,
          activatedAt: paidSession.activatedAt,
          expiresAt: paidSession.expiresAt,
          transactionId: paidSession.transactionId,
          message: 'PayTrust verified your payment! Premium is now active.',
        });
      }
      if (remoteCheck.failed) {
        await markCheckoutSessionNotPaid(session, 'failed', remoteCheck.message);
        return jsonResp(200, corsHeaders, {
          success: false,
          paid: false,
          activated: false,
          status: 'failed',
          rejectionReason: remoteCheck.message,
          message:
            remoteCheck.message ||
            'PayTrust reports this payment failed or was not paid. Premium package was not activated.',
        });
      }
      return jsonResp(200, corsHeaders, {
        success: false,
        paid: false,
        activated: false,
        status: 'pending',
        receiptSubmitted: true,
        submittedTransactionId: cleanTxn,
        message:
          remoteCheck.message ||
          'Receipt recorded. PayTrust has not confirmed payment yet, so Premium is not active yet.',
      });
    }

    return jsonResp(200, corsHeaders, {
      success: false,
      paid: false,
      activated: false,
      status: 'pending',
      receiptSubmitted: true,
      submittedTransactionId: cleanTxn,
      message:
        'Receipt reference recorded! Waiting for PayTrust confirmation — Premium will activate automatically once confirmed (or stay locked if not confirmed).',
    });
  }

  // 5. GET|POST /api/payments/paytrust-callback
  if ((method === 'GET' || method === 'POST') && route === '/api/payments/paytrust-callback') {
    const bodyParams = method === 'POST' ? parseFormOrJsonBody(event) : {};
    const q: Record<string, any> = { ...query, ...bodyParams };
    const checkoutToken = String(
      q.checkout_token || q.reference || q.client_reference_id || q.session_id || ''
    ).trim();
    const callbackStage = String(q.callback_stage || '').trim().toLowerCase();
    const paidFlag = String(q.paid ?? '').trim().toLowerCase();
    const platform = q.platform === 'apk' ? 'apk' : 'web';
    const gatewayTxnRef = String(
      q.transaction_id || q.payment_id || q.tx_ref || q.trx_id || q.receipt_id || q.order_id || ''
    ).trim();
    const hasDistinctGatewayTxn =
      Boolean(gatewayTxnRef) &&
      gatewayTxnRef !== checkoutToken &&
      /^[A-Za-z0-9._:-]{6,128}$/.test(gatewayTxnRef);
    const txnRef = hasDistinctGatewayTxn
      ? gatewayTxnRef
      : checkoutToken
        ? `PT-${checkoutToken.slice(-10).toUpperCase()}`
        : `PT-${Date.now()}`;

    let session = checkoutToken ? await getCheckoutSession(checkoutToken) : null;
    const uidHint = typeof q.uid === 'string' ? q.uid.trim() : undefined;
    const emailHint = typeof q.email === 'string' ? q.email.trim().toLowerCase() : undefined;
    if (session) {
      if (!session.uid && uidHint) session.uid = uidHint;
      if (!session.email && emailHint) session.email = emailHint;
    }

    const plan = resolveCheckoutPlan(session?.amount ?? q.amount, session?.planId ?? q.plan);
    const allStatuses = [q.status, q.payment_status, q.payment, q.state, q.result, q.event]
      .map((v) => String(v || '').trim().toLowerCase())
      .filter(Boolean);

    const hasFailedSignal =
      allStatuses.some((s) => PAYTRUST_FAILED_STATUSES.has(s)) ||
      callbackStage === 'failed' ||
      paidFlag === 'false' ||
      paidFlag === '0' ||
      Boolean(q.error || q.error_code || q.failure_reason);
    const hasCancelledSignal =
      allStatuses.some((s) => PAYTRUST_CANCELLED_STATUSES.has(s)) || callbackStage === 'cancel';
    const hasPendingSignal = allStatuses.some((s) => PAYTRUST_PENDING_STATUSES.has(s));
    const hasExplicitPaidSignal =
      (allStatuses.some((s) => PAYTRUST_PAID_STATUSES.has(s)) ||
        paidFlag === 'true' ||
        paidFlag === '1') &&
      !hasFailedSignal &&
      !hasCancelledSignal &&
      !hasPendingSignal;

    let finalStatus: 'paid' | 'failed' | 'cancelled' | 'pending' = 'failed';
    let shouldActivate = false;
    let callbackMessage = 'Payment was not completed. Premium package was not activated.';

    if (!session) {
      finalStatus = hasCancelledSignal ? 'cancelled' : 'failed';
      shouldActivate = false;
      callbackMessage = 'No active app checkout session was found. Premium package was not activated.';
    } else if (session.status === 'paid' && session.activatedAt) {
      finalStatus = 'paid';
      shouldActivate = true;
      callbackMessage = 'Payment verified. Returning to Habibi Sanctuary to activate your Premium package.';
    } else if (hasFailedSignal) {
      session = await markCheckoutSessionNotPaid(
        session,
        'failed',
        String(q.failure_reason || q.error || 'PayTrust payment failed or was declined.')
      );
      finalStatus = 'failed';
      callbackMessage = 'PayTrust payment failed or was not paid. Premium package was not activated.';
    } else if (hasCancelledSignal) {
      session = await markCheckoutSessionNotPaid(
        session,
        'cancelled',
        'PayTrust checkout was cancelled.'
      );
      finalStatus = 'cancelled';
      callbackMessage = 'PayTrust checkout was cancelled. Premium package was not activated.';
    } else if (resolvePaytrustVerifyConfig()) {
      const remoteCheck = await verifyPaytrustRemoteTransaction(
        hasDistinctGatewayTxn ? gatewayTxnRef : checkoutToken,
        session.amount,
        { allowNotFoundAsPending: true }
      );
      if (remoteCheck.verified) {
        session = await markCheckoutSessionPaid(
          session,
          remoteCheck.transactionId || txnRef,
          'paytrust_api_verify'
        );
        finalStatus = 'paid';
        shouldActivate = true;
        callbackMessage = 'PayTrust payment verified. Returning to Habibi Sanctuary to activate your Premium package.';
      } else if (remoteCheck.failed) {
        session = await markCheckoutSessionNotPaid(session, 'failed', remoteCheck.message);
        finalStatus = 'failed';
        callbackMessage =
          remoteCheck.message || 'PayTrust payment failed or was not paid. Premium package was not activated.';
      } else {
        if (hasDistinctGatewayTxn) {
          session.submittedTransactionId = gatewayTxnRef;
          session.submittedAt = new Date().toISOString();
          session.updatedAt = Date.now();
          await saveCheckoutSession(session);
        }
        finalStatus = 'pending';
        callbackMessage =
          remoteCheck.message || 'PayTrust payment is still pending. Premium package was not activated.';
      }
    } else if (hasExplicitPaidSignal || hasPendingSignal || callbackStage === 'return') {
      // Never activate Premium solely from an unsigned browser redirect URL.
      if (hasDistinctGatewayTxn && !(await isTransactionRefUsed(gatewayTxnRef))) {
        session.submittedTransactionId = gatewayTxnRef;
        session.submittedAt = new Date().toISOString();
        session.updatedAt = Date.now();
        await saveCheckoutSession(session);
      }
      finalStatus = 'pending';
      callbackMessage =
        'Awaiting PayTrust confirmation. Your Premium package will activate automatically once PayTrust confirms your payment.';
    } else {
      session = await markCheckoutSessionNotPaid(
        session,
        'failed',
        'PayTrust did not confirm payment on return. Premium was not activated.'
      );
      finalStatus = 'failed';
      callbackMessage = 'Payment was not paid or could not be confirmed by PayTrust. Premium package was not activated.';
    }

    const accept = getHeader(event, 'accept');
    if (accept.includes('application/json') && !accept.includes('text/html')) {
      return jsonResp(200, corsHeaders, {
        success: shouldActivate,
        paid: shouldActivate,
        activated: shouldActivate,
        status: finalStatus,
        checkoutToken,
        plan: session?.planId || plan.planId,
        amount: session?.amount || plan.amount,
        transactionId: shouldActivate ? session?.transactionId || txnRef : undefined,
        message: callbackMessage,
      });
    }

    if (platform === 'apk') {
      const deepLinkParams = new URLSearchParams({
        checkout_token: checkoutToken,
        status: finalStatus,
        paid: shouldActivate ? 'true' : 'false',
        activated: shouldActivate ? 'true' : 'false',
        plan: session?.planId || plan.planId,
        amount: String(session?.amount || plan.amount),
        days: String(session?.daysGranted || plan.daysGranted),
        transaction_id: shouldActivate ? session?.transactionId || txnRef : '',
      }).toString();
      const deepLinkUrl = `sanctuary://payment-return?${deepLinkParams}`;
      const intentUrl = `intent://payment-return?${deepLinkParams}#Intent;scheme=sanctuary;package=com.habibisanctuary.app;end`;
      const heading =
        shouldActivate && finalStatus === 'paid'
          ? 'Payment Verified'
          : finalStatus === 'cancelled'
            ? 'Checkout Cancelled'
            : finalStatus === 'pending'
              ? 'Payment Pending Verification'
              : 'Payment Not Completed';
      const badgeLabel =
        shouldActivate && finalStatus === 'paid'
          ? 'Aurora Pass Active'
          : finalStatus === 'cancelled'
            ? 'Not Activated'
            : 'Payment Not Verified';
      const badgeBg = shouldActivate ? '#ecfdf5' : '#fef2f2';
      const badgeColor = shouldActivate ? '#047857' : '#b91c1c';
      const borderColor = shouldActivate ? '#047857' : '#dc2626';
      const summary =
        shouldActivate && finalStatus === 'paid'
          ? `${plan.planId === 'vip' ? 'VIP Pass ($21.00 / 365 Days)' : 'Standard Pass ($3.00 / 30 Days)'} confirmed. Returning to Habibi Sanctuary...`
          : `${callbackMessage} Returning to Habibi Sanctuary...`;

      return {
        statusCode: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
        },
        body: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(heading)} - Habibi Sanctuary</title>
  <style>
    body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f8fafc; color: #0f172a; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 24px; text-align: center; }
    .card { max-width: 400px; width: 100%; background: #ffffff; border: 1.5px solid ${borderColor}; border-radius: 24px; padding: 28px; box-shadow: 0 20px 50px rgba(15, 23, 42, 0.14); }
    .badge { display: inline-block; padding: 5px 12px; border-radius: 999px; background: ${badgeBg}; color: ${badgeColor}; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 12px; }
    h1 { font-size: 20px; margin: 0 0 10px; color: #0f172a; }
    p { font-size: 14px; line-height: 1.5; color: #334155; margin: 0 0 22px; }
    a.btn { display: inline-block; width: 100%; box-sizing: border-box; padding: 14px 20px; border-radius: 14px; background: linear-gradient(135deg, #047857, #059669); color: #f8fafc; font-weight: 800; text-decoration: none; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em; }
    a.btn-secondary { display: inline-block; width: 100%; box-sizing: border-box; margin-top: 10px; padding: 11px 16px; border-radius: 12px; background: #0f172a; color: #f8fafc; font-weight: 700; text-decoration: none; font-size: 12px; }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">${escapeHtml(badgeLabel)}</div>
    <h1>${escapeHtml(heading)}</h1>
    <p>${escapeHtml(summary)}</p>
    <a class="btn" href="${escapeHtml(deepLinkUrl)}">Return to Habibi Sanctuary</a>
    <a class="btn-secondary" href="${escapeHtml(intentUrl)}">Open App Directly (Android)</a>
  </div>
  <script>
    setTimeout(function () { window.location.replace(${JSON.stringify(deepLinkUrl)}); }, 120);
    setTimeout(function () { if (!document.hidden) { window.location.href = ${JSON.stringify(intentUrl)}; } }, 850);
  </script>
</body>
</html>`,
      };
    }

    const safeReturnOrigin =
      sanitizeWebReturnOrigin(q.return_origin) || sanitizeWebReturnOrigin(session?.returnOrigin);
    const webRedirectParams = new URLSearchParams({
      payment_callback: '1',
      checkout_token: checkoutToken,
      status: finalStatus,
      paid: shouldActivate ? 'true' : 'false',
      activated: shouldActivate ? 'true' : 'false',
      plan: session?.planId || plan.planId,
      amount: String(session?.amount || plan.amount),
      transaction_id: shouldActivate ? session?.transactionId || txnRef : '',
    }).toString();
    const targetUrl = safeReturnOrigin
      ? `${safeReturnOrigin}/?${webRedirectParams}`
      : `/?${webRedirectParams}`;
    return {
      statusCode: 302,
      headers: { Location: targetUrl, 'Cache-Control': 'no-store' },
      body: '',
    };
  }

  // 6. POST /api/payments/paytrust-webhook (and /api/payments/webhook)
  if (
    method === 'POST' &&
    (route === '/api/payments/paytrust-webhook' || route === '/api/payments/webhook')
  ) {
    const secret = (process.env.PAYTRUST_WEBHOOK_SECRET || '').trim();
    const rawApiKey = (process.env.PAYTRUST_SECRET_KEY || process.env.PAYTRUST_API_KEY || '').trim();
    const rawVerifyUrl = (process.env.PAYTRUST_VERIFY_URL || '').trim();
    const apiKey =
      rawApiKey && !/^https?:\/\//i.test(rawApiKey)
        ? rawApiKey
        : rawVerifyUrl && !/^https?:\/\//i.test(rawVerifyUrl)
          ? rawVerifyUrl
          : '';

    if (!secret && !apiKey) {
      return jsonResp(503, corsHeaders, {
        received: false,
        paid: false,
        activated: false,
        error: 'PayTrust webhook authentication is not configured in Netlify Environment Variables.',
      });
    }

    const authHeader = getHeader(event, 'authorization');
    const bearerToken = authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : getHeader(event, 'x-api-key').trim();
    const providedSig = (
      getHeader(event, 'x-paytrust-signature') ||
      getHeader(event, 'x-webhook-signature') ||
      getHeader(event, 'x-signature')
    )
      .replace(/^sha256=/i, '')
      .trim();
    const providedHeaderSecret = (
      getHeader(event, 'x-webhook-secret') ||
      getHeader(event, 'x-paytrust-secret') ||
      getHeader(event, 'x-secret-key')
    ).trim();

    const rawBodyBuf = getRawBodyBuffer(event);
    const body = parseJsonBody(event);

    let sigValid = false;
    const hmacKey = secret || apiKey;
    if (hmacKey && providedSig) {
      const expectedHex = crypto.createHmac('sha256', hmacKey).update(rawBodyBuf).digest('hex');
      const expectedJsonHex = crypto
        .createHmac('sha256', hmacKey)
        .update(JSON.stringify(body))
        .digest('hex');
      sigValid =
        timingSafeMatch(providedSig.toLowerCase(), expectedHex) ||
        timingSafeMatch(providedSig.toLowerCase(), expectedJsonHex);
    }

    const secretHeaderValid =
      Boolean(secret && timingSafeMatch(providedHeaderSecret, secret)) ||
      Boolean(secret && timingSafeMatch(bearerToken, secret));
    const keyValid = Boolean(
      apiKey && (timingSafeMatch(bearerToken, apiKey) || timingSafeMatch(providedHeaderSecret, apiKey))
    );

    if (!sigValid && !secretHeaderValid && !keyValid) {
      return jsonResp(401, corsHeaders, {
        received: false,
        paid: false,
        activated: false,
        error: 'Invalid webhook signature',
      });
    }

    const dataObj = body.data || body.payload || body.transaction || body.payment || body;
    const eventStr = String(
      body.type || body.event || dataObj.status || dataObj.payment_status || dataObj.state || ''
    )
      .trim()
      .toLowerCase();
    const checkoutToken = String(
      dataObj.checkout_token ||
        dataObj.reference ||
        dataObj.client_reference_id ||
        dataObj.session_id ||
        dataObj.metadata?.checkout_token ||
        body.checkout_token ||
        ''
    ).trim();
    const email = String(
      dataObj.customer_email ||
        dataObj.email ||
        dataObj.customer?.email ||
        dataObj.metadata?.email ||
        ''
    )
      .trim()
      .toLowerCase();
    const uid = String(dataObj.uid || dataObj.user_id || dataObj.metadata?.uid || '').trim();
    const txnId = String(
      dataObj.transaction_id ||
        dataObj.payment_id ||
        dataObj.tx_ref ||
        dataObj.receipt_id ||
        dataObj.id ||
        `WH-${Date.now()}`
    ).trim();

    const isFailedEvent =
      dataObj.paid === false ||
      body.paid === false ||
      eventStr.includes('fail') ||
      eventStr.includes('declin') ||
      eventStr.includes('reject') ||
      eventStr.includes('expir') ||
      eventStr.includes('unpaid') ||
      eventStr.includes('not_paid') ||
      eventStr.includes('revers') ||
      eventStr.includes('void') ||
      eventStr.includes('error');
    const isCancelledEvent = eventStr.includes('cancel') || eventStr.includes('abandon');
    const isPaidEvent =
      !isFailedEvent &&
      !isCancelledEvent &&
      (eventStr.includes('paid') ||
        eventStr.includes('success') ||
        eventStr.includes('completed') ||
        eventStr.includes('approved') ||
        eventStr.includes('captured') ||
        eventStr.includes('confirm') ||
        dataObj.paid === true ||
        body.paid === true);

    let targetSession = checkoutToken ? await getCheckoutSession(checkoutToken) : null;
    if (!targetSession) {
      const all = await listCheckoutSessions(250);
      if (txnId) {
        targetSession =
          all.find(
            (s) =>
              s.status === 'pending' &&
              (s.submittedTransactionId === txnId || s.transactionId === txnId)
          ) || null;
      }
      if (!targetSession && (uid || email)) {
        targetSession =
          all.find(
            (s) =>
              s.status === 'pending' && ((uid && s.uid === uid) || (email && s.email === email))
          ) || null;
      }
    }

    if (!targetSession && isPaidEvent && (checkoutToken || email || uid)) {
      const plan = resolveCheckoutPlan(dataObj.amount, dataObj.plan || dataObj.planId || dataObj.tier);
      const synthToken = checkoutToken || `wh_${Date.now()}_${txnId.slice(-8)}`;
      targetSession = {
        checkoutToken: synthToken,
        planId: plan.planId,
        tier: plan.tier,
        amount: plan.amount,
        daysGranted: plan.daysGranted,
        hasanatBonus: plan.hasanatBonus,
        uid: uid || undefined,
        email: email || undefined,
        platform: dataObj.platform === 'apk' ? 'apk' : 'web',
        status: 'pending',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
    }

    if (targetSession && isPaidEvent) {
      const reportedAmount = dataObj.amount ?? dataObj.paid_amount ?? body.amount;
      const reportedCurrency = dataObj.currency ?? body.currency;
      if (!isValidPaytrustAmount(reportedAmount, targetSession.amount, reportedCurrency)) {
        await markCheckoutSessionNotPaid(
          targetSession,
          'failed',
          'PayTrust webhook amount did not match the selected plan price. Premium was not activated.'
        );
        return jsonResp(200, corsHeaders, {
          received: true,
          matched: true,
          paid: false,
          activated: false,
          status: 'failed',
          reason: 'amount_mismatch',
        });
      }
      await markCheckoutSessionPaid(targetSession, txnId, 'paytrust_webhook');
      return jsonResp(200, corsHeaders, {
        received: true,
        matched: true,
        paid: true,
        activated: true,
        status: 'paid',
      });
    }

    if (targetSession && isFailedEvent) {
      await markCheckoutSessionNotPaid(
        targetSession,
        'failed',
        String(dataObj.failure_reason || dataObj.reason || 'PayTrust confirmed payment failed or was declined.')
      );
      return jsonResp(200, corsHeaders, {
        received: true,
        matched: true,
        paid: false,
        activated: false,
        status: 'failed',
      });
    }

    if (targetSession && isCancelledEvent) {
      await markCheckoutSessionNotPaid(
        targetSession,
        'cancelled',
        String(dataObj.reason || 'PayTrust checkout was cancelled.')
      );
      return jsonResp(200, corsHeaders, {
        received: true,
        matched: true,
        paid: false,
        activated: false,
        status: 'cancelled',
      });
    }

    return jsonResp(200, corsHeaders, {
      received: true,
      matched: Boolean(targetSession),
      paid: false,
      activated: false,
      status: targetSession?.status || 'ignored',
    });
  }

  // 7. GET /api/payments/admin/sessions
  if (method === 'GET' && route === '/api/payments/admin/sessions') {
    const caller = await verifyAdminFromAuthHeader(getHeader(event, 'authorization'));
    if (!caller) {
      return jsonResp(401, corsHeaders, { error: 'Authentication required' });
    }
    if (!caller.isAdmin) {
      return jsonResp(403, corsHeaders, { error: 'Admin access required' });
    }
    const sessions = await listCheckoutSessions(250);
    const origin = resolvePublicOrigin(event);
    return jsonResp(200, corsHeaders, {
      sessions,
      summary: {
        total: sessions.length,
        pending: sessions.filter((s) => s.status === 'pending').length,
        paid: sessions.filter((s) => s.status === 'paid').length,
        failed: sessions.filter((s) => s.status === 'failed').length,
        cancelled: sessions.filter((s) => s.status === 'cancelled').length,
      },
      config: {
        verifyApiConfigured: Boolean(resolvePaytrustVerifyConfig()),
        webhookConfigured: isWebhookConfigured(),
        callbackUrl: `${origin}/api/payments/paytrust-callback`,
        webhookUrl: `${origin}/api/payments/paytrust-webhook`,
      },
    });
  }

  // 8. POST /api/payments/admin/review
  if (method === 'POST' && route === '/api/payments/admin/review') {
    const caller = await verifyAdminFromAuthHeader(getHeader(event, 'authorization'));
    if (!caller) {
      return jsonResp(401, corsHeaders, { error: 'Authentication required' });
    }
    if (!caller.isAdmin) {
      return jsonResp(403, corsHeaders, { error: 'Admin access required' });
    }
    const body = parseJsonBody(event);
    const cleanToken = String(body.checkoutToken || '').trim();
    const cleanDecision = String(body.decision || '').trim().toLowerCase();
    if (!cleanToken || cleanToken.length > 128) {
      return jsonResp(400, corsHeaders, { error: 'Valid checkoutToken is required' });
    }
    if (cleanDecision !== 'confirm' && cleanDecision !== 'reject') {
      return jsonResp(400, corsHeaders, { error: "decision must be 'confirm' or 'reject'" });
    }

    const session = await getCheckoutSession(cleanToken);
    if (!session) {
      return jsonResp(404, corsHeaders, { error: 'PayTrust checkout session not found' });
    }
    const reviewerLabel = caller.email || caller.uid;

    if (cleanDecision === 'confirm') {
      const cleanTxn = String(body.transactionId || session.submittedTransactionId || '').trim();
      const finalTxn =
        cleanTxn && /^[A-Za-z0-9._:-]{4,128}$/.test(cleanTxn)
          ? cleanTxn
          : `PT-ADMIN-${session.checkoutToken.slice(-8).toUpperCase()}`;
      session.reviewedBy = reviewerLabel;
      session.reviewedAt = new Date().toISOString();
      const paidSession = await markCheckoutSessionPaid(
        session,
        finalTxn,
        `admin_paytrust_confirmed:${reviewerLabel}`
      );
      return jsonResp(200, corsHeaders, {
        success: true,
        paid: true,
        activated: true,
        session: paidSession,
        message: `PayTrust payment confirmed! ${paidSession.planId === 'vip' ? 'VIP' : 'Standard'} Premium activated.`,
      });
    }

    const rejectReason =
      String(body.reason || '').trim().slice(0, 240) ||
      'PayTrust payment was not confirmed. Premium package was not activated.';
    const rejectedSession = await markCheckoutSessionNotPaid(session, 'failed', rejectReason, {
      allowOverridePaid: true,
      reviewedBy: reviewerLabel,
    });
    return jsonResp(200, corsHeaders, {
      success: true,
      paid: false,
      activated: false,
      session: rejectedSession,
      message: 'PayTrust payment marked NOT CONFIRMED. Premium was not activated.',
    });
  }

  return jsonResp(404, corsHeaders, { error: 'PayTrust payment endpoint not found' });
};
