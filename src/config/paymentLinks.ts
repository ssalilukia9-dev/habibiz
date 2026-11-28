/**
 * Aloha Sanctuary Official Payment Links
 *
 * Upper Link ($21 USD): VIP All-Access Pass (365 Days) -> https://paytrust.wrst.app/pay/5YLT0YCVWC
 * Lower Link ($3 USD): Standard Annual Pass (365 Days) -> https://paytrust.wrst.app/pay/7K07ITTQV3
 */

export interface PaymentLinkConfig {
  id: 'vip' | 'standard';
  tier: 'vip_yearly' | 'standard_annual';
  title: string;
  shortTitle: string;
  price: string;
  amount: number;
  currency: string;
  period: string;
  daysGranted: number;
  url: string;
  linkCode: string;
  hasanatBonus: number;
  badge: string;
  description: string;
}

export const PAYMENT_LINKS: {
  vip: PaymentLinkConfig;
  standard: PaymentLinkConfig;
} = {
  // Upper Link - $21.00 USD
  vip: {
    id: 'vip',
    tier: 'vip_yearly',
    title: 'VIP All-Access Pass (365 Days)',
    shortTitle: 'VIP Pass',
    price: '$21.00',
    amount: 21.0,
    currency: 'USD',
    period: '/ 365 Days',
    daysGranted: 365,
    url: 'https://paytrust.wrst.app/pay/5YLT0YCVWC',
    linkCode: '5YLT0YCVWC',
    hasanatBonus: 7500,
    badge: '365 DAYS VIP',
    description: 'Comprehensive spiritual power suite • AI Tajweed & 4K Streams • 365 Days VIP',
  },
  // Lower Link - $3.00 USD
  standard: {
    id: 'standard',
    tier: 'standard_annual',
    title: 'Standard Sanctuary Pass (365 Days)',
    shortTitle: 'Standard Pass',
    price: '$3.00',
    amount: 3.0,
    currency: 'USD',
    period: '/ 365 Days',
    daysGranted: 365,
    url: 'https://paytrust.wrst.app/pay/7K07ITTQV3',
    linkCode: '7K07ITTQV3',
    hasanatBonus: 1000,
    badge: 'STANDARD PASS',
    description: 'Essential spiritual devotion suite • Ad-free & Audio Library • 365 Days Access',
  },
};

export function resolvePlanConfig(input: {
  amount?: number | string | null;
  plan?: string | null;
  tier?: string | null;
  linkId?: string | null;
  defaultPlan?: 'vip' | 'standard';
}): PaymentLinkConfig {
  // 1. Explicit USD amount always takes top priority ($3 vs $21)
  if (input.amount !== undefined && input.amount !== null && String(input.amount).trim() !== '') {
    const cleaned = String(input.amount).replace(/[^0-9.]/g, '');
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed) && parsed > 0) {
      if (parsed === 3 || parsed === 300 || (parsed < 15 && parsed !== 21)) {
        return PAYMENT_LINKS.standard;
      }
      if (parsed === 21 || parsed === 2100 || parsed >= 15) {
        return PAYMENT_LINKS.vip;
      }
    }
  }

  // 2. PayTrust link code match
  const linkVal = String(input.linkId || '').toUpperCase();
  if (linkVal.includes(PAYMENT_LINKS.vip.linkCode)) return PAYMENT_LINKS.vip;
  if (linkVal.includes(PAYMENT_LINKS.standard.linkCode)) return PAYMENT_LINKS.standard;

  // 3. Explicit plan/tier identifier match
  const candidates = [input.plan, input.tier]
    .filter(Boolean)
    .map((v) => String(v).trim().toLowerCase());

  for (const c of candidates) {
    if (
      c === 'vip' ||
      c === 'vip_monthly' ||
      c === 'vip_yearly' ||
      c === 'vip_365' ||
      c === '21' ||
      c === '21.00' ||
      c.includes('vip')
    ) {
      return PAYMENT_LINKS.vip;
    }
    if (
      c === 'standard' ||
      c === 'standard_annual' ||
      c === 'standard_3' ||
      c === 'monthly' ||
      c === 'annual' ||
      c === '3' ||
      c === '3.00' ||
      c.includes('standard')
    ) {
      return PAYMENT_LINKS.standard;
    }
  }

  return input.defaultPlan === 'vip' ? PAYMENT_LINKS.vip : PAYMENT_LINKS.standard;
}

export const getPaymentLinkByPlan = (
  plan: 'monthly' | 'vip_monthly' | 'annual' | 'vip' | 'standard' | 'standard_annual' | 'vip_yearly' | string
): PaymentLinkConfig => {
  return resolvePlanConfig({ plan, defaultPlan: 'standard' });
};

export function isVipPlanTier(tier?: string | null, paidAmount?: number | string | null): boolean {
  if (paidAmount !== undefined && paidAmount !== null && String(paidAmount).trim() !== '') {
    const num = Number(paidAmount);
    if (Number.isFinite(num) && num > 0) {
      if (num === 3 || num === 300 || num < 15) return false;
      if (num === 21 || num === 2100 || num >= 15) return true;
    }
  }
  const lower = String(tier || '').toLowerCase();
  return (
    lower.includes('vip') ||
    lower.includes('lifetime') ||
    lower.includes('unlimited') ||
    lower.includes('master')
  );
}

export const PENDING_CHECKOUT_KEY = 'sanctuary_pending_checkout';

/**
 * Initiates direct redirect to PayTrust and stores pending checkout metadata
 * so returning via redirect automatically activates the exact $3 or $21 plan.
 */
export function redirectToPayTrust(
  plan: 'monthly' | 'vip_monthly' | 'annual' | 'vip' | 'standard' | 'standard_annual' | 'vip_yearly' | string
): void {
  const config = getPaymentLinkByPlan(plan);
  const checkoutToken = `chk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  try {
    const pendingData = {
      planId: config.id,
      amount: config.amount,
      price: config.price,
      title: config.title,
      tier: config.tier,
      hasanatBonus: config.hasanatBonus,
      daysGranted: config.daysGranted,
      checkoutToken,
      initiatedAt: Date.now(),
      status: 'pending',
    };
    localStorage.setItem(PENDING_CHECKOUT_KEY, JSON.stringify(pendingData));
  } catch (e) {
    console.warn('Could not save pending checkout:', e);
  }

  const origin = window.location.origin;
  const safeOrigin =
    origin.startsWith('https://') || origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1')
      ? origin
      : 'https://ais-dev-p6nimnue2dep6nfjkp4jd6-520387765455.europe-west2.run.app';

  const returnParams = new URLSearchParams({
    payment: 'success',
    paytrust: 'success',
    plan: config.id,
    tier: config.tier,
    amount: String(config.amount),
    checkout_token: checkoutToken,
  }).toString();

  const successReturnUrl = `${safeOrigin}/?${returnParams}`;
  const cancelReturnUrl = `${safeOrigin}/?payment=cancelled`;

  const destination = new URL(config.url);
  if (destination.protocol !== 'https:' || destination.hostname !== 'paytrust.wrst.app') {
    throw new Error('Invalid payment destination');
  }
  destination.searchParams.set('redirect_url', successReturnUrl);
  destination.searchParams.set('return_url', successReturnUrl);
  destination.searchParams.set('success_url', successReturnUrl);
  destination.searchParams.set('cancel_url', cancelReturnUrl);
  destination.searchParams.set('amount', String(config.amount));
  destination.searchParams.set('plan', config.id);

  window.location.href = destination.toString();
}
