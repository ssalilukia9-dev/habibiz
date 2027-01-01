import React, { useState, useEffect, useMemo, Suspense } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import moment from 'moment-hijri';
import { 
  Sunrise, 
  Sun, 
  Sunset, 
  Moon, 
  Quote,
  Bell,
  ArrowRight,
  BookOpen,
  Sparkles,
  CloudSun,
  MapPin,
  Flame,
  Heart,
  Star,
  Check,
  Activity,
  RotateCcw,
  Plus,
  Volume2,
  Pause,
  Play,
  Share2,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  VolumeX,
  GraduationCap,
  Clock,
  Calendar,
  MessageCircle,
  Send,
  Trash2,
  Users,
  X,
  LocateFixed,
  Tv,
  Crown
} from 'lucide-react';
import { IslamicWisdomService, IslamicTeachingItem, WisdomComment } from '../services/islamicWisdomService.ts';
import { ALL_NAMES_OF_ALLAH, NameOfAllah } from '../data/namesOfAllahData.ts';
import { getDailyHadith } from '../data/hadiths.ts';
import { getDailyQuoteForDate, DailyQuoteItem } from '../data/dailyQuotesData.ts';
import { dailyWisdomService, WisdomMode, DailyWisdomSummary } from '../services/dailyWisdomService.ts';
import {
  DailyWisdomSocialService,
  DailyWisdomEngagement,
  DailyWisdomComment,
  WisdomReactionType,
  getDailyWisdomDocId
} from '../services/dailyWisdomSocialService.ts';
import { AdminConfigService } from '../services/adminConfigService.ts';
import { shareService, copyTextWithDownloadLink } from '../services/shareService.ts';
import { getPrayerTimes, formatTime, PrayerTimeData } from '../services/prayerService.ts';
import { VoiceService } from '../services/voiceService.ts';
import { notificationService } from '../services/notificationService.ts';
import { lazyWithRetry } from '../lib/lazyWithRetry.ts';
const RamadanHub = lazyWithRetry(() => import('./RamadanHub.tsx'));
import RamadanGoldenParticles from './RamadanGoldenParticles.tsx';
import { RamadanHangingOrnaments } from './RamadanArtwork.tsx';
import RamadanCountdownWidget from './RamadanCountdownWidget.tsx';
import WhiteDaysWidget from './WhiteDaysWidget.tsx';
import {
  calculateFastingProgress,
  getRamadanAshraLabel,
  getRamadanSelfCareGuidance,
  getRamadanStatus,
  getUpcomingWhiteDays,
  RamadanStatus,
} from '../services/islamicScheduleService.ts';
import { 
  fetchDailyBanner, 
  getSynchronousDailyBannerFallback, 
  DailyBannerData 
} from '../services/dailyBannerService.ts';
const MediaLightboxModal = lazyWithRetry(
  () => import('./MediaLightboxModal.tsx').then((m) => ({ default: m.MediaLightboxModal })),
  { optional: true }
);
import { getUserScopedItem, resolveStorageUid, setUserScopedItem } from '../lib/userStorage.ts';
import MindEasingHopeBeacon from './MindEasingHopeBeacon.tsx';
import QuickSanctuaryExplorer from './QuickSanctuaryExplorer.tsx';
import { resolveCurrentLocation, getSavedGpsLocation } from '../services/geolocationService.ts';

const PRAYER_ARABIC_LABELS: Record<string, string> = {
  FAJR: 'الفجر',
  DUHA: 'الضحى',
  DHUHR: 'الظهر',
  JUMMAH: 'الجمعة',
  ASR: 'العصر',
  MAGHRIB: 'المغرب',
  ISHA: 'العشاء',
  PRAYER: 'الصلاة',
};

const SANCTUARY_CLOCK_BACKGROUNDS: { src: string; alt: string; position: string }[] = [
  { src: '/assets/aistudio/image_ddb8fb74.png', alt: 'Kaaba in Masjid al-Haram', position: 'center 58%' },
  { src: '/assets/aistudio/image_434dd105.png', alt: 'Hajar al-Aswad corner of the Kaaba', position: 'center 46%' },
  { src: '/assets/aistudio/image_30cbe052.png', alt: 'Green Dome of Al-Masjid an-Nabawi', position: 'center 52%' },
  { src: '/assets/aistudio/image_77c64987.png', alt: 'Al-Masjid an-Nabawi at golden hour', position: 'center 54%' },
  { src: '/assets/aistudio/image_a3d725f8.png', alt: 'Historic mosque courtyard reflection', position: 'center 48%' },
];

const SANCTUARY_GOLD_MOTES: {
  left: string;
  top: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  opacity: string;
}[] = [
  { left: '8%', top: '76%', size: 4, duration: '7.6s', delay: '0s', drift: '10px', opacity: '0.6' },
  { left: '16%', top: '58%', size: 3, duration: '9.2s', delay: '-2.1s', drift: '-8px', opacity: '0.45' },
  { left: '24%', top: '82%', size: 5, duration: '8.4s', delay: '-4.2s', drift: '12px', opacity: '0.52' },
  { left: '34%', top: '66%', size: 3, duration: '10.1s', delay: '-1.4s', drift: '-10px', opacity: '0.42' },
  { left: '43%', top: '86%', size: 4, duration: '8.9s', delay: '-5.6s', drift: '8px', opacity: '0.5' },
  { left: '54%', top: '72%', size: 3, duration: '7.9s', delay: '-3.0s', drift: '-9px', opacity: '0.48' },
  { left: '63%', top: '84%', size: 5, duration: '9.6s', delay: '-6.2s', drift: '11px', opacity: '0.56' },
  { left: '72%', top: '62%', size: 3, duration: '8.2s', delay: '-0.8s', drift: '-12px', opacity: '0.44' },
  { left: '81%', top: '78%', size: 4, duration: '9.4s', delay: '-3.8s', drift: '9px', opacity: '0.58' },
  { left: '90%', top: '68%', size: 3, duration: '10.4s', delay: '-2.5s', drift: '-8px', opacity: '0.45' },
  { left: '12%', top: '42%', size: 2.5, duration: '8.8s', delay: '-5.1s', drift: '7px', opacity: '0.38' },
  { left: '86%', top: '44%', size: 2.5, duration: '9.1s', delay: '-1.9s', drift: '-7px', opacity: '0.4' },
];

const getDailyClockPhotoIndex = (date: Date): number => {
  const localDayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000
  );
  const count = SANCTUARY_CLOCK_BACKGROUNDS.length;
  return ((localDayNumber % count) + count) % count;
};

const formatWindowParts = (d: Date | null) => {
  if (!d) return { main: '--:--', meridiem: '' };
  const formatted = d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  const parts = formatted.split(/\s+/);
  return { main: parts[0] || formatted, meridiem: parts[1] || '' };
};

interface PrayerConsoleLiveSectionProps {
  prayerData: PrayerTimeData | null;
  hijriHeaderDate: string;
  isFriday: boolean;
  locationLabel: string;
  isRefreshingGps: boolean;
  onRefreshGps: () => void;
  onNavigate: (tab: string, extra?: any) => void;
  ramadanStatus: RamadanStatus;
}

