/**
 * Aloha Sanctuary Official Payment Links
 * 
 * Upper Link ($21 USD): VIP All-Access Pass (365 Days) -> https://paytrust.wrst.app/pay/5YLT0YCVWC
 * Lower Link ($3 USD): Standard Annual Pass (365 Days) -> https://paytrust.wrst.app/pay/7K07ITTQV3
 */

export interface PaymentLinkConfig {
  id: 'vip' | 'standard';
  title: string;
  shortTitle: string;
  price: string;
  amount: number;
  currency: string;
  period: string;
  url: string;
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
    title: 'VIP All-Access Pass (365 Days)',
    shortTitle: 'VIP Pass',
    price: '$21.00',
    amount: 21.00,
    currency: 'USD',
    period: '/ 365 Days',
    url: 'https://paytrust.wrst.app/pay/5YLT0YCVWC',
    hasanatBonus: 7500,
    badge: '365 DAYS VIP',
    description: 'Comprehensive spiritual power suite • AI Tajweed & 4K Streams • 365 Days VIP'
  },
  // Lower Link - $3.00 USD
  standard: {
    id: 'standard',
    title: 'Standard Sanctuary Pass (365 Days)',
    shortTitle: 'Standard Pass',
    price: '$3.00',
    amount: 3.00,
    currency: 'USD',
    period: '/ 365 Days',
    url: 'https://paytrust.wrst.app/pay/7K07ITTQV3',
    hasanatBonus: 1000,
    badge: 'STANDARD PASS',
    description: 'Essential spiritual devotion suite • Ad-free & Audio Library • 365 Days Access'
  }
};

export const getPaymentLinkByPlan = (plan: 'monthly' | 'vip_monthly' | 'annual' | 'vip' | 'standard' | string): PaymentLinkConfig => {
  if (plan === 'vip_monthly' || plan === 'annual' || plan === 'vip' || plan === 'vip_yearly') {
    return PAYMENT_LINKS.vip;
  }
  return PAYMENT_LINKS.standard;
};

export const PENDING_CHECKOUT_KEY = 'sanctuary_pending_checkout';

/**
 * Initiates direct redirect to PayTrust and stores pending checkout metadata
 */
export function redirectToPayTrust(plan: 'monthly' | 'vip_monthly' | 'annual' | 'vip' | 'standard' | string): void {
  const config = getPaymentLinkByPlan(plan);
  
  // Store pending payment in localStorage so app can detect and auto-activate upon return
  try {
    const pendingData = {
      planId: config.id,
      amount: config.amount,
      price: config.price,
      title: config.title,
      tier: config.id === 'vip' ? 'vip_yearly' : 'annual',
      hasanatBonus: config.hasanatBonus,
      initiatedAt: Date.now(),
      status: 'pending'
    };
    localStorage.setItem(PENDING_CHECKOUT_KEY, JSON.stringify(pendingData));
  } catch (e) {
    console.warn("Could not save pending checkout:", e);
  }

  // Construct return URL pointing back to the Sanctuary app with success indicators
  const currentOrigin = window.location.origin;
  const returnParams = new URLSearchParams({
    payment: 'success',
    paytrust: 'success',
    plan: config.id,
    tier: config.id === 'vip' ? 'vip_yearly' : 'annual',
    amount: config.amount.toString()
  }).toString();

  const successReturnUrl = `${currentOrigin}/?${returnParams}`;

  // Check if PayTrust URL can accept callback/redirect
  const destinationUrl = config.url.includes('?')
    ? `${config.url}&redirect_url=${encodeURIComponent(successReturnUrl)}&return_url=${encodeURIComponent(successReturnUrl)}`
    : `${config.url}?redirect_url=${encodeURIComponent(successReturnUrl)}&return_url=${encodeURIComponent(successReturnUrl)}`;

  // Redirect to official PayTrust portal
  window.location.href = destinationUrl;
}

