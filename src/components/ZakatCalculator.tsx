import { useState, useEffect, useMemo } from 'react';
import {
  RefreshCw,
  Copy,
  Check,
  RotateCcw,
  BookmarkCheck,
  Trash2,
  ChevronDown,
  Search,
} from 'lucide-react';
import { notificationService } from '../services/notificationService';
import { copyTextWithDownloadLink } from '../services/shareService.ts';

interface CurrencyConfig {
  code: string;
  name: string;
  symbol: string;
  fallbackPerUsd: number;
  decimals: number;
}

const CURRENCIES: CurrencyConfig[] = [
  { code: 'USD', name: 'US Dollar', symbol: '$', fallbackPerUsd: 1, decimals: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', fallbackPerUsd: 0.92, decimals: 2 },
  { code: 'GBP', name: 'British Pound', symbol: '£', fallbackPerUsd: 0.79, decimals: 2 },
  { code: 'SAR', name: 'Saudi Riyal', symbol: '﷼', fallbackPerUsd: 3.75, decimals: 2 },
  { code: 'AED', name: 'UAE Dirham', symbol: 'AED ', fallbackPerUsd: 3.6725, decimals: 2 },
  { code: 'KWD', name: 'Kuwaiti Dinar', symbol: 'KWD ', fallbackPerUsd: 0.31, decimals: 3 },
  { code: 'QAR', name: 'Qatari Riyal', symbol: 'QAR ', fallbackPerUsd: 3.64, decimals: 2 },
  { code: 'BHD', name: 'Bahraini Dinar', symbol: 'BHD ', fallbackPerUsd: 0.376, decimals: 3 },
  { code: 'OMR', name: 'Omani Rial', symbol: 'OMR ', fallbackPerUsd: 0.385, decimals: 3 },
  { code: 'JOD', name: 'Jordanian Dinar', symbol: 'JOD ', fallbackPerUsd: 0.709, decimals: 3 },
  { code: 'EGP', name: 'Egyptian Pound', symbol: 'E£', fallbackPerUsd: 49.5, decimals: 2 },
  { code: 'TRY', name: 'Turkish Lira', symbol: '₺', fallbackPerUsd: 34.5, decimals: 2 },
  { code: 'PKR', name: 'Pakistani Rupee', symbol: '₨', fallbackPerUsd: 278.5, decimals: 0 },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', fallbackPerUsd: 84.5, decimals: 2 },
  { code: 'BDT', name: 'Bangladeshi Taka', symbol: '৳', fallbackPerUsd: 119.5, decimals: 0 },
  { code: 'MYR', name: 'Malaysian Ringgit', symbol: 'RM ', fallbackPerUsd: 4.42, decimals: 2 },
  { code: 'IDR', name: 'Indonesian Rupiah', symbol: 'Rp ', fallbackPerUsd: 15850, decimals: 0 },
  { code: 'SGD', name: 'Singapore Dollar', symbol: 'S$', fallbackPerUsd: 1.34, decimals: 2 },
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', fallbackPerUsd: 1620, decimals: 0 },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh ', fallbackPerUsd: 129, decimals: 2 },
  { code: 'TZS', name: 'Tanzanian Shilling', symbol: 'TSh ', fallbackPerUsd: 2650, decimals: 0 },
  { code: 'UGX', name: 'Ugandan Shilling', symbol: 'USh ', fallbackPerUsd: 3680, decimals: 0 },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: '₵', fallbackPerUsd: 15.6, decimals: 2 },
  { code: 'ZAR', name: 'South African Rand', symbol: 'R ', fallbackPerUsd: 18.1, decimals: 2 },
  { code: 'MAD', name: 'Moroccan Dirham', symbol: 'MAD ', fallbackPerUsd: 9.95, decimals: 2 },
  { code: 'DZD', name: 'Algerian Dinar', symbol: 'DZD ', fallbackPerUsd: 134, decimals: 2 },
  { code: 'TND', name: 'Tunisian Dinar', symbol: 'TND ', fallbackPerUsd: 3.12, decimals: 3 },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'C$', fallbackPerUsd: 1.4, decimals: 2 },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$', fallbackPerUsd: 1.54, decimals: 2 },
  { code: 'NZD', name: 'New Zealand Dollar', symbol: 'NZ$', fallbackPerUsd: 1.69, decimals: 2 },
  { code: 'CHF', name: 'Swiss Franc', symbol: 'CHF ', fallbackPerUsd: 0.88, decimals: 2 },
  { code: 'SEK', name: 'Swedish Krona', symbol: 'kr ', fallbackPerUsd: 10.9, decimals: 2 },
  { code: 'NOK', name: 'Norwegian Krone', symbol: 'kr ', fallbackPerUsd: 11.0, decimals: 2 },
  { code: 'DKK', name: 'Danish Krone', symbol: 'kr ', fallbackPerUsd: 6.9, decimals: 2 },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', fallbackPerUsd: 153, decimals: 0 },
  { code: 'CNY', name: 'Chinese Yuan', symbol: '¥', fallbackPerUsd: 7.24, decimals: 2 },
  { code: 'BRL', name: 'Brazilian Real', symbol: 'R$', fallbackPerUsd: 5.8, decimals: 2 },
  { code: 'SOM', name: 'Somali Shilling', symbol: 'SOS ', fallbackPerUsd: 571, decimals: 0 },
];

