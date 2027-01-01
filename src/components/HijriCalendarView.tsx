import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import moment from 'moment-hijri';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Clock,
  Flame,
  RefreshCw,
  Moon,
  ArrowRight,
} from 'lucide-react';
import sanctuaryClockBg from '../assets/images/sanctuary_clock_bg_1795771954680.jpg';
import { RamadanHangingOrnaments } from './RamadanArtwork.tsx';
import { getRamadanStatus } from '../services/islamicScheduleService.ts';
import { getUserScopedItem } from '../lib/userStorage.ts';

interface HijriEvent {
  title: string;
  arabicTitle: string;
  hijriDay: number;
  hijriMonth: number; // 1 to 12
  monthName: string;
  description: string;
  virtue: string;
  isMajor?: boolean;
}

const ISLAMIC_EVENTS: HijriEvent[] = [
  {
    title: 'Islamic New Year',
    arabicTitle: 'رأس السنة الهجرية',
    hijriDay: 1,
    hijriMonth: 1,
    monthName: 'Muharram',
    description: 'The first day of the Islamic lunar calendar marking the Hijrah of the Prophet ﷺ from Makkah to Madinah.',
    virtue: 'Sacred month of Muharram; good deeds carry heightened reward.',
    isMajor: true
  },
  {
    title: 'Day of Ashura',
    arabicTitle: 'يوم عاشوراء',
    hijriDay: 10,
    hijriMonth: 1,
    monthName: 'Muharram',
    description: 'Commemorates Allah saving Prophet Musa (AS) and Bani Israel from Pharaoh. Fasting on this day expiates the sins of the previous year.',
    virtue: 'Sunnah to fast on the 9th and 10th (or 10th and 11th) of Muharram.',
    isMajor: true
  },
  {
    title: 'Mawlid an-Nabi',
    arabicTitle: 'المولد النبوي الشريف',
    hijriDay: 12,
    hijriMonth: 3,
    monthName: "Rabi' al-Awwal",
    description: 'The birth of the Messenger of Allah, Prophet Muhammad ﷺ, the Mercy to all worlds.',
    virtue: 'Time to increase in sending blessings (Salawat) upon the Prophet ﷺ and studying the Seerah.'
  },
  {
    title: "Isra and Mi'raj",
    arabicTitle: 'الإسراء والمعراج',
    hijriDay: 27,
    hijriMonth: 7,
    monthName: 'Rajab',
    description: 'The miraculous Night Journey from Makkah to Al-Quds and ascension through the seven heavens where the 5 daily prayers were ordained.',
    virtue: 'Rajab is one of the four sacred months. Deepen prayer devotion.',
    isMajor: true
  },
  {
    title: "Mid-Sha'ban (Nisf Sha'ban)",
    arabicTitle: 'ليلة النصف من شعبان',
    hijriDay: 15,
    hijriMonth: 8,
    monthName: "Sha'ban",
    description: 'Night of forgiveness preceding the holy month of Ramadan.',
    virtue: 'Recommended for voluntary night prayers and preparation for Ramadan.'
  },
  {
    title: '1st of Ramadan (Fasting Begins)',
    arabicTitle: 'أول رمضان المبارك',
    hijriDay: 1,
    hijriMonth: 9,
    monthName: 'Ramadan',
    description: 'The blessed month of obligatory fasting, Quran revelation, and spiritual elevation.',
    virtue: 'Gates of Paradise are opened, gates of Hell are closed, and devils are chained.',
    isMajor: true
  },
  {
    title: 'Laylat al-Qadr (Night of Decree)',
    arabicTitle: 'ليلة القدر',
    hijriDay: 27,
    hijriMonth: 9,
    monthName: 'Ramadan',
    description: 'Better than a thousand months (83+ years of continuous worship). Sought in the odd nights of the last ten days.',
    virtue: 'Worship on this night equals more than 1,000 months of good deeds.',
    isMajor: true
  },
  {
    title: 'Eid al-Fitr',
    arabicTitle: 'عيد الفطر المبارك',
    hijriDay: 1,
    hijriMonth: 10,
    monthName: 'Shawwal',
    description: 'Celebration of completing the blessed month of Ramadan fasting. Day of charity (Zakat al-Fitr), joy, and community prayer.',
    virtue: 'Followed by the Sunnah of fasting 6 days of Shawwal.',
    isMajor: true
  },
  {
    title: 'Day of Arafah',
    arabicTitle: 'يوم عرفة',
    hijriDay: 9,
    hijriMonth: 12,
    monthName: 'Dhul-Hijjah',
    description: 'The pinnacle of Hajj pilgrimage. Fasting on this day expiates sins of the past year and coming year for non-pilgrims.',
    virtue: 'Best day of the entire year for Dua and supplication.',
    isMajor: true
  },
  {
    title: 'Eid al-Adha',
    arabicTitle: 'عيد الأضحى المبارك',
    hijriDay: 10,
    hijriMonth: 12,
    monthName: 'Dhul-Hijjah',
    description: "Feast of Sacrifice commemorating Prophet Ibrahim's (AS) devotion. Days of Tashreeq and Qurbani.",
    virtue: 'Days of eating, drinking, and glorifying the remembrance of Allah (Takbeerat).',
    isMajor: true
  }
];

