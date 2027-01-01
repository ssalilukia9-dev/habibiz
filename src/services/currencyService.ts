import { useCallback, useEffect, useState } from 'react';

export interface WorldCurrency {
  code: string;
  name: string;
  symbol: string;
  decimals?: number;
}

const STORAGE_CURRENCY_KEY = 'habibi_market_currency_code';
const STORAGE_RATES_KEY = 'habibi_market_fx_rates_v1';
const RATES_TTL_MS = 12 * 60 * 60 * 1000;
const CURRENCY_CHANGE_EVENT = 'habibi_market_currency_changed';

/**
 * Comprehensive ISO-4217 world currencies list (160+ currencies).
 * Firestore ALWAYS stores monetary values in USD; conversion is display-only.
 */
export const WORLD_CURRENCIES: WorldCurrency[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ' },
  { code: 'SAR', name: 'Saudi Riyal', symbol: '﷼' },
  { code: 'UGX', name: 'Ugandan Shilling', symbol: 'USh', decimals: 0 },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh', decimals: 0 },
  { code: 'TZS', name: 'Tanzanian Shilling', symbol: 'TSh', decimals: 0 },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦' },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: 'GH₵' },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R' },
  { code: 'EGP', name: 'Egyptian Pound', symbol: 'E£' },
  { code: 'MAD', name: 'Moroccan Dirham', symbol: 'MAD' },
  { code: 'DZD', name: 'Algerian Dinar', symbol: 'DA' },
  { code: 'TND', name: 'Tunisian Dinar', symbol: 'DT', decimals: 3 },
  { code: 'LYD', name: 'Libyan Dinar', symbol: 'LD', decimals: 3 },
  { code: 'QAR', name: 'Qatari Riyal', symbol: 'QR' },
  { code: 'KWD', name: 'Kuwaiti Dinar', symbol: 'KD', decimals: 3 },
  { code: 'BHD', name: 'Bahraini Dinar', symbol: 'BD', decimals: 3 },
  { code: 'OMR', name: 'Omani Rial', symbol: 'OMR', decimals: 3 },
  { code: 'JOD', name: 'Jordanian Dinar', symbol: 'JD', decimals: 3 },
  { code: 'LBP', name: 'Lebanese Pound', symbol: 'L£', decimals: 0 },
  { code: 'IQD', name: 'Iraqi Dinar', symbol: 'IQD', decimals: 0 },
  { code: 'TRY', name: 'Turkish Lira', symbol: '₺' },
  { code: 'PKR', name: 'Pakistani Rupee', symbol: 'Rs', decimals: 0 },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'BDT', name: 'Bangladeshi Taka', symbol: '৳' },
  { code: 'LKR', name: 'Sri Lankan Rupee', symbol: 'Rs' },
  { code: 'NPR', name: 'Nepalese Rupee', symbol: 'Rs' },
  { code: 'AFN', name: 'Afghan Afghani', symbol: '؋', decimals: 0 },
  { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM' },
  { code: 'IDR', name: 'Indonesian Rupiah', symbol: 'Rp', decimals: 0 },
  { code: 'BND', name: 'Brunei Dollar', symbol: 'B$' },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$' },
  { code: 'PHP', name: 'Philippine Peso', symbol: '₱' },
  { code: 'THB', name: 'Thai Baht', symbol: '฿' },
  { code: 'VND', name: 'Vietnamese Dong', symbol: '₫', decimals: 0 },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥' },
  { code: 'HKD', name: 'Hong Kong Dollar', symbol: 'HK$' },
  { code: 'TWD', name: 'New Taiwan Dollar', symbol: 'NT$' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', decimals: 0 },
  { code: 'KRW', name: 'South Korean Won', symbol: '₩', decimals: 0 },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$' },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF' },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr' },
  { code: 'NOK', name: 'Norwegian Krone', symbol: 'kr' },
  { code: 'DKK', name: 'Danish Krone', symbol: 'kr' },
  { code: 'ISK', name: 'Icelandic Krona', symbol: 'kr', decimals: 0 },
  { code: 'PLN', name: 'Polish Zloty', symbol: 'zł' },
  { code: 'CZK', name: 'Czech Koruna', symbol: 'Kč' },
  { code: 'HUF', name: 'Hungarian Forint', symbol: 'Ft', decimals: 0 },
  { code: 'RON', name: 'Romanian Leu', symbol: 'lei' },
  { code: 'BGN', name: 'Bulgarian Lev', symbol: 'лв' },
  { code: 'RSD', name: 'Serbian Dinar', symbol: 'din', decimals: 0 },
  { code: 'BAM', name: 'Bosnia-Herzegovina Mark', symbol: 'KM' },
  { code: 'ALL', name: 'Albanian Lek', symbol: 'L', decimals: 0 },
  { code: 'MKD', name: 'Macedonian Denar', symbol: 'ден' },
  { code: 'MDL', name: 'Moldovan Leu', symbol: 'L' },
  { code: 'UAH', name: 'Ukrainian Hryvnia', symbol: '₴' },
  { code: 'RUB', name: 'Russian Ruble', symbol: '₽' },
  { code: 'BYN', name: 'Belarusian Ruble', symbol: 'Br' },
  { code: 'GEL', name: 'Georgian Lari', symbol: '₾' },
  { code: 'AMD', name: 'Armenian Dram', symbol: '֏', decimals: 0 },
  { code: 'AZN', name: 'Azerbaijani Manat', symbol: '₼' },
  { code: 'KZT', name: 'Kazakhstani Tenge', symbol: '₸', decimals: 0 },
  { code: 'UZS', name: 'Uzbekistani Som', symbol: 'soʻm', decimals: 0 },
  { code: 'KGS', name: 'Kyrgystani Som', symbol: 'с' },
  { code: 'TJS', name: 'Tajikistani Somoni', symbol: 'SM' },
  { code: 'TMT', name: 'Turkmenistani Manat', symbol: 'T' },
  { code: 'MNT', name: 'Mongolian Tugrik', symbol: '₮', decimals: 0 },
  { code: 'ILS', name: 'Israeli New Shekel', symbol: '₪' },
  { code: 'YER', name: 'Yemeni Rial', symbol: 'YR', decimals: 0 },
  { code: 'SYP', name: 'Syrian Pound', symbol: 'S£', decimals: 0 },
  { code: 'IRR', name: 'Iranian Rial', symbol: 'IRR', decimals: 0 },
  { code: 'SDG', name: 'Sudanese Pound', symbol: 'SDG' },
  { code: 'SSP', name: 'South Sudanese Pound', symbol: 'SSP' },
  { code: 'ETB', name: 'Ethiopian Birr', symbol: 'Br' },
  { code: 'ERN', name: 'Eritrean Nakfa', symbol: 'Nfk' },
  { code: 'DJF', name: 'Djiboutian Franc', symbol: 'Fdj', decimals: 0 },
  { code: 'SOS', name: 'Somali Shilling', symbol: 'Sh.So.', decimals: 0 },
  { code: 'RWF', name: 'Rwandan Franc', symbol: 'FRw', decimals: 0 },
  { code: 'BIF', name: 'Burundian Franc', symbol: 'FBu', decimals: 0 },
  { code: 'CDF', name: 'Congolese Franc', symbol: 'FC', decimals: 0 },
  { code: 'MWK', name: 'Malawian Kwacha', symbol: 'MK' },
  { code: 'ZMW', name: 'Zambian Kwacha', symbol: 'ZK' },
  { code: 'ZWL', name: 'Zimbabwean Dollar', symbol: 'Z$' },
  { code: 'MZN', name: 'Mozambican Metical', symbol: 'MT' },
  { code: 'MGA', name: 'Malagasy Ariary', symbol: 'Ar', decimals: 0 },
  { code: 'MUR', name: 'Mauritian Rupee', symbol: 'Rs' },
  { code: 'SCR', name: 'Seychellois Rupee', symbol: 'SCR' },
  { code: 'KMF', name: 'Comorian Franc', symbol: 'CF', decimals: 0 },
  { code: 'BWP', name: 'Botswanan Pula', symbol: 'P' },
  { code: 'NAD', name: 'Namibian Dollar', symbol: 'N$' },
  { code: 'SZL', name: 'Swazi Lilangeni', symbol: 'L' },
  { code: 'LSL', name: 'Lesotho Loti', symbol: 'L' },
  { code: 'AOA', name: 'Angolan Kwanza', symbol: 'Kz' },
  { code: 'XOF', name: 'West African CFA Franc', symbol: 'CFA', decimals: 0 },
  { code: 'XAF', name: 'Central African CFA Franc', symbol: 'FCFA', decimals: 0 },
  { code: 'XPF', name: 'CFP Franc', symbol: '₣', decimals: 0 },
  { code: 'GMD', name: 'Gambian Dalasi', symbol: 'D' },
  { code: 'GNF', name: 'Guinean Franc', symbol: 'FG', decimals: 0 },
  { code: 'SLL', name: 'Sierra Leonean Leone', symbol: 'Le', decimals: 0 },
  { code: 'LRD', name: 'Liberian Dollar', symbol: 'L$' },
  { code: 'CVE', name: 'Cape Verdean Escudo', symbol: 'Esc' },
  { code: 'STN', name: 'São Tomé Dobra', symbol: 'Db' },
  { code: 'MRU', name: 'Mauritanian Ouguiya', symbol: 'UM' },
  { code: 'MVR', name: 'Maldivian Rufiyaa', symbol: 'Rf' },
  { code: 'BTN', name: 'Bhutanese Ngultrum', symbol: 'Nu.' },
  { code: 'MMK', name: 'Myanmar Kyat', symbol: 'K', decimals: 0 },
  { code: 'LAK', name: 'Laotian Kip', symbol: '₭', decimals: 0 },
  { code: 'KHR', name: 'Cambodian Riel', symbol: '៛', decimals: 0 },
  { code: 'MOP', name: 'Macanese Pataca', symbol: 'MOP$' },
  { code: 'KPW', name: 'North Korean Won', symbol: '₩', decimals: 0 },
  { code: 'FJD', name: 'Fijian Dollar', symbol: 'FJ$' },
  { code: 'PGK', name: 'Papua New Guinean Kina', symbol: 'K' },
  { code: 'SBD', name: 'Solomon Islands Dollar', symbol: 'SI$' },
  { code: 'TOP', name: 'Tongan Paʻanga', symbol: 'T$' },
  { code: 'VUV', name: 'Vanuatu Vatu', symbol: 'VT', decimals: 0 },
  { code: 'WST', name: 'Samoan Tala', symbol: 'WS$' },
  { code: 'MXN', name: 'Mexican Peso', symbol: 'MX$' },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$' },
  { code: 'ARS', name: 'Argentine Peso', symbol: 'AR$' },
  { code: 'CLP', name: 'Chilean Peso', symbol: 'CL$', decimals: 0 },
  { code: 'COP', name: 'Colombian Peso', symbol: 'CO$', decimals: 0 },
  { code: 'PEN', name: 'Peruvian Sol', symbol: 'S/' },
  { code: 'UYU', name: 'Uruguayan Peso', symbol: '$U' },
  { code: 'PYG', name: 'Paraguayan Guarani', symbol: '₲', decimals: 0 },
  { code: 'BOB', name: 'Bolivian Boliviano', symbol: 'Bs.' },
  { code: 'VES', name: 'Venezuelan Bolívar', symbol: 'Bs.S' },
  { code: 'GYD', name: 'Guyanese Dollar', symbol: 'G$' },
  { code: 'SRD', name: 'Surinamese Dollar', symbol: 'SRD' },
  { code: 'CRC', name: 'Costa Rican Colón', symbol: '₡', decimals: 0 },
  { code: 'PAB', name: 'Panamanian Balboa', symbol: 'B/.' },
  { code: 'NIO', name: 'Nicaraguan Córdoba', symbol: 'C$' },
  { code: 'HNL', name: 'Honduran Lempira', symbol: 'L' },
  { code: 'GTQ', name: 'Guatemalan Quetzal', symbol: 'Q' },
  { code: 'BZD', name: 'Belize Dollar', symbol: 'BZ$' },
  { code: 'DOP', name: 'Dominican Peso', symbol: 'RD$' },
  { code: 'HTG', name: 'Haitian Gourde', symbol: 'G' },
  { code: 'JMD', name: 'Jamaican Dollar', symbol: 'J$' },
  { code: 'TTD', name: 'Trinidad & Tobago Dollar', symbol: 'TT$' },
  { code: 'BBD', name: 'Barbadian Dollar', symbol: 'Bds$' },
  { code: 'BSD', name: 'Bahamian Dollar', symbol: 'B$' },
  { code: 'BMD', name: 'Bermudian Dollar', symbol: 'BD$' },
  { code: 'KYD', name: 'Cayman Islands Dollar', symbol: 'CI$' },
  { code: 'CUP', name: 'Cuban Peso', symbol: '₱' },
  { code: 'AWG', name: 'Aruban Florin', symbol: 'ƒ' },
  { code: 'ANG', name: 'Netherlands Antillean Guilder', symbol: 'ƒ' },
  { code: 'XCD', name: 'East Caribbean Dollar', symbol: 'EC$' },
  { code: 'SRD', name: 'Surinamese Dollar', symbol: 'SRD' },
  { code: 'FKP', name: 'Falkland Islands Pound', symbol: 'FK£' },
  { code: 'GIP', name: 'Gibraltar Pound', symbol: '£' },
  { code: 'SHP', name: 'Saint Helena Pound', symbol: '£' },
  { code: 'FOK', name: 'Faroese Króna', symbol: 'kr' },
  { code: 'GGP', name: 'Guernsey Pound', symbol: '£' },
  { code: 'IMP', name: 'Isle of Man Pound', symbol: '£' },
  { code: 'JEP', name: 'Jersey Pound', symbol: '£' },
  { code: 'KID', name: 'Kiribati Dollar', symbol: '$' },
  { code: 'TVD', name: 'Tuvaluan Dollar', symbol: '$' },
  { code: 'XDR', name: 'IMF Special Drawing Rights', symbol: 'SDR' },
].filter((item, idx, arr) => arr.findIndex((x) => x.code === item.code) === idx);

