import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bell,
  BellOff,
  Check,
  Volume2,
  WifiOff,
  RefreshCw,
  ChevronDown,
  ChevronUp,
  Moon,
  Sun,
  Sunrise,
  Sunset,
  BookOpen,
  Heart,
  Clock,
  Sparkles,
  Send,
} from 'lucide-react';
import { PrayerTimeData } from '../services/prayerService.ts';
import { VoiceService } from '../services/voiceService.ts';
import { notificationService } from '../services/notificationService.ts';
import { getUserScopedItem, setUserScopedItem } from '../lib/userStorage.ts';
import { RamadanHangingOrnaments, RamadanDropdownSection } from './RamadanArtwork.tsx';

interface RamadanOfflineNotificationCenterProps {
  ramadanDay: number;
  prayerData: PrayerTimeData | null;
  currentTime: Date;
  addHasanat?: (amount: number) => void;
  onSyncAlarms?: () => void;
  isActualRamadan?: boolean;
}

interface OfflineSlot {
  id: string;
  title: string;
  category: 'night' | 'fast' | 'prayer' | 'dhikr' | 'reflection';
  timeDate: Date;
  timeStr: string;
  shortPrompt: string;
  actionLabel: string;
  arabic?: string;
  transliteration?: string;
  english?: string;
  source?: string;
  prefKey?: string;
  isSpecialOddNight?: boolean;
}

type FilterMode = 'all' | 'upcoming' | 'done';

const DAY_INTENTIONS: string[] = [
  'Begin with a clean heart and forgive someone silently.',
  'Protect your tongue from complaint and speak only kindness.',
  'Give a hidden charity that only Allah knows about.',
  'Read two pages of Quran slowly with translation and reflect.',
  'Make one long, sincere Du’a for your parents today.',
  'Call or message a family member to strengthen kinship.',
  'Pause for 20 quiet Istighfar breaths before Iftar.',
  'Smile warmly and ease someone’s workload today.',
  'Lower your gaze and guard your peace online.',
  'Thank Allah for five ordinary blessings you overlook.',
];

function addMinutes(base: Date, mins: number): Date {
  return new Date(base.getTime() + mins * 60_000);
}

function fmtTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function baseToday(hours: number, minutes: number, ref: Date): Date {
  return new Date(ref.getFullYear(), ref.getMonth(), ref.getDate(), hours, minutes, 0, 0);
}