const HIJRI_MONTH_NAMES = [
  'Muharram',
  'Safar',
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  'Jumada al-Ula',
  'Jumada al-Akhirah',
  'Rajab',
  "Sha'ban",
  'Ramadan',
  'Shawwal',
  "Dhu al-Qi'dah",
  'Dhu al-Hijjah'
];

interface CalendarDayItem {
  hijriDay: number;
  hijriMonth: number;
  hijriYear: number;
  gregDate: Date;
  gregFormatted: string;
  dayName: string;
  dayOfWeek: number;
  isWhiteDay: boolean;
  isMondayOrThursday: boolean;
  isToday: boolean;
  event?: HijriEvent;
  momentObj: ReturnType<typeof moment>;
}

interface CollapsibleSectionProps {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  badge?: string;
  isOpen: boolean;
  onToggle: () => void;
  isRamadan: boolean;
  children: React.ReactNode;
}

function CollapsibleSection({
  title,
  subtitle,
  icon,
  badge,
  isOpen,
  onToggle,
  isRamadan,
  children,
}: CollapsibleSectionProps) {
  return (
    <div
      className={`rounded-2xl sm:rounded-3xl border overflow-hidden transition-colors shadow-xl ${
        isRamadan
          ? 'bg-gradient-to-br from-[#2C5483]/85 via-[#1C3D64]/90 to-[#122A46]/95 border-[#F4C85E]/30'
          : 'bg-gradient-to-br from-brand-sidebar/85 via-[#081b28]/85 to-brand-depth/95 border-white/10'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/[0.04] transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
              isRamadan
                ? 'bg-[#F4C85E]/15 border-[#F4C85E]/35 text-[#FDE68A]'
                : 'bg-brand-primary/15 border-brand-primary/25 text-brand-primary'
            }`}
          >
            {icon}
          </div>
          <div className="min-w-0">
            <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white truncate">
              {title}
            </h4>
            {subtitle && (
              <p className={`text-[11px] truncate ${isRamadan ? 'text-sky-100/75' : 'text-slate-400'}`}>
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {badge && (
            <span
              className={`hidden sm:inline-block text-[10px] font-black font-mono uppercase tracking-wider px-2.5 py-1 rounded-lg border ${
                isRamadan
                  ? 'border-[#F4C85E]/30 bg-[#173558]/80 text-[#FDE68A]'
                  : 'border-white/10 bg-white/5 text-slate-300'
              }`}
            >
              {badge}
            </span>
          )}
          <ChevronDown
            size={18}
            className={`transition-transform duration-200 ${
              isOpen ? 'rotate-180' : ''
            } ${isRamadan ? 'text-[#FDE68A]' : 'text-slate-300'}`}
          />
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div
              className={`px-4 sm:px-6 pb-4 sm:pb-6 pt-3 border-t ${
                isRamadan ? 'border-[#F4C85E]/20' : 'border-white/10'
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

export default function HijriCalendarView({ onNavigate }: { onNavigate?: (tab: string, extra?: any) => void }) {
  const [forceRamadan, setForceRamadan] = useState<boolean>(() => {
    try {
      return getUserScopedItem('force-ramadan-mode') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const syncRamadanFlag = () => {
      try {
        setForceRamadan(getUserScopedItem('force-ramadan-mode') === 'true');
      } catch {
        setForceRamadan(false);
      }
    };
    window.addEventListener('ramadan_mode_updated', syncRamadanFlag);
    window.addEventListener('sanctuary_account_switched', syncRamadanFlag);
    return () => {
      window.removeEventListener('ramadan_mode_updated', syncRamadanFlag);
      window.removeEventListener('sanctuary_account_switched', syncRamadanFlag);
    };
  }, []);

  const ramadanStatus = useMemo(() => getRamadanStatus(new Date()), [forceRamadan]);
  const isRamadanActive = Boolean(ramadanStatus.isRamadanActive || forceRamadan);

  // Hijri offset tracker for navigation
  const [currentMoment, setCurrentMoment] = useState(() => moment());
  const [selectedDayObj, setSelectedDayObj] = useState<CalendarDayItem | null>(null);

  // All dropdowns start CLOSED until the user opens them
  const [showMoonDetails, setShowMoonDetails] = useState(false);
  const [showDayInspection, setShowDayInspection] = useState(false);
  const [showConverter, setShowConverter] = useState(false);
  const [showEventsTimeline, setShowEventsTimeline] = useState(false);

  // Date converter states
  const [gregInput, setGregInput] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [hijriConvertedOutput, setHijriConvertedOutput] = useState<string>('');

  const currentHijriMonthNum = currentMoment.iMonth() + 1; // 1-12
  const currentHijriYear = currentMoment.iYear();
  const currentHijriMonthName = HIJRI_MONTH_NAMES[currentMoment.iMonth()] || currentMoment.format('iMMMM');

  // Compute days in the displayed Hijri month
  const calendarDays = useMemo<CalendarDayItem[]>(() => {
    const daysInMonth = moment.iDaysInMonth(currentHijriYear, currentMoment.iMonth());
    const days: CalendarDayItem[] = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const m = moment(`${currentHijriYear}/${currentHijriMonthNum}/${day}`, 'iYYYY/iM/iD');
      const gregDate = m.toDate();
      const dayOfWeek = gregDate.getDay();

      const isWhiteDay = day === 13 || day === 14 || day === 15;
      const isMondayOrThursday = dayOfWeek === 1 || dayOfWeek === 4;
      const isToday = m.isSame(moment(), 'day');

      const event = ISLAMIC_EVENTS.find(e => e.hijriMonth === currentHijriMonthNum && e.hijriDay === day);

      days.push({
        hijriDay: day,
        hijriMonth: currentHijriMonthNum,
        hijriYear: currentHijriYear,
        gregDate,
        gregFormatted: m.format('D MMM'),
        dayName: m.format('ddd'),
        dayOfWeek,
        isWhiteDay,
        isMondayOrThursday,
        isToday,
        event,
        momentObj: m
      });
    }
    return days;
  }, [currentHijriYear, currentHijriMonthNum, currentMoment]);

  const firstDayOfWeek = calendarDays.length > 0 ? calendarDays[0].dayOfWeek : 0;

  const monthEventsCount = useMemo(
    () => calendarDays.filter(d => Boolean(d.event)).length,
    [calendarDays]
  );

  const nextHijriMonth = () => {
    setCurrentMoment(prev => moment(prev).add(1, 'iMonth'));
  };

  const prevHijriMonth = () => {
    setCurrentMoment(prev => moment(prev).subtract(1, 'iMonth'));
  };

  const resetToToday = () => {
    setCurrentMoment(moment());
    setSelectedDayObj(null);
  };

  const handleSelectDay = (dayItem: CalendarDayItem) => {
    setSelectedDayObj(dayItem);
    setShowDayInspection(true);
  };

  const handleConvertGregToHijri = () => {
    if (!gregInput) return;
    const m = moment(gregInput, 'YYYY-MM-DD');
    if (m.isValid()) {
      setHijriConvertedOutput(m.format('iD iMMMM iYYYY [AH] (dddd)'));
    } else {
      setHijriConvertedOutput('Invalid Date');
    }
  };

  const moonPhase = useMemo(() => {
    const todayHijriDay = moment().iDate();
    let phaseName = 'Waxing Crescent';
    let iconEmoji = '🌒';
    const percentage = Math.round((todayHijriDay / 29.5) * 100);

    if (todayHijriDay === 1) {
      phaseName = 'New Moon (Hilal)';
      iconEmoji = '🌑';
    } else if (todayHijriDay < 7) {
      phaseName = 'Waxing Crescent';
      iconEmoji = '🌒';
    } else if (todayHijriDay >= 7 && todayHijriDay <= 9) {
      phaseName = 'First Quarter';
      iconEmoji = '🌓';
    } else if (todayHijriDay > 9 && todayHijriDay < 14) {
      phaseName = 'Waxing Gibbous';
      iconEmoji = '🌔';
    } else if (todayHijriDay >= 14 && todayHijriDay <= 16) {
      phaseName = 'Full Moon (Badr - White Days)';
      iconEmoji = '🌕';
    } else if (todayHijriDay > 16 && todayHijriDay < 22) {
      phaseName = 'Waning Gibbous';
      iconEmoji = '🌖';
    } else if (todayHijriDay >= 22 && todayHijriDay <= 24) {
      phaseName = 'Last Quarter';
      iconEmoji = '🌗';
    } else {
      phaseName = 'Waning Crescent';
      iconEmoji = '🌘';
    }

    return {
      todayHijriDay,
      phaseName,
      iconEmoji,
      percentage: Math.min(100, Math.max(0, percentage))
    };
  }, []);

  const todayMoment = useMemo(() => moment(), []);

  return (
    <div
      data-keep-dark={isRamadanActive ? 'true' : undefined}
      className="space-y-4 sm:space-y-6 animate-in fade-in duration-300 pb-24 max-w-6xl mx-auto"
    >
      {/* Hero Header — Matches Ramadan Twilight Sapphire Theme When Active */}
      <div
        className={`relative overflow-hidden rounded-3xl border shadow-2xl p-5 sm:p-8 ${
          isRamadanActive
            ? 'border-[#F4C85E]/40 shadow-[0_24px_60px_-20px_rgba(14,36,64,0.75)]'
            : 'border-white/10 bg-gradient-to-br from-brand-sidebar/90 via-[#081b28]/85 to-brand-depth/95'
        }`}
      >
        {isRamadanActive ? (
          <>
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'radial-gradient(ellipse 72% 52% at 50% 6%, rgba(253, 230, 138, 0.22), transparent 62%), radial-gradient(ellipse 65% 50% at 15% 24%, rgba(125, 179, 235, 0.28), transparent 60%), radial-gradient(ellipse 60% 50% at 88% 22%, rgba(247, 201, 87, 0.18), transparent 58%), linear-gradient(180deg, #4B75A5 0%, #2C5483 44%, #173558 100%)',
              }}
            />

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
            </svg>

            <RamadanHangingOrnaments side="both" className="opacity-95" />

            <svg
              aria-hidden="true"
              viewBox="0 0 800 96"
              preserveAspectRatio="none"
              className="absolute bottom-0 inset-x-0 w-full h-10 sm:h-14 text-[#0E2440]/55 pointer-events-none select-none"
            >
              <path
                fill="currentColor"
                d="M0,92 L0,84 L48,82 L54,75 L60,82 L82,81 L86,54 L89,44 L92,54 L96,80 L118,79 C123,69 134,69 139,79 L160,78 L163,40 L166,26 L169,40 L172,78 L196,77 C208,61 236,61 248,77 L268,77 L271,36 L275,20 L279,36 L282,77 L316,76 C331,64 349,64 360,75 L366,75 C370,48 388,39 399,36 L400,18 L401,36 C412,39 430,48 434,75 L440,75 C451,64 469,64 484,76 L518,77 L521,36 L525,20 L529,36 L532,77 L552,77 C564,61 592,61 604,77 L628,78 L631,40 L634,26 L637,40 L640,78 L661,79 C666,69 677,69 682,79 L704,80 L708,54 L711,44 L714,54 L718,81 L740,82 L746,75 L752,82 L800,84 L800,96 L0,96 Z"
              />
            </svg>
          </>
        ) : (
          <>
            <img
              src={sanctuaryClockBg}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none select-none"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-brand-depth/90 via-brand-depth/70 to-transparent pointer-events-none" />
          </>
        )}

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-6">
          <div className="space-y-1.5 sm:space-y-2 max-w-xl">
            <div
              className={`flex items-center gap-2 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] ${
                isRamadanActive ? 'text-[#FDE68A]' : 'text-brand-primary'
              }`}
            >
              {isRamadanActive ? <Moon size={14} className="fill-current" /> : <CalendarIcon size={14} />}
              <span>
                {isRamadanActive
                  ? 'Ramadan Mubarak · التقويم الهجري'
                  : 'Islamic Lunar Calendar · التقويم الهجري'}
              </span>
            </div>

            <h2 className="text-2xl sm:text-4xl md:text-5xl font-black text-white italic tracking-tight tabular-nums leading-tight">
              {currentHijriMonthName} {currentHijriYear} AH
            </h2>

            <p className={`text-xs sm:text-sm font-mono tabular-nums ${isRamadanActive ? 'text-sky-100/90' : 'text-slate-300'}`}>
              Today: {todayMoment.format('iD iMMMM iYYYY')} AH · {todayMoment.format('D MMM YYYY')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={resetToToday}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                isRamadanActive
                  ? 'bg-[#173558]/70 hover:bg-[#173558] border-[#F4C85E]/40 text-[#FDE68A]'
                  : 'bg-white/10 hover:bg-white/15 border-white/15 text-white hover:text-brand-primary'
              }`}
            >
              <RefreshCw size={13} />
              <span>Today</span>
            </button>

            {isRamadanActive && onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('ramadan')}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#F4C85E] hover:brightness-105 text-[#173558] text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5"
              >
                <span>Ramadan Hub</span>
                <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Calendar Grid Container */}
      <div
        className={`p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border shadow-2xl space-y-4 sm:space-y-5 ${
          isRamadanActive
            ? 'bg-gradient-to-br from-[#2C5483]/85 via-[#1C3D64]/90 to-[#122A46]/95 border-[#F4C85E]/35'
            : 'bg-gradient-to-br from-brand-sidebar/85 via-[#081b28]/80 to-brand-depth/95 border-white/10'
        }`}
      >
        {/* Month Navigation */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={prevHijriMonth}
            aria-label="Previous Hijri Month"
            className={`min-h-[40px] px-2.5 sm:px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
              isRamadanActive
                ? 'bg-[#173558]/60 hover:bg-[#173558] border-[#F4C85E]/30 text-[#FDE68A]'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <ChevronLeft size={16} />
            <span className="hidden sm:inline">Prev</span>
          </button>

          <div className="text-center tabular-nums min-w-0">
            <h3 className="text-base sm:text-2xl font-black text-white uppercase tracking-tight truncate">
              {currentHijriMonthName} {currentHijriYear}
            </h3>
            <p className={`text-[10px] sm:text-xs font-mono truncate ${isRamadanActive ? 'text-sky-100/75' : 'text-slate-400'}`}>
              {calendarDays[0]?.momentObj.format('MMM YYYY')} – {calendarDays[calendarDays.length - 1]?.momentObj.format('MMM YYYY')}
            </p>
          </div>

          <button
            type="button"
            onClick={nextHijriMonth}
            aria-label="Next Hijri Month"
            className={`min-h-[40px] px-2.5 sm:px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
              isRamadanActive
                ? 'bg-[#173558]/60 hover:bg-[#173558] border-[#F4C85E]/30 text-[#FDE68A]'
                : 'bg-white/5 hover:bg-white/10 border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Weekday Labels */}
        <div
          className={`grid grid-cols-7 gap-1 sm:gap-2 text-center border-b pb-2 ${
            isRamadanActive ? 'border-[#F4C85E]/20' : 'border-white/10'
          }`}
        >
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => (
            <div
              key={d}
              className={`text-[10px] sm:text-[11px] font-black uppercase tracking-wider ${
                i === 5
                  ? isRamadanActive
                    ? 'text-[#FDE68A]'
                    : 'text-emerald-400'
                  : isRamadanActive
                  ? 'text-sky-200/75'
                  : 'text-slate-400'
              }`}
            >
              {d}
            </div>
          ))}
        </div>

        {/* Day Cells Grid */}
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {Array.from({ length: firstDayOfWeek }).map((_, i) => (
            <div key={`empty-${i}`} className="min-h-[54px] sm:min-h-[76px]" />
          ))}

          {calendarDays.map((dayItem) => {
            const isSelected =
              selectedDayObj?.hijriDay === dayItem.hijriDay &&
              selectedDayObj?.hijriMonth === dayItem.hijriMonth &&
              selectedDayObj?.hijriYear === dayItem.hijriYear;

            const isRamadanDay = dayItem.hijriMonth === 9;

            return (
              <button
                type="button"
                key={dayItem.hijriDay}
                onClick={() => handleSelectDay(dayItem)}
                className={`min-h-[54px] sm:min-h-[76px] p-1.5 sm:p-2.5 text-left rounded-lg sm:rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                  dayItem.isToday
                    ? isRamadanActive
                      ? 'border-[#F4C85E] bg-[#F4C85E]/25 shadow-inner'
                      : 'border-amber-400/75 bg-amber-400/15'
                    : isSelected
                    ? isRamadanActive
                      ? 'border-[#FDE68A] bg-sky-300/20'
                      : 'border-brand-primary bg-brand-primary/20'
                    : dayItem.event
                    ? isRamadanActive
                      ? 'border-[#F4C85E]/45 bg-[#F4C85E]/10 hover:bg-[#F4C85E]/20'
                      : 'border-purple-400/40 bg-purple-500/[0.08] hover:bg-purple-500/15'
                    : isRamadanActive
                    ? `border-sky-200/15 ${isRamadanDay ? 'bg-[#173558]/55' : 'bg-[#173558]/40'} hover:bg-sky-200/10`
                    : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.06] hover:border-white/15'
                }`}
              >
                <div className="flex items-center justify-between w-full tabular-nums gap-0.5">
                  <span
                    className={`text-sm sm:text-lg font-black leading-none ${
                      dayItem.isToday
                        ? isRamadanActive
                          ? 'text-[#FDE68A]'
                          : 'text-amber-300'
                        : 'text-white'
                    }`}
                  >
                    {dayItem.hijriDay}
                  </span>

                  <div className="flex items-center gap-0.5 shrink-0">
                    {dayItem.event && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${isRamadanActive ? 'bg-[#F4C85E]' : 'bg-purple-400'}`}
                        title={dayItem.event.title}
                      />
                    )}
                    {dayItem.isWhiteDay && (
                      <span className="w-1.5 h-1.5 rounded-full bg-orange-400" title="White Day Fast (Ayyam al-Beed)" />
                    )}
                    {dayItem.isMondayOrThursday && !dayItem.isWhiteDay && (
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-400" title="Sunnah Fast Day" />
                    )}
                  </div>
                </div>

                <div className="space-y-0.5 w-full min-w-0">
                  {dayItem.event && (
                    <p
                      className={`hidden sm:block text-[9px] font-bold line-clamp-1 leading-tight ${
                        isRamadanActive ? 'text-[#FDE68A]' : 'text-amber-300'
                      }`}
                    >
                      ★ {dayItem.event.title}
                    </p>
                  )}
                  <p
                    className={`text-[8.5px] sm:text-[10px] font-mono tabular-nums truncate ${
                      isRamadanActive ? 'text-sky-100/70' : 'text-slate-400'
                    }`}
                  >
                    {dayItem.gregFormatted}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Compact Legend */}
        <div
          className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-3 border-t text-[10px] sm:text-[11px] ${
            isRamadanActive ? 'border-[#F4C85E]/20 text-sky-100/80' : 'border-white/10 text-slate-400'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${isRamadanActive ? 'bg-[#F4C85E]' : 'bg-amber-400'}`} />
            Today
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-orange-400" />
            White Days (13–15)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-sky-400" />
            Mon / Thu Fast
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${isRamadanActive ? 'bg-[#F4C85E]' : 'bg-purple-400'}`} />
            Holy Event
          </span>
        </div>
      </div>

      {/* Closed-by-default Dropdowns */}
      <div className="space-y-3 sm:space-y-4">
        {/* 1. Day Inspection (auto-opens when user taps any day cell) */}
        <CollapsibleSection
          title="Day Inspection"
          subtitle={
            selectedDayObj
              ? `${selectedDayObj.hijriDay} ${HIJRI_MONTH_NAMES[selectedDayObj.hijriMonth - 1]} ${selectedDayObj.hijriYear} AH · ${selectedDayObj.momentObj.format('ddd, D MMM YYYY')}`
              : 'Tap any calendar day to inspect events & fasting guidance'
          }
          icon={<Sparkles size={16} />}
          badge={selectedDayObj ? `Day ${selectedDayObj.hijriDay}` : 'Tap Day'}
          isOpen={showDayInspection}
          onToggle={() => setShowDayInspection(v => !v)}
          isRamadan={isRamadanActive}
        >
          {selectedDayObj ? (
            <div className="space-y-3">
              <div className="space-y-1 tabular-nums">
                <p className="text-lg sm:text-2xl font-black text-white">
                  {selectedDayObj.hijriDay} {HIJRI_MONTH_NAMES[selectedDayObj.hijriMonth - 1]} {selectedDayObj.hijriYear} AH
                </p>
                <p className={`text-xs font-mono ${isRamadanActive ? 'text-sky-100/80' : 'text-slate-300'}`}>
                  {selectedDayObj.momentObj.format('dddd, MMMM D, YYYY')}
                </p>
              </div>

              {selectedDayObj.event && (
                <div className={`pt-3 border-t space-y-1.5 ${isRamadanActive ? 'border-[#F4C85E]/20' : 'border-white/10'}`}>
                  <p className={`text-xs font-black uppercase tracking-wide ${isRamadanActive ? 'text-[#FDE68A]' : 'text-amber-300'}`}>
                    ★ {selectedDayObj.event.title}
                  </p>
                  <p className="arabic-text text-lg text-white text-right">
                    {selectedDayObj.event.arabicTitle}
                  </p>
                  <p className={`text-xs leading-relaxed ${isRamadanActive ? 'text-sky-100/90' : 'text-slate-300'}`}>
                    {selectedDayObj.event.description}
                  </p>
                  <p className={`text-[11px] font-medium ${isRamadanActive ? 'text-[#FDE68A]' : 'text-emerald-400'}`}>
                    {selectedDayObj.event.virtue}
                  </p>
                </div>
              )}

              {selectedDayObj.isWhiteDay && (
                <p className={`text-xs font-bold pt-2 border-t ${isRamadanActive ? 'border-[#F4C85E]/20 text-orange-200' : 'border-white/10 text-orange-300'}`}>
                  White Day Fast (Ayyam al-Beed): Fasting the 13th, 14th &amp; 15th carries the reward of fasting a lifetime.
                </p>
              )}

              {selectedDayObj.isMondayOrThursday && (
                <p className={`text-xs font-bold pt-2 border-t ${isRamadanActive ? 'border-[#F4C85E]/20 text-sky-200' : 'border-white/10 text-blue-300'}`}>
                  Sunnah Fast Day: Deeds are presented to Allah on Mondays and Thursdays.
                </p>
              )}

              {!selectedDayObj.event && !selectedDayObj.isWhiteDay && !selectedDayObj.isMondayOrThursday && (
                <p className={`text-xs ${isRamadanActive ? 'text-sky-100/75' : 'text-slate-400'}`}>
                  Regular lunar day in {HIJRI_MONTH_NAMES[selectedDayObj.hijriMonth - 1]}. Continue daily prayers, Quran, and dhikr.
                </p>
              )}
            </div>
          ) : (
            <p className={`text-xs ${isRamadanActive ? 'text-sky-100/75' : 'text-slate-400'}`}>
              Tap any day cell on the calendar grid above to inspect holy events, fasting recommendations, and details.
            </p>
          )}
        </CollapsibleSection>

        {/* 2. Lunar Phase & Fasting Details */}
        <CollapsibleSection
          title="Lunar Phase & Fasting Details"
          subtitle={`${moonPhase.iconEmoji} ${moonPhase.phaseName} · Day ${moonPhase.todayHijriDay} of lunar cycle`}
          icon={<Flame size={16} />}
          badge={`${moonPhase.percentage}%`}
          isOpen={showMoonDetails}
          onToggle={() => setShowMoonDetails(v => !v)}
          isRamadan={isRamadanActive}
        >
          <div className={`grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 sm:divide-x tabular-nums ${isRamadanActive ? 'sm:divide-[#F4C85E]/20' : 'sm:divide-white/10'}`}>
            <div className="flex items-center gap-3.5 sm:pr-4">
              <span className="text-3xl">{moonPhase.iconEmoji}</span>
              <div>
                <p className={`text-[10px] font-black uppercase tracking-widest ${isRamadanActive ? 'text-sky-200/75' : 'text-slate-400'}`}>
                  Current Moon Phase
                </p>
                <p className="text-sm font-bold text-white">{moonPhase.phaseName}</p>
                <p className={`text-[10px] font-mono font-bold ${isRamadanActive ? 'text-[#FDE68A]' : 'text-brand-primary'}`}>
                  Day {moonPhase.todayHijriDay} of ~29.5
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 sm:px-4">
              <Flame size={22} className="text-orange-400 shrink-0" />
              <div>
                <p className={`text-[10px] font-black uppercase tracking-widest ${isRamadanActive ? 'text-sky-200/75' : 'text-slate-400'}`}>
                  White Days Fast
                </p>
                <p className="text-sm font-bold text-white">13th, 14th &amp; 15th {currentHijriMonthName}</p>
                <p className={`text-[10px] ${isRamadanActive ? 'text-sky-100/70' : 'text-slate-400'}`}>
                  Sunnah of the Prophet ﷺ
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 sm:pl-4">
              <Sparkles size={22} className={`${isRamadanActive ? 'text-[#FDE68A]' : 'text-purple-400'} shrink-0`} />
              <div>
                <p className={`text-[10px] font-black uppercase tracking-widest ${isRamadanActive ? 'text-sky-200/75' : 'text-slate-400'}`}>
                  Today&apos;s Date
                </p>
                <p className="text-sm font-bold text-white font-mono">{todayMoment.format('ddd, D MMM YYYY')}</p>
                <p className={`text-[10px] font-bold ${isRamadanActive ? 'text-[#FDE68A]' : 'text-emerald-400'}`}>
                  {todayMoment.format('iD iMMMM iYYYY')} AH
                </p>
              </div>
            </div>
          </div>
        </CollapsibleSection>

        {/* 3. Date Converter */}
        <CollapsibleSection
          title="Date Converter"
          subtitle="Convert any Gregorian date to its Hijri lunar date"
          icon={<Clock size={16} />}
          badge="G → H"
          isOpen={showConverter}
          onToggle={() => setShowConverter(v => !v)}
          isRamadan={isRamadanActive}
        >
          <div className="space-y-3 max-w-lg">
            <label className={`text-[10px] font-bold uppercase block ${isRamadanActive ? 'text-sky-100/75' : 'text-slate-400'}`}>
              Select Gregorian Date
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="date"
                value={gregInput}
                onChange={(e) => setGregInput(e.target.value)}
                className={`flex-1 px-3 py-2.5 rounded-xl border text-white text-xs outline-none ${
                  isRamadanActive
                    ? 'border-[#F4C85E]/35 bg-[#0E2440]/70 focus:border-[#F4C85E]'
                    : 'border-white/15 bg-black/30 focus:border-brand-primary'
                }`}
              />
              <button
                type="button"
                onClick={handleConvertGregToHijri}
                className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                  isRamadanActive
                    ? 'bg-[#F4C85E] hover:brightness-105 text-[#173558]'
                    : 'bg-brand-primary hover:brightness-110 text-brand-depth'
                }`}
              >
                Convert
              </button>
            </div>

            {hijriConvertedOutput && (
              <div className={`pt-2 border-t ${isRamadanActive ? 'border-[#F4C85E]/20' : 'border-white/10'}`}>
                <p className={`text-sm font-mono font-bold ${isRamadanActive ? 'text-[#FDE68A]' : 'text-emerald-400'}`}>
                  {hijriConvertedOutput}
                </p>
              </div>
            )}
          </div>
        </CollapsibleSection>

        {/* 4. Major Islamic Holy Events Timeline */}
        <CollapsibleSection
          title="Major Islamic Holy Events Timeline"
          subtitle={`Annual sacred occasions across the 12 Hijri months${monthEventsCount > 0 ? ` · ${monthEventsCount} this month` : ''}`}
          icon={<CalendarIcon size={16} />}
          badge="10 Events"
          isOpen={showEventsTimeline}
          onToggle={() => setShowEventsTimeline(v => !v)}
          isRamadan={isRamadanActive}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {ISLAMIC_EVENTS.map((ev, idx) => {
              const isThisMonth = ev.hijriMonth === currentHijriMonthNum;
              return (
                <div
                  key={idx}
                  className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border shadow-md space-y-2 flex flex-col justify-between transition-all ${
                    isRamadanActive
                      ? isThisMonth
                        ? 'bg-[#F4C85E]/15 border-[#F4C85E]/55'
                        : 'bg-[#173558]/60 border-[#F4C85E]/20 hover:border-[#F4C85E]/40'
                      : isThisMonth
                      ? 'bg-brand-primary/10 border-brand-primary/45'
                      : 'bg-black/20 border-white/10 hover:border-brand-primary/35'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider tabular-nums">
                      <span className={`font-mono ${isRamadanActive ? 'text-sky-100/85' : 'text-slate-300'}`}>
                        {ev.hijriDay} {ev.monthName}
                      </span>
                      {isThisMonth ? (
                        <span className={isRamadanActive ? 'text-[#FDE68A]' : 'text-brand-primary'}>This Month</span>
                      ) : ev.isMajor ? (
                        <span className={isRamadanActive ? 'text-[#FDE68A]' : 'text-amber-300'}>Major</span>
                      ) : null}
                    </div>

                    <h4 className="text-sm sm:text-base font-black text-white leading-snug">{ev.title}</h4>
                    <p className={`arabic-text text-sm sm:text-base ${isRamadanActive ? 'text-[#FDE68A]' : 'text-brand-primary'}`}>
                      {ev.arabicTitle}
                    </p>
                    <p className={`text-[11px] sm:text-xs leading-relaxed font-light ${isRamadanActive ? 'text-sky-100/85' : 'text-slate-300'}`}>
                      {ev.description}
                    </p>
                  </div>

                  <div className={`pt-2 border-t ${isRamadanActive ? 'border-[#F4C85E]/20' : 'border-white/10'}`}>
                    <p className={`text-[10.5px] sm:text-[11px] font-medium ${isRamadanActive ? 'text-[#FDE68A]/90' : 'text-emerald-400'}`}>
                      {ev.virtue}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </CollapsibleSection>
      </div>
    </div>
  );
}