const BASE_GOLD_USD_PER_GRAM = 85.0;
const BASE_SILVER_USD_PER_GRAM = 1.02;
const BASE_FITR_USD_PER_PERSON = 12.0;

const GOLD_NISAB_GRAMS = 87.48;
const SILVER_NISAB_GRAMS_HANAFI = 612.36;
const SILVER_NISAB_GRAMS_MAJORITY = 595.0;

const FX_STORAGE_KEY = 'sanctuary_zakat_fx_v1';
const ZAKAT_HISTORY_KEY = 'sanctuary_zakat_history_v1';
const ZAKAT_PREFS_KEY = 'sanctuary_zakat_prefs_v1';

interface ZakatSnapshot {
  id: string;
  dateIso: string;
  currency: string;
  nisabStandard: 'silver' | 'gold';
  netWealth: number;
  zakatDue: number;
  fitrTotal: number;
}

const ASNAF_RECIPIENTS = [
  { num: 1, arabic: 'الفقراء', title: 'The poor', desc: 'People who do not have enough for basic food, clothes, or shelter.' },
  { num: 2, arabic: 'المساكين', title: 'The needy', desc: 'Low-income people who work but still struggle to cover essentials.' },
  { num: 3, arabic: 'العاملين عليها', title: 'Zakat workers', desc: 'People trusted to collect, protect, and fairly distribute Zakat.' },
  { num: 4, arabic: 'المؤلفة قلوبهم', title: 'New Muslims & goodwill', desc: 'Supporting new Muslims and building kindness in the community.' },
  { num: 5, arabic: 'في الرقاب', title: 'Freeing people', desc: 'Helping free people from bondage, trafficking, or unfair captivity.' },
  { num: 6, arabic: 'الغارمين', title: 'People in debt', desc: 'Those weighed down by urgent lawful debts they cannot repay.' },
  { num: 7, arabic: 'في سبيل الله', title: 'In Allah’s cause', desc: 'Helpful charity, education, and humanitarian relief work.' },
  { num: 8, arabic: 'ابن السبيل', title: 'Stranded travelers', desc: 'Travelers away from home who ran out of money to return safely.' },
];

