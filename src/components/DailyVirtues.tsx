import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Star, Heart, ShieldCheck, Quote, BookOpen, CheckCircle2, Volume2, Pause } from 'lucide-react';
import { getVirtueForToday } from '../data/dailyVirtues.ts';
import { VoiceService, VoicePlaybackState } from '../services/voiceService.ts';

export default function DailyVirtues() {
  const virtue = getVirtueForToday();
  const isFriday = new Date().getDay() === 5;
  const [playbackState, setPlaybackState] = useState<VoicePlaybackState>(VoiceService.getState());

  useEffect(() => {
    const unsub = VoiceService.subscribe(setPlaybackState);
    return () => {
      unsub();
    };
  }, []);

  const isPlayingVirtue = playbackState.isPlaying && playbackState.activeId === 'daily-virtue-card';

  const handleToggleVoice = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPlayingVirtue) {
      VoiceService.stop();
    } else {
      if (virtue.arabicContent) {
        VoiceService.speakBoth(virtue.arabicContent, virtue.translation, 'daily-virtue-card');
      } else {
        VoiceService.speakEnglish(virtue.translation, 'daily-virtue-card');
      }
    }
  };

  return (
    <section className="space-y-6 border-t border-white/10 pt-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-primary/15 rounded-xl flex items-center justify-center text-brand-primary">
            <Star size={18} fill="currentColor" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white uppercase tracking-tight">
              {isFriday ? 'Friday (Jummah) Virtues' : `${virtue.day} Daily Wisdom`}
            </h3>
            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">
              {isFriday ? 'Master of Days' : 'Daily Reflection'}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Virtue Block */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          onClick={() => {
            if (virtue.reference.toLowerCase().includes('sahih') || virtue.reference.toLowerCase().includes('tirmidhi')) {
               window.dispatchEvent(new CustomEvent('app_navigate', { detail: { tab: 'resources', extra: { resId: 'hadith' } } }));
            } else {
               window.dispatchEvent(new CustomEvent('app_navigate', { detail: { tab: 'resources', extra: { resId: 'quran' } } }));
            }
          }}
          className="lg:col-span-8 group py-2 relative cursor-pointer space-y-6"
        >
          <div className="flex justify-between items-center gap-4">
            <span className="text-[11px] font-black text-brand-primary uppercase tracking-[0.25em]">
              {virtue.title}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleToggleVoice}
                className={`p-2 rounded-xl transition-all cursor-pointer ${
                  isPlayingVirtue 
                    ? 'bg-amber-500 text-black' 
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
                title="Listen to recitation"
              >
                {isPlayingVirtue ? <Pause size={18} className="fill-current" /> : <Volume2 size={18} />}
              </button>
              <div className="p-2 text-slate-400 group-hover:text-brand-secondary transition-colors">
                <Heart size={18} />
              </div>
            </div>
          </div>

          {virtue.arabicContent && (
            <p className="arabic-text text-3xl md:text-4xl text-slate-100 leading-relaxed text-right" dir="rtl">
              {virtue.arabicContent}
            </p>
          )}

          <div className="space-y-3">
            <p className="text-lg md:text-2xl text-slate-200 font-medium leading-relaxed italic">
              "{virtue.translation}"
            </p>
            <div className="flex items-center gap-3 pt-1">
              <div className="h-px w-8 bg-brand-primary/40" />
              <span className="text-xs font-black text-brand-primary uppercase tracking-widest">{virtue.reference}</span>
            </div>
          </div>
        </motion.div>

        {/* Task Block */}
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-white/10 pt-6 lg:pt-0 lg:pl-8 space-y-5"
        >
          <div>
            <p className="text-[10px] font-black text-brand-primary uppercase tracking-[0.25em] mb-1">Today's Deeds</p>
            <h4 className="text-xl font-black text-white uppercase tracking-tight">Recommended Acts</h4>
          </div>

          <div className="divide-y divide-white/10">
            {virtue.tasks?.map((task, i) => (
              <div 
                key={i}
                className="flex items-start gap-3 py-3 cursor-pointer group/task"
              >
                <div className="mt-0.5 w-4 h-4 rounded-full border border-slate-600 flex items-center justify-center group-hover/task:border-brand-primary transition-colors shrink-0">
                  <CheckCircle2 size={12} className="opacity-0 group-hover/task:opacity-100 text-brand-primary transition-opacity" />
                </div>
                <p className="text-xs sm:text-sm font-medium text-slate-300 leading-snug">{task}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