export default function RamadanOfflineNotificationCenter({
  ramadanDay,
  prayerData,
  currentTime,
  addHasanat,
  onSyncAlarms,
  isActualRamadan = false,
}: RamadanOfflineNotificationCenterProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [openSpotlight, setOpenSpotlight] = useState(false);
  const [openSchedule, setOpenSchedule] = useState(false);
  const [openNote, setOpenNote] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  // Per-day offline completion state
  const completionKey = `ramadan_offline_notif_done_day_${ramadanDay}`;
  const [doneMap, setDoneMap] = useState<Record<string, boolean>>({});
  const [disabledSlots, setDisabledSlots] = useState<Record<string, boolean>>({});
  const [dailyNote, setDailyNote] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  useEffect(() => {
    try {
      const saved = getUserScopedItem(completionKey);
      setDoneMap(saved ? JSON.parse(saved) : {});
    } catch {
      setDoneMap({});
    }
    try {
      const savedDisabled = getUserScopedItem('ramadan_offline_notif_muted');
      setDisabledSlots(savedDisabled ? JSON.parse(savedDisabled) : {});
    } catch {
      setDisabledSlots({});
    }
    setDailyNote(getUserScopedItem(`ramadan_offline_note_day_${ramadanDay}`) || '');
    setNoteSaved(false);
  }, [ramadanDay, completionKey]);

  useEffect(() => {
    const syncOnline = () => setIsOffline(!navigator.onLine);
    window.addEventListener('online', syncOnline);
    window.addEventListener('offline', syncOnline);
    return () => {
      window.removeEventListener('online', syncOnline);
      window.removeEventListener('offline', syncOnline);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const slots = useMemo<OfflineSlot[]>(() => {
    const fajr = prayerData?.fajr ? new Date(prayerData.fajr) : baseToday(5, 10, currentTime);
    const dhuhr = prayerData?.dhuhr ? new Date(prayerData.dhuhr) : baseToday(12, 25, currentTime);
    const asr = prayerData?.asr ? new Date(prayerData.asr) : baseToday(15, 45, currentTime);
    const maghrib = prayerData?.maghrib ? new Date(prayerData.maghrib) : baseToday(18, 25, currentTime);
    const isha = prayerData?.isha ? new Date(prayerData.isha) : baseToday(19, 45, currentTime);

    // Ensure all reference dates sit on currentTime's calendar day
    const onToday = (src: Date) =>
      baseToday(src.getHours(), src.getMinutes(), currentTime);

    const fajrT = onToday(fajr);
    const dhuhrT = onToday(dhuhr);
    const asrT = onToday(asr);
    const maghribT = onToday(maghrib);
    const ishaT = onToday(isha);

    const suhoorT = addMinutes(fajrT, -45);
    const imsakT = addMinutes(fajrT, -10);
    const tahajjudT = addMinutes(fajrT, -90);
    const morningAdhkarT = addMinutes(fajrT, 35);
    const midMorningT = baseToday(9, 30, currentTime);
    const eveningAdhkarT = addMinutes(asrT, 45);
    const preIftarT = addMinutes(maghribT, -15);
    const taraweehT = addMinutes(ishaT, 20);
    const qadrT = baseToday(22, 30, currentTime);

    const ashraDua =
      ramadanDay <= 10
        ? {
            ar: 'رَبِّ اغْفِرْ وَارْحَمْ وَأَنْتَ خَيْرُ الرَّاحِمِينَ',
            tr: 'Rabbighfir warham wa Anta Khayrur-Rahimin.',
            en: 'My Lord, forgive and have mercy, for You are the Best of those who show mercy.',
            src: 'Surah Al-Mu’minun 23:118',
          }
        : ramadanDay <= 20
        ? {
            ar: 'أَسْتَغْفِرُ اللَّهَ رَبِّي مِنْ كُلِّ ذَنْبٍ وَأَتُوبُ إِلَيْهِ',
            tr: 'Astaghfirullaha Rabbi min kulli dhambin wa atubu ilayh.',
            en: 'I seek forgiveness from Allah, my Lord, for every sin and turn to Him in repentance.',
            src: 'Ashra of Forgiveness',
          }
        : {
            ar: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
            tr: 'Allahumma innaka ‘Afuwwun tuhibbul-‘afwa fa’fu ‘anni.',
            en: 'O Allah, You are Most Pardoning and You love pardon, so pardon me.',
            src: 'Jami` at-Tirmidhi 3513',
          };

    const dailyFocus = DAY_INTENTIONS[(ramadanDay - 1) % DAY_INTENTIONS.length];

    const list: OfflineSlot[] = [
      {
        id: 'tahajjud',
        title: 'Tahajjud & Last Third of Night',
        category: 'night',
        timeDate: tahajjudT,
        timeStr: fmtTime(tahajjudT),
        shortPrompt: 'Whisper your deepest hopes while the world sleeps — Allah responds to those who call.',
        actionLabel: 'Pray 2 quiet rak’ahs',
        arabic: 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ',
        transliteration: 'Ya Hayyu Ya Qayyum, bi-rahmatika astaghith.',
        english: 'O Ever-Living, O Sustainer, in Your mercy I seek relief.',
        source: 'Tirmidhi 3524',
      },
      {
        id: 'suhoor',
        title: 'Suhoor Wake-Up & Niyyah',
        category: 'fast',
        timeDate: suhoorT,
        timeStr: fmtTime(suhoorT),
        shortPrompt: 'There is Barakah in Suhoor — eat something light, drink water slowly, and renew your intention.',
        actionLabel: 'Set fast intention',
        arabic: 'نَوَيْتُ صَوْمَ غَدٍ عَنْ أَدَاءِ فَرْضِ شَهْرِ رَمَضَانَ لِلّٰهِ تَعَالَى',
        transliteration: 'Nawaytu sawma ghadin ‘an ada’i fardi shahri Ramadana lillahi ta‘ala.',
        english: 'I intend to observe today’s obligatory Ramadan fast solely for Allah.',
        source: 'Sahih Bukhari 1923 (Barakah of Suhoor)',
      },
      {
        id: 'imsak',
        title: 'Imsak · Gentle Close Before Dawn',
        category: 'fast',
        timeDate: imsakT,
        timeStr: fmtTime(imsakT),
        shortPrompt: '10 minutes until Fajr. Take your final sips of water, rinse gently, and prepare for Wudu.',
        actionLabel: 'Prepare for Fajr',
      },
      {
        id: 'fajr_quran',
        title: 'Fajr Prayer & Dawn Quran',
        category: 'prayer',
        timeDate: fajrT,
        timeStr: fmtTime(fajrT),
        shortPrompt: `Pray Fajr with stillness, then read 4 pages toward Juz ${ramadanDay}.`,
        actionLabel: `Read Juz ${ramadanDay} start`,
        arabic: 'إِنَّ قُرْآنَ الْفَجْرِ كَانَ مَشْهُودًا',
        transliteration: 'Inna qur’anal-fajri kana mashhuda.',
        english: 'Indeed, the recitation of dawn is ever witnessed.',
        source: 'Surah Al-Isra 17:78',
      },
      {
        id: 'morning_adhkar',
        title: 'Morning Adhkar & Protection',
        category: 'dhikr',
        timeDate: morningAdhkarT,
        timeStr: fmtTime(morningAdhkarT),
        shortPrompt: 'Shield your heart for the day ahead with Ayat al-Kursi and the three Quls.',
        actionLabel: 'Complete morning Adhkar',
        arabic: 'اللَّهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا',
        transliteration: 'Allahumma bika asbahna wa bika amsayna.',
        english: 'O Allah, by You we enter the morning and by You we enter the evening.',
        source: 'Tirmidhi 3391',
      },
      {
        id: 'mid_morning_focus',
        title: `Day ${ramadanDay} Character Mission`,
        category: 'reflection',
        timeDate: midMorningT,
        timeStr: fmtTime(midMorningT),
        shortPrompt: dailyFocus,
        actionLabel: 'Practice today’s deed',
        arabic: ashraDua.ar,
        transliteration: ashraDua.tr,
        english: ashraDua.en,
        source: ashraDua.src,
      },
      {
        id: 'dhuhr_reset',
        title: 'Dhuhr Prayer & Quiet Midday Reset',
        category: 'prayer',
        timeDate: dhuhrT,
        timeStr: fmtTime(dhuhrT),
        shortPrompt: 'Pause your busy schedule for Dhuhr, read 4 Quran pages, and rest without guilt if tired.',
        actionLabel: 'Log Dhuhr & pause',
      },
      {
        id: 'asr_dhikr',
        title: 'Asr Prayer & Afternoon Istighfar',
        category: 'prayer',
        timeDate: asrT,
        timeStr: fmtTime(asrT),
        shortPrompt: 'Guard the blessed Asr prayer and repeat Astaghfirullah 33 times softly.',
        actionLabel: 'Complete Asr & dhikr',
        arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
        transliteration: 'SubhanAllahi wa bihamdihi, SubhanAllahil-‘Azim.',
        english: 'Glory be to Allah and praise Him; Glory be to Allah the Supreme.',
        source: 'Sahih Bukhari 6406',
      },
      {
        id: 'evening_adhkar',
        title: 'Evening Adhkar & Heart Check',
        category: 'dhikr',
        timeDate: eveningAdhkarT,
        timeStr: fmtTime(eveningAdhkarT),
        shortPrompt: 'The sun is softening — settle your heart before breaking your fast.',
        actionLabel: 'Recite evening Adhkar',
      },
      {
        id: 'pre_iftar_dua',
        title: 'Golden Pre-Iftar Du’a Window',
        category: 'fast',
        timeDate: preIftarT,
        timeStr: fmtTime(preIftarT),
        shortPrompt: 'Stop and raise your hands — the fasting person’s supplication before Iftar is never turned away.',
        actionLabel: 'Make heartfelt Du’a',
        arabic: ashraDua.ar,
        transliteration: ashraDua.tr,
        english: ashraDua.en,
        source: 'Sunan Ibn Majah 1753 (Accepted Du’a)',
      },
      {
        id: 'iftar_maghrib',
        title: 'Iftar & Maghrib Celebration',
        category: 'fast',
        timeDate: maghribT,
        timeStr: fmtTime(maghribT),
        shortPrompt: 'Break your fast with dates and water, then pray Maghrib before a heavy meal.',
        actionLabel: 'Break fast with gratitude',
        arabic: 'ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ',
        transliteration: 'Dhahaba adh-dhama’u wabtallatil-‘urooqu wa thabatal-ajru in sha’ Allah.',
        english: 'The thirst has gone, the veins are moistened, and the reward is assured, if Allah wills.',
        source: 'Sunan Abi Dawud 2357',
      },
      {
        id: 'taraweeh',
        title: 'Isha, Taraweeh & Witr',
        category: 'night',
        timeDate: taraweehT,
        timeStr: fmtTime(taraweehT),
        shortPrompt: 'Stand with serenity — even 2 extra rak’ahs at home keeps your Ramadan night luminous.',
        actionLabel: 'Pray Taraweeh / Witr',
      },
    ];

    if (ramadanDay >= 21 && ramadanDay % 2 === 1) {
      list.push({
        id: `qadr_${ramadanDay}`,
        title: `Odd Night ${ramadanDay} · Laylatul Qadr Vigil`,
        category: 'night',
        timeDate: qadrT,
        timeStr: fmtTime(qadrT),
        shortPrompt: 'A night better than 1,000 months — spend time in unhurried Sujud, charity, and pardon.',
        actionLabel: 'Honor the Odd Night',
        arabic: 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي',
        transliteration: 'Allahumma innaka ‘Afuwwun tuhibbul-‘afwa fa’fu ‘anni.',
        english: 'O Allah, You are Most Pardoning and You love to pardon, so pardon me.',
        source: 'Jami` at-Tirmidhi 3513',
        isSpecialOddNight: true,
      });
    }

    return list.sort((a, b) => a.timeDate.getTime() - b.timeDate.getTime());
  }, [prayerData, currentTime, ramadanDay]);

  const nowMs = currentTime.getTime();
  const getSlotStatus = (slot: OfflineSlot): 'done' | 'due' | 'next' | 'upcoming' | 'passed' => {
    if (doneMap[slot.id]) return 'done';
    const diffMin = (slot.timeDate.getTime() - nowMs) / 60_000;
    if (diffMin <= 0 && diffMin >= -45) return 'due';
    if (diffMin > 0 && diffMin <= 60) return 'next';
    if (diffMin > 60) return 'upcoming';
    return 'passed';
  };

  // Pick spotlight card: first due item, else first next/upcoming uncompleted item, else last uncompleted
  const spotlightSlot = useMemo(() => {
    const due = slots.find((s) => getSlotStatus(s) === 'due');
    if (due) return due;
    const next = slots.find((s) => {
      const st = getSlotStatus(s);
      return st === 'next' || st === 'upcoming';
    });
    if (next) return next;
    return slots.find((s) => !doneMap[s.id]) || slots[0];
  }, [slots, doneMap, nowMs]);

  const completedCount = slots.filter((s) => doneMap[s.id]).length;
  const mutedCount = slots.filter((s) => disabledSlots[s.id]).length;
  const activeAlarmsCount = Math.max(0, slots.length - mutedCount);
  const progressPct = slots.length > 0 ? Math.round((completedCount / slots.length) * 100) : 0;

  const toggleDone = (slot: OfflineSlot) => {
    const nextVal = !doneMap[slot.id];
    const nextMap = { ...doneMap, [slot.id]: nextVal };
    setDoneMap(nextMap);
    setUserScopedItem(completionKey, JSON.stringify(nextMap));
    if (nextVal) {
      addHasanat?.(3);
      showToast(`Completed: ${slot.title} (+3 Hasanat)`);
    }
  };

  const toggleMute = (slotId: string) => {
    const nextMap = { ...disabledSlots, [slotId]: !disabledSlots[slotId] };
    setDisabledSlots(nextMap);
    setUserScopedItem('ramadan_offline_notif_muted', JSON.stringify(nextMap));
    if (onSyncAlarms) onSyncAlarms();
  };

  const handleSyncOfflinePack = async () => {
    setSyncing(true);
    try {
      await notificationService.requestPermission();
      onSyncAlarms?.();
      showToast(`${activeAlarmsCount} daily Ramadan alerts saved locally for offline use.`);
    } catch {
      showToast('Alerts saved locally. Enable device notification permissions to wake your screen.');
    } finally {
      setTimeout(() => setSyncing(false), 600);
    }
  };

  const handleSaveNote = () => {
    setUserScopedItem(`ramadan_offline_note_day_${ramadanDay}`, dailyNote.trim());
    setNoteSaved(true);
    if (dailyNote.trim()) {
      addHasanat?.(2);
    }
    showToast(`Day ${ramadanDay} reflection saved offline on this device.`);
    setTimeout(() => setNoteSaved(false), 2500);
  };

  const visibleSlots = slots.filter((s) => {
    if (filter === 'done') return Boolean(doneMap[s.id]);
    if (filter === 'upcoming') return !doneMap[s.id];
    return true;
  });

  const getCategoryIcon = (cat: OfflineSlot['category']) => {
    switch (cat) {
      case 'night':
        return Moon;
      case 'fast':
        return Sunset;
      case 'prayer':
        return Sunrise;
      case 'dhikr':
        return Sparkles;
      default:
        return BookOpen;
    }
  };

  const ashraLabel =
    ramadanDay <= 10 ? '1st Ashra · Mercy' : ramadanDay <= 20 ? '2nd Ashra · Forgiveness' : '3rd Ashra · Liberation';

  return (
    <div className="space-y-6">
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-6 left-1/2 -translate-x-1/2 z-[110] px-5 py-3 rounded-xl bg-amber-400 text-slate-950 font-bold text-xs shadow-2xl max-w-sm text-center"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Offline Command Header */}
      <div
        data-keep-dark="true"
        className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-[#456FA0] via-[#264D7B] to-[#153356] border border-[#F4C85E]/35 p-5 sm:p-6 text-white space-y-5 shadow-xl"
      >
        <RamadanHangingOrnaments side="right" className="opacity-80" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#FDE68A] font-semibold">
              <span>Day {ramadanDay} of 30</span>
              <span aria-hidden="true">·</span>
              <span>{ashraLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <WifiOff size={12} />
                {isOffline ? 'Offline mode active' : 'Works 100% offline'}
              </span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black tracking-tight text-white">
              Daily Ramadan Notification Center
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
              Every sacred moment of your day — calculated directly on your device from local prayer times, with Du’as and gentle reminders that never need internet.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSyncOfflinePack}
              disabled={syncing}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
              <span>{syncing ? 'Arming Alerts…' : 'Sync Offline Alerts'}</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const ok = await notificationService.triggerTestRamadanAlarm(1);
                showToast(
                  ok
                    ? 'Test offline Ramadan notification sent.'
                    : 'Allow notifications in your device settings to hear lock-screen alerts.'
                );
              }}
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-white/20 hover:bg-white/10 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Bell size={14} />
              <span>Test</span>
            </button>
          </div>
        </div>

        {/* Clean Unboxed KPI Summary Row */}
        <div className="relative z-10 grid grid-cols-3 gap-4 pt-4 border-t border-white/15">
          <div>
            <p className="text-[11px] text-[#C8DEF6] font-medium">Today completed</p>
            <p className="text-xl sm:text-2xl font-black text-[#FDE68A] tabular-nums">
              {completedCount}/{slots.length}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#C8DEF6] font-medium">Offline alerts armed</p>
            <p className="text-xl sm:text-2xl font-black text-[#A7F3D0] tabular-nums">
              {activeAlarmsCount}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#C8DEF6] font-medium">Day rhythm</p>
            <p className="text-xl sm:text-2xl font-black text-white tabular-nums">{progressPct}%</p>
          </div>
        </div>

        {/* Smooth day progress track */}
        <div className="relative z-10 h-2 rounded-full bg-white/15 overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="h-full rounded-full bg-gradient-to-r from-[#6EE7B7] via-[#FDE68A] to-[#F4C85E]"
          />
        </div>

        {!isActualRamadan && (
          <p className="relative z-10 text-[11px] text-[#FFF1C2] pt-0.5">
            Running on your manual Ramadan Mode activation — it also switches on automatically every year on 1 Ramadan.
          </p>
        )}
      </div>

      {/* Spotlight Card: Active / Next Sacred Reminder */}
      {spotlightSlot && (
        <RamadanDropdownSection
          title={spotlightSlot.title}
          subtitle={
            getSlotStatus(spotlightSlot) === 'due'
              ? `Due right now · ${spotlightSlot.timeStr}`
              : getSlotStatus(spotlightSlot) === 'done'
              ? `Completed · ${spotlightSlot.timeStr}`
              : `Up next today · ${spotlightSlot.timeStr}`
          }
          meta={spotlightSlot.timeStr}
          icon={<Clock size={17} />}
          open={openSpotlight}
          onToggle={() => setOpenSpotlight((v) => !v)}
        >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
              <Clock size={14} />
              <span>
                {getSlotStatus(spotlightSlot) === 'due'
                  ? 'Due right now'
                  : getSlotStatus(spotlightSlot) === 'done'
                  ? 'Current moment complete'
                  : 'Up next today'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-white">{spotlightSlot.timeStr}</span>
            </div>
            {spotlightSlot.arabic && (
              <button
                type="button"
                onClick={() => VoiceService.speak(spotlightSlot.arabic || '', 'ar', `ramadan-spot-${spotlightSlot.id}`)}
                className="min-h-[36px] px-3 py-1.5 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 size={13} className="text-amber-300" />
                <span>Listen</span>
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <h4 className="text-lg sm:text-xl font-black text-white">{spotlightSlot.title}</h4>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{spotlightSlot.shortPrompt}</p>
          </div>

          {spotlightSlot.arabic && (
            <div className="pt-3 border-t border-white/10 space-y-1.5">
              <p dir="rtl" className="font-arabic text-xl sm:text-2xl text-amber-200 leading-loose text-right">
                {spotlightSlot.arabic}
              </p>
              {spotlightSlot.transliteration && (
                <p className="text-xs italic text-slate-300">{spotlightSlot.transliteration}</p>
              )}
              {spotlightSlot.english && (
                <p className="text-xs text-slate-200">“{spotlightSlot.english}”</p>
              )}
            </div>
          )}

          <div className="pt-1 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => toggleDone(spotlightSlot)}
              className={`min-h-[44px] px-5 py-2.5 rounded-xl font-black text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                doneMap[spotlightSlot.id]
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/35'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              <Check size={15} strokeWidth={3} />
              <span>{doneMap[spotlightSlot.id] ? 'Completed Today' : `${spotlightSlot.actionLabel} (+3)`}</span>
            </button>
          </div>
        </div>
        </RamadanDropdownSection>
      )}

      {/* Full-Day Offline Notification Timeline Dropdown */}
      <RamadanDropdownSection
        title="Today’s Offline Schedule"
        subtitle="Tap any moment to expand its Du’a and audio"
        meta={`${completedCount}/${slots.length} Done`}
        icon={<Bell size={17} />}
        open={openSchedule}
        onToggle={() => setOpenSchedule((v) => !v)}
      >
      <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.05] border border-white/10">
          {([
            { id: 'all', label: `All (${slots.length})` },
            { id: 'upcoming', label: `Remaining (${slots.length - completedCount})` },
            { id: 'done', label: `Done (${completedCount})` },
          ] as Array<{ id: FilterMode; label: string }>).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors whitespace-nowrap ${
                filter === tab.id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Full-Day Offline Notification Timeline */}
      <div className="divide-y divide-white/10 border-y border-white/10">
        {visibleSlots.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <Heart size={24} className="mx-auto text-emerald-400" />
            <p className="text-sm font-bold text-white">All reminders in this view are fulfilled!</p>
            <p className="text-xs text-slate-400">May Allah accept your devotion on Day {ramadanDay}.</p>
          </div>
        ) : (
          visibleSlots.map((slot) => {
            const status = getSlotStatus(slot);
            const isMuted = Boolean(disabledSlots[slot.id]);
            const isExpanded = expandedId === slot.id;
            const Icon = getCategoryIcon(slot.category);
            return (
              <div
                key={slot.id}
                className={`py-3.5 transition-colors ${
                  slot.isSpecialOddNight ? 'bg-amber-500/[0.06] -mx-3 px-3 rounded-2xl border border-amber-400/20 my-1' : ''
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleDone(slot)}
                    aria-label={status === 'done' ? `Unmark ${slot.title}` : `Mark ${slot.title} done`}
                    className={`mt-0.5 min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors border ${
                      status === 'done'
                        ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                        : status === 'due'
                        ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                        : 'bg-white/[0.03] border-white/15 text-slate-400 hover:border-amber-400/50 hover:text-amber-300'
                    }`}
                  >
                    {status === 'done' ? <Check size={17} strokeWidth={3} /> : <Icon size={17} />}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-slate-400">
                      <span className="tabular-nums font-bold text-amber-300">{slot.timeStr}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          status === 'done'
                            ? 'text-emerald-300'
                            : status === 'due'
                            ? 'text-amber-300 font-bold'
                            : status === 'next'
                            ? 'text-sky-300'
                            : 'text-slate-400'
                        }
                      >
                        {status === 'done'
                          ? 'Completed'
                          : status === 'due'
                          ? 'Due now'
                          : status === 'next'
                          ? 'Coming up next'
                          : status === 'passed'
                          ? 'Earlier today'
                          : 'Upcoming'}
                      </span>
                      {slot.isSpecialOddNight && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-200 font-bold">Odd Night</span>
                        </>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : slot.id)}
                      className="text-left w-full mt-0.5 cursor-pointer group"
                    >
                      <p
                        className={`text-sm font-bold leading-snug ${
                          status === 'done' ? 'text-slate-400 line-through' : 'text-white group-hover:text-amber-200'
                        }`}
                      >
                        {slot.title}
                      </p>
                      <p className="text-xs text-slate-400 line-clamp-2 mt-0.5 leading-relaxed">
                        {slot.shortPrompt}
                      </p>
                    </button>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleMute(slot.id)}
                      aria-label={isMuted ? `Enable alert for ${slot.title}` : `Mute alert for ${slot.title}`}
                      title={isMuted ? 'Enable alert' : 'Mute alert'}
                      className={`min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                        isMuted ? 'text-slate-500 hover:text-slate-300' : 'text-amber-300 hover:bg-white/10'
                      }`}
                    >
                      {isMuted ? <BellOff size={15} /> : <Bell size={15} />}
                    </button>
                    {slot.arabic && (
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : slot.id)}
                        aria-label={isExpanded ? 'Collapse details' : 'Expand Du’a'}
                        className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
                      >
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    )}
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {isExpanded && slot.arabic && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 ml-13 pt-3 border-t border-white/10 space-y-2">
                        <p dir="rtl" className="font-arabic text-lg sm:text-xl text-amber-200 leading-loose text-right">
                          {slot.arabic}
                        </p>
                        {slot.transliteration && (
                          <p className="text-xs italic text-slate-300">{slot.transliteration}</p>
                        )}
                        {slot.english && <p className="text-xs text-slate-200">“{slot.english}”</p>}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <span className="text-[11px] text-slate-400">{slot.source || 'Authentic Supplication'}</span>
                          <button
                            type="button"
                            onClick={() => VoiceService.speak(slot.arabic || '', 'ar', `ramadan-slot-${slot.id}`)}
                            className="min-h-[34px] px-3 py-1 rounded-lg border border-white/15 hover:bg-white/10 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                          >
                            <Volume2 size={13} className="text-amber-300" />
                            <span>Play Arabic</span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>
      </div>
      </RamadanDropdownSection>

      {/* Daily Offline Spiritual Journal Dropdown */}
      <RamadanDropdownSection
        title={`Day ${ramadanDay} Private Heart Note`}
        subtitle="Stored strictly offline on your device"
        icon={<Sun size={17} />}
        open={openNote}
        onToggle={() => setOpenNote((v) => !v)}
        variant="cream"
      >
        <div className="space-y-3">
          <p className="text-xs text-[#4B6684]">
            Write one Du’a, lesson, or gratitude from today. It never leaves your device.
          </p>
          <textarea
            rows={3}
            value={dailyNote}
            onChange={(e) => setDailyNote(e.target.value)}
            placeholder="Example: Ya Allah, heal my heart, accept my fast, and guide my family…"
            className="w-full rounded-2xl bg-white border border-[#DEC99A] focus:border-[#1D4E87] focus:outline-none px-4 py-3 text-sm text-[#15355E] placeholder:text-[#7891AD] resize-none"
          />
          <div className="flex items-center justify-end gap-3">
            {noteSaved && <span className="text-xs font-bold text-emerald-700">Saved offline!</span>}
            <button
              type="button"
              onClick={handleSaveNote}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1D4E87] hover:bg-[#153A66] text-white font-black text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Send size={13} />
              <span>Save Note Offline</span>
            </button>
          </div>
        </div>
      </RamadanDropdownSection>
    </div>
  );
}