const PrayerConsoleLiveSection = React.memo(function PrayerConsoleLiveSection({
  prayerData,
  hijriHeaderDate,
  isFriday,
  locationLabel,
  isRefreshingGps,
  onRefreshGps,
  onNavigate,
  ramadanStatus,
}: PrayerConsoleLiveSectionProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const tick = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      setNow(new Date());
    };
    const timer = window.setInterval(tick, 1000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') setNow(new Date());
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const activeWindow = useMemo(() => {
    if (!prayerData) {
      return {
        label: 'PRAYER',
        start: null as Date | null,
        end: null as Date | null,
        nextName: 'Fajr',
        nextTarget: null as Date | null,
        progressPct: 0,
      };
    }
    const nowMs = now.getTime();
    const fajrMs = prayerData.fajr.getTime();
    const ishaMs = prayerData.isha.getTime();
    const tomorrowFajr = new Date(fajrMs + 24 * 60 * 60 * 1000);
    const yesterdayIsha = new Date(ishaMs - 24 * 60 * 60 * 1000);

    let label = prayerData.currentPrayer.toUpperCase();
    let start = prayerData.isha;
    let end = tomorrowFajr;
    let nextName = prayerData.nextPrayer;
    let nextTarget = prayerData.nextTime;

    if (nowMs < fajrMs) {
      label = 'ISHA';
      start = yesterdayIsha;
      end = prayerData.fajr;
      nextName = 'Fajr';
      nextTarget = prayerData.fajr;
    } else if (prayerData.currentPrayer === 'Fajr') {
      label = 'FAJR';
      start = prayerData.fajr;
      end = prayerData.sunrise;
    } else if (prayerData.currentPrayer === 'Sunrise') {
      label = 'DUHA';
      start = prayerData.sunrise;
      end = prayerData.dhuhr;
    } else if (prayerData.currentPrayer === 'Dhuhr') {
      label = isFriday ? 'JUMMAH' : 'DHUHR';
      start = prayerData.dhuhr;
      end = prayerData.asr;
    } else if (prayerData.currentPrayer === 'Asr') {
      label = 'ASR';
      start = prayerData.asr;
      end = prayerData.maghrib;
    } else if (prayerData.currentPrayer === 'Maghrib') {
      label = 'MAGHRIB';
      start = prayerData.maghrib;
      end = prayerData.isha;
    } else {
      label = 'ISHA';
      start = prayerData.isha;
      end = tomorrowFajr;
      if (nextTarget.getTime() <= nowMs) {
        nextName = 'Fajr';
        nextTarget = tomorrowFajr;
      }
    }

    if (nextTarget.getTime() <= nowMs) {
      nextTarget = end;
    }

    const span = Math.max(1, end.getTime() - start.getTime());
    const elapsed = Math.max(0, Math.min(span, nowMs - start.getTime()));
    const progressPct = Math.round((elapsed / span) * 100);

    return { label, start, end, nextName, nextTarget, progressPct };
  }, [prayerData, now, isFriday]);

  const countdownStr = useMemo(() => {
    if (!activeWindow.nextTarget) return '--:--:--';
    const diffMs = Math.max(0, activeWindow.nextTarget.getTime() - now.getTime());
    const hrs = Math.floor(diffMs / (1000 * 60 * 60));
    const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    const secs = Math.floor((diffMs % (1000 * 60)) / 1000);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [activeWindow.nextTarget, now]);

  const startParts = formatWindowParts(activeWindow.start);
  const endParts = formatWindowParts(activeWindow.end);
  const clampedPct = Math.max(3, Math.min(97, activeWindow.progressPct));

  const ramadanInfo = useMemo(() => {
    if (!ramadanStatus.isRamadanActive) return null;
    const fmt24 = (d: Date) =>
      `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const ptMap = prayerData
      ? {
          Fajr: fmt24(prayerData.fajr),
          Maghrib: fmt24(prayerData.maghrib),
          Isha: fmt24(prayerData.isha),
        }
      : undefined;
    const fasting = calculateFastingProgress(ptMap, now);
    const selfCare = getRamadanSelfCareGuidance(ramadanStatus.ramadanDay, fasting.phase);
    const ashraLabel = getRamadanAshraLabel(ramadanStatus);
    return { fasting, selfCare, ashraLabel };
  }, [ramadanStatus, prayerData, now]);

  const isRamadan = Boolean(ramadanInfo);
  const localDateKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const dailyClockPhoto = useMemo(
    () => SANCTUARY_CLOCK_BACKGROUNDS[getDailyClockPhotoIndex(now)],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [localDateKey]
  );

  return (
    <div
      data-keep-dark="true"
      className="relative overflow-hidden px-3.5 pt-3 pb-7 sm:px-5 sm:pt-4 sm:pb-8 text-white"
    >
      {isRamadan ? (
        <>
          {/* Serene Twilight Sapphire Sky Canvas (Ramadan Mode Active) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 72% 52% at 50% 6%, rgba(253, 230, 138, 0.22), transparent 62%), radial-gradient(ellipse 65% 50% at 15% 24%, rgba(125, 179, 235, 0.28), transparent 60%), radial-gradient(ellipse 60% 50% at 88% 22%, rgba(247, 201, 87, 0.18), transparent 58%), linear-gradient(180deg, #4B75A5 0%, #2C5483 44%, #173558 100%)',
            }}
          />

          {/* Subtle Golden Stars sprinkled across the twilight sky */}
          <svg
            aria-hidden="true"
            viewBox="0 0 800 320"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 w-full h-full pointer-events-none select-none opacity-80"
          >
            <g fill="#FFF3C4">
              <circle cx="196" cy="54" r="1.4" opacity="0.7" />
              <circle cx="290" cy="38" r="1.1" opacity="0.55" />
              <circle cx="352" cy="68" r="1.3" opacity="0.65" />
              <circle cx="468" cy="42" r="1.2" opacity="0.6" />
              <circle cx="534" cy="74" r="1.5" opacity="0.75" />
              <circle cx="608" cy="52" r="1.1" opacity="0.5" />
              <circle cx="238" cy="146" r="1.0" opacity="0.45" />
              <circle cx="584" cy="158" r="1.2" opacity="0.5" />
            </g>
            {/* Delicate golden orbital ring behind focal prayer */}
            <circle
              cx="400"
              cy="150"
              r="128"
              fill="none"
              stroke="#F6CE6B"
              strokeOpacity="0.16"
              strokeWidth="0.9"
              strokeDasharray="3 7"
            />
            <path
              d="M 150 315 A 250 250 0 0 1 650 315"
              fill="none"
              stroke="#F6CE6B"
              strokeOpacity="0.14"
              strokeWidth="1"
            />
          </svg>

          {/* Hanging Golden Crescent Moon, Charms & Glowing Fanoos Lantern */}
          <RamadanHangingOrnaments side="both" className="opacity-95" />

          {/* Golden-Tinted Mosque Horizon Skyline */}
          <svg
            aria-hidden="true"
            viewBox="0 0 800 96"
            preserveAspectRatio="none"
            className="absolute bottom-0 inset-x-0 w-full h-12 sm:h-16 text-[#0E2440]/55 pointer-events-none select-none"
          >
            <path
              fill="currentColor"
              d="M0,92 L0,84 L48,82 L54,75 L60,82 L82,81 L86,54 L89,44 L92,54 L96,80 L118,79 C123,69 134,69 139,79 L160,78 L163,40 L166,26 L169,40 L172,78 L196,77 C208,61 236,61 248,77 L268,77 L271,36 L275,20 L279,36 L282,77 L316,76 C331,64 349,64 360,75 L366,75 C370,48 388,39 399,36 L400,18 L401,36 C412,39 430,48 434,75 L440,75 C451,64 469,64 484,76 L518,77 L521,36 L525,20 L529,36 L532,77 L552,77 C564,61 592,61 604,77 L628,78 L631,40 L634,26 L637,40 L640,78 L661,79 C666,69 677,69 682,79 L704,80 L708,54 L711,44 L714,54 L718,81 L740,82 L746,75 L752,82 L800,84 L800,96 L0,96 Z"
            />
          </svg>
        </>
      ) : (
        <>
          {/* Daily Sacred Sanctuary Photography Background (one image per calendar day) */}
          <div aria-hidden="true" className="absolute inset-0 pointer-events-none bg-[#120d0a]">
            <img
              key={dailyClockPhoto.src}
              src={dailyClockPhoto.src}
              alt=""
              decoding="async"
              fetchPriority="high"
              className="absolute inset-0 w-full h-full object-cover opacity-100"
              style={{ objectPosition: dailyClockPhoto.position }}
            />
          </div>

          {/* Warmer Ambient Gold Lighting & Soft Vignette for Razor-Sharp Legibility */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(ellipse 80% 62% at 50% -12%, rgba(252, 211, 77, 0.36), rgba(245, 158, 11, 0.14) 40%, transparent 72%), radial-gradient(ellipse 56% 44% at 14% 18%, rgba(251, 191, 36, 0.2), transparent 64%), radial-gradient(ellipse 56% 44% at 86% 24%, rgba(245, 158, 11, 0.22), transparent 64%), radial-gradient(ellipse 74% 48% at 50% 104%, rgba(217, 119, 6, 0.28), transparent 68%), linear-gradient(180deg, rgba(24, 15, 7, 0.48) 0%, rgba(26, 17, 8, 0.36) 46%, rgba(16, 10, 5, 0.72) 100%)',
            }}
          />

          {/* Subtle Warm Gold Inner Glass Edge Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              boxShadow:
                'inset 0 1px 0 rgba(254, 243, 199, 0.5), inset 0 -28px 54px -26px rgba(245, 158, 11, 0.3), inset 0 0 60px -30px rgba(251, 191, 36, 0.22)',
            }}
          />

          {/* Subtle Floating Golden Light Particles (GPU-Composited, Reduced-Motion Safe) */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {SANCTUARY_GOLD_MOTES.map((mote, i) => (
              <span
                key={i}
                className="sanctuary-gold-mote absolute rounded-full"
                style={
                  {
                    left: mote.left,
                    top: mote.top,
                    width: `${mote.size}px`,
                    height: `${mote.size}px`,
                    background:
                      'radial-gradient(circle, rgba(254, 243, 199, 0.96) 0%, rgba(251, 191, 36, 0.72) 48%, rgba(245, 158, 11, 0) 100%)',
                    boxShadow: '0 0 8px 1px rgba(251, 191, 36, 0.45)',
                    animationDuration: mote.duration,
                    animationDelay: mote.delay,
                    '--mote-drift': mote.drift,
                    '--mote-opacity': mote.opacity,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          {/* Top Specular Warm Gold Glass Rim Highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/90 to-transparent"
          />

          {/* Subtle Delicate Orbital Arc & Star Accents */}
          <svg
            aria-hidden="true"
            viewBox="0 0 800 320"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 w-full h-full pointer-events-none select-none opacity-65"
          >
            <circle
              cx="400"
              cy="152"
              r="138"
              fill="none"
              stroke="#FDE68A"
              strokeOpacity="0.18"
              strokeWidth="0.9"
              strokeDasharray="3 7"
            />
            <path
              d="M 160 315 A 240 240 0 0 1 640 315"
              fill="none"
              stroke="#FDE68A"
              strokeOpacity="0.14"
              strokeWidth="1"
            />
          </svg>
        </>
      )}

      {/* Main Foreground Sanctuary Console */}
      <div className="relative z-10 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold tracking-tight text-[#FFF5DD] drop-shadow-[0_1px_8px_rgba(0,0,0,0.65)]">
              <span className="text-[#FDE68A]" aria-hidden="true">
                ✦
              </span>
              <span className="truncate">{hijriHeaderDate}</span>
              <span aria-hidden="true" className="text-white/55">
                ·
              </span>
              <span className="font-medium text-[10px] sm:text-[11px] truncate text-white/85">
                {now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}
              </span>
            </div>
            <div className="flex items-baseline gap-1 font-mono leading-none pl-3.5">
              <span
                className="text-base sm:text-lg font-black tabular-nums tracking-tight text-white"
                style={{
                  textShadow: isRamadan
                    ? '0 2px 14px rgba(253, 230, 138, 0.35)'
                    : '0 2px 14px rgba(0, 0, 0, 0.55), 0 0 14px rgba(251, 191, 36, 0.28)',
                }}
              >
                {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true }).replace(/\s+(AM|PM)$/i, '')}
              </span>
              <span className="text-[11px] font-extrabold tabular-nums text-[#FDE68A]">
                :{String(now.getSeconds()).padStart(2, '0')}
              </span>
              <span className="text-[9px] font-bold uppercase ml-0.5 text-[#F8D26E]">
                {now.getHours() >= 12 ? 'PM' : 'AM'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('prayers')}
              className="min-h-[30px] px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer max-w-[155px] shadow-md border bg-black/35 hover:bg-black/50 backdrop-blur-md border-white/25 text-white"
              title="Open Prayer Times & Location"
            >
              <MapPin size={11} className="shrink-0 text-[#FDE68A]" />
              <span className="truncate tabular-nums">{locationLabel}</span>
            </button>
            <button
              type="button"
              onClick={onRefreshGps}
              disabled={isRefreshingGps}
              className="min-h-[30px] min-w-[30px] rounded-full flex items-center justify-center transition-colors cursor-pointer shadow-md disabled:opacity-60 border bg-black/35 hover:bg-black/50 backdrop-blur-md border-white/25 text-[#FDE68A]"
              title="Refresh GPS Horizon"
              aria-label="Refresh GPS Horizon"
            >
              <LocateFixed size={13} className={isRefreshingGps ? 'animate-spin' : ''} />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('resources', { resId: 'calendar' })}
              className="min-h-[30px] min-w-[30px] rounded-full flex items-center justify-center transition-colors cursor-pointer shadow-md border bg-black/35 hover:bg-black/50 backdrop-blur-md border-white/25 text-[#FDE68A]"
              title="Open Full Hijri Calendar"
              aria-label="Open Full Hijri Calendar"
            >
              <Calendar size={13} />
            </button>
          </div>
        </div>

        {/* Focal Sacred Prayer Crown + Arabic Calligraphy + Live Countdown */}
        <div className="text-center space-y-1.5">
          {ramadanInfo ? (
            <button
              type="button"
              onClick={() => onNavigate('ramadan')}
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#133156]/65 backdrop-blur-md border border-[#F4C85E]/55 text-[9px] font-bold uppercase tracking-[0.18em] text-[#FDE68A] cursor-pointer hover:bg-[#133156]/80 transition-colors shadow-sm"
            >
              <Moon size={10} className="shrink-0 fill-current" aria-hidden="true" />
              <span>
                Ramadan Day {ramadanStatus.ramadanDay}/30 · {ramadanInfo.ashraLabel}
              </span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/38 backdrop-blur-md border border-amber-200/35 text-[9px] font-bold uppercase tracking-[0.2em] text-[#FDE68A] shadow-sm">
              <Moon size={10} className="shrink-0 fill-current text-amber-300" aria-hidden="true" />
              <span>Sacred Prayer Window</span>
            </div>
          )}

          <div className="flex items-baseline justify-center gap-2.5 sm:gap-3">
            <h2
              className="text-2xl sm:text-3xl font-black uppercase tracking-[0.09em] text-[#FFF8E8]"
              style={{
                textShadow: '0 3px 20px rgba(0, 0, 0, 0.72), 0 0 18px rgba(251, 191, 36, 0.22)',
              }}
            >
              {prayerData ? activeWindow.label : 'LOADING'}
            </h2>
            {prayerData && PRAYER_ARABIC_LABELS[activeWindow.label] && (
              <span
                className="font-arabic text-lg sm:text-2xl leading-none select-none text-[#FDE68A]"
                style={{ textShadow: '0 2px 14px rgba(0, 0, 0, 0.65)' }}
              >
                {PRAYER_ARABIC_LABELS[activeWindow.label]}
              </span>
            )}
          </div>

          <div className="inline-flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 px-3 py-1 rounded-xl bg-black/38 backdrop-blur-xl border border-amber-200/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_8px_22px_-10px_rgba(0,0,0,0.65)] text-[11px] sm:text-xs font-medium text-white/90">
            <span>
              Next <strong className="font-bold text-[#FDE68A]">{activeWindow.nextName}</strong>
            </span>
            <span aria-hidden="true" className="text-white/55">in</span>
            <span className="font-mono font-black text-white tabular-nums tracking-wider">
              {countdownStr}
            </span>
          </div>
        </div>

        {/* Precision Start / Elapsed / End Horizon Readout & Orbital Progress Bar */}
        <div className="max-w-lg mx-auto space-y-2">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-xl border backdrop-blur-xl bg-black/36 border-amber-200/28 shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_10px_26px_-12px_rgba(0,0,0,0.68)]">
            <button
              type="button"
              onClick={() => onNavigate('prayers')}
              className="text-left sm:text-center px-1 py-0.5 transition-opacity hover:opacity-80 cursor-pointer"
            >
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] flex items-center sm:justify-center gap-1 text-[#FDE68A]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#FDE68A]" />
                <span>Starts</span>
              </p>
              <p className="text-base sm:text-lg font-black font-mono tabular-nums mt-0.5 text-white leading-tight">
                {startParts.main}
                {startParts.meridiem && (
                  <span className="text-[10px] sm:text-[11px] font-bold ml-1 text-white/75">
                    {startParts.meridiem}
                  </span>
                )}
              </p>
            </button>

            <div className="flex flex-col items-center justify-center px-2.5 py-0.5 rounded-lg border select-none bg-white/10 border-[#F4C85E]/40">
              <span className="text-[11px] sm:text-xs font-mono font-black tabular-nums text-[#FDE68A]">
                {activeWindow.progressPct}%
              </span>
              <span className="text-[8px] font-bold uppercase tracking-[0.14em] text-white/75">
                Elapsed
              </span>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('prayers')}
              className="text-right sm:text-center px-1 py-0.5 transition-opacity hover:opacity-80 cursor-pointer"
            >
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] flex items-center justify-end sm:justify-center gap-1 text-white/90">
                <span>Ends</span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#F8D26E]" />
              </p>
              <p className="text-base sm:text-lg font-black font-mono tabular-nums mt-0.5 text-white leading-tight">
                {endParts.main}
                {endParts.meridiem && (
                  <span className="text-[10px] sm:text-[11px] font-bold ml-1 text-white/75">
                    {endParts.meridiem}
                  </span>
                )}
              </p>
            </button>
          </div>

          {prayerData && (
            <div className="relative py-0.5 px-1">
              <div className="h-2 w-full rounded-full overflow-visible relative backdrop-blur-sm bg-white/20">
                <div
                  className="h-full rounded-full transition-[width] duration-700 relative bg-gradient-to-r from-[#F4C85E] via-[#FDE68A] to-[#6EE7B7]"
                  style={{
                    width: `${clampedPct}%`,
                    boxShadow: '0 0 12px rgba(244, 200, 94, 0.72)',
                  }}
                />
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 transition-[left] duration-700 shadow-md bg-[#FFF7E8] border-[#D99B26]"
                  style={{
                    left: `${clampedPct}%`,
                    boxShadow: '0 0 12px rgba(253, 230, 138, 0.92)',
                  }}
                />
              </div>
            </div>
          )}
          {ramadanInfo && (
            <div className="mt-3 p-3.5 sm:p-4 rounded-2xl bg-[#FFF7E8] border border-[#E6CFA0] shadow-lg space-y-2.5 text-left text-[#15355E]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Sparkles size={14} className="text-[#C98A1A] shrink-0" />
                  <span className="text-xs font-black uppercase tracking-wider text-[#15355E]">
                    {ramadanInfo.fasting.statusBadge}
                    {ramadanInfo.fasting.isFasting ? ` · ${Math.round(ramadanInfo.fasting.progressPercent)}%` : ''}
                  </span>
                </div>
                <span className="text-[11px] font-mono font-bold text-[#1D4E87] tabular-nums">
                  {ramadanInfo.fasting.hoursText}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-[#4B6684] tabular-nums">
                <span>Suhoor: <strong className="text-[#15355E]">{ramadanInfo.fasting.suhoorRecommendedStr}</strong></span>
                <span>Imsak: <strong className="text-[#15355E]">{ramadanInfo.fasting.imsakStr}</strong></span>
                <span>Iftar: <strong className="text-[#B7791F]">{ramadanInfo.fasting.maghribStr}</strong></span>
              </div>

              <div className="pt-2 border-t border-[#E6CFA0] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-[#1D4E87] flex items-center gap-1.5">
                    <Heart size={12} className="shrink-0 text-[#C98A1A]" />
                    <span>How to Treat Yourself Today: {ramadanInfo.selfCare.headline}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('ramadan')}
                    className="text-[10px] font-black uppercase tracking-wider text-[#1D4E87] hover:underline cursor-pointer shrink-0"
                  >
                    Ramadan Hub &rarr;
                  </button>
                </div>
                <p className="text-xs text-[#1D3554] leading-relaxed">
                  {ramadanInfo.selfCare.phaseTip}
                </p>
                <p className="text-[11px] text-[#4B6684] leading-snug">
                  {ramadanInfo.selfCare.heartAndAdab}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

// Comprehensive Hijri Month metadata with English transliteration, meaning, and sacred status
const HIJRI_MONTHS_MAP: Record<number, { en: string; ar: string; meaning: string; sacred: boolean }> = {
  1: { en: 'Muharram', ar: 'مُحَرَّم', meaning: 'The Sacred Month of Peace', sacred: true },
  2: { en: 'Safar', ar: 'صَفَر', meaning: 'The Month of Journey', sacred: false },
  3: { en: 'Rabi\' al-Awwal', ar: 'رَبِيع ٱلْأَوَّل', meaning: 'Birth of Prophet Muhammad ﷺ', sacred: false },
  4: { en: 'Rabi\' al-Thani', ar: 'رَبِيع ٱلثَّانِي', meaning: 'The Second Spring of Barakah', sacred: false },
  5: { en: 'Jumada al-Ula', ar: 'جُمَادَىٰ ٱلْأُولَىٰ', meaning: 'The First Land of Resilience', sacred: false },
  6: { en: 'Jumada al-Akhirah', ar: 'جُمَادَىٰ ٱلْآخِرَة', meaning: 'The Final Land of Reflection', sacred: false },
  7: { en: 'Rajab', ar: 'رَجَب', meaning: 'The Sacred Month of Isra & Mi\'raj', sacred: true },
  8: { en: 'Sha\'ban', ar: 'شَعْبَان', meaning: 'The Month of Preparation for Fasting', sacred: false },
  9: { en: 'Ramadan', ar: 'رَمَضَان', meaning: 'The Holy Month of Fasting & Quran', sacred: true },
  10: { en: 'Shawwal', ar: 'شَوَّال', meaning: 'The Month of Eid ul-Fitr & Rejoicing', sacred: false },
  11: { en: 'Dhu al-Qi\'dah', ar: 'ذُو ٱلْقَعْدَة', meaning: 'The Sacred Month of Rest', sacred: true },
  12: { en: 'Dhu al-Hijjah', ar: 'ذُو ٱلْحِجَّة', meaning: 'The Sacred Month of Hajj & Eid al-Adha', sacred: true }
};

const ISLAMIC_WEEKDAYS: Record<number, { en: string; ar: string; title: string }> = {
  0: { en: 'Sunday', ar: 'الأَحَد', title: 'Yawm al-Ahad (The First Day)' },
  1: { en: 'Monday', ar: 'الاِثْنَيْن', title: 'Yawm al-Ithnayn (Sunnah Fasting Day)' },
  2: { en: 'Tuesday', ar: 'الثُّلَاثَاء', title: 'Yawm ath-Thulatha' },
  3: { en: 'Wednesday', ar: 'الأَرْبِعَاء', title: 'Yawm al-Arbi\'a' },
  4: { en: 'Thursday', ar: 'الخَمِيس', title: 'Yawm al-Khamis (Eve of Jummah)' },
  5: { en: 'Friday', ar: 'الجُمُعَة', title: 'Yawm al-Jumu\'ah (Blessed Master of Days)' },
  6: { en: 'Saturday', ar: 'السَّبْت', title: 'Yawm as-Sabt' }
};

interface HomeViewProps {
  onNavigate: (tab: string, extra?: any) => void;
  hasanat?: number;
  level?: number;
  rank?: string;
  levelProgress?: number;
  versesRead: number;
  duaCount: number;
  streak: number;
  topUserId?: string | null;
  currentUser?: any;
  updateStreak?: () => void;
  lastInteractionAt?: number;
  addHasanat?: (amount: number) => void;
  isPremium?: boolean;
  onShowPremium?: () => void;
}

export default function HomeView({ 
  onNavigate,
  hasanat = 0,
  level = 1,
  rank = 'Seeker',
  levelProgress = 0,
  versesRead = 0,
  duaCount = 0,
  streak = 0,
  topUserId = null,
  currentUser = null,
  updateStreak,
  lastInteractionAt,
  addHasanat,
  isPremium = false,
  onShowPremium
}: HomeViewProps) {
  const [dayAnchor, setDayAnchor] = useState<Date>(() => new Date());
  const dayKey = dayAnchor.toDateString();
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(() => {
    const saved = getSavedGpsLocation();
    return saved ? { lat: saved.lat, lng: saved.lng } : null;
  });
  const [isRefreshingGps, setIsRefreshingGps] = useState(false);
  const [prayerData, setPrayerData] = useState<PrayerTimeData | null>(null);
  const [lastRead, setLastRead] = useState<any>(null);

  // 🖼️ Media Lightbox Modal State
  const [isBannerLightboxOpen, setIsBannerLightboxOpen] = useState(false);
  
  // 📜 Realtime Firestore Informational Cards & Islamic Wisdom State
  const [liveTeachings, setLiveTeachings] = useState<IslamicTeachingItem[]>(() => 
    IslamicWisdomService.getLocalTeachings().filter(t => t.isVisible !== false)
  );
  const [activeTeachingIdx, setActiveTeachingIdx] = useState<number>(0);
  const [copiedTeachingId, setCopiedTeachingId] = useState<string | null>(null);
  const [isPlayingTeachingVoice, setIsPlayingTeachingVoice] = useState<boolean>(false);
  const [teachingLightboxUrl, setTeachingLightboxUrl] = useState<string | null>(null);
  const [showTeachingComments, setShowTeachingComments] = useState<boolean>(false);
  const [teachingComments, setTeachingComments] = useState<WisdomComment[]>([]);
  const [teachingCommentText, setTeachingCommentText] = useState<string>('');
  const [replyingToTeachingComment, setReplyingToTeachingComment] = useState<WisdomComment | null>(null);
  const [isSubmittingTeachingComment, setIsSubmittingTeachingComment] = useState<boolean>(false);

  // Realtime Firestore Listener for Informational Cards & Islamic Wisdom
  useEffect(() => {
    const unsubscribe = IslamicWisdomService.subscribeToTeachings((items) => {
      const visible = items.filter(t => t.isVisible !== false);
      setLiveTeachings(visible);
    });

    const handleTeachingEvent = () => {
      const local = IslamicWisdomService.getLocalTeachings().filter(t => t.isVisible !== false);
      setLiveTeachings(local);
    };
    window.addEventListener('islamic_teachings_updated', handleTeachingEvent);
    window.addEventListener('sanctuary_teachings_synced', handleTeachingEvent);

    return () => {
      unsubscribe();
      window.removeEventListener('islamic_teachings_updated', handleTeachingEvent);
      window.removeEventListener('sanctuary_teachings_synced', handleTeachingEvent);
    };
  }, []);

  const currentTeaching = liveTeachings.length > 0
    ? liveTeachings[Math.min(activeTeachingIdx, liveTeachings.length - 1)]
    : null;

  useEffect(() => {
    const id = currentTeaching?.id;
    setReplyingToTeachingComment(null);
    if (!id) {
      setTeachingComments([]);
      return;
    }
    const unsub = IslamicWisdomService.subscribeToComments(id, setTeachingComments);
    return () => unsub();
  }, [currentTeaching?.id]);

  const handleNextTeaching = () => {
    if (liveTeachings.length <= 1) return;
    setActiveTeachingIdx((prev) => (prev + 1) % liveTeachings.length);
  };

  const handlePrevTeaching = () => {
    if (liveTeachings.length <= 1) return;
    setActiveTeachingIdx((prev) => (prev - 1 + liveTeachings.length) % liveTeachings.length);
  };

  const handleToggleLikeTeaching = async (id: string) => {
    playTactileChime('like');
    const res = await IslamicWisdomService.toggleLikeTeaching(id, currentUser);
    if (res.liked && addHasanat) {
      addHasanat(1);
    }
  };

  const handleSubmitTeachingComment = async (e?: React.FormEvent, preset?: string) => {
    if (e) e.preventDefault();
    if (!currentTeaching) return;
    const textVal = (preset !== undefined ? preset : teachingCommentText).trim();
    if (!textVal || isSubmittingTeachingComment) return;
    setIsSubmittingTeachingComment(true);
    try {
      const created = await IslamicWisdomService.addComment(currentTeaching.id, {
        text: textVal,
        user: currentUser,
        parentCommentId: replyingToTeachingComment
          ? (replyingToTeachingComment.parentCommentId || replyingToTeachingComment.id)
          : undefined,
        replyToUser: replyingToTeachingComment?.userName
      });
      if (created) {
        setTeachingComments(prev => [...prev.filter(c => c.id !== created.id), created]);
        setTeachingCommentText('');
        setReplyingToTeachingComment(null);
        if (addHasanat) addHasanat(2);
      }
    } finally {
      setIsSubmittingTeachingComment(false);
    }
  };

  const handleCopyTeaching = (teaching: IslamicTeachingItem) => {
    const textToCopy = `📜 ${teaching.title}\n\n${teaching.arabicText || teaching.arabic ? (teaching.arabicText || teaching.arabic) + '\n\n' : ''}${teaching.content}\n\n— Source: ${teaching.scholarOrSource || teaching.scholar || 'Islamic Classical Tradition'}\nShared via Firdaws Sanctuary`;
    void copyTextWithDownloadLink(textToCopy, true);
    setCopiedTeachingId(teaching.id);
    setTimeout(() => setCopiedTeachingId(null), 2500);
  };

  const handleShareTeaching = async (teaching: IslamicTeachingItem) => {
    const text = `📜 ${teaching.title}\n\n${teaching.arabicText || teaching.arabic ? (teaching.arabicText || teaching.arabic) + '\n\n' : ''}${teaching.content}\n\n— Source: ${teaching.scholarOrSource || teaching.scholar || 'Islamic Classical Tradition'}`;
    shareService.open({
      title: teaching.title,
      badge: teaching.categoryLabel || 'Prophetic Wisdom',
      text,
      arabic: teaching.arabicText || teaching.arabic,
      source: teaching.scholarOrSource || teaching.scholar,
      imageUrl: teaching.imageUrl || undefined,
      onShared: () => {
        IslamicWisdomService.recordShare(teaching.id);
      },
      onShareToNoor: (note) => IslamicWisdomService.shareTeachingToNoor(teaching, currentUser, note)
    });
  };

  const handlePlayTeachingVoice = (teaching: IslamicTeachingItem) => {
    if (isPlayingTeachingVoice) {
      VoiceService.stop();
      setIsPlayingTeachingVoice(false);
      return;
    }
    const textToSpeak = `${teaching.title}. ${teaching.content}. Source: ${teaching.scholarOrSource || teaching.scholar || 'Sacred Tradition'}`;
    setIsPlayingTeachingVoice(true);
    setIsPlayingQuoteVoice(false);
    VoiceService.speak(textToSpeak, 'en', `teaching-${teaching.id}`, () => {
      setIsPlayingTeachingVoice(false);
    });
  };
  // Collapsible Prayer Times Ribbon & Live Adhan Dropdown on Home (default collapsed)
  const [isPrayerRibbonOpen, setIsPrayerRibbonOpen] = useState(false);

  // 🕊️ 15-Second Heart-at-Ease Spotlight State (Appears only once on daily login for 15s)
  const [showHeartAtEase, setShowHeartAtEase] = useState<boolean>(() => {
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const userKey = currentUser?.uid ? `sanctuary_heart_at_ease_${currentUser.uid}` : 'sanctuary_heart_at_ease_guest';
      const lastShown = localStorage.getItem(userKey);
      if (lastShown === todayStr) {
        return false; // Already shown on login today
      }
      // First login of the day: mark it and show spotlight
      localStorage.setItem(userKey, todayStr);
      return true;
    } catch {
      return false;
    }
  });

  // Re-check once per day on user login or auth state change
  useEffect(() => {
    if (!currentUser?.uid) return;
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const userKey = `sanctuary_heart_at_ease_${currentUser.uid}`;
      const lastShown = localStorage.getItem(userKey);
      if (lastShown !== todayStr) {
        localStorage.setItem(userKey, todayStr);
        setShowHeartAtEase(true);
      }
    } catch (e) {
      console.warn("Heart at Ease daily check error:", e);
    }
  }, [currentUser?.uid]);

  // Force Ramadan Mode State & Listener
  const [forceRamadan, setForceRamadan] = useState(() => {
    return getUserScopedItem('force-ramadan-mode', currentUser) === 'true';
  });

  // Collapsed-by-default Home section dropdowns
  const [showAthkarCommunity, setShowAthkarCommunity] = useState(false);
  const [isMoreHomeOpen, setIsMoreHomeOpen] = useState(false);

  const jumpToMoreSection = (sectionId: string) => {
    setIsMoreHomeOpen(true);
    window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 240);
  };

  useEffect(() => {
    const handleRamadanUpdate = () => {
      setForceRamadan(getUserScopedItem('force-ramadan-mode', currentUser) === 'true');
    };
    const handleTourReveal = (ev: Event) => {
      const section = (ev as CustomEvent<{ section?: 'athkar' | 'more' | 'none' }>)?.detail?.section;
      if (section === 'athkar') {
        setShowAthkarCommunity(true);
        setIsMoreHomeOpen(false);
      } else if (section === 'more') {
        setShowAthkarCommunity(false);
        setIsMoreHomeOpen(true);
      } else if (section === 'none') {
        setShowAthkarCommunity(false);
        setIsMoreHomeOpen(false);
      }
    };
    window.addEventListener('ramadan_mode_updated', handleRamadanUpdate);
    window.addEventListener('sanctuary_tour_reveal_home_section', handleTourReveal);
    return () => {
      window.removeEventListener('ramadan_mode_updated', handleRamadanUpdate);
      window.removeEventListener('sanctuary_tour_reveal_home_section', handleTourReveal);
    };
  }, [currentUser?.uid]);

  useEffect(() => {
    const saved = getUserScopedItem('last-read-quran', currentUser);
    if (saved) {
      try {
        setLastRead(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    } else {
      setLastRead(null);
    }
  }, [currentUser?.uid]);

  const handleContinue = () => {
    if (lastRead) {
      if (lastRead.type === 'surah') {
        onNavigate('quran', { surahNumber: lastRead.number });
      } else {
        onNavigate('juz', { juzIndex: lastRead.index });
      }
    } else {
      onNavigate('quran');
    }
  };

  // Daily Vigor Trackers State (Persisted per calendar day & user account)
  const todayKey = new Date().toDateString();

  const [prayersCompleted, setPrayersCompleted] = useState<Record<string, boolean>>(() => {
    try {
      const saved = getUserScopedItem(`daily_vigor_prayers_${todayKey}`, currentUser);
      return saved ? JSON.parse(saved) : { Fajr: false, Dhuhr: false, Asr: false, Maghrib: false, Isha: false };
    } catch {
      return { Fajr: false, Dhuhr: false, Asr: false, Maghrib: false, Isha: false };
    }
  });

  const [hadithReflected, setHadithReflected] = useState<boolean>(() => {
    return getUserScopedItem(`daily_vigor_hadith_${todayKey}`, currentUser) === 'true';
  });

  const [quranAyahsRead, setQuranAyahsRead] = useState<number>(() => {
    return parseInt(getUserScopedItem(`daily_vigor_quran_${todayKey}`, currentUser) || '0', 10);
  });

  const [dhikrCount, setDhikrCount] = useState<number>(() => {
    return parseInt(getUserScopedItem(`daily_vigor_dhikr_${todayKey}`, currentUser) || '33', 10);
  });

  useEffect(() => {
    setForceRamadan(getUserScopedItem('force-ramadan-mode', currentUser) === 'true');
    try {
      const savedPrayers = getUserScopedItem(`daily_vigor_prayers_${todayKey}`, currentUser);
      setPrayersCompleted(savedPrayers ? JSON.parse(savedPrayers) : { Fajr: false, Dhuhr: false, Asr: false, Maghrib: false, Isha: false });
    } catch {
      setPrayersCompleted({ Fajr: false, Dhuhr: false, Asr: false, Maghrib: false, Isha: false });
    }
    setHadithReflected(getUserScopedItem(`daily_vigor_hadith_${todayKey}`, currentUser) === 'true');
    setQuranAyahsRead(parseInt(getUserScopedItem(`daily_vigor_quran_${todayKey}`, currentUser) || '0', 10));
    setDhikrCount(parseInt(getUserScopedItem(`daily_vigor_dhikr_${todayKey}`, currentUser) || '33', 10));
    try {
      const savedShawwal = getUserScopedItem('sanctuary_shawwal_six_days', currentUser);
      const parsedShawwal = savedShawwal ? JSON.parse(savedShawwal) : null;
      setShawwalFastDays(Array.isArray(parsedShawwal) && parsedShawwal.length === 6 ? parsedShawwal : [false, false, false, false, false, false]);
    } catch {
      setShawwalFastDays([false, false, false, false, false, false]);
    }
  }, [currentUser?.uid, todayKey]);

  const [dhikrPhraseIdx, setDhikrPhraseIdx] = useState<number>(0);
  const dhikrPhrases = [
    { ar: 'سُبْحَانَ اللَّهِ', en: 'SubhanAllah', tr: 'Glory be to Allah' },
    { ar: 'الْحَمْدُ لِلَّهِ', en: 'Alhamdulillah', tr: 'Praise be to Allah' },
    { ar: 'اللَّهُ أَكْبَرُ', en: 'Allahu Akbar', tr: 'Allah is the Greatest' },
    { ar: 'أَسْتَغْفِرُ اللَّهَ', en: 'Astaghfirullah', tr: 'I seek Allah\'s forgiveness' },
    { ar: 'لَا إِلَهَ إِلَّا اللَّهُ', en: 'La ilaha illallah', tr: 'None worthy of worship but Allah' }
  ];

  const togglePrayerCompleted = (name: string) => {
    setPrayersCompleted(prev => {
      const updated = { ...prev, [name]: !prev[name] };
      setUserScopedItem(`daily_vigor_prayers_${todayKey}`, JSON.stringify(updated), currentUser);
      return updated;
    });

    if (!prayersCompleted[name] && addHasanat) {
      addHasanat(1);
    }
  };

  const toggleHadithReflected = () => {
    const next = !hadithReflected;
    setHadithReflected(next);
    setUserScopedItem(`daily_vigor_hadith_${todayKey}`, String(next), currentUser);
    if (next && addHasanat) {
      addHasanat(1);
    }
  };

  const incrementQuranAyahs = (amount: number) => {
    const next = quranAyahsRead + amount;
    setQuranAyahsRead(next);
    setUserScopedItem(`daily_vigor_quran_${todayKey}`, String(next), currentUser);
    if (addHasanat) {
      addHasanat(amount * 1);
    }
  };

  const incrementDhikr = () => {
    const next = dhikrCount + 1;
    setDhikrCount(next);
    setUserScopedItem(`daily_vigor_dhikr_${todayKey}`, String(next), currentUser);
    if (next % 33 === 0 && addHasanat) {
      addHasanat(2);
    } else if (addHasanat) {
      addHasanat(1);
    }
  };

  const completedPrayersCount = Object.values(prayersCompleted).filter(Boolean).length;
  
  const totalCompletedPillars = 
    (completedPrayersCount === 5 ? 1 : completedPrayersCount > 0 ? 0.5 : 0) +
    (hadithReflected ? 1 : 0) +
    (quranAyahsRead >= 5 ? 1 : quranAyahsRead > 0 ? 0.5 : 0);
  
  const vigorPercentage = Math.min(100, Math.round((totalCompletedPillars / 3) * 100));

  const handleHadithClick = () => {
    onNavigate('resources', { resId: 'hadith' });
    const lastStreakUpdate = getUserScopedItem('last-hadith-streak-update', currentUser);
    const today = new Date().toDateString();
    if (lastStreakUpdate !== today && updateStreak) {
      updateStreak();
      setUserScopedItem('last-hadith-streak-update', today, currentUser);
    }
  };

  // Hijri Date Calculation with English Transliteration and Calligraphy
  const mHijri = useMemo(() => moment(dayAnchor), [dayKey]);
  const hMonthNum = mHijri.iMonth() + 1; // 1 - 12
  const hDayNum = mHijri.iDate();
  const hYearNum = mHijri.iYear();
  const hMonthMeta = HIJRI_MONTHS_MAP[hMonthNum] || { en: "Rabi' al-Awwal", ar: "رَبِيع ٱلْأَوَّل", meaning: "Sacred Month", sacred: false };
  
  // Format English Hijri String e.g. "8 Rabi' al-Awwal 1448 AH"
  const hijriEnglishString = `${hDayNum} ${hMonthMeta.en} ${hYearNum} AH`;
  // Format Arabic Hijri String
  const arabicNumerals = (n: number) => n.toString().replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[parseInt(d, 10)]);
  const hijriArabicString = `${arabicNumerals(hDayNum)} ${hMonthMeta.ar} ${arabicNumerals(hYearNum)} هـ`;
  
  // Gregorian companion string
  const gregorianDateString = useMemo(() => dayAnchor.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  }), [dayKey]);

  const weekdayMeta = ISLAMIC_WEEKDAYS[dayAnchor.getDay()];

  // Moon Phase Art Calculation based on Hijri Day
  const getMoonPhaseArt = (day: number) => {
    if (day === 1 || day === 30) return { name: 'Hilal (New Crescent)', icon: '🌙', desc: 'Birth of Lunar Month' };
    if (day >= 2 && day <= 6) return { name: 'Waxing Crescent', icon: '🌒', desc: 'Growing Radiance' };
    if (day >= 7 && day <= 9) return { name: 'First Quarter', icon: '🌓', desc: 'Half Illuminated' };
    if (day >= 10 && day <= 12) return { name: 'Waxing Gibbous', icon: '🌔', desc: 'Nearing Completion' };
    if (day >= 13 && day <= 15) return { name: 'Badr (Full Moon)', icon: '🌕', desc: 'White Sunnah Fasting Days (13, 14, 15)' };
    if (day >= 16 && day <= 19) return { name: 'Waning Gibbous', icon: '🌖', desc: 'Luminous Descent' };
    if (day >= 20 && day <= 23) return { name: 'Last Quarter', icon: '🌗', desc: 'Night Vigil Awakening' };
    return { name: 'Waning Crescent', icon: '🌘', desc: 'Concluding Cycle' };
  };

  const moonPhase = getMoonPhaseArt(hDayNum);
  const isWhiteDays = hDayNum >= 13 && hDayNum <= 15;
  const isFriday = dayAnchor.getDay() === 5;
  const ramadanStatus = useMemo(() => getRamadanStatus(dayAnchor), [dayKey, forceRamadan]);
  const isRamadanActive = ramadanStatus.isRamadanActive;
  const isWhiteDaysWindow = useMemo(() => getUpcomingWhiteDays().isWithin3DaysOrActive, [dayKey]);
  const [shawwalFastDays, setShawwalFastDays] = useState<boolean[]>(() => {
    try {
      const saved = getUserScopedItem('sanctuary_shawwal_six_days', currentUser);
      const parsed = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) && parsed.length === 6 ? parsed : [false, false, false, false, false, false];
    } catch {
      return [false, false, false, false, false, false];
    }
  });
  const [previewRamadanCountdown, setPreviewRamadanCountdown] = useState(false);
  const shouldShowRamadanCountdown = (ramadanStatus.daysUntilRamadan <= 3 && !isRamadanActive) || previewRamadanCountdown;

  const dailyHadith = getDailyHadith();

  // Calculate Day of the Year
  const dayOfYear = useMemo(() => {
    const start = new Date(dayAnchor.getFullYear(), 0, 0);
    const diff = dayAnchor.getTime() - start.getTime();
    const oneDay = 1000 * 60 * 60 * 24;
    return Math.floor(diff / oneDay);
  }, [dayKey]);

  const dailyQuote: DailyQuoteItem = useMemo(() => {
    return getDailyQuoteForDate(dayAnchor);
  }, [dayKey]);

  // Auto-Rotating Daily Wisdom Mode (Automatically switches each new day: Ayah -> Hadith -> Quote)
  const [wisdomMode, setWisdomMode] = useState<WisdomMode>(() => {
    return dailyWisdomService.getDailyRotatingWisdomMode(new Date());
  });

  // Automatically update wisdom mode on every new day
  useEffect(() => {
    setWisdomMode(dailyWisdomService.getDailyRotatingWisdomMode(dayAnchor));
  }, [dayKey]);

  const handleNextWisdomMode = () => {
    const modes: WisdomMode[] = ['ayah', 'hadith', 'quote'];
    const nextIndex = (modes.indexOf(wisdomMode) + 1) % modes.length;
    setWisdomMode(modes[nextIndex]);
  };

  const currentWisdom: DailyWisdomSummary = useMemo(() => {
    return dailyWisdomService.getWisdomSummary(wisdomMode, dayAnchor);
  }, [wisdomMode, dayKey]);

  // Daily Wisdom Notification State
  const [isWisdomNotifEnabled, setIsWisdomNotifEnabled] = useState<boolean>(() => {
    return dailyWisdomService.isNotificationEnabled(wisdomMode);
  });
  const [wisdomNotifToast, setWisdomNotifToast] = useState<string | null>(null);

  useEffect(() => {
    setIsWisdomNotifEnabled(dailyWisdomService.isNotificationEnabled(wisdomMode));
  }, [wisdomMode]);

  const handleToggleWisdomNotif = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const current = isWisdomNotifEnabled;
    if (!current) {
      const ok = await dailyWisdomService.requestPermissionAndEnable(wisdomMode);
      if (ok) {
        setIsWisdomNotifEnabled(true);
        setWisdomNotifToast(`🔔 Push alerts active for ${wisdomMode.toUpperCase()} of the Day! Sent a test preview.`);
      } else {
        setWisdomNotifToast(`⚠️ Please allow notification permission in your browser to receive daily reminders.`);
      }
    } else {
      dailyWisdomService.setNotificationEnabled(wisdomMode, false);
      setIsWisdomNotifEnabled(false);
      setWisdomNotifToast(`🔕 Muted daily notifications for ${wisdomMode.toUpperCase()} of the Day.`);
    }
    setTimeout(() => setWisdomNotifToast(null), 4500);
  };

  const dailyAttribute: NameOfAllah = useMemo(() => {
    const idx = dayOfYear % ALL_NAMES_OF_ALLAH.length;
    return ALL_NAMES_OF_ALLAH[idx] || ALL_NAMES_OF_ALLAH[0];
  }, [dayOfYear]);

  // Quote / Wisdom audio & copy state
  const [isPlayingQuoteVoice, setIsPlayingQuoteVoice] = useState(false);
  const [copiedQuote, setCopiedQuote] = useState(false);

  // Shared Daily Wisdom (Ayah / Hadith / Quote) Engagement, Likes by Fellow Users, Shares & Comments
  const wisdomDocId = useMemo(
    () => getDailyWisdomDocId(wisdomMode, dayAnchor),
    [wisdomMode, dayKey]
  );

  const [wisdomEngagement, setWisdomEngagement] = useState<DailyWisdomEngagement>(() =>
    DailyWisdomSocialService.getCachedEngagement(getDailyWisdomDocId(wisdomMode, dayAnchor))
  );
  const [wisdomComments, setWisdomComments] = useState<DailyWisdomComment[]>([]);
  const [showWisdomComments, setShowWisdomComments] = useState<boolean>(false);
  const [showWisdomReactionMenu, setShowWisdomReactionMenu] = useState<boolean>(false);
  const [showWisdomLikersList, setShowWisdomLikersList] = useState<boolean>(false);
  const [wisdomCommentText, setWisdomCommentText] = useState<string>('');
  const [replyingToWisdomComment, setReplyingToWisdomComment] = useState<DailyWisdomComment | null>(null);
  const [isSubmittingWisdomComment, setIsSubmittingWisdomComment] = useState<boolean>(false);
  const [showHeartPop, setShowHeartPop] = useState(false);

  const activeUserUid = resolveStorageUid(currentUser) || (!currentUser && typeof localStorage !== 'undefined' ? localStorage.getItem('guest_user_id') : null) || 'guest_seeker';
  const myWisdomReaction = wisdomEngagement.userReactions[activeUserUid];
  const isWisdomLiked = !!myWisdomReaction || wisdomEngagement.likedBy.includes(activeUserUid);
  const wisdomLikesCount = wisdomEngagement.likesCount;
  const wisdomCommentsCount = Math.max(wisdomEngagement.commentsCount || 0, wisdomComments.length);

  useEffect(() => {
    setShowWisdomReactionMenu(false);
    setShowWisdomLikersList(false);
    setReplyingToWisdomComment(null);
    const unsubEng = DailyWisdomSocialService.subscribeToEngagement(wisdomDocId, setWisdomEngagement);
    const unsubComments = DailyWisdomSocialService.subscribeToComments(wisdomDocId, setWisdomComments);
    return () => {
      unsubEng();
      unsubComments();
    };
  }, [wisdomDocId, currentUser?.uid]);

  // Soothing crystal sound chime for Likes and Dhikr clicks
  const playTactileChime = (type: 'like' | 'dhikr' | 'streak') => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;

      if (type === 'like') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.14); // A5
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
        osc.start(now);
        osc.stop(now + 0.28);
      } else if (type === 'dhikr') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(523.25, now); // C5
        gain.gain.setValueAtTime(0.12, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (type === 'streak') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(554.37, now + 0.08);
        osc.frequency.setValueAtTime(659.25, now + 0.16);
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.35);
      }
    } catch {}
  };

  const handleReactWisdom = async (
    reactionType: WisdomReactionType = 'heart',
    e?: React.MouseEvent
  ) => {
    e?.stopPropagation();
    playTactileChime('like');
    setShowWisdomReactionMenu(false);

    const res = await DailyWisdomSocialService.reactToWisdom(
      wisdomDocId,
      currentWisdom,
      reactionType,
      currentUser,
      new Date()
    );
    setWisdomEngagement(res.engagement);

    if (res.added) {
      setShowHeartPop(true);
      if (addHasanat) addHasanat(1);
      setTimeout(() => setShowHeartPop(false), 900);
    }
  };

  const handleToggleLikeWisdom = (e: React.MouseEvent) => {
    return handleReactWisdom(myWisdomReaction || 'heart', e);
  };

  const handleSubmitWisdomComment = async (e?: React.FormEvent, preset?: string) => {
    if (e) e.preventDefault();
    const textVal = (preset !== undefined ? preset : wisdomCommentText).trim();
    if (!textVal || isSubmittingWisdomComment) return;
    setIsSubmittingWisdomComment(true);
    try {
      const created = await DailyWisdomSocialService.addComment(
        wisdomDocId,
        currentWisdom,
        {
          text: textVal,
          user: currentUser,
          parentCommentId: replyingToWisdomComment
            ? (replyingToWisdomComment.parentCommentId || replyingToWisdomComment.id)
            : undefined,
          replyToUser: replyingToWisdomComment?.userName,
          replyToUserId: replyingToWisdomComment?.userId
        },
        new Date()
      );
      if (created) {
        setWisdomComments(prev => [...prev.filter(c => c.id !== created.id), created]);
        setWisdomCommentText('');
        setReplyingToWisdomComment(null);
        setShowWisdomComments(true);
        if (addHasanat) addHasanat(2);
      }
    } finally {
      setIsSubmittingWisdomComment(false);
    }
  };

  // Daily AI Banner Image & Spiritual Atmosphere State
  const [bannerVariation] = useState<number>(() => {
    const saved = localStorage.getItem('sanctuary_banner_variation');
    return saved ? parseInt(saved, 10) : 0;
  });

  const [dailyBanner, setDailyBanner] = useState<DailyBannerData>(() => {
    return getSynchronousDailyBannerFallback(dailyAttribute, dayAnchor, bannerVariation);
  });

  useEffect(() => {
    let isMounted = true;
    fetchDailyBanner(dailyAttribute, dayAnchor, bannerVariation).then((banner) => {
      if (isMounted) {
        setDailyBanner(banner);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [dailyAttribute.id, dayKey, bannerVariation]);

  const handlePlayQuoteVoice = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPlayingQuoteVoice) {
      VoiceService.stop();
      setIsPlayingQuoteVoice(false);
      return;
    }
    setIsPlayingQuoteVoice(true);
    setIsPlayingTeachingVoice(false);
    const englishPart = `${currentWisdom.mainText}. ${currentWisdom.source}.`;
    if (currentWisdom.arabic) {
      VoiceService.speakBoth(currentWisdom.arabic, englishPart, `wisdom-${wisdomMode}`, () => {
        setIsPlayingQuoteVoice(false);
      });
    } else {
      VoiceService.speakEnglish(englishPart, `wisdom-${wisdomMode}`, () => {
        setIsPlayingQuoteVoice(false);
      });
    }
  };

  const handleCopyQuote = (e: React.MouseEvent) => {
    e.stopPropagation();
    const textToCopy = `✨ ${currentWisdom.badge}\n${currentWisdom.arabic ? currentWisdom.arabic + '\n' : ''}"${currentWisdom.mainText}"\n— ${currentWisdom.source}\n\n💡 Reflection: ${currentWisdom.reflection}\n📲 Shared via Aloha Sanctuary`;
    void copyTextWithDownloadLink(textToCopy, true);
    setCopiedQuote(true);
    setTimeout(() => setCopiedQuote(false), 2200);
  };

  const handleShareQuote = (e: React.MouseEvent) => {
    e.stopPropagation();
    shareService.open({
      title: currentWisdom.badge,
      badge: currentWisdom.mode === 'ayah' ? 'Ayah of the Day' : currentWisdom.mode === 'hadith' ? 'Hadith of the Day' : 'Quote of the Day',
      text: currentWisdom.mainText,
      arabic: currentWisdom.arabic,
      source: currentWisdom.source,
      author: currentWisdom.author,
      url: window.location.href,
      onShared: () => {
        DailyWisdomSocialService.recordShare(wisdomDocId, currentWisdom, new Date());
      },
      onShareToNoor: (note) =>
        DailyWisdomSocialService.shareWisdomToNoor(
          wisdomDocId,
          currentWisdom,
          currentUser,
          note,
          new Date()
        )
    });
  };

  // Resolve GPS Location via Android Native Bridge / Browser GPS / Cached / IP Fallback
  const refreshUserLocation = async (explicit = false) => {
    if (explicit) setIsRefreshingGps(true);
    try {
      const loc = await resolveCurrentLocation({
        enableHighAccuracy: true,
        timeoutMs: 8500,
        allowIpFallback: true,
        allowMakkahFallback: true,
      });
      if (loc) {
        setLocation({ lat: loc.lat, lng: loc.lng });
      } else {
        setLocation((prev) => prev || { lat: 21.4225, lng: 39.8262 });
      }
    } catch {
      setLocation((prev) => prev || { lat: 21.4225, lng: 39.8262 });
    } finally {
      if (explicit) setIsRefreshingGps(false);
    }
  };

  useEffect(() => {
    void refreshUserLocation(false);
  }, []);

  // Prayer times computation (updates on dayKey, location, custom event, or prayer window change)
  useEffect(() => {
    if (!location) return;
    const recomputePrayers = () => {
      try {
        const methodId = localStorage.getItem('prayer-method') || 'MuslimWorldLeague';
        const savedOffsets = localStorage.getItem('prayer-offsets');
        const offsets = savedOffsets ? JSON.parse(savedOffsets) : {};
        const next = getPrayerTimes(location.lat, location.lng, methodId, offsets);
        setPrayerData((prev) => {
          if (
            prev &&
            prev.currentPrayer === next.currentPrayer &&
            prev.nextPrayer === next.nextPrayer &&
            prev.fajr.getTime() === next.fajr.getTime() &&
            prev.isha.getTime() === next.isha.getTime()
          ) {
            return prev;
          }
          return next;
        });
      } catch {
        setPrayerData(getPrayerTimes(location.lat, location.lng, 'MuslimWorldLeague', {}));
      }
    };
    recomputePrayers();
    window.addEventListener('prayer_times_updated', recomputePrayers);
    const interval = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      recomputePrayers();
    }, 60000);
    return () => {
      window.removeEventListener('prayer_times_updated', recomputePrayers);
      window.clearInterval(interval);
    };
  }, [location, dayKey]);

  useEffect(() => {
    const syncDayIfChanged = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const now = new Date();
      setDayAnchor((prev) => (prev.toDateString() === now.toDateString() ? prev : now));
    };
    const timer = window.setInterval(syncDayIfChanged, 30000);
    document.addEventListener('visibilitychange', syncDayIfChanged);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', syncDayIfChanged);
    };
  }, []);

  const requestNotificationPermission = () => {
    void notificationService.requestPermission();
  };

  type AdhkarReminderState = {
    enabled: boolean;
    morning: boolean;
    evening: boolean;
    bedtime: boolean;
    sound: boolean;
  };

  const readAdhkarSettings = (): AdhkarReminderState => {
    try {
      const saved = localStorage.getItem('adhkar-reminder-settings');
      if (saved) {
        return {
          enabled: true,
          morning: true,
          evening: true,
          bedtime: true,
          sound: true,
          ...JSON.parse(saved)
        };
      }
    } catch {}
    return { enabled: true, morning: true, evening: true, bedtime: true, sound: true };
  };

  const [adhkarReminders, setAdhkarReminders] = useState<AdhkarReminderState>(readAdhkarSettings);
  const [adhkarStatusMsg, setAdhkarStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    const syncAdhkar = () => {
      setAdhkarReminders(readAdhkarSettings());
    };
    window.addEventListener('adhkar_settings_updated', syncAdhkar);
    window.addEventListener('storage', syncAdhkar);
    return () => {
      window.removeEventListener('adhkar_settings_updated', syncAdhkar);
      window.removeEventListener('storage', syncAdhkar);
    };
  }, []);

  const handleToggleDailyAthkar = async (slot: 'morning' | 'evening') => {
    const current = readAdhkarSettings();
    const currentlyActive = current.enabled && current[slot];
    const nextSlotState = !currentlyActive;
    const next: AdhkarReminderState = {
      ...current,
      [slot]: nextSlotState,
      enabled: nextSlotState ? true : (slot === 'morning' ? (current.evening || current.bedtime) : (current.morning || current.bedtime))
    };

    setAdhkarReminders(next);
    try {
      localStorage.setItem('adhkar-reminder-settings', JSON.stringify(next));
      window.dispatchEvent(new CustomEvent('adhkar_settings_updated', { detail: next }));
    } catch {}

    let permMsg = '';
    if (nextSlotState) {
      const granted = await notificationService.requestPermission();
      if (!granted) {
        permMsg = ' (Enable device/browser notifications to receive background alerts)';
      }
    }

    await notificationService.scheduleDailyAdhkarAndDuaReminders();
    const label = slot === 'morning' ? 'Morning Athkar (7:00 AM)' : 'Evening Athkar (5:30 PM)';
    setAdhkarStatusMsg(
      nextSlotState
        ? `${label} notification scheduled.${permMsg}`
        : `${label} notification paused.`
    );
    setTimeout(() => setAdhkarStatusMsg(null), 4000);
  };

  const prayerTimes = prayerData ? [
    { name: 'Fajr', time: formatTime(prayerData.fajr), icon: Sunrise, active: prayerData.currentPrayer === 'Fajr' },
    { name: 'Sunrise', time: formatTime(prayerData.sunrise), icon: CloudSun, active: false },
    { name: 'Dhuhr', time: formatTime(prayerData.dhuhr), icon: Sun, active: prayerData.currentPrayer === 'Dhuhr' },
    { name: 'Asr', time: formatTime(prayerData.asr), icon: CloudSun, active: prayerData.currentPrayer === 'Asr' },
    { name: 'Maghrib', time: formatTime(prayerData.maghrib), icon: Sunset, active: prayerData.currentPrayer === 'Maghrib' },
    { name: 'Isha', time: formatTime(prayerData.isha), icon: Moon, active: prayerData.currentPrayer === 'Isha' },
  ] : [];

  return (
    <div className="relative space-y-4 md:space-y-5 pb-20 max-w-7xl mx-auto">
      <RamadanGoldenParticles active={isRamadanActive} />

      {/* Lightweight Dark-Mode Celestial Ambient Gradients (zero CSS blur filters) */}
      <div className="hidden dark:block absolute inset-0 -top-10 overflow-hidden pointer-events-none -z-10 select-none">
        <div
          className="absolute -top-10 left-1/4 w-[380px] h-[380px] rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, rgba(251, 191, 36, 0.32) 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-48 right-10 w-[420px] h-[420px] rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, rgba(16, 185, 129, 0.28) 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-1/2 left-10 w-[420px] h-[420px] rounded-full opacity-15"
          style={{ background: 'radial-gradient(circle, rgba(139, 92, 246, 0.25) 0%, transparent 70%)' }}
        />
      </div>
      
      {/* 0. FLOATING HEART-EASING HOPE BEACON (15s Floating Spotlight that floats over screen without displacing page layout) */}
      <AnimatePresence>
        {showHeartAtEase ? (
          <motion.div 
            initial={{ opacity: 0, y: -24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -24, scale: 0.95 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-20 sm:top-24 right-3 sm:right-6 md:right-8 z-50 max-w-xl w-[calc(100vw-1.5rem)] sm:w-[540px] drop-shadow-2xl pointer-events-auto"
          >
            <MindEasingHopeBeacon 
              key="hope-beacon"
              onClose={() => setShowHeartAtEase(false)}
              onNavigate={onNavigate} 
              addHasanat={addHasanat} 
              durationSeconds={15}
            />
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* 1. SANCTUARY CLOCK & PRAYER CONSOLE (Unboxed Celestial Astrolabe & Mihrab Canvas) */}
      <section id="tour-prayer-console" className="space-y-3">
        {(() => {
          const rawSavedCity = (() => {
            try {
              return (
                localStorage.getItem('prayer-city') ||
                localStorage.getItem('user-city') ||
                ''
              ).trim();
            } catch {
              return '';
            }
          })();

          const savedCity = rawSavedCity.length >= 2 ? rawSavedCity : '';
          const locationLabel =
            savedCity ||
            (location
              ? `${location.lat.toFixed(2)}°N, ${location.lng.toFixed(2)}°E`
              : 'Makkah');
          const hijriHeaderDate = `${String(hDayNum).padStart(2, '0')} ${hMonthMeta.en}, ${hYearNum}`;

          return (
            <div
              data-keep-dark={isRamadanActive ? 'true' : undefined}
              className={`rounded-[30px] overflow-hidden border backdrop-blur-2xl transition-shadow ${
                isRamadanActive
                  ? 'ramadan-console-shell border-[#F4C85E]/45 bg-gradient-to-b from-[#4B75A5]/95 via-[#2C5483]/95 to-[#173558]/95 shadow-[0_22px_58px_-20px_rgba(10,25,48,0.75),inset_0_1px_0_rgba(255,243,196,0.38)]'
                  : 'border-amber-500/25 dark:border-amber-200/20 bg-white/75 dark:bg-gradient-to-b dark:from-brand-sidebar/80 dark:via-brand-depth/85 dark:to-brand-sidebar/80 shadow-[0_20px_52px_-20px_rgba(180,83,9,0.22),inset_0_1px_0_rgba(255,255,255,0.85)] dark:shadow-[0_26px_64px_-22px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(254,243,199,0.18)]'
              }`}
            >
              <PrayerConsoleLiveSection
                prayerData={prayerData}
                hijriHeaderDate={hijriHeaderDate}
                isFriday={isFriday}
                locationLabel={locationLabel}
                isRefreshingGps={isRefreshingGps}
                onRefreshGps={() => void refreshUserLocation(true)}
                onNavigate={onNavigate}
                ramadanStatus={ramadanStatus}
              />

              {/* Collapsible Prayer Times & Moon Phase / Live Adhan Dropdown */}
              <div
                className={`border-t backdrop-blur-xl ${
                  isRamadanActive
                    ? 'border-white/15 bg-[#122D4F]/75'
                    : 'border-amber-500/15 dark:border-white/[0.1] bg-amber-50/45 dark:bg-white/[0.03]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setIsPrayerRibbonOpen((prev) => !prev)}
                  aria-expanded={isPrayerRibbonOpen}
                  className={`w-full min-h-[46px] px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    isRamadanActive
                      ? 'hover:bg-white/[0.07] text-[#E5F1FD]'
                      : 'hover:bg-amber-500/[0.06] dark:hover:bg-white/[0.04] text-app-text-muted'
                  }`}
                >
                  <span className="truncate flex items-center gap-2 text-xs">
                    <span aria-hidden="true">{moonPhase.icon}</span>
                    <span className={`font-semibold truncate ${isRamadanActive ? 'text-white' : 'text-app-text'}`}>
                      Today&apos;s Prayer Times
                    </span>
                    <span aria-hidden="true" className={isRamadanActive ? 'text-white/40' : 'text-app-text-dim'}>
                      ·
                    </span>
                    <span className="truncate">{moonPhase.name}</span>
                    {isWhiteDays && (
                      <span className={isRamadanActive ? 'text-[#FDE68A] font-semibold hidden sm:inline' : 'text-amber-700 dark:text-brand-primary font-semibold hidden sm:inline'}>
                        · White Day
                      </span>
                    )}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider shrink-0 ${
                      isRamadanActive ? 'text-[#FDE68A]' : 'text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    <span>{isPrayerRibbonOpen ? 'Hide' : 'Schedule'}</span>
                    <ChevronDown
                      size={15}
                      className={`transition-transform duration-200 ${isPrayerRibbonOpen ? 'rotate-180' : ''}`}
                    />
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isPrayerRibbonOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div
                        className={`border-t grid grid-cols-3 sm:grid-cols-6 ${
                          isRamadanActive ? 'border-white/12 bg-[#0F2744]/55' : 'border-amber-500/15 dark:border-white/[0.08] bg-white/45 dark:bg-black/15'
                        }`}
                      >
                        {prayerTimes.map((p, idx) => {
                          const Icon = p.icon;
                          return (
                            <button
                              type="button"
                              key={`home-prayer-ribbon-${p.name}-${idx}`}
                              onClick={() => onNavigate('prayers')}
                              className={`relative px-2 py-3 text-center transition-all flex flex-col items-center justify-between gap-1 cursor-pointer ${
                                isRamadanActive ? 'border-white/12' : 'border-amber-500/15 dark:border-white/[0.08]'
                              } ${
                                idx % 3 !== 2 ? 'border-r' : 'sm:border-r'
                              } ${
                                idx === 5 ? 'sm:border-r-0' : ''
                              } ${
                                idx >= 3 ? 'border-t sm:border-t-0' : ''
                              } ${
                                isRamadanActive
                                  ? p.active
                                    ? 'bg-white/14'
                                    : 'hover:bg-white/[0.06]'
                                  : p.active
                                    ? 'bg-amber-500/[0.12] dark:bg-amber-300/[0.12]'
                                    : 'hover:bg-amber-500/[0.05] dark:hover:bg-white/[0.04]'
                              }`}
                              title={`View ${p.name} prayer details`}
                            >
                              {p.active && (
                                <span
                                  aria-hidden="true"
                                  className={`absolute top-0 inset-x-3 h-[2.5px] rounded-full ${
                                    isRamadanActive ? 'bg-[#F4C85E]' : 'bg-amber-500 dark:bg-brand-primary'
                                  }`}
                                />
                              )}
                              <div className="flex items-center gap-1">
                                <Icon
                                  size={12}
                                  className={
                                    isRamadanActive
                                      ? p.active ? 'text-[#FDE68A]' : 'text-[#9EC0E6]'
                                      : p.active ? 'text-amber-700 dark:text-amber-300' : 'text-app-text-dim'
                                  }
                                />
                                <span
                                  className={`text-[10px] font-bold uppercase tracking-wider ${
                                    isRamadanActive
                                      ? p.active ? 'text-[#FDE68A]' : 'text-[#C8DDF5]'
                                      : p.active ? 'text-amber-800 dark:text-amber-300' : 'text-app-text-muted'
                                  }`}
                                >
                                  {p.name}
                                </span>
                              </div>
                              <p
                                className={`text-xs sm:text-sm font-extrabold font-mono tabular-nums ${
                                  isRamadanActive
                                    ? p.active ? 'text-white' : 'text-[#E1EEFC]'
                                    : p.active ? 'text-app-text' : 'text-app-text-muted'
                                }`}
                              >
                                {p.time}
                              </p>
                            </button>
                          );
                        })}
                      </div>

                      <div
                        className={`flex items-center justify-between gap-2 px-4 py-2.5 border-t text-[11px] ${
                          isRamadanActive
                            ? 'border-white/15 text-[#C8DDF5] bg-[#0D233E]/85'
                            : 'border-amber-500/15 dark:border-white/[0.08] text-app-text-muted bg-amber-50/55 dark:bg-black/25'
                        }`}
                      >
                        <span className="truncate flex items-center gap-1.5">
                          <span>{moonPhase.icon}</span>
                          <span className={`font-medium ${isRamadanActive ? 'text-white' : 'text-app-text'}`}>
                            {moonPhase.name}
                          </span>
                          {isWhiteDays && (
                            <span className={isRamadanActive ? 'text-[#FDE68A] font-semibold' : 'text-amber-700 dark:text-brand-primary font-semibold'}>
                              · White Fasting Day
                            </span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            requestNotificationPermission();
                            onNavigate('prayers');
                          }}
                          className={`hover:opacity-80 font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-opacity ${
                            isRamadanActive ? 'text-[#FDE68A]' : 'text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          <Volume2 size={12} className={isRamadanActive ? 'text-[#FDE68A]' : 'text-amber-700 dark:text-amber-300'} />
                          <span>Live Prayer Adhan</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          );
        })()}
      </section>

      {/* Compact Streak / Prayers / Vigor Bar */}
      <section
        aria-label="Daily devotion summary"
        className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/[0.03] divide-x divide-slate-200/70 dark:divide-white/10 grid grid-cols-3 overflow-hidden"
      >
        <button
          type="button"
          onClick={() => jumpToMoreSection('tour-streak-fire')}
          aria-label={`Streak: ${streak} ${streak === 1 ? 'day' : 'days'}. Tap to open streak details.`}
          className="min-h-[56px] px-3 py-2.5 flex items-center justify-center gap-2 hover:bg-white/[0.04] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-primary"
        >
          <Flame size={15} aria-hidden="true" className="text-slate-400 shrink-0" />
          <div className="text-left min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none">Streak</p>
            <p className="text-sm font-bold text-white tabular-nums mt-0.5 leading-none">{streak}d</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => jumpToMoreSection('tour-daily-vigor')}
          aria-label={`Prayers completed: ${completedPrayersCount} of 5. Tap to open daily prayers tracker.`}
          className="min-h-[56px] px-3 py-2.5 flex items-center justify-center gap-2 hover:bg-white/[0.04] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-primary"
        >
          <Check size={15} aria-hidden="true" className="text-slate-400 shrink-0" />
          <div className="text-left min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none">Prayers</p>
            <p className="text-sm font-bold text-white tabular-nums mt-0.5 leading-none">{completedPrayersCount}/5</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => jumpToMoreSection('tour-daily-vigor')}
          aria-label={`Daily vigor: ${vigorPercentage} percent. Tap to open daily spiritual vigor.`}
          className="min-h-[56px] px-3 py-2.5 flex items-center justify-center gap-2 hover:bg-white/[0.04] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-primary"
        >
          <Activity size={15} aria-hidden="true" className="text-slate-400 shrink-0" />
          <div className="text-left min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 leading-none">Vigor</p>
            <p className="text-sm font-bold text-white tabular-nums mt-0.5 leading-none">{vigorPercentage}%</p>
          </div>
        </button>
      </section>

      {/* 2.1 QUICK SANCTUARY EXPLORER (Breezy light navigation & instant discovery matrix for all features) */}
      <QuickSanctuaryExplorer 
        onNavigate={onNavigate} 
        isPremium={isPremium}
        onShowPremium={onShowPremium}
      />

      {/* Active Ramadan Hub stays visible above dropdowns */}
      {isRamadanActive && (
        <React.Suspense fallback={null}>
          <RamadanHub 
            prayerData={prayerData} 
            addHasanat={addHasanat} 
            showGoldenParticles={false}
            onExitRamadanMode={() => {
              setUserScopedItem('force-ramadan-mode', 'false', currentUser);
              window.dispatchEvent(new CustomEvent('ramadan_mode_updated'));
              setForceRamadan(false);
              setPreviewRamadanCountdown(false);
            }}
          />
        </React.Suspense>
      )}

      {/* Featured Kids & Learn Entry on Home Page */}
      <section className="rounded-3xl border border-amber-500/30 dark:border-amber-400/25 bg-gradient-to-r from-amber-50 via-white to-emerald-50 dark:from-[#12242e] dark:via-[#0d1c26] dark:to-[#10261f] p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Tv size={24} />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  <Crown size={11} />
                  Premium · 7-Day Free Trial
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                Kids &amp; Learn
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Wholesome Islamic stories, daily duas &amp; Quran lessons for children — with twice-daily reminders for parents.
              </p>
            </div>
          </div>
          <button
            type="button"
            id="home-kids-section-btn"
            onClick={() => onNavigate('kids')}
            className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Play size={15} className="fill-slate-950" />
            <span>Open Kids &amp; Learn</span>
          </button>
        </div>
      </section>

      {/* Dropdown 1: Athkar & NoorTalk Community (closed by default) */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
        <button
          type="button"
          id="home-trigger-athkar-noortalk"
          aria-expanded={showAthkarCommunity}
          aria-controls="home-panel-athkar-noortalk"
          onClick={() => setShowAthkarCommunity((prev) => !prev)}
          className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-primary"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/25 flex items-center justify-center text-amber-300 shrink-0">
              <Sun size={16} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-black text-white tracking-tight">Daily Athkar &amp; NoorTalk Community</p>
              <p className="text-xs text-slate-400 truncate">Athkar, community stories &amp; daily Ayah, Hadith &amp; quote</p>
            </div>
          </div>
          <ChevronRight
            size={18}
            aria-hidden="true"
            className={`text-slate-400 transition-transform duration-200 shrink-0 ${showAthkarCommunity ? 'rotate-90 text-amber-300' : ''}`}
          />
        </button>

        <AnimatePresence initial={false}>
          {showAthkarCommunity && (
            <motion.div
              id="home-panel-athkar-noortalk"
              role="region"
              aria-labelledby="home-trigger-athkar-noortalk"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden border-t border-white/10"
            >
              <div className="px-4 pb-4 space-y-4">
      {/* 2.15 DAILY ATHKAR REMINDERS (Morning & Evening Scheduled Notifications) */}
      <section id="tour-daily-athkar" className="py-4 border-b border-white/10 space-y-3.5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="text-[10px] font-bold text-amber-300 uppercase tracking-[0.22em]">
              {isRamadanActive
                ? 'Ramadan Daily Fortress · Suhoor & Pre-Iftar Calm'
                : 'Fortress of the Believer · Daily Alerts'}
            </p>
            <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
              {isRamadanActive ? 'Ramadan Daily Athkar & Self-Care' : 'Daily Athkar'}
            </h3>
          </div>

          <button
            type="button"
            onClick={() =>
              onNavigate('resources', {
                resId: 'adhkar',
                category: new Date().getHours() < 15 ? 'morning' : 'evening'
              })
            }
            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen size={13} />
            <span>Open Athkar Reader</span>
          </button>
        </div>

        <AnimatePresence>
          {adhkarStatusMsg && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 text-xs font-medium flex items-center gap-2"
            >
              <Bell size={13} className="text-emerald-400 shrink-0" />
              <span>{adhkarStatusMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {([
            {
              slot: 'morning' as const,
              title: 'Morning Athkar',
              time: '7:00 AM daily',
              description: 'Ayat al-Kursi, 3 Quls & morning protection supplications',
              Icon: Sunrise,
              activeColor: 'text-amber-300',
              switchColor: 'bg-amber-400',
              isOn: adhkarReminders.enabled && adhkarReminders.morning
            },
            {
              slot: 'evening' as const,
              title: 'Evening Athkar',
              time: '5:30 PM daily',
              description: 'Evening remembrance & Prophetic protection duas',
              Icon: Sunset,
              activeColor: 'text-emerald-300',
              switchColor: 'bg-emerald-400',
              isOn: adhkarReminders.enabled && adhkarReminders.evening
            }
          ]).map(({ slot, title, time, description, Icon, activeColor, switchColor, isOn }) => (
            <div
              key={slot}
              className={`p-3.5 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                isOn
                  ? 'bg-white/[0.04] border-white/15'
                  : 'bg-white/[0.015] border-white/10 opacity-85'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className={`w-9 h-9 rounded-xl bg-white/[0.06] flex items-center justify-center shrink-0 ${isOn ? activeColor : 'text-slate-400'}`}>
                  <Icon size={17} />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-bold text-white">{title}</p>
                    <span className={`text-[10px] font-mono font-semibold ${isOn ? activeColor : 'text-slate-500'}`}>
                      {time}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-snug">{description}</p>
                  <button
                    type="button"
                    onClick={() => onNavigate('resources', { resId: 'adhkar', category: slot, autoplay: true })}
                    className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-semibold text-brand-primary hover:opacity-80 cursor-pointer"
                  >
                    <Volume2 size={11} />
                    <span>Recite &amp; Listen</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={isOn}
                aria-label={`Toggle ${title} notification`}
                onClick={() => void handleToggleDailyAthkar(slot)}
                className={`w-12 h-7 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                  isOn ? switchColor : 'bg-slate-300 dark:bg-slate-800'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-md transition-transform ${
                    isOn ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 2.2 NOORTALK COMMUNITY REFLECTION & STORIES SHOWCASE (Open Horizontal Reel) */}
      <section className="py-4 border-b border-white/10 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="text-[10px] font-bold text-amber-400 uppercase tracking-[0.22em]">
              Premium • Global Ummah Stream
            </p>
            <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
              NoorTalk Community
            </h3>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('feed')}
            className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-semibold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <span>Open NoorTalk</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {/* Quick Social Stories Avatars Bar */}
        <div className="flex items-center gap-4 overflow-x-auto py-1 no-scrollbar">
          <button
            type="button"
            onClick={() => onNavigate('feed')}
            className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer min-w-[56px]"
          >
            <div className="w-12 h-12 rounded-full border border-dashed border-emerald-400/60 bg-emerald-500/10 flex items-center justify-center text-emerald-300 group-hover:bg-emerald-500/20 transition-colors">
              <Plus size={18} />
            </div>
            <span className="text-[11px] font-medium text-slate-300 group-hover:text-emerald-300">Share</span>
          </button>

          {[
            { name: 'Dr. Tariq Al-Baqir', initials: 'TB', gradient: 'from-emerald-500/30 to-teal-600/30 text-emerald-200 ring-emerald-400/50' },
            { name: 'Ustadh Omar', initials: 'UO', gradient: 'from-amber-500/30 to-orange-600/30 text-amber-200 ring-amber-400/50' },
            { name: 'Fatima Zahra', initials: 'FZ', gradient: 'from-teal-500/30 to-cyan-600/30 text-teal-200 ring-teal-400/50' },
            { name: 'Hafiz Bilal', initials: 'HB', gradient: 'from-indigo-500/30 to-sky-600/30 text-indigo-200 ring-indigo-400/50' },
            { name: 'Maryam Noor', initials: 'MN', gradient: 'from-rose-500/30 to-amber-500/30 text-rose-200 ring-rose-400/50' }
          ].map((story, idx) => (
            <button
              type="button"
              key={idx}
              onClick={() => onNavigate('feed')}
              className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer min-w-[56px]"
            >
              <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${story.gradient} ring-1 flex items-center justify-center font-bold text-sm group-hover:scale-105 transition-transform`}>
                {story.initials}
              </div>
              <span className="text-[11px] font-medium text-slate-300 truncate max-w-[68px] group-hover:text-white">
                {story.name.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. OPEN EDITORIAL DAILY HADITH / WISDOM SECTION (Moved inside Daily Athkar & NoorTalk Community) */}
      <motion.section
        id="tour-salam-soul"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="relative py-3 sm:py-4 px-1 border-b border-white/10 space-y-3"
      >
        {/* Minimal Unboxed Header Strip with Ayah / Hadith / Quote Tabs */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-xs text-slate-300 flex-wrap">
            {wisdomMode === 'ayah' && <BookOpen size={14} className="text-emerald-400" />}
            {wisdomMode === 'hadith' && <Sparkles size={14} className="text-amber-400" />}
            {wisdomMode === 'quote' && <Quote size={14} className="text-sky-400" />}
            <span className="font-bold uppercase tracking-wider text-brand-primary">
              {wisdomMode === 'ayah' ? 'Ayah of the Day' : wisdomMode === 'hadith' ? 'Hadith of the Day' : 'Quote of the Day'}
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-slate-400 font-medium">{currentWisdom.author}</span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="flex items-center bg-white/[0.04] rounded-lg p-0.5 border border-white/10">
              {(['ayah', 'hadith', 'quote'] as WisdomMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setWisdomMode(mode)}
                  className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                    wisdomMode === mode
                      ? 'bg-brand-primary text-on-primary shadow-sm'
                      : 'text-app-text-muted hover:text-app-text'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleNextWisdomMode}
              className="h-8 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-300 hover:text-white text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
              title="Switch between Ayah, Hadith, and Quote"
            >
              <RotateCcw size={12} className="text-brand-primary" />
              <span className="hidden sm:inline">Switch</span>
            </button>
            <button
              type="button"
              onClick={() => setShowHeartAtEase(true)}
              className="h-8 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/10 text-emerald-300 text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
              title="Open 15-Second Heart at Ease Spotlight"
            >
              <Sparkles size={12} />
              <span>Calm</span>
            </button>
            <button
              type="button"
              onClick={handleToggleWisdomNotif}
              className={`h-8 w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                isWisdomNotifEnabled
                  ? 'bg-brand-primary/20 text-brand-primary'
                  : 'bg-white/[0.04] hover:bg-white/10 text-slate-400 hover:text-white'
              }`}
              title={isWisdomNotifEnabled ? 'Daily Alerts ON' : 'Enable Daily Alerts'}
              aria-label={isWisdomNotifEnabled ? 'Daily Alerts ON' : 'Enable Daily Alerts'}
            >
              <Bell size={13} />
            </button>
          </div>
        </div>

        {/* Toast Notification Alert Feedback */}
        <AnimatePresence>
          {wisdomNotifToast && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs font-medium flex items-center gap-2"
            >
              <Bell size={13} className="text-amber-400 shrink-0" />
              <span>{wisdomNotifToast}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Open Typography Content (No Inner Boxes or Containers) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-center">
          <div className="md:col-span-8 space-y-1.5">
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-white tracking-tight leading-snug">
              "{currentWisdom.mainText}"
            </h1>
            <p className="text-xs text-slate-400 font-medium">
              <span>{currentWisdom.source}</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-600">·</span>
              <span className="text-amber-200/80 italic">{currentWisdom.reflection}</span>
            </p>
          </div>

          <div className="md:col-span-4 md:text-right">
            <p className="arabic-text text-lg sm:text-xl font-arabic font-bold text-brand-primary leading-relaxed">
              {currentWisdom.arabic || 'حِكْمَةُ الْيَوْمِ وَنُورُ الْقَلْبِ'}
            </p>
          </div>
        </div>

        {/* Fellow Users Who Liked Preview Strip */}
        {(wisdomLikesCount > 0 || wisdomEngagement.recentLikers.length > 0) && (
          <div className="relative flex items-center justify-between gap-2 flex-wrap pt-0.5">
            <button
              type="button"
              onClick={() => setShowWisdomLikersList(prev => !prev)}
              className="flex items-center gap-2 text-[11px] text-slate-300 hover:text-white transition-colors cursor-pointer group/likers"
            >
              <div className="flex -space-x-1.5">
                {wisdomEngagement.recentLikers.slice(0, 4).map((liker) => (
                  <div
                    key={liker.uid}
                    className="w-5 h-5 rounded-full border border-slate-900 bg-gradient-to-br from-rose-500/80 to-amber-500/80 flex items-center justify-center text-[9px] font-black text-white overflow-hidden"
                    title={liker.name}
                  >
                    {liker.photoURL ? (
                      <img src={liker.photoURL} alt={liker.name} className="w-full h-full object-cover" />
                    ) : (
                      (liker.name || 'S').charAt(0).toUpperCase()
                    )}
                  </div>
                ))}
              </div>
              <span className="text-slate-400 group-hover/likers:text-slate-200">
                {(() => {
                  const names = wisdomEngagement.recentLikers.map(l =>
                    l.uid === activeUserUid ? 'You' : l.name
                  );
                  if (names.length === 0) {
                    return `${wisdomLikesCount} ${wisdomLikesCount === 1 ? 'seeker' : 'fellow seekers'} liked this`;
                  }
                  if (names.length === 1) {
                    return `Liked by ${names[0]}`;
                  }
                  if (names.length === 2 && wisdomLikesCount <= 2) {
                    return `Liked by ${names[0]} and ${names[1]}`;
                  }
                  const others = Math.max(0, wisdomLikesCount - 2);
                  return others > 0
                    ? `Liked by ${names[0]}, ${names[1]} & ${others} fellow ${others === 1 ? 'seeker' : 'seekers'}`
                    : `Liked by ${names.slice(0, 2).join(', ')}`;
                })()}
              </span>
            </button>

            <AnimatePresence>
              {showWisdomLikersList && wisdomEngagement.recentLikers.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="w-full mt-1 p-3 rounded-2xl bg-slate-950/90 border border-white/10 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-300">
                    <span className="flex items-center gap-1.5">
                      <Users size={12} className="text-rose-400" />
                      <span>Fellow Seekers Who Liked ({wisdomLikesCount})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowWisdomLikersList(false)}
                      className="text-slate-500 hover:text-white cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {wisdomEngagement.recentLikers.map((liker) => {
                      const emoji =
                        liker.reaction === 'dua'
                          ? '🤲'
                          : liker.reaction === 'sparkle'
                          ? '✨'
                          : liker.reaction === 'like'
                          ? '👍'
                          : '❤️';
                      return (
                        <span
                          key={liker.uid}
                          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/[0.05] border border-white/10 text-[11px] text-slate-200"
                        >
                          <span>{emoji}</span>
                          <span className="font-semibold">
                            {liker.uid === activeUserUid ? 'You' : liker.name}
                          </span>
                        </span>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Interactive Utility Controls (Khatam & Noor Style: Reactions, Comments, Share, Audio, Copy) */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5 relative">
          {/* Like + Quick Reactions Picker */}
          <div className="relative flex items-center gap-1">
            <button
              type="button"
              onClick={handleToggleLikeWisdom}
              className={`h-8 px-2.5 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer relative ${
                isWisdomLiked
                  ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                  : 'bg-white/[0.04] hover:bg-white/10 text-slate-300'
              }`}
              title={isWisdomLiked ? 'Liked (+2 Hasanat saved)' : 'Like (+2 Hasanat)'}
            >
              {myWisdomReaction === 'dua' ? (
                <span>🤲</span>
              ) : myWisdomReaction === 'sparkle' ? (
                <span>✨</span>
              ) : myWisdomReaction === 'like' ? (
                <span>👍</span>
              ) : (
                <Heart
                  size={13}
                  className={isWisdomLiked ? 'fill-rose-400 text-rose-400' : 'text-slate-400'}
                />
              )}
              <span className="tabular-nums font-semibold">{wisdomLikesCount}</span>
              <AnimatePresence>
                {showHeartPop && (
                  <motion.div
                    initial={{ opacity: 1, scale: 0.5, y: 0 }}
                    animate={{ opacity: 0, scale: 1.6, y: -18 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  >
                    <Heart size={20} className="fill-rose-400 text-rose-400" />
                  </motion.div>
                )}
              </AnimatePresence>
            </button>

            <button
              type="button"
              onClick={() => setShowWisdomReactionMenu(prev => !prev)}
              className="h-8 px-2 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-300 text-[11px] cursor-pointer"
              title="More spiritual reactions (❤️ 👍 ✨ 🤲)"
            >
              🤲
            </button>

            <AnimatePresence>
              {showWisdomReactionMenu && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 6 }}
                  className="absolute left-0 bottom-10 z-30 flex items-center gap-1 p-1.5 rounded-xl bg-slate-950/95 border border-white/15 shadow-2xl"
                >
                  {(
                    [
                      { type: 'heart', emoji: '❤️', label: 'Love' },
                      { type: 'like', emoji: '👍', label: 'Beneficial' },
                      { type: 'sparkle', emoji: '✨', label: 'MashaAllah' },
                      { type: 'dua', emoji: '🤲', label: 'Ameen' }
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.type}
                      type="button"
                      onClick={(ev) => handleReactWisdom(r.type, ev)}
                      className={`px-2 py-1 rounded-lg text-xs flex items-center gap-1 cursor-pointer transition-colors ${
                        myWisdomReaction === r.type
                          ? 'bg-emerald-500/25 text-emerald-300'
                          : 'hover:bg-white/10 text-slate-200'
                      }`}
                      title={r.label}
                    >
                      <span>{r.emoji}</span>
                      {(wisdomEngagement.reactions[r.type] || 0) > 0 && (
                        <span className="text-[10px] tabular-nums">{wisdomEngagement.reactions[r.type]}</span>
                      )}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Comments Toggle Button */}
          <button
            type="button"
            onClick={() => setShowWisdomComments(prev => !prev)}
            className={`h-8 px-2.5 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              showWisdomComments
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'bg-white/[0.04] hover:bg-white/10 text-slate-300'
            }`}
            title="View & write community comments and Duas"
          >
            <MessageCircle size={13} className={showWisdomComments ? 'text-emerald-400' : 'text-slate-400'} />
            <span className="tabular-nums font-semibold">{wisdomCommentsCount}</span>
            <span className="hidden sm:inline">Comments</span>
          </button>

          {/* Share Button with Live Shares Count */}
          <button
            type="button"
            onClick={handleShareQuote}
            className="h-8 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-300 hover:text-white text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Share to Noor Talk, WhatsApp, Telegram, or social media"
          >
            <Share2 size={12} className="text-cyan-300" />
            <span>Share</span>
            {(wisdomEngagement.sharesCount || 0) > 0 && (
              <span className="tabular-nums text-[10px] text-cyan-300 font-bold">
                ({wisdomEngagement.sharesCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={handlePlayQuoteVoice}
            className={`h-8 px-2.5 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
              isPlayingQuoteVoice
                ? 'bg-amber-400 text-slate-950 font-semibold'
                : 'bg-white/[0.04] hover:bg-white/10 text-slate-300'
            }`}
            title={`Listen to this daily ${wisdomMode}`}
          >
            {isPlayingQuoteVoice ? <Pause size={12} className="fill-current" /> : <Play size={12} className="fill-current" />}
            <span>{isPlayingQuoteVoice ? 'Pause' : 'Audio'}</span>
          </button>

          <button
            type="button"
            onClick={handleCopyQuote}
            className="h-8 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-300 hover:text-white text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Copy text"
          >
            {copiedQuote ? <Check size={12} className="text-emerald-400" /> : <Quote size={12} />}
            <span>{copiedQuote ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={handleContinue}
            className="h-8 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-300 hover:text-white text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            title={lastRead ? `Resume ${lastRead.title}` : 'Read Quran'}
          >
            <BookOpen size={12} />
            <span>{lastRead ? 'Resume' : 'Quran'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsBannerLightboxOpen(true)}
            className="h-8 w-8 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Expand Sanctuary Artwork"
            aria-label="Expand artwork"
          >
            <ZoomIn size={13} />
          </button>

          <button
            type="button"
            onClick={() =>
              isFriday
                ? onNavigate('resources', { resId: 'quran', surahNumber: 18 })
                : onNavigate('resources', { resId: 'adhkar' })
            }
            className="h-8 px-2.5 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-300 hover:text-white text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            title={isFriday ? 'Read Surah Al-Kahf on Friday' : 'Daily Adhkar & Calm'}
          >
            <Moon size={12} />
            <span>{isFriday ? 'Al-Kahf' : 'Adhkar'}</span>
          </button>
        </div>

        {/* Expandable Ummah Comments & Threaded Replies (Matches Khatam & Noor) */}
        <AnimatePresence>
          {showWisdomComments && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden pt-2"
            >
              <div className="p-3.5 sm:p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-white flex items-center gap-2">
                    <MessageCircle size={14} className="text-emerald-400" />
                    <span>
                      Ummah Reflections on {wisdomMode === 'ayah' ? 'Ayah' : wisdomMode === 'hadith' ? 'Hadith' : 'Quote'} ({wisdomComments.length})
                    </span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowWisdomComments(false)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>

                {/* Quick Dua Chips (Same as Khatam) */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                  {['🤲 Ameen', '✨ MashaAllah', '🌿 SubhanAllah', '💫 JazakAllah Khair', '📖 Allahu Akbar'].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleSubmitWisdomComment(undefined, chip)}
                      className="min-h-[30px] px-2.5 py-1 rounded-full bg-white/5 hover:bg-emerald-500/20 border border-white/10 hover:border-emerald-400/40 text-[11px] font-bold text-slate-200 hover:text-emerald-300 shrink-0 transition-all cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {/* Comment Input Form */}
                <form onSubmit={(e) => handleSubmitWisdomComment(e)} className="space-y-2">
                  {replyingToWisdomComment && (
                    <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-[11px] text-emerald-300">
                      <span>
                        Replying to <strong>@{replyingToWisdomComment.userName}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => setReplyingToWisdomComment(null)}
                        className="text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={wisdomCommentText}
                      onChange={(e) => setWisdomCommentText(e.target.value)}
                      placeholder={
                        replyingToWisdomComment
                          ? `Write a reply to @${replyingToWisdomComment.userName}...`
                          : `Share your reflection or Dua on today's ${wisdomMode}...`
                      }
                      className="flex-1 min-h-[40px] bg-black/35 border border-white/15 focus:border-emerald-400 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!wisdomCommentText.trim() || isSubmittingWisdomComment}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs flex items-center gap-1.5 cursor-pointer shrink-0 transition-all"
                    >
                      <Send size={13} />
                      <span>Post</span>
                    </button>
                  </div>
                </form>

                {/* Threaded Comments List */}
                {wisdomComments.length === 0 ? (
                  <div className="py-5 text-center rounded-xl bg-white/[0.02] border border-white/5 space-y-1">
                    <p className="text-xs font-bold text-slate-300">No reflections yet</p>
                    <p className="text-[11px] text-slate-500">
                      Be the first seeker to share a reflection or say Ameen (+5 Hasanat).
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                    {wisdomComments
                      .filter(c => !c.parentCommentId)
                      .map((comment) => {
                        const isAdmin = AdminConfigService.isAdminUser(currentUser);
                        const canDelete = isAdmin || (activeUserUid && comment.userId === activeUserUid);
                        const hasLiked = (comment.likedBy || []).includes(activeUserUid);
                        const hasAmeened = (comment.ameenedBy || []).includes(activeUserUid);
                        const replies = wisdomComments.filter(r => r.parentCommentId === comment.id);

                        return (
                          <div key={comment.id} className="p-3 rounded-xl bg-white/[0.04] border border-white/10 space-y-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="w-7 h-7 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 flex items-center justify-center font-black text-[11px] shrink-0 overflow-hidden">
                                  {comment.userAvatar ? (
                                    <img src={comment.userAvatar} alt={comment.userName} className="w-full h-full object-cover" />
                                  ) : (
                                    (comment.userName || 'S').charAt(0).toUpperCase()
                                  )}
                                </div>
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs font-black text-white">{comment.userName}</span>
                                    {comment.userRole && (
                                      <span className="text-[9px] font-bold uppercase tracking-wider text-amber-300 bg-amber-500/15 px-1.5 py-0.5 rounded">
                                        {comment.userRole}
                                      </span>
                                    )}
                                    <span className="text-[10px] text-slate-500">
                                      {new Date(comment.createdAt).toLocaleDateString()}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-200 leading-relaxed break-words">{comment.text}</p>
                                  <div className="flex items-center gap-2 pt-0.5 flex-wrap">
                                    <button
                                      type="button"
                                      onClick={() => DailyWisdomSocialService.reactToComment(wisdomDocId, comment.id, 'ameen', activeUserUid)}
                                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer tabular-nums ${
                                        hasAmeened ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-white/5 text-slate-400 hover:text-emerald-300'
                                      }`}
                                    >
                                      <span>🤲 Ameen</span>
                                      {(comment.ameensCount || 0) > 0 && <span>({comment.ameensCount})</span>}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => DailyWisdomSocialService.reactToComment(wisdomDocId, comment.id, 'like', activeUserUid)}
                                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer tabular-nums ${
                                        hasLiked ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' : 'bg-white/5 text-slate-400 hover:text-rose-300'
                                      }`}
                                    >
                                      <Heart size={10} className={hasLiked ? 'fill-rose-400' : ''} />
                                      <span>{comment.likesCount || 0}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setReplyingToWisdomComment(comment)}
                                      className="px-2 py-0.5 rounded-lg text-[10px] font-bold text-slate-400 hover:text-white bg-white/5 cursor-pointer"
                                    >
                                      Reply
                                    </button>
                                  </div>
                                </div>
                              </div>
                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => DailyWisdomSocialService.deleteComment(wisdomDocId, comment.id, currentUser)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer shrink-0"
                                  title="Delete comment"
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                            </div>

                            {/* Nested Replies */}
                            {replies.length > 0 && (
                              <div className="ml-6 pl-3 border-l border-emerald-500/25 space-y-1.5">
                                {replies.map((reply) => {
                                  const canDeleteReply = isAdmin || (activeUserUid && reply.userId === activeUserUid);
                                  const replyHasAmeen = (reply.ameenedBy || []).includes(activeUserUid);
                                  const replyHasLike = (reply.likedBy || []).includes(activeUserUid);
                                  return (
                                    <div key={reply.id} className="p-2 rounded-xl bg-black/25 border border-white/5 flex items-start justify-between gap-2">
                                      <div className="space-y-1 min-w-0">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span className="text-[11px] font-black text-white">{reply.userName}</span>
                                          {reply.replyToUser && (
                                            <span className="text-[10px] text-emerald-300 font-bold">@{reply.replyToUser}</span>
                                          )}
                                        </div>
                                        <p className="text-xs text-slate-300 leading-relaxed break-words">{reply.text}</p>
                                        <div className="flex items-center gap-2 pt-0.5">
                                          <button
                                            type="button"
                                            onClick={() => DailyWisdomSocialService.reactToComment(wisdomDocId, reply.id, 'ameen', activeUserUid)}
                                            className={`px-2 py-0.5 rounded text-[9px] font-bold cursor-pointer tabular-nums ${
                                              replyHasAmeen ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400 hover:text-emerald-300'
                                            }`}
                                          >
                                            🤲 {reply.ameensCount || 0}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => DailyWisdomSocialService.reactToComment(wisdomDocId, reply.id, 'like', activeUserUid)}
                                            className={`px-2 py-0.5 rounded text-[9px] font-bold cursor-pointer flex items-center gap-1 tabular-nums ${
                                              replyHasLike ? 'bg-rose-500/20 text-rose-300' : 'text-slate-400 hover:text-rose-300'
                                            }`}
                                          >
                                            <Heart size={9} className={replyHasLike ? 'fill-rose-400' : ''} />
                                            {reply.likesCount || 0}
                                          </button>
                                        </div>
                                      </div>
                                      {canDeleteReply && (
                                        <button
                                          type="button"
                                          onClick={() => DailyWisdomSocialService.deleteComment(wisdomDocId, reply.id, currentUser)}
                                          className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                                          title="Delete reply"
                                        >
                                          <Trash2 size={11} />
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.section>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Dropdown 2: Today in Habibi (closed by default) */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] overflow-hidden">
        <button
          type="button"
          id="home-trigger-more-sections"
          aria-expanded={isMoreHomeOpen}
          aria-controls="home-panel-more-sections"
          onClick={() => setIsMoreHomeOpen((prev) => !prev)}
          className="w-full min-h-[56px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.04] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-primary"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-brand-primary/15 border border-brand-primary/25 flex items-center justify-center text-brand-primary shrink-0">
              <Sparkles size={16} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-black text-white tracking-tight">Today in Habibi</p>
              <p className="text-xs text-slate-400 truncate">White Days, streaks, vigor &amp; Ramadan horizon</p>
            </div>
          </div>
          <ChevronRight
            size={18}
            aria-hidden="true"
            className={`text-slate-400 transition-transform duration-200 shrink-0 ${isMoreHomeOpen ? 'rotate-90 text-brand-primary' : ''}`}
          />
        </button>

        <AnimatePresence initial={false}>
          {isMoreHomeOpen && (
            <motion.div
              id="home-panel-more-sections"
              role="region"
              aria-labelledby="home-trigger-more-sections"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden border-t border-white/10"
            >
              <div className="px-4 pb-4 space-y-5">
      {/* 3. NON-ACTIVE RAMADAN COUNTDOWN / EID SHAWWAL / WHITE DAYS / RAMADAN HORIZON */}
      {isRamadanActive ? null : shouldShowRamadanCountdown ? (
        <RamadanCountdownWidget 
          onNavigate={onNavigate}
          addHasanat={addHasanat}
          onActivateRamadanMode={() => {
            setUserScopedItem('force-ramadan-mode', 'true', currentUser);
            window.dispatchEvent(new CustomEvent('ramadan_mode_updated'));
            setForceRamadan(true);
          }}
          onClosePreview={() => setPreviewRamadanCountdown(false)}
        />
      ) : ramadanStatus.isEidAlFitr || ramadanStatus.isShawwalSixWindow ? (
        <section className="py-5 border-b border-white/10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-500/15 flex items-center justify-center text-amber-300 shrink-0">
                <Sparkles size={19} />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  {ramadanStatus.isEidAlFitr
                    ? `Eid al-Fitr Mubarak · ${ramadanStatus.shawwalDay} Shawwal`
                    : `Shawwal Sunnah Fast Window · ${ramadanStatus.shawwalDay} Shawwal`}
                </p>
                <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  {ramadanStatus.isEidAlFitr
                    ? 'Taqabbal Allahu Minna Wa Minkum'
                    : 'Six Days of Shawwal Sunnah Tracker'}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setUserScopedItem('force-ramadan-mode', 'true', currentUser);
                window.dispatchEvent(new CustomEvent('ramadan_mode_updated'));
                setForceRamadan(true);
              }}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 text-amber-200 text-xs font-bold cursor-pointer transition-colors shrink-0"
            >
              Open Ramadan & Eid Guide
            </button>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/10 pt-4">
            <p className="text-xs text-slate-300 max-w-xl">
              "Whoever fasts Ramadan and follows it with six days of Shawwal, it is as if they fasted the entire year." (Sahih Muslim 1164)
            </p>
            <div className="flex items-center gap-2">
              {shawwalFastDays.map((done, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => {
                    const next = [...shawwalFastDays];
                    next[idx] = !next[idx];
                    setShawwalFastDays(next);
                    setUserScopedItem('sanctuary_shawwal_six_days', JSON.stringify(next), currentUser);
                    if (next[idx] && addHasanat) addHasanat(5);
                  }}
                  className={`min-w-[40px] min-h-[40px] rounded-xl border text-xs font-mono font-bold cursor-pointer transition-colors ${
                    done
                      ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                      : 'bg-white/[0.04] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : isWhiteDaysWindow ? (
        <WhiteDaysWidget 
          addHasanat={addHasanat} 
          onNavigateToFastTracker={() => onNavigate('resources', { resId: 'tracker' })} 
          daysUntilRamadan={ramadanStatus.daysUntilRamadan}
          onPreviewRamadanCountdown={() => setPreviewRamadanCountdown(true)}
        />
      ) : (
        <section className="py-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-amber-500/15 border border-amber-400/25 flex items-center justify-center text-amber-300 shrink-0">
              <Moon size={20} className="fill-amber-300/20" />
            </div>
            <div className="space-y-0.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-300">
                Ramadan Horizon · Auto-Activates 1 Ramadan
              </p>
              <h4 className="text-base sm:text-lg font-bold text-white tracking-tight tabular-nums">
                {ramadanStatus.daysUntilRamadan} Days Until Ramadan{' '}
                <span className="text-slate-400 font-normal text-sm">
                  ({ramadanStatus.nextRamadanStartStr})
                </span>
              </h4>
              <p className="text-xs text-slate-400">
                Automatic Suhoor, Iftar, Khatam &amp; Last 10 Nights sanctuary wakes on crescent moon, or preview anytime.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPreviewRamadanCountdown(true)}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 text-slate-200 text-xs font-bold transition-colors cursor-pointer"
            >
              Countdown
            </button>
            <button
              type="button"
              onClick={() => {
                setUserScopedItem('force-ramadan-mode', 'true', currentUser);
                window.dispatchEvent(new CustomEvent('ramadan_mode_updated'));
                setForceRamadan(true);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Sparkles size={14} />
              <span>Preview Ramadan Mode</span>
            </button>
          </div>
        </section>
      )}

      {/* 5. DEVOTION STREAK MILESTONE STRIP */}
      <section
        id="tour-streak-fire"
        className="py-5 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
            streak >= 7
              ? 'bg-gradient-to-br from-orange-500 to-amber-400 text-slate-950'
              : 'bg-white/[0.06] text-amber-300'
          }`}>
            <Flame size={22} className={streak >= 7 ? 'fill-current' : ''} />
          </div>

          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-amber-300">
                Spiritual Devotion Streak
              </span>
              {streak >= 7 && (
                <span className="text-[11px] font-semibold text-orange-300">
                  · 7+ Days Active
                </span>
              )}
            </div>
            <h4 className="text-lg sm:text-xl font-bold text-white tracking-tight">
              <span className="tabular-nums">{streak}</span> {streak === 1 ? 'Day' : 'Days'} Istiqamah Streak
            </h4>
            <p className="text-xs text-slate-400 max-w-xl">
              {streak >= 7
                ? `Masha'Allah, you have maintained an unbroken ${streak}-day spiritual streak.`
                : 'Return daily to nurture your spiritual consistency and ignite your 7-Day Istiqamah Flame.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (updateStreak) updateStreak();
            if (addHasanat) addHasanat(1);
          }}
          className={`min-h-[42px] px-5 py-2 rounded-xl font-bold text-xs transition-colors cursor-pointer flex items-center gap-2 shrink-0 ${
            streak >= 7
              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-sm'
              : 'bg-brand-primary text-on-primary hover:brightness-105 shadow-sm'
          }`}
        >
          <Flame size={14} className={streak >= 7 ? 'fill-current' : ''} />
          <span>{streak >= 7 ? 'Stoke The Flame (+2)' : 'Claim Daily Streak (+2)'}</span>
        </button>
      </section>

      {/* 6. INVITE FRIENDS & START TODAY'S CHALLENGE */}
      <section className="py-5 border-b border-slate-200 dark:border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">
            Sadaqah Jariyah · Share the Light
          </p>
          <h4 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Invite someone you care about to recite one page today
          </h4>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            &ldquo;Whoever guides someone to goodness will have a reward like one who did it.&rdquo; — Sahih Muslim 1893
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('resources', { resId: 'memorise' })}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-white/[0.06] dark:hover:bg-white/10 text-slate-900 dark:text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen size={14} className="text-emerald-600 dark:text-emerald-400" />
            <span>Practice Aliyah Memorise</span>
          </button>
          <button
            type="button"
            onClick={() =>
              shareService.open({
                title: 'Join me on Habibi Sanctuary',
                arabic: 'وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ',
                text: 'Practice Quran memorisation with live word-by-word checking, track prayer timings, and share daily reflections on Habibi Sanctuary.',
                source: 'Surah Al-Ma\'idah 5:2',
                url: 'https://muslimhabibi.com',
                onShared: () => {
                  if (addHasanat) addHasanat(3);
                },
              })
            }
            className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Share2 size={14} />
            <span>Share Habibi Sanctuary</span>
          </button>
        </div>
      </section>

      {/* 7. DAILY SPIRITUAL VIGOR & DISCIPLINES (Open Editorial) */}
      <section id="tour-daily-vigor" className="py-5 border-b border-white/10 space-y-6">
        {/* Header & Inline Tabular Summary */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-brand-primary">
              <Sparkles size={13} />
              <span>Daily Spiritual Disciplines</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Daily Vigor &amp; Actions
            </h3>
          </div>

          <div className="flex items-center gap-5 text-xs font-mono tabular-nums flex-wrap">
            <div>
              <span className="text-slate-400 font-sans mr-1.5">Progress</span>
              <span className="font-bold text-emerald-300">{vigorPercentage}%</span>
            </div>
            <div>
              <span className="text-slate-400 font-sans mr-1.5">Prayers</span>
              <span className="font-bold text-white">{completedPrayersCount}/5</span>
            </div>
            <div>
              <span className="text-slate-400 font-sans mr-1.5">Ayahs</span>
              <span className="font-bold text-amber-300">{quranAyahsRead}</span>
            </div>
            <div>
              <span className="text-slate-400 font-sans mr-1.5">Hadith</span>
              <span className="font-bold text-purple-300">{hadithReflected ? '1/1' : '0/1'}</span>
            </div>
          </div>
        </div>

        {/* 5 Obligatory Prayers Checklist (Borderless Row) */}
        <div className="space-y-3 border-y border-white/[0.06] py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Sunrise size={15} className="text-emerald-400" />
              <span>5 Obligatory Prayers</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('resources', { resId: 'five_pillars' })}
              className="text-xs font-semibold text-amber-300 hover:underline cursor-pointer"
            >
              Explore 5 Pillars &rarr;
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              { name: 'Fajr', icon: Sunrise, time: prayerData ? formatTime(prayerData.fajr) : '05:15 AM' },
              { name: 'Dhuhr', icon: Sun, time: prayerData ? formatTime(prayerData.dhuhr) : '12:30 PM' },
              { name: 'Asr', icon: CloudSun, time: prayerData ? formatTime(prayerData.asr) : '03:45 PM' },
              { name: 'Maghrib', icon: Sunset, time: prayerData ? formatTime(prayerData.maghrib) : '06:40 PM' },
              { name: 'Isha', icon: Moon, time: prayerData ? formatTime(prayerData.isha) : '08:05 PM' }
            ].map((p, idx) => {
              const isDone = !!prayersCompleted[p.name];
              const Icon = p.icon;
              return (
                <button
                  type="button"
                  key={`ramadan-hub-prayer-${p.name}-${idx}`}
                  onClick={() => togglePrayerCompleted(p.name)}
                  className={`min-h-[48px] px-3 py-2.5 rounded-lg transition-colors flex items-center justify-between gap-2 cursor-pointer text-left ${
                    isDone
                      ? 'bg-emerald-500/15 text-white'
                      : 'hover:bg-white/[0.04] text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                      isDone ? 'bg-emerald-400 text-slate-950' : 'border border-slate-600'
                    }`}>
                      {isDone && <Check size={12} />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-xs sm:text-sm text-white truncate">{p.name}</p>
                      <p className="text-[11px] font-mono text-slate-400 tabular-nums">{p.time}</p>
                    </div>
                  </div>
                  <Icon size={14} className={isDone ? 'text-emerald-400 shrink-0' : 'text-slate-500 shrink-0'} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Tri-Pillar Trackers: Open Hairline-Divided Columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 md:divide-x md:divide-white/10">
          {/* Hadith Reflection */}
          <div className="md:pr-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Sparkles size={14} className="text-purple-400" />
                  <span>Hadith Reflection</span>
                </span>
                {hadithReflected && (
                  <span className="text-[11px] font-semibold text-emerald-300">Reflected ✓</span>
                )}
              </div>
              <p className="text-[11px] font-semibold text-brand-primary">{dailyHadith.narrator}</p>
              <p className="text-xs text-slate-300 leading-relaxed italic line-clamp-3">
                "{dailyHadith.english}"
              </p>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={toggleHadithReflected}
                className={`min-h-[38px] flex-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  hadithReflected
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : 'bg-brand-primary text-on-primary hover:brightness-110'
                }`}
              >
                {hadithReflected ? 'Reflected ✓' : 'Mark Reflected (+1)'}
              </button>
              <button
                type="button"
                onClick={handleHadithClick}
                className="min-h-[38px] px-3 py-1.5 bg-white/[0.04] hover:bg-white/10 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen size={13} />
                <span>Library</span>
              </button>
            </div>
          </div>

          {/* Quran Recitation */}
          <div className="md:px-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <BookOpen size={14} className="text-amber-400" />
                  <span>Quran Recitation</span>
                </span>
                <span className="text-xs font-mono font-bold text-amber-300 tabular-nums">
                  {quranAyahsRead} Ayahs
                </span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Log your daily recitation to earn Hasanat and stay connected to the Noble Quran.
              </p>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => incrementQuranAyahs(1)}
                className="min-h-[38px] flex-1 px-3 py-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold rounded-lg text-xs transition-colors cursor-pointer"
              >
                +1 Ayah
              </button>
              <button
                type="button"
                onClick={() => incrementQuranAyahs(5)}
                className="min-h-[38px] flex-1 px-3 py-1.5 bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 font-bold rounded-lg text-xs transition-colors cursor-pointer"
              >
                +5 Ayahs
              </button>
              <button
                type="button"
                onClick={() => onNavigate('quran')}
                className="min-h-[38px] px-3 py-1.5 bg-white/[0.04] hover:bg-white/10 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <BookOpen size={13} />
                <span>Read</span>
              </button>
            </div>
          </div>

          {/* Quick Dhikr Bead */}
          <div className="md:pl-6 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Activity size={14} className="text-emerald-400" />
                  <span>Quick Dhikr</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDhikrPhraseIdx(prev => (prev + 1) % dhikrPhrases.length);
                      playTactileChime('dhikr');
                    }}
                    className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                    title="Change Dhikr Phrase"
                  >
                    <RotateCcw size={12} />
                  </button>
                  <span className="text-xs font-mono font-bold text-emerald-300 tabular-nums">
                    {dhikrCount} / 33
                  </span>
                </div>
              </div>

              <div>
                <p className="text-base font-bold font-arabic text-emerald-300">
                  {dhikrPhrases[dhikrPhraseIdx]?.ar}
                </p>
                <p className="text-xs text-slate-300">
                  {dhikrPhrases[dhikrPhraseIdx]?.en} · <span className="text-slate-400">{dhikrPhrases[dhikrPhraseIdx]?.tr}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  playTactileChime('dhikr');
                  incrementDhikr();
                }}
                className="min-h-[38px] flex-1 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg text-xs transition-colors cursor-pointer"
              >
                Tap Dhikr +1
              </button>
              <button
                type="button"
                onClick={() => onNavigate('resources', { resId: 'tasbih' })}
                className="min-h-[38px] px-3 py-1.5 bg-white/[0.04] hover:bg-white/10 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
              >
                Tasbih
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2.05 REALTIME PROPHETIC WISDOM SPOTLIGHT (Open Editorial) */}
      {currentTeaching && (
        <section className="py-5 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-3 border-b border-white/[0.06] pb-3">
            <div className="flex items-center gap-2.5 flex-wrap text-xs">
              <GraduationCap size={15} className="text-emerald-400" />
              <span className="font-bold uppercase tracking-wider text-amber-300">
                {currentTeaching.categoryLabel || currentTeaching.category.replace('_', ' ')}
              </span>
              {currentTeaching.featured && (
                <span className="text-amber-300 font-semibold flex items-center gap-1">
                  <Star size={11} className="fill-current" /> Featured Gem
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-mono text-slate-400 mr-1 tabular-nums">
                {activeTeachingIdx + 1} / {liveTeachings.length}
              </span>

              <button
                type="button"
                onClick={handlePrevTeaching}
                disabled={liveTeachings.length <= 1}
                className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-40 flex items-center justify-center"
                title="Previous teaching"
              >
                <ChevronLeft size={16} />
              </button>

              <button
                type="button"
                onClick={handleNextTeaching}
                disabled={liveTeachings.length <= 1}
                className="min-h-[36px] min-w-[36px] p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-40 flex items-center justify-center"
                title="Next teaching"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {currentTeaching.imageUrl && (
              <div className="lg:col-span-4">
                <div
                  onClick={() => setTeachingLightboxUrl(currentTeaching.imageUrl)}
                  className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-black/40 cursor-pointer group/img"
                >
                  <img
                    src={currentTeaching.imageUrl}
                    alt={currentTeaching.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-500"
                  />
                  <div data-keep-dark="true" className="absolute bottom-2.5 right-2.5 p-1.5 rounded-lg bg-black/60 text-white/90">
                    <ZoomIn size={14} />
                  </div>
                </div>
              </div>
            )}

            <div className={`${currentTeaching.imageUrl ? 'lg:col-span-8' : 'lg:col-span-12'} space-y-3`}>
              <div className="space-y-1">
                <p className="text-xs text-slate-400">
                  {currentTeaching.scholarOrSource || currentTeaching.scholar || 'Sacred Tradition'}
                </p>
                <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug">
                  {currentTeaching.title}
                </h3>
              </div>

              {(currentTeaching.arabicText || currentTeaching.arabic) && (
                <p className="font-arabic text-amber-200 text-lg sm:text-xl leading-loose text-right">
                  {currentTeaching.arabicText || currentTeaching.arabic}
                </p>
              )}

              <p className="text-sm text-slate-300 leading-relaxed">
                {currentTeaching.content}
              </p>

              <div className="pt-1 flex items-center gap-2 flex-wrap">
                {(() => {
                  const isTeachingLiked = (currentTeaching.likedBy || []).includes(activeUserUid);
                  const teachingLikesCount = currentTeaching.likes || 0;
                  const teachingCommentsCount = Math.max(currentTeaching.commentsCount || 0, teachingComments.length);
                  return (
                    <>
                      <button
                        type="button"
                        onClick={() => handleToggleLikeTeaching(currentTeaching.id)}
                        className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                          isTeachingLiked
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                            : 'bg-white/[0.04] hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <Heart size={13} className={isTeachingLiked ? 'fill-current' : ''} />
                        <span className="tabular-nums">{teachingLikesCount}</span>
                        <span>{isTeachingLiked ? 'Liked' : 'Like (+1)'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowTeachingComments(prev => !prev)}
                        className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                          showTeachingComments
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-white/[0.04] hover:bg-white/10 text-slate-300'
                        }`}
                      >
                        <MessageCircle size={13} />
                        <span className="tabular-nums">{teachingCommentsCount}</span>
                        <span>Comments</span>
                      </button>
                    </>
                  );
                })()}

                <button
                  type="button"
                  onClick={() => handlePlayTeachingVoice(currentTeaching)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isPlayingTeachingVoice
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'bg-white/[0.04] hover:bg-white/10 text-emerald-300'
                  }`}
                >
                  {isPlayingTeachingVoice ? <VolumeX size={13} /> : <Volume2 size={13} />}
                  <span>{isPlayingTeachingVoice ? 'Stop Audio' : 'Listen'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyTeaching(currentTeaching)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {copiedTeachingId === currentTeaching.id ? <Check size={13} className="text-emerald-400" /> : <Quote size={13} />}
                  <span>{copiedTeachingId === currentTeaching.id ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleShareTeaching(currentTeaching)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Share2 size={13} />
                  <span>Share</span>
                  {(currentTeaching.sharesCount || 0) > 0 && (
                    <span className="tabular-nums">({currentTeaching.sharesCount})</span>
                  )}
                </button>

                {currentUser?.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 text-sky-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ml-auto"
                  >
                    <Sparkles size={13} />
                    <span>Admin Edit</span>
                  </button>
                )}
              </div>

              {(currentTeaching.recentLikers?.length || 0) > 0 && (
                <p className="text-[11px] text-slate-400">
                  Liked by{' '}
                  {currentTeaching.recentLikers!
                    .slice(0, 2)
                    .map(l => (l.uid === activeUserUid ? 'You' : l.name))
                    .join(', ')}
                  {(currentTeaching.likes || 0) > 2
                    ? ` & ${(currentTeaching.likes || 0) - 2} fellow seekers`
                    : ''}
                </p>
              )}

              {showTeachingComments && (
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3 mt-2">
                  <form onSubmit={(e) => handleSubmitTeachingComment(e)} className="space-y-2">
                    {replyingToTeachingComment && (
                      <div className="flex items-center justify-between px-3 py-1 rounded-lg bg-emerald-500/10 text-[11px] text-emerald-300">
                        <span>Replying to @{replyingToTeachingComment.userName}</span>
                        <button type="button" onClick={() => setReplyingToTeachingComment(null)}>
                          <X size={12} />
                        </button>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={teachingCommentText}
                        onChange={(e) => setTeachingCommentText(e.target.value)}
                        placeholder="Share a reflection on this teaching..."
                        className="flex-1 min-h-[38px] bg-black/35 border border-white/15 focus:border-emerald-400 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!teachingCommentText.trim() || isSubmittingTeachingComment}
                        className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-xs flex items-center gap-1 cursor-pointer"
                      >
                        <Send size={12} />
                        <span>Post</span>
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {teachingComments.filter(c => !c.parentCommentId).map((c) => {
                      const isAdmin = AdminConfigService.isAdminUser(currentUser);
                      const isLiked = (c.likedBy || []).includes(activeUserUid);
                      const canDelete = isAdmin || c.userId === activeUserUid;
                      const replies = teachingComments.filter(r => r.parentCommentId === c.id);
                      return (
                        <div key={c.id} className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="space-y-0.5 min-w-0">
                              <span className="text-xs font-bold text-white">{c.userName}</span>
                              <p className="text-xs text-slate-200 break-words">{c.text}</p>
                              <div className="flex items-center gap-2 pt-0.5">
                                <button
                                  type="button"
                                  onClick={() => IslamicWisdomService.reactToComment(currentTeaching.id, c.id, activeUserUid)}
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                                    isLiked ? 'bg-rose-500/20 text-rose-300' : 'bg-white/5 text-slate-400'
                                  }`}
                                >
                                  <Heart size={9} className={isLiked ? 'fill-rose-400' : ''} />
                                  {c.likesCount || 0}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setReplyingToTeachingComment(c)}
                                  className="px-2 py-0.5 rounded text-[10px] font-bold bg-white/5 text-slate-400 hover:text-white cursor-pointer"
                                >
                                  Reply
                                </button>
                              </div>
                            </div>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => IslamicWisdomService.deleteComment(currentTeaching.id, c.id, currentUser)}
                                className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                              >
                                <Trash2 size={12} />
                              </button>
                            )}
                          </div>
                          {replies.length > 0 && (
                            <div className="ml-4 pl-2.5 border-l border-emerald-500/25 space-y-1">
                              {replies.map((r) => (
                                <div key={r.id} className="p-2 rounded-lg bg-black/25 text-xs flex items-start justify-between gap-2">
                                  <div>
                                    <span className="font-bold text-white mr-1">{r.userName}</span>
                                    {r.replyToUser && <span className="text-emerald-300 mr-1">@{r.replyToUser}</span>}
                                    <p className="text-slate-300">{r.text}</p>
                                  </div>
                                  {(isAdmin || r.userId === activeUserUid) && (
                                    <button
                                      type="button"
                                      onClick={() => IslamicWisdomService.deleteComment(currentTeaching.id, r.id, currentUser)}
                                      className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                                    >
                                      <Trash2 size={11} />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {liveTeachings.length > 1 && (
            <div className="flex items-center justify-center gap-1.5 pt-1">
              {liveTeachings.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTeachingIdx(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === activeTeachingIdx
                      ? 'w-7 bg-emerald-500 dark:bg-emerald-400'
                      : 'w-2 bg-slate-300 hover:bg-slate-400 dark:bg-white/20 dark:hover:bg-white/40'
                  }`}
                  title={t.title}
                />
              ))}
            </div>
          )}
        </section>
      )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Lightbox for Informational Card Artwork */}
      {teachingLightboxUrl && (
        <Suspense fallback={null}>
          <MediaLightboxModal
            isOpen={!!teachingLightboxUrl}
            media={{
              url: teachingLightboxUrl,
              type: 'image',
              title: currentTeaching?.title || 'Islamic Wisdom Artwork',
              caption: currentTeaching?.content || ''
            }}
            onClose={() => setTeachingLightboxUrl(null)}
          />
        </Suspense>
      )}

      {/* Universal Media Lightbox Expansion Modal */}
      {isBannerLightboxOpen && (
        <Suspense fallback={null}>
          <MediaLightboxModal
            isOpen={isBannerLightboxOpen}
            onClose={() => setIsBannerLightboxOpen(false)}
            media={{
              url: dailyBanner.imageUrl || dailyBanner.fallbackImageUrl,
              title: dailyQuote.theme || 'Sanctuary Atmospheric Artwork',
              caption: `${dailyQuote.quote || ''} — ${dailyQuote.source || ''}`,
              author: 'Habibi Sanctuary Sacred Visuals'
            }}
          />
        </Suspense>
      )}

    </div>
  );
}