export const CURRENCY_MAP = new Map<string, WorldCurrency>(
  WORLD_CURRENCIES.map((c) => [c.code, c])
);

export const OFFLINE_FX_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  GBP: 0.79,
  AED: 3.6725,
  SAR: 3.75,
  UGX: 3720,
  KES: 129,
  TZS: 2620,
  NGN: 1580,
  GHS: 15.4,
  ZAR: 18.2,
  EGP: 49.5,
  MAD: 10.05,
  DZD: 134,
  TND: 3.12,
  LYD: 4.88,
  QAR: 3.64,
  KWD: 0.307,
  BHD: 0.376,
  OMR: 0.385,
  JOD: 0.709,
  LBP: 89500,
  IQD: 1310,
  TRY: 35.1,
  PKR: 278,
  INR: 84.7,
  BDT: 119.5,
  LKR: 292,
  NPR: 135.5,
  AFN: 70,
  MYR: 4.46,
  IDR: 16100,
  BND: 1.35,
  SGD: 1.35,
  PHP: 58.6,
  THB: 34.4,
  VND: 25400,
  CNY: 7.28,
  HKD: 7.77,
  TWD: 32.6,
  JPY: 156,
  KRW: 1450,
  AUD: 1.59,
  NZD: 1.76,
  CAD: 1.43,
  CHF: 0.895,
  SEK: 11.0,
  NOK: 11.3,
  DKK: 6.88,
  ISK: 139,
  PLN: 4.08,
  CZK: 23.9,
  HUF: 392,
  RON: 4.58,
  BGN: 1.80,
  RSD: 108,
  BAM: 1.80,
  ALL: 93,
  MKD: 56.5,
  MDL: 18.2,
  UAH: 41.8,
  RUB: 101,
  BYN: 3.27,
  GEL: 2.81,
  AMD: 396,
  AZN: 1.7,
  KZT: 525,
  UZS: 12880,
  KGS: 86.9,
  TJS: 10.9,
  TMT: 3.5,
  MNT: 3420,
  ILS: 3.63,
  YER: 250,
  SYP: 13000,
  IRR: 42000,
  SDG: 601,
  SSP: 1300,
  ETB: 126,
  ERN: 15,
  DJF: 177.7,
  SOS: 571,
  RWF: 1380,
  BIF: 2940,
  CDF: 2850,
  MWK: 1735,
  ZMW: 27.6,
  ZWL: 322,
  MZN: 63.9,
  MGA: 4680,
  MUR: 46.5,
  SCR: 14.3,
  KMF: 453,
  BWP: 13.7,
  NAD: 18.2,
  SZL: 18.2,
  LSL: 18.2,
  AOA: 912,
  XOF: 604,
  XAF: 604,
  XPF: 110,
  GMD: 70.5,
  GNF: 8620,
  SLL: 22.8,
  LRD: 192,
  CVE: 101.6,
  STN: 22.6,
  MRU: 39.8,
  MVR: 15.4,
  BTN: 84.7,
  MMK: 2100,
  LAK: 21900,
  KHR: 4050,
  MOP: 8.0,
  KPW: 900,
  FJD: 2.31,
  PGK: 3.98,
  SBD: 8.42,
  TOP: 2.36,
  VUV: 120,
  WST: 2.79,
  MXN: 20.2,
  BRL: 6.18,
  ARS: 1025,
  CLP: 990,
  COP: 4380,
  PEN: 3.74,
  UYU: 43.9,
  PYG: 7820,
  BOB: 6.91,
  VES: 51.8,
  GYD: 209,
  SRD: 35.1,
  CRC: 508,
  PAB: 1,
  NIO: 36.8,
  HNL: 25.3,
  GTQ: 7.71,
  BZD: 2.0,
  DOP: 60.8,
  HTG: 131,
  JMD: 156,
  TTD: 6.78,
  BBD: 2,
  BSD: 1,
  BMD: 1,
  KYD: 0.83,
  CUP: 24,
  AWG: 1.79,
  ANG: 1.79,
  XCD: 2.7,
  FKP: 0.79,
  GIP: 0.79,
  SHP: 0.79,
  FOK: 6.88,
  GGP: 0.79,
  IMP: 0.79,
  JEP: 0.79,
  KID: 1.59,
  TVD: 1.59,
  XDR: 0.76,
};

