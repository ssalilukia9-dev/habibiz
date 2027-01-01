import React, { useEffect, useState } from 'react';
import {
  DEFAULT_COUNTRY_ISO,
  WORLD_COUNTRIES,
  composeInternationalPhone,
  getCountryByIso,
  getCountryByName,
  parseInternationalPhone,
} from '../data/worldCountries.ts';

interface CountryPhoneInputProps {
  value: string;
  onChange: (fullPhone: string) => void;
  /** Optional country name (e.g. deliveryCountry) to sync the default dial code when empty */
  countryHintName?: string;
  /** Optional ISO 2-letter fallback code */
  defaultCountryIso?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  id?: string;
  name?: string;
  ariaLabel?: string;
  variant?: 'dark' | 'auto';
  className?: string;
}

export const CountryPhoneInput: React.FC<CountryPhoneInputProps> = ({
  value,
  onChange,
  countryHintName,
  defaultCountryIso = DEFAULT_COUNTRY_ISO,
  placeholder = 'Phone number',
  required = false,
  disabled = false,
  id,
  name,
  ariaLabel = 'Phone number',
  variant = 'dark',
  className = '',
}) => {
  const hintedIso =
    getCountryByName(countryHintName)?.code || defaultCountryIso || DEFAULT_COUNTRY_ISO;

  const [selectedIso, setSelectedIso] = useState<string>(() => {
    const parsed = parseInternationalPhone(value, hintedIso);
    return parsed.isoCode;
  });
  const [localDigits, setLocalDigits] = useState<string>(() => {
    const parsed = parseInternationalPhone(value, hintedIso);
    return parsed.localNumber;
  });

  // Sync external value updates (e.g. editing an existing seller profile loaded from Firestore)
  useEffect(() => {
    const parsed = parseInternationalPhone(value, selectedIso || hintedIso);
    if (!value) {
      setLocalDigits('');
      return;
    }
    const composedCurrent = composeInternationalPhone(
      getCountryByIso(selectedIso)?.dialCode || parsed.dialCode,
      localDigits
    );
    if (value.trim() !== composedCurrent.trim() && value.trim() !== localDigits.trim()) {
      setSelectedIso(parsed.isoCode);
      setLocalDigits(parsed.localNumber);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  // If the user has not typed a phone number yet and selects a delivery/dispatch country, sync the dial code
  useEffect(() => {
    if (localDigits.trim() || value.trim()) return;
    if (hintedIso && hintedIso !== selectedIso) {
      setSelectedIso(hintedIso);
    }
  }, [hintedIso, localDigits, value, selectedIso]);

  const activeCountry = getCountryByIso(selectedIso) || WORLD_COUNTRIES[0];

  const handleIsoChange = (nextIso: string) => {
    setSelectedIso(nextIso);
    const nextCountry = getCountryByIso(nextIso);
    if (nextCountry && localDigits.trim()) {
      onChange(composeInternationalPhone(nextCountry.dialCode, localDigits));
    } else if (nextCountry && !localDigits.trim()) {
      onChange('');
    }
  };

  const handleLocalChange = (nextLocal: string) => {
    // Allow pasting a full international number starting with '+'
    const trimmed = nextLocal.trimStart();
    if (trimmed.startsWith('+') && trimmed.length >= 4) {
      const parsed = parseInternationalPhone(trimmed, selectedIso);
      setSelectedIso(parsed.isoCode);
      setLocalDigits(parsed.localNumber);
      onChange(composeInternationalPhone(parsed.dialCode, parsed.localNumber));
      return;
    }
    setLocalDigits(nextLocal);
    if (!nextLocal.trim()) {
      onChange('');
      return;
    }
    onChange(composeInternationalPhone(activeCountry.dialCode, nextLocal));
  };

  const isDark = variant === 'dark';
  const selectCls = isDark
    ? 'bg-black/60 border border-white/15 text-white focus:border-amber-400'
    : 'bg-brand-depth border border-brand-border text-app-text focus:border-brand-primary';
  const optionCls = isDark ? 'bg-slate-950 text-white' : 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white';
  const inputCls = isDark
    ? 'bg-black/50 border border-white/15 text-white placeholder:text-slate-500 focus:border-amber-400'
    : 'bg-brand-depth border border-brand-border text-app-text placeholder:text-app-text-dim/60 focus:border-brand-primary';

  return (
    <div className={`flex items-stretch gap-1.5 min-w-0 ${className}`}>
      <select
        value={selectedIso}
        disabled={disabled}
        onChange={(e) => handleIsoChange(e.target.value)}
        aria-label="Country dial code"
        title={`${activeCountry.name} (${activeCountry.dialCode})`}
        className={`min-h-[42px] w-[108px] sm:w-[116px] shrink-0 rounded-xl px-2 text-xs font-mono outline-none cursor-pointer transition-colors disabled:opacity-50 ${selectCls}`}
      >
        {WORLD_COUNTRIES.map((country) => (
          <option key={country.code} value={country.code} className={optionCls}>
            {country.flag} {country.code} {country.dialCode} — {country.name}
          </option>
        ))}
      </select>
      <input
        id={id}
        name={name}
        type="tel"
        inputMode="tel"
        required={required}
        disabled={disabled}
        value={localDigits}
        onChange={(e) => handleLocalChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className={`flex-1 min-w-0 min-h-[42px] rounded-xl px-3 text-xs font-mono outline-none transition-colors disabled:opacity-50 ${inputCls}`}
      />
    </div>
  );
};

export default CountryPhoneInput;
