import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Compass,
  Send,
  X,
  ArrowRight,
  Sparkles,
  WifiOff,
  RotateCcw,
} from 'lucide-react';
import {
  AppGuideEntry,
  QUICK_GUIDE_PROMPTS,
  analyzeGreetingAndCasual,
  findBestGuideMatches,
} from '../data/aliyahAppGuideKnowledge.ts';

interface AliyahAppGuideBotProps {
  activeSectionKey: string;
  onNavigate: (tab: string, extra?: Record<string, any>) => void;
  onStartTour?: () => void;
  hideIcon?: boolean;
}

interface GuideMessage {
  id: string;
  role: 'guide' | 'user';
  text: string;
  entries?: AppGuideEntry[];
}

const AUTO_HIDE_MS = 90_000; // 1 minute 30 seconds
const SVG_RING_RADIUS = 22;
const SVG_RING_CIRCUMFERENCE = 2 * Math.PI * SVG_RING_RADIUS;

const INITIAL_WELCOME: GuideMessage = {
  id: 'welcome',
  role: 'guide',
  text: 'Assalamu Alaikum! I’m Aliyah’s offline App Guide. Ask how to post on NoorTalk, become a seller, use Habibi Chat, how Firdaus Charity works, or where to find any feature.',
};

export default function AliyahAppGuideBot({
  activeSectionKey,
  onNavigate,
  onStartTour,
  hideIcon = false,
}: AliyahAppGuideBotProps) {
  const [isIconVisible, setIsIconVisible] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [remainingMs, setRemainingMs] = useState(AUTO_HIDE_MS);
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState<GuideMessage[]>([INITIAL_WELCOME]);

  const deadlineRef = useRef<number>(Date.now() + AUTO_HIDE_MS);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const revealForFullWindow = useCallback(() => {
    setIsIconVisible(true);
    setRemainingMs(AUTO_HIDE_MS);
    deadlineRef.current = Date.now() + AUTO_HIDE_MS;
  }, []);

  // Allow reopening from Settings or any button anytime
  useEffect(() => {
    const handleOpenEvent = () => {
      revealForFullWindow();
      setIsPanelOpen(true);
    };
    window.addEventListener('open_aliyah_app_guide', handleOpenEvent);
    return () => window.removeEventListener('open_aliyah_app_guide', handleOpenEvent);
  }, [revealForFullWindow]);

  // Auto-hide countdown after 1 min 30 sec (paused while panel is open)
  useEffect(() => {
    if (!isIconVisible || isPanelOpen) return;

    deadlineRef.current = Date.now() + AUTO_HIDE_MS;
    setRemainingMs(AUTO_HIDE_MS);

    const tick = window.setInterval(() => {
      const left = deadlineRef.current - Date.now();
      if (left <= 0) {
        setRemainingMs(0);
        setIsIconVisible(false);
        window.clearInterval(tick);
      } else {
        setRemainingMs(left);
      }
    }, 1000);

    return () => window.clearInterval(tick);
  }, [isIconVisible, isPanelOpen, activeSectionKey]);

  useEffect(() => {
    if (isPanelOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isPanelOpen]);

  useEffect(() => {
    if (isPanelOpen) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 120);
      return () => window.clearTimeout(t);
    }
  }, [isPanelOpen]);

  const askQuestion = useCallback((rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q) return;

    const userMsg: GuideMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: q,
    };

    const casual = analyzeGreetingAndCasual(q);
    if (casual.pureCasualReply) {
      setMessages((prev) => [
        ...prev,
        userMsg,
        {
          id: `g_${Date.now() + 1}`,
          role: 'guide',
          text: casual.pureCasualReply as string,
        },
      ]);
      setInputValue('');
      return;
    }

    const searchTarget = casual.strippedQuery || q;
    const matches = findBestGuideMatches(searchTarget, 1);
    const guideMsg: GuideMessage =
      matches.length > 0
        ? {
            id: `g_${Date.now() + 1}`,
            role: 'guide',
            text: `${casual.greetingPrefix}Here’s the best answer:`,
            entries: matches.slice(0, 1),
          }
        : {
            id: `g_${Date.now() + 1}`,
            role: 'guide',
            text: `${casual.greetingPrefix}I couldn’t find an exact offline match for that. Try asking about NoorTalk, becoming a seller, Habibi Chat, Firdaus Charity, Ramadan Mode, Aliyah Memorise, Prayer Times, or email support at muslimhabibi06@gmail.com.`,
          };

    setMessages((prev) => [...prev, userMsg, guideMsg]);
    setInputValue('');
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    askQuestion(inputValue);
  };

  const handleResetChat = () => {
    setMessages([INITIAL_WELCOME]);
    setInputValue('');
  };

  const handleClosePanel = () => {
    setIsPanelOpen(false);
    // Restart a fresh 90-second visibility window once closed
    revealForFullWindow();
  };

  if (hideIcon && !isPanelOpen) return null;

  const progressRatio = Math.max(0, Math.min(1, remainingMs / AUTO_HIDE_MS));
  const ringOffset = SVG_RING_CIRCUMFERENCE * (1 - progressRatio);
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const timeLabel = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;

  return (
    <>
      {/* Floating Icon (Appears per section, disappears after 1m 30s) */}
      <AnimatePresence>
        {isIconVisible && !isPanelOpen && !hideIcon && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-24 md:bottom-6 right-4 md:right-6 z-[9500] flex items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => setIsPanelOpen(true)}
              aria-label={`Open Aliyah Offline App Guide (auto-hides in ${timeLabel})`}
              title={`Aliyah App Guide (offline) · hides in ${timeLabel}`}
              className="group relative w-11 h-11 rounded-full bg-white dark:bg-[#111927] border border-slate-200/90 dark:border-white/15 shadow-lg flex items-center justify-center cursor-pointer transition-transform active:scale-95 hover:scale-105"
            >
              {/* Subtle 90-second circular countdown hairline */}
              <svg
                aria-hidden="true"
                viewBox="0 0 48 48"
                className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
              >
                <circle
                  cx="24"
                  cy="24"
                  r={SVG_RING_RADIUS}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  className="text-slate-200/70 dark:text-white/10"
                />
                <circle
                  cx="24"
                  cy="24"
                  r={SVG_RING_RADIUS}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeDasharray={SVG_RING_CIRCUMFERENCE}
                  strokeDashoffset={ringOffset}
                  className="text-slate-500 dark:text-slate-300 transition-[stroke-dashoffset] duration-1000 linear"
                />
              </svg>

              <Compass size={18} className="text-slate-700 dark:text-slate-200 relative z-10" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact Offline Guide Drawer / Card */}
      <AnimatePresence>
        {isPanelOpen && (
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="Aliyah Offline App Guide"
            className="fixed bottom-20 md:bottom-6 right-3 sm:right-6 z-[9600] w-[calc(100vw-1.5rem)] max-w-[360px] max-h-[72dvh] rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0E1726] text-slate-900 dark:text-slate-100 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/90 dark:bg-white/[0.03] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-brand-primary/15 border border-brand-primary/30 flex items-center justify-center text-brand-primary shrink-0">
                  <Sparkles size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-black tracking-tight text-slate-900 dark:text-white truncate">
                    Aliyah App Guide
                  </p>
                  <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <WifiOff size={10} className="shrink-0" />
                    <span>Instant offline help · no API</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={handleResetChat}
                  aria-label="Clear conversation"
                  title="Clear"
                  className="w-7 h-7 rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <RotateCcw size={13} />
                </button>
                <button
                  type="button"
                  onClick={handleClosePanel}
                  aria-label="Close Aliyah App Guide"
                  className="w-7 h-7 rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-500 dark:text-slate-300 flex items-center justify-center cursor-pointer transition-colors"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[92%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-brand-primary text-white dark:text-brand-depth font-semibold'
                        : 'bg-slate-100 dark:bg-white/[0.06] text-slate-800 dark:text-slate-100 border border-slate-200/70 dark:border-white/10'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {msg.entries && msg.entries.length > 0 && (
                    <div className="mt-2 w-full space-y-2">
                      {msg.entries.map((entry) => (
                        <div
                          key={`${msg.id}_${entry.id}`}
                          className="rounded-xl border border-slate-200 dark:border-white/12 bg-white dark:bg-[#132035] p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-black text-slate-900 dark:text-white leading-snug">
                              {entry.title}
                            </p>
                            <span className="text-[9px] font-bold uppercase tracking-wider text-brand-primary shrink-0">
                              {entry.category}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                            {entry.answer}
                          </p>
                          {entry.steps && entry.steps.length > 0 && (
                            <ol className="space-y-1 pl-4 list-decimal text-[11px] text-slate-700 dark:text-slate-200 leading-snug">
                              {entry.steps.map((step, i) => (
                                <li key={i}>{step}</li>
                              ))}
                            </ol>
                          )}
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {entry.navTarget && (
                              <button
                                type="button"
                                onClick={() => {
                                  onNavigate(entry.navTarget!.tab, entry.navTarget!.extra);
                                  handleClosePanel();
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-primary/12 hover:bg-brand-primary/20 border border-brand-primary/30 text-[11px] font-bold text-brand-primary cursor-pointer transition-colors"
                              >
                                <span>{entry.navTarget.label}</span>
                                <ArrowRight size={11} />
                              </button>
                            )}
                            {entry.id === 'replay-tour' && onStartTour && (
                              <button
                                type="button"
                                onClick={() => {
                                  handleClosePanel();
                                  onStartTour();
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-brand-primary/12 hover:bg-brand-primary/20 border border-brand-primary/30 text-[11px] font-bold text-brand-primary cursor-pointer transition-colors"
                              >
                                <span>Start Tour Guide</span>
                                <ArrowRight size={11} />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {/* Quick Suggestions */}
              {messages.length === 1 && (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {QUICK_GUIDE_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => askQuestion(prompt)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/12 bg-slate-50 dark:bg-white/[0.04] hover:border-brand-primary/40 hover:text-brand-primary text-[11px] font-medium text-slate-700 dark:text-slate-200 text-left cursor-pointer transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <form
              onSubmit={handleSubmit}
              className="p-2.5 border-t border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-black/25 flex items-center gap-2 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask where to find or activate..."
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1322] text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-brand-primary"
              />
              <button
                type="submit"
                disabled={!inputValue.trim()}
                aria-label="Send question"
                className="w-9 h-9 rounded-xl bg-brand-primary hover:opacity-90 disabled:opacity-40 text-white dark:text-brand-depth flex items-center justify-center shrink-0 cursor-pointer transition-opacity"
              >
                <Send size={14} />
              </button>
            </form>
            <div className="px-3 py-1.5 text-center border-t border-slate-200/60 dark:border-white/5 bg-slate-50/70 dark:bg-black/30 shrink-0">
              <a
                href="mailto:muslimhabibi06@gmail.com"
                className="text-[10px] font-medium text-slate-500 dark:text-slate-400 hover:text-brand-primary transition-colors"
              >
                Support: muslimhabibi06@gmail.com
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