interface CachedRatesPayload {
  rates: Record<string, number>;
  updatedAt: number;
  source: 'live' | 'fallback';
}

function readStoredCurrency(): string {
  try {
    const saved = localStorage.getItem(STORAGE_CURRENCY_KEY);
    if (saved && CURRENCY_MAP.has(saved)) return saved;
  } catch {}
  return 'USD';
}

function readCachedRates(): CachedRatesPayload {
  try {
    const raw = localStorage.getItem(STORAGE_RATES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CachedRatesPayload;
      if (parsed?.rates && typeof parsed.updatedAt === 'number') {
        return {
          rates: { ...OFFLINE_FX_RATES, ...parsed.rates },
          updatedAt: parsed.updatedAt,
          source: parsed.source || 'live',
        };
      }
    }
  } catch {}
  return { rates: OFFLINE_FX_RATES, updatedAt: 0, source: 'fallback' };
}

let inFlightRatesFetch: Promise<Record<string, number>> | null = null;

export async function fetchLiveFxRates(force = false): Promise<CachedRatesPayload> {
  const cached = readCachedRates();
  if (!force && cached.source === 'live' && Date.now() - cached.updatedAt < RATES_TTL_MS) {
    return cached;
  }

  if (!inFlightRatesFetch) {
    inFlightRatesFetch = fetch('https://open.er-api.com/v6/latest/USD', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.rates && typeof data.rates === 'object') {
          const merged: Record<string, number> = { ...OFFLINE_FX_RATES };
          for (const [k, v] of Object.entries(data.rates)) {
            if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
              merged[k.toUpperCase()] = v;
            }
          }
          const payload: CachedRatesPayload = {
            rates: merged,
            updatedAt: Date.now(),
            source: 'live',
          };
          try {
            localStorage.setItem(STORAGE_RATES_KEY, JSON.stringify(payload));
          } catch {}
          return merged;
        }
        return cached.rates;
      })
      .catch(() => cached.rates)
      .finally(() => {
        inFlightRatesFetch = null;
      });
  }

  const rates = await inFlightRatesFetch;
  return { ...readCachedRates(), rates };
}

