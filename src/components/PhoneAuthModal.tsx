import React, { useEffect, useId, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Phone,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  clearPhoneRecaptcha,
  confirmPhoneVerificationCode,
  isValidPhoneNumber,
  mapFirebaseAuthError,
  normalizePhoneInput,
  sendPhoneVerificationCode,
  type PhoneConfirmationResult,
  type SanctuaryUser,
} from '../lib/sanctuaryAuth.ts';

interface CountryPreset {
  iso: string;
  code: string;
  label: string;
}

const COUNTRY_PRESETS: CountryPreset[] = [
  { iso: 'US', code: '+1', label: 'US / Canada (+1)' },
  { iso: 'GB', code: '+44', label: 'United Kingdom (+44)' },
  { iso: 'AE', code: '+971', label: 'UAE (+971)' },
  { iso: 'SA', code: '+966', label: 'Saudi Arabia (+966)' },
  { iso: 'QA', code: '+974', label: 'Qatar (+974)' },
  { iso: 'KW', code: '+965', label: 'Kuwait (+965)' },
  { iso: 'EG', code: '+20', label: 'Egypt (+20)' },
  { iso: 'TR', code: '+90', label: 'Türkiye (+90)' },
  { iso: 'PK', code: '+92', label: 'Pakistan (+92)' },
  { iso: 'IN', code: '+91', label: 'India (+91)' },
  { iso: 'MY', code: '+60', label: 'Malaysia (+60)' },
  { iso: 'ID', code: '+62', label: 'Indonesia (+62)' },
  { iso: 'NG', code: '+234', label: 'Nigeria (+234)' },
  { iso: 'KE', code: '+254', label: 'Kenya (+254)' },
  { iso: 'UG', code: '+256', label: 'Uganda (+256)' },
  { iso: 'ZA', code: '+27', label: 'South Africa (+27)' },
  { iso: 'DE', code: '+49', label: 'Germany (+49)' },
  { iso: 'FR', code: '+33', label: 'France (+33)' },
  { iso: 'AU', code: '+61', label: 'Australia (+61)' },
];

interface PhoneAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: SanctuaryUser, isNewUser: boolean) => void;
  title?: string;
}

