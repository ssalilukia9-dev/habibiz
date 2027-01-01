/**
 * Official Google Play Billing product catalog for Habibi Sanctuary APK/AAB.
 * Create these exact product IDs inside Google Play Console (Monetize -> Products).
 * Users automatically get Google Pay, debit/credit cards, carrier billing, and Play balance.
 */

export type BillingProductKind = 'pass' | 'coins';

export interface PlayBillingProductConfig {
  productId: string;
  preferredType: 'subs' | 'inapp';
  kind: BillingProductKind;
  title: string;
  fallbackUsdPrice: number;
  fallbackPriceLabel: string;
  // Pass fields
  planKey?: 'standard' | 'vip';
  tier?: 'standard_monthly' | 'vip_yearly';
  daysGranted?: number;
  hasanatBonus?: number;
  // Coin pack fields
  coins?: number;
  bonusCoins?: number;
  totalCoins?: number;
}

export const GOOGLE_PLAY_PRODUCTS = {
  standard: {
    productId: 'sanctuary_standard_monthly',
    preferredType: 'subs',
    kind: 'pass',
    planKey: 'standard',
    tier: 'standard_monthly',
    title: 'Standard Sanctuary Pass (30 Days)',
    fallbackUsdPrice: 3.0,
    fallbackPriceLabel: '$3.00',
    daysGranted: 30,
    hasanatBonus: 1000,
  } as PlayBillingProductConfig,

  vip: {
    productId: 'sanctuary_vip_yearly',
    preferredType: 'subs',
    kind: 'pass',
    planKey: 'vip',
    tier: 'vip_yearly',
    title: 'VIP All-Access Pass (365 Days)',
    fallbackUsdPrice: 21.0,
    fallbackPriceLabel: '$21.00',
    daysGranted: 365,
    hasanatBonus: 7500,
  } as PlayBillingProductConfig,

  coins_250: {
    productId: 'noor_coins_250',
    preferredType: 'inapp',
    kind: 'coins',
    title: 'Starter Coin Sack',
    fallbackUsdPrice: 1.99,
    fallbackPriceLabel: '$1.99',
    coins: 250,
    bonusCoins: 0,
    totalCoins: 250,
  } as PlayBillingProductConfig,

  coins_875: {
    productId: 'noor_coins_875',
    preferredType: 'inapp',
    kind: 'coins',
    title: 'Spiritual Trader Cache',
    fallbackUsdPrice: 4.99,
    fallbackPriceLabel: '$4.99',
    coins: 750,
    bonusCoins: 125,
    totalCoins: 875,
  } as PlayBillingProductConfig,

  coins_2250: {
    productId: 'noor_coins_2250',
    preferredType: 'inapp',
    kind: 'coins',
    title: 'Sultan Gold Treasury',
    fallbackUsdPrice: 9.99,
    fallbackPriceLabel: '$9.99',
    coins: 1800,
    bonusCoins: 450,
    totalCoins: 2250,
  } as PlayBillingProductConfig,

  coins_6000: {
    productId: 'noor_coins_6000',
    preferredType: 'inapp',
    kind: 'coins',
    title: 'Grand Ummah Vault',
    fallbackUsdPrice: 19.99,
    fallbackPriceLabel: '$19.99',
    coins: 4500,
    bonusCoins: 1500,
    totalCoins: 6000,
  } as PlayBillingProductConfig,
} as const;

export const ALL_GOOGLE_PLAY_PRODUCTS: PlayBillingProductConfig[] = Object.values(GOOGLE_PLAY_PRODUCTS);

export const COIN_PACK_LIST: PlayBillingProductConfig[] = [
  GOOGLE_PLAY_PRODUCTS.coins_250,
  GOOGLE_PLAY_PRODUCTS.coins_875,
  GOOGLE_PLAY_PRODUCTS.coins_2250,
  GOOGLE_PLAY_PRODUCTS.coins_6000,
];

export function getGooglePlayProductById(productId: string): PlayBillingProductConfig | null {
  return ALL_GOOGLE_PLAY_PRODUCTS.find((p) => p.productId === productId) || null;
}

export function getCoinPackByUsd(usdPrice: number): PlayBillingProductConfig | null {
  return COIN_PACK_LIST.find((p) => Math.abs(p.fallbackUsdPrice - usdPrice) < 0.05) || null;
}
