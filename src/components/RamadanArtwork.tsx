import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown } from 'lucide-react';

/**
 * Hanging golden crescent moon, geometric diamonds, and delicate fanoos lantern
 * motif inspired by serene twilight Ramadan cards.
 */
export function RamadanHangingOrnaments({
  side = 'both',
  className = '',
}: {
  side?: 'left' | 'right' | 'both';
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 overflow-hidden ${className}`}
    >
      {(side === 'left' || side === 'both') && (
        <svg
          viewBox="0 0 180 220"
          fill="none"
          className="absolute top-0 left-0 w-36 sm:w-44 h-auto opacity-95"
        >
          {/* Thin hanging gold threads */}
          <line x1="28" y1="0" x2="28" y2="74" stroke="#F6CE6B" strokeWidth="1" strokeOpacity="0.65" />
          <line x1="54" y1="0" x2="54" y2="112" stroke="#F6CE6B" strokeWidth="1" strokeOpacity="0.55" />
          <line x1="108" y1="0" x2="108" y2="56" stroke="#F6CE6B" strokeWidth="1" strokeOpacity="0.6" />

          {/* Small golden stars & diamond charms */}
          <path d="M28 74 L32 82 L28 90 L24 82 Z" fill="#F8D26E" />
          <circle cx="28" cy="100" r="2.2" fill="#FBE6A4" fillOpacity="0.85" />
          <path d="M54 112 L59 122 L54 132 L49 122 Z" fill="#F5C34B" />
          <circle cx="54" cy="142" r="2" fill="#FBE6A4" fillOpacity="0.7" />
          <circle cx="54" cy="152" r="1.4" fill="#FBE6A4" fillOpacity="0.5" />

          {/* Glowing golden crescent moon */}
          <defs>
            <radialGradient id="ramadanMoonGlowL" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ramadanMoonGradL" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFF0B3" />
              <stop offset="55%" stopColor="#F7C957" />
              <stop offset="100%" stopColor="#D99B26" />
            </linearGradient>
          </defs>
          <circle cx="108" cy="82" r="36" fill="url(#ramadanMoonGlowL)" />
          <path
            d="M119 58 A25 25 0 1 0 128 98 A20 20 0 1 1 119 58 Z"
            fill="url(#ramadanMoonGradL)"
          />
          {/* Small star beside crescent */}
          <path
            d="M118 71 L120 75 L124 77 L120 79 L118 83 L116 79 L112 77 L116 75 Z"
            fill="#FFF3C4"
          />
        </svg>
      )}

      {(side === 'right' || side === 'both') && (
        <svg
          viewBox="0 0 180 220"
          fill="none"
          className="absolute top-0 right-0 w-36 sm:w-44 h-auto opacity-95"
        >
          <defs>
            <radialGradient id="ramadanLanternGlowR" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ramadanLanternGoldR" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF0B3" />
              <stop offset="100%" stopColor="#D99B26" />
            </linearGradient>
          </defs>

          {/* Hanging threads */}
          <line x1="112" y1="0" x2="112" y2="86" stroke="#F6CE6B" strokeWidth="1" strokeOpacity="0.55" />
          <line x1="142" y1="0" x2="142" y2="62" stroke="#F6CE6B" strokeWidth="1.2" strokeOpacity="0.7" />
          <line x1="164" y1="0" x2="164" y2="106" stroke="#F6CE6B" strokeWidth="1" strokeOpacity="0.5" />

          {/* Hanging diamond charm */}
          <path d="M112 86 L116 94 L112 102 L108 94 Z" fill="#F6CE6B" />
          <circle cx="112" cy="112" r="2" fill="#FDE68A" fillOpacity="0.8" />

          {/* Small twinkling star */}
          <path
            d="M164 106 L166.5 111.5 L172 114 L166.5 116.5 L164 122 L161.5 116.5 L156 114 L161.5 111.5 Z"
            fill="#FDE68A"
          />

          {/* Glowing Fanoos Lantern */}
          <circle cx="142" cy="84" r="32" fill="url(#ramadanLanternGlowR)" />
          <path d="M134 66 Q142 56 150 66 Z" fill="url(#ramadanLanternGoldR)" />
          <rect x="132" y="66" width="20" height="3" rx="1.5" fill="#F7C957" />
          <path
            d="M131 69 L153 69 L156 90 L149 99 L135 99 L128 90 Z"
            fill="#FFF3C4"
            fillOpacity="0.92"
            stroke="#D99B26"
            strokeWidth="1.4"
          />
          <line x1="142" y1="69" x2="142" y2="99" stroke="#D99B26" strokeWidth="1" strokeOpacity="0.65" />
          <path d="M135 99 L149 99 L145 104 L139 104 Z" fill="#E3A932" />
          <circle cx="142" cy="109" r="2.1" fill="#FDE68A" />
        </svg>
      )}
    </div>
  );
}

/**
 * Reusable pointed Islamic mihrab arch silhouette used on top of Ramadan
 * dual feature cards (Prayer Times & Quran Reader).
 */
export function MihrabArchHeader({
  arabicText,
  title,
  subtitle,
  meta,
  onClick,
  icon,
}: {
  arabicText: string;
  title: string;
  subtitle: string;
  meta: string;
  onClick: () => void;
  icon?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      data-keep-dark="true"
      onClick={onClick}
      className="group relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#1D4E87] via-[#1B4477] to-[#15355E] border border-[#F4C85E]/35 hover:border-[#F4C85E]/70 p-4 sm:p-5 text-center shadow-xl transition-all cursor-pointer flex flex-col items-center justify-between min-h-[146px] sm:min-h-[164px]"
    >
      {/* Subtle pointed arch trim */}
      <svg
        aria-hidden="true"
        viewBox="0 0 220 34"
        fill="none"
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[92%] h-7 text-[#F4C85E]/75 pointer-events-none"
      >
        <path
          d="M6 32 Q55 24 110 3 Q165 24 214 32"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M28 32 Q70 25 110 10 Q150 25 192 32"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.45"
        />
      </svg>

      <div className="pt-5 space-y-1.5 relative z-10 w-full">
        <p dir="rtl" className="font-arabic text-2xl sm:text-3xl text-[#FFF5DD] leading-snug">
          {arabicText}
        </p>
        <p className="text-sm sm:text-base font-black text-white flex items-center justify-center gap-1.5 group-hover:text-[#FDE68A] transition-colors">
          {icon}
          <span>{title}</span>
        </p>
        <p className="text-[11px] sm:text-xs text-[#C7DDF6]">{subtitle}</p>
      </div>

      <div className="relative z-10 w-full mt-3 pt-2 border-t border-white/15 flex items-center justify-between text-[11px] font-semibold text-[#FDE68A] tabular-nums">
        <span className="truncate">{meta}</span>
        <span className="text-[#D9EBFF] group-hover:translate-x-0.5 transition-transform shrink-0 ml-2">
          Open →
        </span>
      </div>
    </button>
  );
}

/**
 * Collapsible Ramadan dropdown section with serene twilight sapphire or
 * warm cream parchment styling.
 */
export function RamadanDropdownSection({
  title,
  subtitle,
  meta,
  icon,
  open,
  onToggle,
  variant = 'sapphire',
  children,
}: {
  title: string;
  subtitle?: string;
  meta?: React.ReactNode;
  icon?: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  variant?: 'sapphire' | 'cream';
  children: React.ReactNode;
}) {
  const isCream = variant === 'cream';

  return (
    <div
      data-keep-dark={isCream ? undefined : 'true'}
      className={`rounded-2xl sm:rounded-3xl border overflow-hidden transition-colors shadow-lg ${
        isCream
          ? 'bg-[#FFF7E8] border-[#E4CFA0] text-[#173558]'
          : 'bg-gradient-to-br from-[#193A62]/95 via-[#153154]/95 to-[#102642]/95 border-[#8BB3DF]/25 text-slate-100'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`w-full min-h-[56px] px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
          isCream ? 'hover:bg-[#F7EACF]' : 'hover:bg-white/[0.04]'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          {icon && (
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                isCream
                  ? 'bg-[#1D4E87] border-[#1D4E87] text-[#FDE68A]'
                  : 'bg-[#F4C85E]/15 border-[#F4C85E]/30 text-[#FDE68A]'
              }`}
            >
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <h4
              className={`text-sm sm:text-base font-black leading-snug truncate ${
                isCream ? 'text-[#15355E]' : 'text-white'
              }`}
            >
              {title}
            </h4>
            {subtitle && (
              <p
                className={`text-[11px] sm:text-xs truncate mt-0.5 ${
                  isCream ? 'text-[#4B6684]' : 'text-[#BDD4EE]'
                }`}
              >
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {meta && (
            <div
              className={`text-[11px] sm:text-xs font-bold tabular-nums hidden sm:block ${
                isCream ? 'text-[#1D4E87]' : 'text-[#FDE68A]'
              }`}
            >
              {meta}
            </div>
          )}
          <span
            className={`w-8 h-8 rounded-full flex items-center justify-center border transition-transform duration-200 ${
              isCream
                ? 'border-[#D8BE87] text-[#1D4E87] bg-[#FDF1D8]'
                : 'border-white/15 text-[#FDE68A] bg-white/[0.06]'
            } ${open ? 'rotate-180' : ''}`}
          >
            <ChevronDown size={16} />
          </span>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div
              className={`px-4 sm:px-5 pb-5 pt-3 border-t ${
                isCream ? 'border-[#E7D4AB]' : 'border-white/10'
              }`}
            >
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
