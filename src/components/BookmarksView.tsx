import { motion } from 'motion/react';
import { Bookmark, Search, Trash2, ArrowRight, Sparkles } from 'lucide-react';
import { Ayah } from '../types.ts';
import { SURAH_LIST } from '../constants.ts';

interface BookmarksViewProps {
  bookmarks: Ayah[];
  onRemoveBookmark: (ayah: Ayah) => void;
  onNavigate: (tab: string, extra?: any) => void;
}

export default function BookmarksView({ bookmarks, onRemoveBookmark, onNavigate }: BookmarksViewProps) {
  const getSurahName = (surahNumber: number) => {
    return SURAH_LIST.find(s => s.number === surahNumber)?.englishName || 'Unknown Surah';
  };

  if (bookmarks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center h-[70vh]">
        <div className="w-32 h-32 bg-brand-primary/5 rounded-full flex items-center justify-center text-brand-primary/20 mb-8 border border-brand-primary/10 shadow-2xl relative group">
          <Bookmark size={56} className="group-hover:scale-110 transition-transform duration-500" />
          <div className="absolute inset-0 bg-brand-primary/5 blur-2xl rounded-full"></div>
        </div>
        <h3 className="text-3xl font-bold text-white mb-3 tracking-tight">Silent Sanctuary</h3>
        <p className="text-slate-500 max-w-sm mb-10 leading-relaxed font-light text-lg">
          Your saved verses and reflections will be gathered here. Begin your exploration of the divine words.
        </p>
        <button 
          onClick={() => onNavigate('quran')}
          className="bg-brand-primary text-brand-depth px-10 py-4 rounded-2xl font-bold shadow-xl shadow-brand-primary/40 hover:bg-brand-secondary transition-all active:scale-95"
        >
          Read Holy Quran
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 sm:space-y-12">
      <header>
        <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">Curated Wisdom</h2>
        <p className="text-sm sm:text-base text-brand-primary font-medium tracking-wide">Your collection of reflections and bookmarks</p>
      </header>

      <div className="grid grid-cols-1 gap-5 sm:gap-8">
        {bookmarks.map((bookmark) => (
          <motion.div 
            key={bookmark.number}
            layout
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-5 sm:p-8 md:p-10 bg-white/5 rounded-2xl sm:rounded-[2.5rem] border border-white/10 hover:border-brand-primary/30 transition-all relative overflow-hidden group shadow-2xl shadow-black/20"
          >
             <div className="flex items-start justify-between gap-3 mb-5 sm:mb-8">
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                   <div className="w-11 h-11 sm:w-12 sm:h-12 bg-brand-primary/10 rounded-2xl flex items-center justify-center text-brand-primary border border-brand-primary/20 shrink-0">
                      <Bookmark size={20} fill="currentColor" />
                   </div>
                   <div className="min-w-0">
                      <h4 className="font-bold text-slate-200 text-sm sm:text-base truncate">
                        {getSurahName((bookmark as any).surahNumber)} • Verse {bookmark.numberInSurah}
                      </h4>
                      <p className="text-[11px] text-brand-primary/70 uppercase tracking-widest font-bold">Ayah #{bookmark.number}</p>
                   </div>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                   <button 
                     onClick={() => onNavigate('resources', { resId: 'quran', surahNumber: (bookmark as any).surahNumber })}
                     className="min-w-[44px] min-h-[44px] p-2.5 text-brand-primary hover:bg-brand-primary/10 rounded-full transition-all flex items-center justify-center"
                     title="Read in Context"
                   >
                      <ArrowRight size={20} />
                   </button>
                   <button 
                     onClick={() => onRemoveBookmark(bookmark)}
                     className="min-w-[44px] min-h-[44px] p-2.5 text-slate-400 hover:text-red-400 hover:bg-red-500/5 rounded-full transition-all flex items-center justify-center"
                     title="Remove Bookmark"
                   >
                      <Trash2 size={20} />
                   </button>
                </div>
             </div>

             <p className="arabic-text text-2xl sm:text-4xl text-right mb-5 sm:mb-8 leading-relaxed text-brand-primary drop-shadow-[0_0_10px_rgba(212,175,55,0.1)]" dir="rtl">
                {bookmark.text}
             </p>
             <p className="text-slate-300 italic text-base sm:text-lg leading-relaxed font-light">
                "{bookmark.translation}"
             </p>

             <div className="flex items-center justify-between mt-6 sm:mt-10 pt-5 sm:pt-8 border-t border-white/10">
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Added to Sanctuary</p>
                <div className="flex gap-4">
                  {/* Share button or other actions */}
                </div>
             </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
