import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Check, Clock, BookOpen, X, Sparkles, BellRing } from 'lucide-react';
import { getPrayerVirtuePrompt } from '../services/prayerCheckInService.ts';

interface PrayerCheckInAlertProps {
  open: boolean;
  prayerName: string;
  prayerTimeStr?: string;
  minutesSince?: number;
  onConfirmPrayed: () => void;
  onSnooze: (minutes: number) => void;
  onOpenGuide: () => void;
  onDismiss: () => void;
}

const BURST_PARTICLES = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2;
  const dist = 76 + (i % 3) * 26;
  return {
    id: i,
    tx: Math.cos(angle) * dist,
    ty: Math.sin(angle) * dist,
    size: i % 2 === 0 ? 9 : 6,
    delay: (i % 4) * 0.03,
    color: i % 3 === 0 ? '#f59e0b' : i % 3 === 1 ? '#10b981' : '#38bdf8',
  };
});

export default function PrayerCheckInAlert({
  open,
  prayerName,
  prayerTimeStr,
  minutesSince = 20,
  onConfirmPrayed,
  onSnooze,
  onOpenGuide,
  onDismiss,
}: PrayerCheckInAlertProps) {
  const [celebrating, setCelebrating] = useState(false);

  useEffect(() => {
    if (!open) setCelebrating(false);
  }, [open, prayerName]);

  const virtue = getPrayerVirtuePrompt(prayerName);

  const handleConfirm = () => {
    if (celebrating) return;
    setCelebrating(true);
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([25, 35, 50]);
      }
    } catch {}
    setTimeout(() => {
      onConfirmPrayed();
      setCelebrating(false);
    }, 950);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="prayer-checkin-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-950/65 dark:bg-black/75 backdrop-blur-md"
          onClick={onDismiss}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="prayer-checkin-title"
            initial={{ opacity: 0, scale: 0.88, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 18 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-3xl overflow-hidden bg-white dark:bg-[#081b29] border border-emerald-500/25 dark:border-emerald-400/25 shadow-[0_28px_80px_-12px_rgba(0,0,0,0.55)] text-slate-900 dark:text-white"
          >
            {/* Radiant animated top glow strip */}
            <motion.div
              aria-hidden="true"
              className="h-1.5 w-full bg-gradient-to-r from-emerald-500 via-amber-400 to-emerald-500 bg-[length:200%_100%]"
              animate={{ backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'] }}
              transition={{ duration: 3.2, repeat: Infinity, ease: 'linear' }}
            />

            {/* Close affordance */}
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close prayer check-in"
              className="absolute top-4 right-4 z-20 min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="relative px-6 pt-8 pb-6 flex flex-col items-center text-center">
              {/* Vigorous Animated Mihrab / Ripple Prayer Emblem */}
              <div className="relative w-32 h-32 flex items-center justify-center mb-5">
                {/* Outer expanding energy rings */}
                {[0, 1, 2].map((ring) => (
                  <motion.span
                    key={ring}
                    aria-hidden="true"
                    className={`absolute inset-0 rounded-full border-2 ${
                      celebrating
                        ? 'border-amber-400/70'
                        : 'border-emerald-500/45 dark:border-emerald-400/40'
                    }`}
                    initial={{ scale: 0.65, opacity: 0.85 }}
                    animate={{ scale: celebrating ? 1.55 : 1.38, opacity: 0 }}
                    transition={{
                      duration: celebrating ? 0.9 : 2.1,
                      repeat: celebrating ? 0 : Infinity,
                      delay: ring * (celebrating ? 0.12 : 0.7),
                      ease: 'easeOut',
                    }}
                  />
                ))}

                {/* Celebratory burst particles when confirmed */}
                <AnimatePresence>
                  {celebrating &&
                    BURST_PARTICLES.map((p) => (
                      <motion.span
                        key={p.id}
                        aria-hidden="true"
                        initial={{ x: 0, y: 0, scale: 0.4, opacity: 1 }}
                        animate={{ x: p.tx, y: p.ty, scale: 1.15, opacity: 0 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.75, delay: p.delay, ease: 'easeOut' }}
                        style={{
                          width: p.size,
                          height: p.size,
                          backgroundColor: p.color,
                        }}
                        className="absolute rounded-full pointer-events-none"
                      />
                    ))}
                </AnimatePresence>

                {/* Energetic rotating geometric diamond halo */}
                <motion.svg
                  aria-hidden="true"
                  viewBox="0 0 120 120"
                  className="absolute inset-0 w-full h-full text-amber-500/35 dark:text-amber-300/30"
                  animate={{ rotate: celebrating ? 180 : 360 }}
                  transition={{ duration: celebrating ? 0.8 : 22, repeat: celebrating ? 0 : Infinity, ease: 'linear' }}
                >
                  <rect x="26" y="26" width="68" height="68" rx="14" fill="none" stroke="currentColor" strokeWidth="1.8" />
                  <rect
                    x="26"
                    y="26"
                    width="68"
                    height="68"
                    rx="14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    transform="rotate(45 60 60)"
                  />
                </motion.svg>

                {/* Central energetic prayer icon medallion */}
                <motion.div
                  animate={
                    celebrating
                      ? { scale: [1, 1.28, 1.05], rotate: [0, -8, 8, 0] }
                      : { scale: [1, 1.07, 1], y: [0, -4, 0] }
                  }
                  transition={
                    celebrating
                      ? { duration: 0.55, ease: 'easeOut' }
                      : { duration: 1.85, repeat: Infinity, ease: 'easeInOut' }
                  }
                  className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center shadow-xl ${
                    celebrating
                      ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-emerald-500/40'
                      : 'bg-gradient-to-br from-emerald-600 via-emerald-500 to-amber-500 text-white shadow-emerald-600/30'
                  }`}
                >
                  {celebrating ? (
                    <Check size={38} strokeWidth={3.2} />
                  ) : (
                    /* Animated Qiyam/Ruku/Sujud inspired crescent & worshipper glyph */
                    <motion.svg
                      viewBox="0 0 48 48"
                      className="w-11 h-11"
                      fill="none"
                      aria-hidden="true"
                    >
                      <motion.path
                        d="M24 6.5c-4.5 1.8-7.5 6.1-7.5 11.1 0 3.3 1.4 6.3 3.7 8.4-5.2-1.2-9-5.8-9-11.3 0-4.9 3.1-9.2 7.6-10.7C16.2 4.7 13 6.2 10.6 8.6"
                        stroke="rgba(255,255,255,0.45)"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                      {/* Animated bowing figure motion arc */}
                      <motion.g
                        animate={{
                          rotate: [0, 14, 0, -4, 0],
                          y: [0, 1.5, 0],
                        }}
                        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                        style={{ transformOrigin: '24px 36px' }}
                      >
                        <circle cx="24" cy="14" r="3.6" fill="white" />
                        <path
                          d="M24 19.2c-2.8 0-4.6 2-4.6 4.7v6.6l-3.4 5.2h16l-3.4-5.2v-6.6c0-2.7-1.8-4.7-4.6-4.7z"
                          fill="white"
                        />
                        <motion.path
                          d="M17.5 22.5L13 17.8M30.5 22.5L35 17.8"
                          stroke="white"
                          strokeWidth="2.6"
                          strokeLinecap="round"
                          animate={{ opacity: [0.65, 1, 0.65] }}
                          transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                        />
                      </motion.g>
                      <path
                        d="M10 38.5h28"
                        stroke="rgba(255,255,255,0.85)"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      />
                    </motion.svg>
                  )}
                </motion.div>
              </div>

              {/* Clean unboxed metadata kicker */}
              <div className="flex items-center justify-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 mb-1.5">
                <BellRing size={13} className={celebrating ? '' : 'animate-bounce'} />
                <span>{minutesSince}+ min since {prayerName}</span>
                {prayerTimeStr && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{prayerTimeStr}</span>
                  </>
                )}
              </div>

              <h2
                id="prayer-checkin-title"
                className="text-2xl sm:text-[26px] font-black tracking-tight text-slate-900 dark:text-white leading-tight mb-2"
              >
                {celebrating ? 'Masha’Allah! Prayer Logged' : `Have you prayed ${prayerName}?`}
              </h2>

              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-sm mb-1.5">
                {celebrating
                  ? 'May Allah accept your Salah and fill your day with Barakah. (+5 Hasanat)'
                  : virtue.motivation}
              </p>

              {!celebrating && (
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-6">
                  {virtue.title} · {virtue.rakats}
                </p>
              )}

              {/* Primary Energetic Action Buttons */}
              {!celebrating ? (
                <div className="w-full space-y-2.5">
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.015 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={handleConfirm}
                    className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Check size={18} strokeWidth={2.8} />
                    <span>Yes, I Prayed {prayerName}! (+5 Hasanat)</span>
                  </motion.button>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => onSnooze(10)}
                      className="min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/10 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <Clock size={14} className="text-amber-500" />
                      <span>Remind in 10m</span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenGuide}
                      className="min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/[0.04] hover:bg-slate-100 dark:hover:bg-white/10 text-slate-800 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <BookOpen size={14} className="text-emerald-600 dark:text-emerald-400" />
                      <span>Prayer Guide</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex items-center gap-2 text-amber-600 dark:text-amber-300 font-bold text-sm">
                  <Sparkles size={16} />
                  <span>Reward Recorded</span>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