function loadSavedPrefs() {
  try {
    const raw = localStorage.getItem(ZAKAT_PREFS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function ZakatCalculator() {
  const savedPrefs = useMemo(() => loadSavedPrefs(), []);

  const [activeTab, setActiveTab] = useState<'mal' | 'fitr' | 'asnaf'>('mal');
  const [currencyCode, setCurrencyCode] = useState<string>(savedPrefs.currencyCode || 'USD');
  const [showCurrencyPicker, setShowCurrencyPicker] = useState(false);
  const [currencySearch, setCurrencySearch] = useState('');

  const [fxRates, setFxRates] = useState<Record<string, number>>(() => {
    const fallback: Record<string, number> = {};
    CURRENCIES.forEach((c) => {
      fallback[c.code] = c.fallbackPerUsd;
    });
    try {
      const cached = localStorage.getItem(FX_STORAGE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.rates && typeof parsed.rates === 'object') {
          return { ...fallback, ...parsed.rates };
        }
      }
    } catch {}
    return fallback;
  });
  const [fxUpdatedAt, setFxUpdatedAt] = useState<string | null>(() => {
    try {
      const cached = localStorage.getItem(FX_STORAGE_KEY);
      return cached ? JSON.parse(cached)?.updatedAt || null : null;
    } catch {
      return null;
    }
  });
  const [fxLoading, setFxLoading] = useState(false);

  const [nisabStandard, setNisabStandard] = useState<'silver' | 'gold'>(
    savedPrefs.nisabStandard || 'silver'
  );
  const [silverWeightMode, setSilverWeightMode] = useState<'612.36' | '595'>('612.36');

  const activeCurrency = CURRENCIES.find((c) => c.code === currencyCode) || CURRENCIES[0];
  const currentFxRate = fxRates[activeCurrency.code] || activeCurrency.fallbackPerUsd;

  const [customGoldPerGram, setCustomGoldPerGram] = useState<number>(() =>
    Number(
      (BASE_GOLD_USD_PER_GRAM * (fxRates[currencyCode] || activeCurrency.fallbackPerUsd)).toFixed(
        activeCurrency.decimals
      )
    )
  );
  const [customSilverPerGram, setCustomSilverPerGram] = useState<number>(() =>
    Number(
      (BASE_SILVER_USD_PER_GRAM * (fxRates[currencyCode] || activeCurrency.fallbackPerUsd)).toFixed(
        Math.max(2, activeCurrency.decimals)
      )
    )
  );

  // Assets & debts
  const [cash, setCash] = useState<number>(0);
  const [bankSavings, setBankSavings] = useState<number>(0);
  const [gold24Grams, setGold24Grams] = useState<number>(0);
  const [gold22Grams, setGold22Grams] = useState<number>(0);
  const [gold21Grams, setGold21Grams] = useState<number>(0);
  const [gold18Grams, setGold18Grams] = useState<number>(0);
  const [silverGrams, setSilverGrams] = useState<number>(0);
  const [investments, setInvestments] = useState<number>(0);
  const [investmentZakatablePct, setInvestmentZakatablePct] = useState<number>(100);
  const [cryptoAssets, setCryptoAssets] = useState<number>(0);
  const [businessInventory, setBusinessInventory] = useState<number>(0);
  const [receivables, setReceivables] = useState<number>(0);
  const [shortTermDebts, setShortTermDebts] = useState<number>(0);

  // Zakat al-Fitr
  const [householdCount, setHouseholdCount] = useState<number>(1);
  const [fitrPerPerson, setFitrPerPerson] = useState<number>(() =>
    Number(
      (BASE_FITR_USD_PER_PERSON * (fxRates[currencyCode] || activeCurrency.fallbackPerUsd)).toFixed(
        activeCurrency.decimals
      )
    )
  );

  const [hawlDate, setHawlDate] = useState<string>(savedPrefs.hawlDate || '');
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [history, setHistory] = useState<ZakatSnapshot[]>(() => {
    try {
      const raw = localStorage.getItem(ZAKAT_HISTORY_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const refreshLiveFxRates = async (silent = false) => {
    setFxLoading(true);
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD');
      if (!res.ok) throw new Error('FX unavailable');
      const data = await res.json();
      if (data?.rates) {
        const merged: Record<string, number> = { ...fxRates };
        CURRENCIES.forEach((c) => {
          if (typeof data.rates[c.code] === 'number' && data.rates[c.code] > 0) {
            merged[c.code] = data.rates[c.code];
          }
        });
        const nowLabel = new Date().toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        });
        setFxRates(merged);
        setFxUpdatedAt(nowLabel);
        try {
          localStorage.setItem(
            FX_STORAGE_KEY,
            JSON.stringify({ rates: merged, updatedAt: nowLabel, ts: Date.now() })
          );
        } catch {}

        const newRate = merged[currencyCode] || activeCurrency.fallbackPerUsd;
        setCustomGoldPerGram(
          Number((BASE_GOLD_USD_PER_GRAM * newRate).toFixed(activeCurrency.decimals))
        );
        setCustomSilverPerGram(
          Number((BASE_SILVER_USD_PER_GRAM * newRate).toFixed(Math.max(2, activeCurrency.decimals)))
        );
        setFitrPerPerson(
          Number((BASE_FITR_USD_PER_PERSON * newRate).toFixed(activeCurrency.decimals))
        );
      }
    } catch {
      if (!silent) {
        notificationService.notify(
          'Using Offline Rates',
          'Live currency rates are unavailable right now; offline reference rates are applied.',
          'system'
        );
      }
    } finally {
      setFxLoading(false);
    }
  };

  useEffect(() => {
    try {
      const cached = localStorage.getItem(FX_STORAGE_KEY);
      const parsed = cached ? JSON.parse(cached) : null;
      const isStale = !parsed?.ts || Date.now() - parsed.ts > 12 * 60 * 60 * 1000;
      if (isStale) {
        void refreshLiveFxRates(true);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        ZAKAT_PREFS_KEY,
        JSON.stringify({ currencyCode, nisabStandard, hawlDate })
      );
    } catch {}
  }, [currencyCode, nisabStandard, hawlDate]);

  const handleSelectCurrency = (code: string) => {
    const nextCurrency = CURRENCIES.find((c) => c.code === code) || CURRENCIES[0];
    const nextRate = fxRates[nextCurrency.code] || nextCurrency.fallbackPerUsd;
    setCurrencyCode(code);
    setCustomGoldPerGram(
      Number((BASE_GOLD_USD_PER_GRAM * nextRate).toFixed(nextCurrency.decimals))
    );
    setCustomSilverPerGram(
      Number((BASE_SILVER_USD_PER_GRAM * nextRate).toFixed(Math.max(2, nextCurrency.decimals)))
    );
    setFitrPerPerson(Number((BASE_FITR_USD_PER_PERSON * nextRate).toFixed(nextCurrency.decimals)));
    setShowCurrencyPicker(false);
    setCurrencySearch('');
  };

  const formatMoney = (value: number) => {
    const formatted = value.toLocaleString(undefined, {
      minimumFractionDigits: activeCurrency.decimals,
      maximumFractionDigits: activeCurrency.decimals,
    });
    return `${activeCurrency.symbol}${formatted}`;
  };

  const pureGoldEquivalentGrams =
    gold24Grams +
    gold22Grams * (22 / 24) +
    gold21Grams * (21 / 24) +
    gold18Grams * (18 / 24);

  const goldValue = pureGoldEquivalentGrams * Math.max(0, customGoldPerGram);
  const silverValue = silverGrams * Math.max(0, customSilverPerGram);
  const zakatableInvestments = investments * (investmentZakatablePct / 100);

  const totalAssets =
    Math.max(0, cash) +
    Math.max(0, bankSavings) +
    goldValue +
    silverValue +
    Math.max(0, zakatableInvestments) +
    Math.max(0, cryptoAssets) +
    Math.max(0, businessInventory) +
    Math.max(0, receivables);

  const cleanDebts = Math.max(0, shortTermDebts);
  const netAssets = Math.max(0, totalAssets - cleanDebts);
  const silverNisabGrams =
    silverWeightMode === '612.36' ? SILVER_NISAB_GRAMS_HANAFI : SILVER_NISAB_GRAMS_MAJORITY;
  const goldNisabValue = GOLD_NISAB_GRAMS * Math.max(0, customGoldPerGram);
  const silverNisabValue = silverNisabGrams * Math.max(0, customSilverPerGram);
  const activeNisabValue = nisabStandard === 'gold' ? goldNisabValue : silverNisabValue;

  const isAboveNisab = netAssets >= activeNisabValue && activeNisabValue > 0;
  const zakatDue = isAboveNisab ? netAssets * 0.025 : 0;
  const fitrTotal = Math.max(0, householdCount) * Math.max(0, fitrPerPerson);
  const nisabProgressPct =
    activeNisabValue > 0 ? Math.min(100, Math.round((netAssets / activeNisabValue) * 100)) : 0;

  const handleCopySummary = async () => {
    const lines = [
      `Zakat Calculation (${activeCurrency.code})`,
      `Date: ${new Date().toLocaleDateString()}`,
      `Minimum Limit (Nisab): ${formatMoney(activeNisabValue)} (${nisabStandard === 'silver' ? `Silver ${silverNisabGrams}g` : `Gold ${GOLD_NISAB_GRAMS}g`})`,
      `Total Eligible Wealth: ${formatMoney(totalAssets)}`,
      `Minus Debts Due Now: -${formatMoney(cleanDebts)}`,
      `Net Wealth: ${formatMoney(netAssets)}`,
      `Zakat Due (2.5%): ${formatMoney(zakatDue)}`,
      `Zakat al-Fitr (${householdCount} person${householdCount === 1 ? '' : 's'}): ${formatMoney(fitrTotal)}`,
      hawlDate ? `Yearly Zakat Date (Hawl): ${hawlDate}` : '',
    ].filter(Boolean);

    try {
      await copyTextWithDownloadLink(lines.join('\n'), true);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  const handleSaveSnapshot = () => {
    const snap: ZakatSnapshot = {
      id: `${Date.now()}`,
      dateIso: new Date().toISOString(),
      currency: activeCurrency.code,
      nisabStandard,
      netWealth: netAssets,
      zakatDue,
      fitrTotal,
    };
    const next = [snap, ...history].slice(0, 10);
    setHistory(next);
    try {
      localStorage.setItem(ZAKAT_HISTORY_KEY, JSON.stringify(next));
    } catch {}
    setSavedNotice('Saved to your device.');
    setTimeout(() => setSavedNotice(null), 2800);
  };

  const handleDeleteSnapshot = (id: string) => {
    const next = history.filter((item) => item.id !== id);
    setHistory(next);
    try {
      localStorage.setItem(ZAKAT_HISTORY_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleResetAll = () => {
    setCash(0);
    setBankSavings(0);
    setGold24Grams(0);
    setGold22Grams(0);
    setGold21Grams(0);
    setGold18Grams(0);
    setSilverGrams(0);
    setInvestments(0);
    setCryptoAssets(0);
    setBusinessInventory(0);
    setReceivables(0);
    setShortTermDebts(0);
  };

  const filteredCurrencies = CURRENCIES.filter(
    (c) =>
      !currencySearch ||
      c.code.toLowerCase().includes(currencySearch.toLowerCase()) ||
      c.name.toLowerCase().includes(currencySearch.toLowerCase())
  );

  const underlineInputClass =
    'w-full min-h-[44px] bg-transparent border-0 border-b border-brand-border focus:border-brand-primary px-0 py-2 text-base font-semibold text-app-text placeholder:text-app-text-dim/60 outline-none tabular-nums transition-colors';

  return (
    <div className="w-full min-w-0 max-w-3xl mx-auto px-1 sm:px-2 py-2 pb-20 sm:pb-10 space-y-8 text-app-text">
      {/* Open Header + Currency Picker */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-brand-border">
        <div className="space-y-1">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-app-text leading-tight">
            Zakat Calculator
          </h2>
          <p className="text-sm text-app-text-muted leading-relaxed max-w-md">
            Enter what you own and subtract what you owe right now. If the balance stays above the
            minimum limit (Nisab) for one lunar year, Zakat is simply 2.5% of it.
          </p>
        </div>

        {/* Currency Selector + Refresh */}
        <div className="relative flex items-center gap-2 shrink-0 self-start sm:self-end">
          <button
            type="button"
            onClick={() => setShowCurrencyPicker((prev) => !prev)}
            className="min-h-[42px] px-0 pb-1 border-b border-brand-border hover:border-brand-primary flex items-center gap-2 text-sm font-semibold text-app-text cursor-pointer transition-colors"
          >
            <span className="font-mono text-brand-primary">{activeCurrency.code}</span>
            <span className="text-app-text-muted">{activeCurrency.name}</span>
            <ChevronDown
              size={15}
              className={`text-app-text-dim transition-transform ${showCurrencyPicker ? 'rotate-180' : ''}`}
            />
          </button>

          <button
            type="button"
            onClick={() => refreshLiveFxRates(false)}
            disabled={fxLoading}
            title="Refresh live exchange rates"
            aria-label="Refresh live exchange rates"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center text-app-text-muted hover:text-brand-primary transition-colors cursor-pointer disabled:opacity-40"
          >
            <RefreshCw size={15} className={fxLoading ? 'animate-spin text-brand-primary' : ''} />
          </button>

          {showCurrencyPicker && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowCurrencyPicker(false)}
              />
              <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-72 sm:w-80 rounded-xl bg-brand-sidebar border border-brand-border shadow-2xl z-50 overflow-hidden">
                <div className="p-2.5 border-b border-brand-border">
                  <div className="flex items-center gap-2 px-2 py-1.5 border-b border-brand-border/70">
                    <Search size={14} className="text-app-text-dim shrink-0" />
                    <input
                      type="text"
                      value={currencySearch}
                      onChange={(e) => setCurrencySearch(e.target.value)}
                      placeholder="Search currency (USD, PKR, KES...)"
                      className="w-full bg-transparent text-xs text-app-text placeholder:text-app-text-dim outline-none"
                      autoFocus
                    />
                  </div>
                </div>
                <div className="max-h-60 overflow-y-auto p-1">
                  {filteredCurrencies.map((c) => (
                    <button
                      type="button"
                      key={c.code}
                      onClick={() => handleSelectCurrency(c.code)}
                      className={`w-full min-h-[40px] flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg text-left text-xs transition-colors cursor-pointer ${
                        c.code === currencyCode
                          ? 'bg-brand-primary text-on-primary font-semibold'
                          : 'text-app-text hover:bg-white/10'
                      }`}
                    >
                      <span className="truncate">
                        <span className="font-mono font-bold mr-2">{c.code}</span>
                        {c.name}
                      </span>
                      <span className="font-mono opacity-75 shrink-0">{c.symbol.trim()}</span>
                    </button>
                  ))}
                  {filteredCurrencies.length === 0 && (
                    <p className="py-5 text-center text-xs text-app-text-dim">No currencies found</p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </header>

      {/* Clean Underline Mode Tabs */}
      <nav className="flex items-center gap-6 border-b border-brand-border overflow-x-auto no-scrollbar">
        {[
          { id: 'mal', label: 'Zakat on Wealth (2.5%)' },
          { id: 'fitr', label: 'Eid Charity (al-Fitr)' },
          { id: 'asnaf', label: 'Who receives Zakat' },
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => setActiveTab(tab.id as 'mal' | 'fitr' | 'asnaf')}
              className={`min-h-[44px] pb-2.5 text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer -mb-px ${
                active
                  ? 'border-brand-primary text-brand-primary'
                  : 'border-transparent text-app-text-muted hover:text-app-text'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {activeTab === 'mal' && (
        <div className="space-y-10">
          {/* Open Live Answer Banner (No Box) */}
          <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-brand-border">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-app-text-muted">
                Your Zakat due right now (2.5%)
              </p>
              <p className="text-3xl sm:text-4xl font-mono font-bold text-brand-primary tabular-nums tracking-tight">
                {formatMoney(zakatDue)}
              </p>
              <p className="text-xs text-app-text-muted leading-relaxed">
                {isAboveNisab
                  ? `Your net wealth (${formatMoney(netAssets)}) is above the ${formatMoney(activeNisabValue)} minimum.`
                  : `You are at ${nisabProgressPct}% of the ${formatMoney(activeNisabValue)} minimum. No Zakat is due yet.`}
              </p>
            </div>

            <div className="text-left sm:text-right text-xs text-app-text-muted space-y-1 font-mono tabular-nums shrink-0">
              <p>
                Owned <span className="text-app-text font-semibold">{formatMoney(totalAssets)}</span>
              </p>
              <p>
                Minus debts <span className="text-rose-400 font-semibold">-{formatMoney(cleanDebts)}</span>
              </p>
              <p className="pt-1 border-t border-brand-border/70">
                Net wealth <span className="text-app-text font-bold">{formatMoney(netAssets)}</span>
              </p>
            </div>
          </section>

          {/* Step 1: Minimum Limit (Nisab) */}
          <section className="space-y-4 pb-8 border-b border-brand-border">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-1 max-w-md">
                <h3 className="text-base font-bold text-app-text">
                  1. Choose your minimum limit (Nisab)
                </h3>
                <p className="text-xs text-app-text-muted leading-relaxed">
                  Silver sets a lower threshold so more people in need benefit. Gold uses the value
                  of {GOLD_NISAB_GRAMS}g of pure gold.
                </p>
              </div>

              <div className="flex items-center gap-5 shrink-0">
                <button
                  type="button"
                  onClick={() => setNisabStandard('silver')}
                  className={`pb-1 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    nisabStandard === 'silver'
                      ? 'border-brand-primary text-brand-primary'
                      : 'border-transparent text-app-text-muted hover:text-app-text'
                  }`}
                >
                  Silver ({silverNisabGrams}g)
                </button>
                <button
                  type="button"
                  onClick={() => setNisabStandard('gold')}
                  className={`pb-1 text-sm font-semibold border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                    nisabStandard === 'gold'
                      ? 'border-brand-primary text-brand-primary'
                      : 'border-transparent text-app-text-muted hover:text-app-text'
                  }`}
                >
                  Gold ({GOLD_NISAB_GRAMS}g)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-2">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-app-text-muted">
                  Gold price per gram ({activeCurrency.code})
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={customGoldPerGram || ''}
                  onChange={(e) => setCustomGoldPerGram(Math.max(0, Number(e.target.value) || 0))}
                  className={underlineInputClass}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-app-text-muted">
                  Silver price per gram ({activeCurrency.code})
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  step="any"
                  value={customSilverPerGram || ''}
                  onChange={(e) => setCustomSilverPerGram(Math.max(0, Number(e.target.value) || 0))}
                  className={underlineInputClass}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-app-text-muted">
                  Silver weight rule
                </span>
                <select
                  value={silverWeightMode}
                  onChange={(e) => setSilverWeightMode(e.target.value as '612.36' | '595')}
                  className={`${underlineInputClass} bg-brand-depth`}
                >
                  <option value="612.36">612.36g (Hanafi)</option>
                  <option value="595">595g (Other schools)</option>
                </select>
              </label>
            </div>

            <p className="text-xs text-app-text-dim leading-relaxed">
              Silver limit: <strong className="text-app-text font-mono tabular-nums">{formatMoney(silverNisabValue)}</strong>
              {' · '}
              Gold limit: <strong className="text-app-text font-mono tabular-nums">{formatMoney(goldNisabValue)}</strong>
              {' · '}
              1 USD ≈ <span className="font-mono tabular-nums">{currentFxRate.toLocaleString(undefined, { maximumFractionDigits: 3 })} {activeCurrency.code}</span>
              {fxUpdatedAt ? ` (updated ${fxUpdatedAt})` : ' (offline rate)'}
            </p>
          </section>

          {/* Step 2: Cash & Savings */}
          <section className="space-y-4 pb-8 border-b border-brand-border">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-app-text">2. Money you own</h3>
              <p className="text-xs text-app-text-muted">
                Include cash kept at home, checking accounts, savings, and mobile wallets.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-app-text-muted">
                  Cash on hand ({activeCurrency.code})
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={cash || ''}
                  onChange={(e) => setCash(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className={underlineInputClass}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-app-text-muted">
                  Bank &amp; mobile money savings ({activeCurrency.code})
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={bankSavings || ''}
                  onChange={(e) => setBankSavings(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className={underlineInputClass}
                />
              </label>
            </div>
          </section>

          {/* Step 3: Gold & Silver */}
          <section className="space-y-4 pb-8 border-b border-brand-border">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-app-text">3. Gold &amp; silver weight (grams)</h3>
                <p className="text-xs text-app-text-muted">
                  Enter the weight in grams. 22K, 21K, and 18K gold are automatically adjusted for purity.
                </p>
              </div>
              <span className="text-xs font-mono font-semibold text-brand-accent tabular-nums">
                Total value: {formatMoney(goldValue + silverValue)}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-5">
              {[
                { label: '24K gold (g)', val: gold24Grams, set: setGold24Grams },
                { label: '22K gold (g)', val: gold22Grams, set: setGold22Grams },
                { label: '21K gold (g)', val: gold21Grams, set: setGold21Grams },
                { label: '18K gold (g)', val: gold18Grams, set: setGold18Grams },
                { label: 'Silver (g)', val: silverGrams, set: setSilverGrams },
              ].map((m) => (
                <label key={m.label} className="block space-y-1">
                  <span className="text-xs font-medium text-app-text-muted">{m.label}</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    value={m.val || ''}
                    onChange={(e) => m.set(Math.max(0, Number(e.target.value) || 0))}
                    placeholder="0"
                    className={underlineInputClass}
                  />
                </label>
              ))}
            </div>
          </section>

          {/* Step 4: Investments & Business */}
          <section className="space-y-4 pb-8 border-b border-brand-border">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-app-text">
                4. Investments &amp; business goods
              </h3>
              <p className="text-xs text-app-text-muted">
                Skip your home, personal car, or tools you use for work. Only include items meant to grow or be sold.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-app-text-muted">
                    Stocks &amp; investment funds ({activeCurrency.code})
                  </label>
                  <select
                    value={investmentZakatablePct}
                    onChange={(e) => setInvestmentZakatablePct(Number(e.target.value))}
                    aria-label="How much of investments to count"
                    className="bg-transparent border-0 border-b border-brand-border text-xs font-semibold text-brand-primary outline-none cursor-pointer"
                  >
                    <option value={100} className="bg-brand-sidebar text-app-text">100% (resale)</option>
                    <option value={25} className="bg-brand-sidebar text-app-text">25% (long-term)</option>
                  </select>
                </div>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={investments || ''}
                  onChange={(e) => setInvestments(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className={underlineInputClass}
                />
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-app-text-muted">
                  Crypto &amp; digital assets ({activeCurrency.code})
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={cryptoAssets || ''}
                  onChange={(e) => setCryptoAssets(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className={underlineInputClass}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-app-text-muted">
                  Shop goods ready to sell ({activeCurrency.code})
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={businessInventory || ''}
                  onChange={(e) => setBusinessInventory(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className={underlineInputClass}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-app-text-muted">
                  Money others will definitely pay you back ({activeCurrency.code})
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={receivables || ''}
                  onChange={(e) => setReceivables(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className={underlineInputClass}
                />
              </label>
            </div>
          </section>

          {/* Step 5: Debts Due Now */}
          <section className="space-y-3 pb-8 border-b border-brand-border">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-app-text">5. Subtract debts due right now</h3>
              <p className="text-xs text-app-text-muted">
                Enter bills, rent, taxes, or personal loans due immediately. Do not subtract future years of a long-term mortgage.
              </p>
            </div>
            <div className="max-w-sm">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-rose-400">
                  Immediate debts &amp; bills ({activeCurrency.code})
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  min={0}
                  value={shortTermDebts || ''}
                  onChange={(e) => setShortTermDebts(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className="w-full min-h-[44px] bg-transparent border-0 border-b border-rose-400/50 focus:border-rose-400 px-0 py-2 text-base font-semibold text-app-text placeholder:text-app-text-dim/60 outline-none tabular-nums"
                />
              </label>
            </div>
          </section>

          {/* Step 6: Plain-English Breakdown */}
          <section className="space-y-5">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-app-text">Your calculation in plain numbers</h3>
              <p className="text-xs text-app-text-muted">
                Check your progress toward the minimum limit ({nisabStandard === 'silver' ? `Silver ${silverNisabGrams}g` : `Gold ${GOLD_NISAB_GRAMS}g`}).
              </p>
            </div>

            {/* Slim Nisab progress line */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs tabular-nums">
                <span className="text-app-text-muted">Progress to minimum limit (Nisab)</span>
                <span className="font-mono font-semibold text-app-text">
                  {nisabProgressPct}% of {formatMoney(activeNisabValue)}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-brand-border/50 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${isAboveNisab ? 'bg-emerald-500' : 'bg-brand-primary'}`}
                  style={{ width: `${nisabProgressPct}%` }}
                />
              </div>
            </div>

            <dl className="divide-y divide-brand-border text-sm">
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-app-text-muted">Total of everything you own above</dt>
                <dd className="font-mono font-semibold text-app-text tabular-nums">{formatMoney(totalAssets)}</dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="text-app-text-muted">Minus debts due right now</dt>
                <dd className="font-mono font-semibold text-rose-400 tabular-nums">-{formatMoney(cleanDebts)}</dd>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <dt className="font-semibold text-app-text">Net wealth left over</dt>
                <dd className="font-mono font-bold text-app-text tabular-nums">{formatMoney(netAssets)}</dd>
              </div>
              <div className="py-4 flex items-center justify-between gap-4">
                <dt className="font-bold text-brand-primary">
                  Zakat to give {isAboveNisab ? '(Net wealth × 2.5%)' : '(below minimum)'}
                </dt>
                <dd className="text-2xl font-mono font-bold text-brand-primary tabular-nums">
                  {formatMoney(zakatDue)}
                </dd>
              </div>
            </dl>

            {/* Yearly Date & Simple Actions */}
            <div className="pt-2 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
              <label className="block space-y-1 max-w-xs w-full sm:w-auto">
                <span className="text-xs font-medium text-app-text-muted">
                  Yearly Zakat reminder date (Hawl)
                </span>
                <input
                  type="date"
                  value={hawlDate}
                  onChange={(e) => setHawlDate(e.target.value)}
                  className={underlineInputClass}
                />
              </label>

              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="min-h-[40px] flex items-center gap-1.5 text-app-text hover:text-brand-primary cursor-pointer transition-colors"
                >
                  {copied ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
                  <span>{copied ? 'Copied' : 'Copy summary'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveSnapshot}
                  className="min-h-[40px] flex items-center gap-1.5 text-brand-primary hover:brightness-110 cursor-pointer transition-colors"
                >
                  <BookmarkCheck size={15} />
                  <span>Save record</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="min-h-[40px] flex items-center gap-1.5 text-app-text-muted hover:text-rose-400 cursor-pointer transition-colors"
                >
                  <RotateCcw size={15} />
                  <span>Clear all</span>
                </button>
              </div>
            </div>

            {savedNotice && (
              <p className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                <Check size={14} /> {savedNotice}
              </p>
            )}
          </section>

          {/* Saved History (Open List) */}
          {history.length > 0 && (
            <section className="pt-4 border-t border-brand-border space-y-3">
              <h4 className="text-sm font-bold text-app-text">Saved calculations</h4>
              <ul className="divide-y divide-brand-border">
                {history.map((item) => (
                  <li
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-4 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-app-text">
                        {new Date(item.dateIso).toLocaleDateString()} · {item.currency} ({item.nisabStandard})
                      </p>
                      <p className="text-app-text-muted font-mono tabular-nums">
                        Net wealth: {item.netWealth.toLocaleString()} · Zakat: {item.zakatDue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteSnapshot(item.id)}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center text-app-text-dim hover:text-rose-400 cursor-pointer"
                      aria-label="Delete saved record"
                      title="Delete saved record"
                    >
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {activeTab === 'fitr' && (
        <section className="space-y-8">
          <div className="space-y-1 max-w-lg">
            <h3 className="text-lg font-bold text-app-text">
              Zakat al-Fitr (before Eid prayer)
            </h3>
            <p className="text-sm text-app-text-muted leading-relaxed">
              Give this once per person in your household before the Eid al-Fitr prayer. It equals
              about 2.5–3 kg of staple food (like rice or wheat) or its local cash value.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 max-w-lg">
            <label className="block space-y-1">
              <span className="text-xs font-medium text-app-text-muted">
                Number of people in your household
              </span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={householdCount || ''}
                onChange={(e) => setHouseholdCount(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                className={`${underlineInputClass} text-xl`}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-medium text-app-text-muted">
                Amount per person ({activeCurrency.code})
              </span>
              <input
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                value={fitrPerPerson || ''}
                onChange={(e) => setFitrPerPerson(Math.max(0, Number(e.target.value) || 0))}
                className={`${underlineInputClass} text-xl`}
              />
            </label>
          </div>

          <div className="pt-6 border-t border-brand-border space-y-1">
            <p className="text-xs font-semibold text-app-text-muted">
              {householdCount} person{householdCount === 1 ? '' : 's'} × {formatMoney(fitrPerPerson)}
            </p>
            <p className="text-3xl sm:text-4xl font-mono font-bold text-brand-primary tabular-nums">
              {formatMoney(fitrTotal)}
            </p>
          </div>
        </section>
      )}

      {activeTab === 'asnaf' && (
        <section className="space-y-6">
          <div className="space-y-1 max-w-lg">
            <h3 className="text-lg font-bold text-app-text">
              Who can receive Zakat?
            </h3>
            <p className="text-sm text-app-text-muted leading-relaxed">
              In Surah At-Tawbah (9:60), Allah names eight groups who are eligible to receive Zakat.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-10 divide-y divide-brand-border sm:divide-y-0">
            {ASNAF_RECIPIENTS.map((cat) => (
              <div
                key={cat.num}
                className="py-4 sm:border-b sm:border-brand-border space-y-1"
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-bold text-app-text">
                    {cat.num}. {cat.title}
                  </span>
                  <span className="arabic-text text-base font-bold text-brand-accent shrink-0">
                    {cat.arabic}
                  </span>
                </div>
                <p className="text-xs text-app-text-muted leading-relaxed">{cat.desc}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Calm Plain Footer Note */}
      <footer className="pt-6 border-t border-brand-border text-xs text-app-text-dim leading-relaxed">
        Zakat on wealth is due once your net savings stay at or above the minimum limit (Nisab) for
        one full Islamic lunar year (Hawl). For complex business partnerships, inheritance, or farm
        harvests, check with a trusted local scholar.
      </footer>
    </div>
  );
}
