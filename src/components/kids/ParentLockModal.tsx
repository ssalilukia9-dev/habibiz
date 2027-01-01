import React, { useState, useEffect, useMemo } from 'react';
import { Lock, Unlock, ShieldCheck, X, Delete, AlertCircle } from 'lucide-react';
import { parentKidsLockService } from '../../services/parentKidsLockService.ts';

interface ParentLockModalProps {
  isOpen: boolean;
  mode: 'lock' | 'unlock';
  uid?: string | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ParentLockModal({
  isOpen,
  mode,
  uid,
  onClose,
  onSuccess,
}: ParentLockModalProps) {
  const [step, setStep] = useState<'enter' | 'confirm' | 'recover'>('enter');
  const [pin, setPin] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [error, setError] = useState('');
  const [recoveryAnswer, setRecoveryAnswer] = useState('');

  // Simple parent-level math check so a parent is never locked out if PIN is forgotten
  const mathChallenge = useMemo(() => {
    const a = 7 + Math.floor(Math.random() * 6); // 7..12
    const b = 6 + Math.floor(Math.random() * 6); // 6..11
    return { a, b, answer: String(a * b) };
  }, [isOpen, step]);

  useEffect(() => {
    if (!isOpen) return;
    setStep('enter');
    setPin('');
    setFirstPin('');
    setError('');
    setRecoveryAnswer('');
  }, [isOpen, mode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (step === 'recover') return;
      if (/^[0-9]$/.test(e.key)) {
        if (pin.length >= 4) return;
        const next = pin + e.key;
        setError('');
        setPin(next);
        if (next.length === 4) {
          setTimeout(() => submitPin(next), 120);
        }
      } else if (e.key === 'Backspace') {
        setError('');
        setPin((prev) => prev.slice(0, -1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isOpen) return null;

  const submitPin = (candidate: string) => {
    if (candidate.length !== 4) return;
    if (mode === 'lock') {
      if (step === 'enter') {
        setFirstPin(candidate);
        setPin('');
        setError('');
        setStep('confirm');
      } else if (step === 'confirm') {
        if (candidate !== firstPin) {
          setError('PINs do not match. Please try again.');
          setPin('');
          return;
        }
        try {
          parentKidsLockService.enableLock(candidate, uid);
          onSuccess();
          onClose();
        } catch (err: any) {
          setError(err?.message || 'Could not enable Parent Lock.');
        }
      }
    } else {
      const ok = parentKidsLockService.unlockWithPin(candidate, uid);
      if (!ok) {
        setError('Incorrect PIN. Try again.');
        setPin('');
        return;
      }
      onSuccess();
      onClose();
    }
  };

  const handleDigit = (d: string) => {
    if (pin.length >= 4) return;
    setError('');
    const next = pin + d;
    setPin(next);
    if (next.length === 4) {
      setTimeout(() => submitPin(next), 120);
    }
  };

  const handleBackspace = () => {
    setError('');
    setPin((prev) => prev.slice(0, -1));
  };

  const handleRecoverSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (recoveryAnswer.trim() === mathChallenge.answer) {
      parentKidsLockService.forceUnlock(uid);
      onSuccess();
      onClose();
    } else {
      setError('Not quite — please solve the parent check carefully.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[10090] bg-[#04130F]/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Parent Verification"
    >
      <div
        className="relative w-full max-w-sm rounded-[28px] bg-[#FFFCF5] dark:bg-[#0E201C] border border-[#E5DCC6] dark:border-[#1E3B34] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Distinct Calm Parent-Only Header */}
        <div
          data-keep-dark="true"
          className="relative bg-gradient-to-br from-[#0A2F26] to-[#114236] px-6 pt-6 pb-5 text-center space-y-2"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-3.5 right-3.5 w-10 h-10 rounded-xl text-emerald-100/80 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer transition-colors"
          >
            <X size={18} />
          </button>

          <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-400/20 border border-amber-300/40 text-amber-200 flex items-center justify-center">
            {mode === 'lock' ? <Lock size={21} /> : <Unlock size={21} />}
          </div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-200/90">
            Parents Only
          </p>
          <h3 className="text-lg font-extrabold font-display text-white">
            {step === 'recover'
              ? 'Parent Verification'
              : mode === 'lock'
              ? step === 'enter'
                ? 'Set 4-Digit Parent PIN'
                : 'Confirm Your PIN'
              : 'Enter Parent PIN'}
          </h3>
          <p className="text-xs text-emerald-100/85 leading-relaxed">
            {step === 'recover'
              ? 'Solve this quick question to unlock all app sections.'
              : mode === 'lock'
              ? step === 'enter'
                ? 'Lock other sections so your child stays safely inside Kids & Learn.'
                : 'Re-enter the same 4-digit PIN to turn on Parent Lock.'
              : 'Enter your 4-digit PIN to leave safe learning mode.'}
          </p>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {step === 'recover' ? (
            <form onSubmit={handleRecoverSubmit} className="space-y-4">
              <div className="rounded-2xl bg-[#F4EFE2] dark:bg-[#142B25] border border-[#E5DCC6] dark:border-[#214038] p-4 text-center">
                <p className="text-xs text-[#546B64] dark:text-slate-300 mb-1">What is</p>
                <p className="text-2xl font-extrabold font-mono text-[#0F7656] dark:text-emerald-300 tabular-nums">
                  {mathChallenge.a} × {mathChallenge.b} = ?
                </p>
              </div>
              <input
                type="number"
                inputMode="numeric"
                value={recoveryAnswer}
                onChange={(e) => {
                  setRecoveryAnswer(e.target.value);
                  setError('');
                }}
                placeholder="Enter answer"
                className="w-full min-h-[48px] rounded-2xl bg-[#F8F4E9] dark:bg-[#142B25] border border-[#DDD4BC] dark:border-[#214038] px-4 py-3 text-center text-base font-bold text-[#143028] dark:text-emerald-50 focus:outline-none focus:border-[#0F7656]"
                autoFocus
              />
              {error && (
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center justify-center gap-1.5 text-center">
                  <AlertCircle size={14} className="shrink-0" /> {error}
                </p>
              )}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setStep('enter');
                    setError('');
                  }}
                  className="flex-1 min-h-[48px] rounded-2xl border border-[#DDD4BC] dark:border-[#214038] text-xs font-bold text-[#26423A] dark:text-emerald-50 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer transition-colors"
                >
                  Back to PIN
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[48px] rounded-2xl bg-[#0F7656] hover:bg-[#0C6046] text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  Unlock App
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* PIN Dots */}
              <div className="flex items-center justify-center gap-4 py-1.5" aria-label={`${pin.length} of 4 digits entered`}>
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`w-4 h-4 rounded-full border-2 transition-transform duration-150 ${
                      idx < pin.length
                        ? 'bg-[#0F7656] border-[#0F7656] dark:bg-amber-400 dark:border-amber-400 scale-110'
                        : 'border-[#CFC5AC] dark:border-[#2A4C43] bg-transparent'
                    }`}
                  />
                ))}
              </div>

              {error && (
                <p className="text-xs font-semibold text-rose-700 dark:text-rose-300 flex items-center justify-center gap-1.5 text-center">
                  <AlertCircle size={14} className="shrink-0" /> {error}
                </p>
              )}

              {/* Mobile-First Touch Keypad (>= 52px targets) */}
              <div className="grid grid-cols-3 gap-2.5">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleDigit(d)}
                    className="h-14 rounded-2xl bg-[#F4EFE2] dark:bg-[#142B25] border border-[#E5DCC6] dark:border-[#214038] text-xl font-bold text-[#143028] dark:text-emerald-50 hover:border-[#0F7656] dark:hover:border-emerald-400 active:scale-95 transition-transform cursor-pointer tabular-nums"
                  >
                    {d}
                  </button>
                ))}
                <div />
                <button
                  type="button"
                  onClick={() => handleDigit('0')}
                  className="h-14 rounded-2xl bg-[#F4EFE2] dark:bg-[#142B25] border border-[#E5DCC6] dark:border-[#214038] text-xl font-bold text-[#143028] dark:text-emerald-50 hover:border-[#0F7656] dark:hover:border-emerald-400 active:scale-95 transition-transform cursor-pointer tabular-nums"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handleBackspace}
                  aria-label="Backspace"
                  className="h-14 rounded-2xl bg-[#F4EFE2] dark:bg-[#142B25] border border-[#E5DCC6] dark:border-[#214038] text-[#4C655D] dark:text-slate-300 hover:text-[#143028] dark:hover:text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                >
                  <Delete size={20} />
                </button>
              </div>

              {mode === 'unlock' && (
                <button
                  type="button"
                  onClick={() => {
                    setStep('recover');
                    setError('');
                  }}
                  className="w-full min-h-[40px] text-center text-xs font-semibold text-[#546B64] dark:text-slate-300 hover:text-[#0F7656] dark:hover:text-amber-300 underline cursor-pointer"
                >
                  Forgot PIN? Parent Verification
                </button>
              )}

              {mode === 'lock' && (
                <p className="text-[11px] text-[#546B64] dark:text-slate-300 flex items-center justify-center gap-1.5 text-center leading-snug">
                  <ShieldCheck size={14} className="text-[#0F7656] dark:text-emerald-300 shrink-0" />
                  <span>Only Kids &amp; Learn stays open until you enter your PIN.</span>
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