export function getCurrencyMeta(code: string): WorldCurrency {
  return CURRENCY_MAP.get(code.toUpperCase()) || { code: 'USD', name: 'US Dollar', symbol: '$' };
}

export function convertFromUsd(
  usdAmount: number,
  currencyCode: string,
  rates: Record<string, number> = OFFLINE_FX_RATES
): number {
  const safeUsd = Number.isFinite(usdAmount) ? usdAmount : 0;
  const code = currencyCode.toUpperCase();
  if (code === 'USD') return safeUsd;
  const rate = rates[code] || OFFLINE_FX_RATES[code] || 1;
  return safeUsd * rate;
}

export function formatMoney(
  usdAmount: number,
  currencyCode: string,
  rates: Record<string, number> = OFFLINE_FX_RATES,
  opts?: { compact?: boolean }
): string {
  const code = currencyCode.toUpperCase();
  const meta = getCurrencyMeta(code);
  const converted = convertFromUsd(usdAmount, code, rates);
  const decimals = meta.decimals ?? 2;

  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: opts?.compact ? 0 : decimals,
      maximumFractionDigits: opts?.compact && Math.abs(converted) >= 1000 ? 1 : decimals,
      ...(opts?.compact ? { notation: 'compact' as const } : {}),
    }).format(converted);
  } catch {
    const num = converted.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return `${meta.symbol || code} ${num}`;
  }
}

