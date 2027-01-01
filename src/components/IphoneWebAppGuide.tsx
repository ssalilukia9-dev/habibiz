import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  Copy,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { CANONICAL_PUBLIC_WEB_URL } from '../services/shareService.ts';

interface IphoneWebAppGuideProps {
  defaultOpen?: boolean;
  compact?: boolean;
}

export interface IphoneWebAppFloatingPromptProps {
  isOpen: boolean;
  onDismiss: () => void;
  hasPendingTour?: boolean;
  autoDismissMs?: number;
}

export function detectIosInstallState() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { isIos: false, isStandalone: false, isNonSafariIos: false };
  }
  const ua = navigator.userAgent || '';
  const isIos =
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as any).standalone === true;
  const isNonSafariIos =
    isIos && /CriOS|FxiOS|OPiOS|EdgiOS|Instagram|FBAN|FBAV|WhatsApp|Line\//i.test(ua);
  return { isIos, isStandalone, isNonSafariIos };
}

function getInstallUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    const origin = window.location.origin;
    if (origin.startsWith('https://') && !origin.includes('localhost')) {
      return origin;
    }
  }
  return CANONICAL_PUBLIC_WEB_URL;
}

function buildSteps(isNonSafariIos: boolean) {
  return [
    {
      icon: Compass,
      title: '1. Open this link in Safari',
      detail: isNonSafariIos
        ? 'Tap the menu (⋯) or Share button and choose “Open in Safari” first.'
        : 'iPhone Home Screen apps can only be added from Safari (not WhatsApp, Instagram, or Chrome).',
    },
    {
      icon: Share,
      title: '2. Tap the Share button',
      detail: 'Find the square-with-arrow Share icon at the bottom center of Safari.',
    },
    {
      icon: PlusSquare,
      title: '3. Tap “Add to Home Screen”',
      detail: 'Scroll down in the Share menu, tap “Add to Home Screen”, then tap “Add”.',
    },
    {
      icon: CheckCircle2,
      title: '4. Open the icon & stay signed in',
      detail: 'Launch Habibi Sanctuary from your Home Screen like a full-screen app.',
    },
  ];
}

export function IphoneWebAppFloatingPrompt({
  isOpen,
  onDismiss,
  hasPendingTour = false,
  autoDismissMs = 22000,
}: IphoneWebAppFloatingPromptProps) {
  const { isNonSafariIos } = useMemo(() => detectIosInstallState(), []);
  const installUrl = useMemo(() => getInstallUrl(), []);
  const steps = useMemo(() => buildSteps(isNonSafariIos), [isNonSafariIos]);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(autoDismissMs);
  const lastTickRef = useRef<number>(Date.now());
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  useEffect(() => {
    if (!isOpen) {
      remainingRef.current = autoDismissMs;
      setPaused(false);
      return;
    }
    lastTickRef.current = Date.now();
    const timer = window.setInterval(() => {
      if (paused) {
        lastTickRef.current = Date.now();
        return;
      }
      const now = Date.now();
      remainingRef.current -= now - lastTickRef.current;
      lastTickRef.current = now;
      if (remainingRef.current <= 0) {
        window.clearInterval(timer);
        onDismissRef.current();
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [isOpen, paused, autoDismissMs]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(installUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-label="Set up Habibi Sanctuary as an iPhone Web App"
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.97 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={() => setPaused(true)}
          className="fixed inset-x-3 bottom-[calc(16px+env(safe-area-inset-bottom,0px))] sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[390px] z-[185] rounded-2xl bg-[#0F172A]/97 border border-white/15 shadow-2xl text-slate-100 overflow-hidden backdrop-blur-md"
        >
          {/* Header */}
          <div className="px-4 pt-3.5 pb-2.5 flex items-start justify-between gap-2.5 border-b border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300 shrink-0">
                <Smartphone size={16} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white leading-tight">
                  Set Up on iPhone (Web App)
                </h3>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Save to your Home Screen in 4 quick Safari steps
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close iPhone setup instructions"
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            >
              <X size={16} />
            </button>
          </div>

          {/* 4 Steps */}
          <ol className="px-4 py-3 space-y-2.5 max-h-[42dvh] overflow-y-auto">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-lg bg-white/[0.08] border border-white/12 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5">
                    <Icon size={13} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white leading-snug">{step.title}</p>
                    <p className="text-[11px] text-slate-300 leading-relaxed mt-0.5">
                      {step.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Actions */}
          <div className="px-4 py-3 border-t border-white/10 flex items-center justify-between gap-2 bg-black/20">
            <button
              type="button"
              onClick={handleCopyLink}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-white flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              {copiedUrl ? (
                <>
                  <Check size={13} className="text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>Copy Link</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onDismiss}
              className="min-h-[36px] px-4 py-1.5 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-xs font-bold cursor-pointer transition-colors"
            >
              {hasPendingTour ? 'Got it · Start Tour' : 'Got it'}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function IphoneWebAppGuide({
  defaultOpen,
  compact = false,
}: IphoneWebAppGuideProps) {
  const { isIos, isStandalone, isNonSafariIos } = useMemo(() => detectIosInstallState(), []);
  const [isOpen, setIsOpen] = useState<boolean>(() =>
    defaultOpen !== undefined ? defaultOpen : isIos && !isStandalone
  );
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (defaultOpen === true) setIsOpen(true);
  }, [defaultOpen]);

  const installUrl = useMemo(() => getInstallUrl(), []);
  const steps = useMemo(() => buildSteps(isNonSafariIos), [isNonSafariIos]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(installUrl);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  if (isStandalone && !defaultOpen) {
    return (
      <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-200">
        <CheckCircle2 size={15} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
        <span>Installed as an iPhone Web App. Sign in below to sync your progress.</span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white/88 dark:bg-brand-depth/85 border border-slate-200 dark:border-white/12 shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className={`w-full ${
          compact ? 'px-3.5 py-2.5' : 'px-4 py-3'
        } flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-slate-50/70 dark:hover:bg-white/[0.03] transition-colors`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-brand-primary/12 border border-brand-primary/25 flex items-center justify-center text-brand-primary shrink-0">
            <Smartphone size={15} />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight">
              Using an iPhone? Install as a Web App
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
              4 quick Safari steps for new sign-ins (no App Store needed)
            </div>
          </div>
        </div>
        <ChevronDown
          size={15}
          className={`text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="px-4 pb-4 pt-1 border-t border-slate-200/80 dark:border-white/10 space-y-3">
          <ol className="space-y-2.5 pt-2">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-white/[0.07] border border-slate-200/80 dark:border-white/10 flex items-center justify-center text-brand-primary shrink-0 mt-0.5">
                    <Icon size={13} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      {step.title}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                      {step.detail}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-white/10">
            <span className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
              Safari link: <strong className="text-slate-800 dark:text-slate-200 font-medium">{installUrl}</strong>
            </span>
            <button
              type="button"
              onClick={handleCopyLink}
              className="min-h-[34px] px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/10 hover:bg-slate-200/80 dark:hover:bg-white/15 border border-slate-200 dark:border-white/15 text-[11px] font-bold text-slate-800 dark:text-white flex items-center justify-center gap-1.5 cursor-pointer shrink-0 transition-colors"
            >
              {copiedUrl ? (
                <>
                  <Check size={13} className="text-emerald-600 dark:text-emerald-400" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Copy size={13} />
                  <span>Copy Link for Safari</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
