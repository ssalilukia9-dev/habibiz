import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Globe, Search } from 'lucide-react';
import { WORLD_CURRENCIES, getCurrencyMeta } from '../services/currencyService.ts';

interface CurrencySelectorProps {
  value: string;
  onChange: (code: string) => void;
  className?: string;
}

export const CurrencySelector: React.FC<CurrencySelectorProps> = ({
  value,
  onChange,
  className = '',
}) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const current = getCurrencyMeta(value);

  useEffect(() => {
    if (!open) {
      setSearch('');
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return WORLD_CURRENCIES;
    return WORLD_CURRENCIES.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q)
    );
  }, [search]);

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Select display currency, currently ${current.code}`}
        className="min-h-[38px] px-2.5 sm:px-3 rounded-xl border border-brand-border bg-brand-depth/70 hover:bg-brand-depth text-app-text text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Globe size={14} className="text-brand-accent shrink-0" />
        <span className="font-mono tabular-nums">{current.code}</span>
        <ChevronDown
          size={13}
          className={`text-app-text-muted transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          className="absolute right-0 mt-2 w-72 max-w-[85vw] rounded-2xl border border-brand-border bg-brand-sidebar shadow-2xl z-[120] overflow-hidden"
          role="listbox"
          aria-label="World currencies"
        >
          <div className="p-2.5 border-b border-brand-border">
            <div className="relative">
              <Search
                size={14}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-app-text-dim"
              />
              <input
                ref={inputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search currency (USD, UGX, EUR...)"
                className="w-full h-9 pl-8 pr-3 rounded-lg bg-brand-depth border border-brand-border text-xs text-app-text placeholder:text-app-text-dim outline-none focus:border-brand-primary"
              />
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto divide-y divide-brand-border/40">
            {filtered.length === 0 ? (
              <p className="py-6 text-center text-xs text-app-text-dim">
                No currency matched &ldquo;{search}&rdquo;
              </p>
            ) : (
              filtered.map((item) => {
                const selected = item.code === current.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(item.code);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer ${
                      selected
                        ? 'bg-brand-primary/15 text-app-text font-semibold'
                        : 'text-app-text-muted hover:bg-white/5 hover:text-app-text'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2">
                      <span className="font-mono font-bold text-brand-accent w-10 shrink-0 tabular-nums">
                        {item.code}
                      </span>
                      <span className="truncate">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[11px] font-mono text-app-text-dim">{item.symbol}</span>
                      {selected && <Check size={14} className="text-brand-primary" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