export function formatUsdRef(usdAmount: number): string {
  const safeUsd = Number.isFinite(usdAmount) ? usdAmount : 0;
  return `≈ $${safeUsd.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} USD`;
}

export function useMarketCurrency() {
  const [currencyCode, setCurrencyCodeState] = useState<string>(() => readStoredCurrency());
  const [ratesState, setRatesState] = useState<CachedRatesPayload>(() => readCachedRates());

  useEffect(() => {
    let active = true;
    fetchLiveFxRates(false).then((next) => {
      if (active) setRatesState(next);
    });
    const onExternalChange = () => {
      setCurrencyCodeState(readStoredCurrency());
    };
    window.addEventListener(CURRENCY_CHANGE_EVENT, onExternalChange);
    window.addEventListener('storage', onExternalChange);
    return () => {
      active = false;
      window.removeEventListener(CURRENCY_CHANGE_EVENT, onExternalChange);
      window.removeEventListener('storage', onExternalChange);
    };
  }, []);

  const setCurrencyCode = useCallback((nextCode: string) => {
    const upper = nextCode.toUpperCase();
    if (!CURRENCY_MAP.has(upper)) return;
    setCurrencyCodeState(upper);
    try {
      localStorage.setItem(STORAGE_CURRENCY_KEY, upper);
    } catch {}
    window.dispatchEvent(new CustomEvent(CURRENCY_CHANGE_EVENT, { detail: upper }));
  }, []);

  const format = useCallback(
    (usdAmount: number, opts?: { compact?: boolean }) =>
      formatMoney(usdAmount, currencyCode, ratesState.rates, opts),
    [currencyCode, ratesState.rates]
  );

  const convert = useCallback(
    (usdAmount: number) => convertFromUsd(usdAmount, currencyCode, ratesState.rates),
    [currencyCode, ratesState.rates]
  );

  return {
    currencyCode,
    currency: getCurrencyMeta(currencyCode),
    setCurrencyCode,
    rates: ratesState.rates,
    ratesSource: ratesState.source,
    isUsd: currencyCode === 'USD',
    format,
    convert,
    formatUsdRef,
  };
}