export default function PhoneAuthModal({
  isOpen,
  onClose,
  onSuccess,
  title = 'Sign in with Phone',
}: PhoneAuthModalProps) {
  const reactId = useId();
  const recaptchaId = `phone-recaptcha-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [countryCode, setCountryCode] = useState('+1');
  const [localNumber, setLocalNumber] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [confirmation, setConfirmation] = useState<PhoneConfirmationResult | null>(null);

  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const t = window.setTimeout(() => setCooldownSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [cooldownSec]);

  useEffect(() => {
    if (!isOpen) {
      clearPhoneRecaptcha(recaptchaId);
      setStep('phone');
      setSmsCode('');
      setError(null);
      setNotice(null);
      setConfirmation(null);
      setCooldownSec(0);
    }
    return () => {
      clearPhoneRecaptcha(recaptchaId);
    };
  }, [isOpen, recaptchaId]);

  const buildFullNumber = (): string => {
    const trimmed = localNumber.trim();
    if (trimmed.startsWith('+')) {
      return normalizePhoneInput(trimmed);
    }
    const localDigits = trimmed.replace(/\D/g, '').replace(/^0+/, '');
    const prefixDigits = countryCode.replace(/\D/g, '');
    if (!localDigits) return '';
    return `+${prefixDigits}${localDigits}`;
  };

  const handleSendCode = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (sending || verifying) return;

    const fullNumber = buildFullNumber();
    if (!fullNumber || !isValidPhoneNumber(fullNumber)) {
      setError('Enter a valid phone number including your country code (for example, +14155550123).');
      return;
    }

    try {
      setSending(true);
      setError(null);
      setNotice(null);
      const result = await sendPhoneVerificationCode(fullNumber, recaptchaId);
      setConfirmation(result);
      setSentTo(fullNumber);
      setStep('code');
      setCooldownSec(45);
      setSmsCode('');
      setNotice(`We sent a 6-digit SMS verification code to ${fullNumber}.`);
    } catch (err: any) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSending(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmation || verifying || sending) return;

    const cleanCode = smsCode.replace(/\D/g, '').trim();
    if (cleanCode.length !== 6) {
      setError('Please enter the 6-digit code from your text message.');
      return;
    }

    try {
      setVerifying(true);
      setError(null);
      const { user, isNewUser } = await confirmPhoneVerificationCode(confirmation, cleanCode);
      clearPhoneRecaptcha(recaptchaId);
      onSuccess(user, isNewUser);
      onClose();
    } catch (err: any) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setVerifying(false);
    }
  };

  const handleChangeNumber = () => {
    clearPhoneRecaptcha(recaptchaId);
    setStep('phone');
    setConfirmation(null);
    setSmsCode('');
    setError(null);
    setNotice(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md rounded-2xl sm:rounded-3xl bg-white dark:bg-[#081b28] border border-slate-200 dark:border-white/15 shadow-2xl p-5 sm:p-6 space-y-4"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                  <Phone size={18} />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight truncate">
                    {step === 'code' ? 'Enter Verification Code' : title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {step === 'code'
                      ? `Sent via SMS to ${sentTo}`
                      : 'Receive a one-time 6-digit SMS code to sign in.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close phone sign-in"
                className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Alerts */}
            {error && (
              <div className="bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 text-red-700 dark:text-red-200 p-3 rounded-xl text-xs flex items-start gap-2">
                <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
                <p className="leading-snug font-medium">{error}</p>
              </div>
            )}

            {notice && !error && (
              <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/25 text-emerald-800 dark:text-emerald-200 p-3 rounded-xl text-xs flex items-start gap-2">
                <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                <p className="leading-snug font-medium">{notice}</p>
              </div>
            )}

            {/* Step 1: Enter Phone Number */}
            {step === 'phone' ? (
              <form onSubmit={handleSendCode} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
                    Country Code
                  </label>
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    disabled={sending}
                    className="w-full min-h-[44px] bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/15 rounded-xl px-3.5 py-2 text-base sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-brand-primary transition-colors"
                  >
                    {COUNTRY_PRESETS.map((preset) => (
                      <option key={preset.iso} value={preset.code} className="bg-white dark:bg-[#081b28] text-slate-900 dark:text-white">
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
                    Mobile Number
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="min-h-[46px] px-3 rounded-xl bg-slate-100 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-sm font-mono font-bold text-slate-700 dark:text-sky-200 flex items-center shrink-0">
                      {countryCode}
                    </span>
                    <input
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      placeholder="415 555 0123"
                      value={localNumber}
                      onChange={(e) => setLocalNumber(e.target.value)}
                      disabled={sending}
                      autoFocus
                      className="w-full min-h-[46px] bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/15 rounded-xl px-3.5 py-2 text-base sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-brand-primary transition-colors"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Or type your full international number starting with +.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={sending}
                  className="btn-3d btn-3d-aurora w-full min-h-[46px] py-2.5 px-5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {sending ? (
                    <>
                      <RefreshCw size={15} className="animate-spin" />
                      <span>Sending SMS Code...</span>
                    </>
                  ) : (
                    <>
                      <Phone size={15} />
                      <span>Send Verification Code</span>
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* Step 2: Verify 6-digit OTP */
              <form onSubmit={handleVerifyCode} className="space-y-3.5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 block">
                    6-Digit SMS Code
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="123456"
                    value={smsCode}
                    onChange={(e) => setSmsCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    disabled={verifying}
                    autoFocus
                    className="w-full min-h-[50px] bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/15 rounded-xl px-4 py-2 text-center font-mono text-2xl tracking-[0.4em] font-bold text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-brand-primary transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  disabled={verifying || smsCode.replace(/\D/g, '').length !== 6}
                  className="btn-3d btn-3d-aurora w-full min-h-[46px] py-2.5 px-5 bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer disabled:opacity-60 transition-colors"
                >
                  {verifying ? (
                    <>
                      <RefreshCw size={15} className="animate-spin" />
                      <span>Verifying Code...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={15} />
                      <span>Verify &amp; Sign In</span>
                    </>
                  )}
                </button>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleChangeNumber}
                    disabled={verifying || sending}
                    className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-brand-primary flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <ArrowLeft size={13} />
                    <span>Change number</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleSendCode()}
                    disabled={cooldownSec > 0 || sending || verifying}
                    className="text-xs font-bold text-brand-primary hover:underline cursor-pointer disabled:opacity-50 disabled:no-underline"
                  >
                    {sending
                      ? 'Resending...'
                      : cooldownSec > 0
                      ? `Resend in ${cooldownSec}s`
                      : 'Resend Code'}
                  </button>
                </div>
              </form>
            )}

            {/* Invisible reCAPTCHA mount anchor */}
            <div id={recaptchaId} className="sr-only" />

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-white/10">
              <ShieldCheck size={12} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Protected by Firebase Phone Auth &amp; reCAPTCHA</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
