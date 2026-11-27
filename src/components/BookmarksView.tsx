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
      <div className="flex flex-col items-center justify-center py-20 px-6 text-center min-h-[60vh]">
        <div className="w-20 h-20 rounded-full flex items-center justify-center text-brand-primary/40 mb-6">
          <Bookmark size={44} />
        </div>
        <h3 className="text-3xl font-bold text-white mb-3 tracking-tight">Silent Sanctuary</h3>
        <p className="text-slate-400 max-w-sm mb-8 leading-relaxed font-light text-base sm:text-lg">
          Your saved verses and reflections will be gathered here. Begin your exploration of the divine words.
        </p>
        <button 
          onClick={() => onNavigate('quran')}
          className="bg-brand-primary text-brand-depth px-8 py-3.5 rounded-xl font-bold hover:bg-brand-secondary transition-all active:scale-95 cursor-pointer"
        >
          Read Holy Quran
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 sm:space-y-10 max-w-4xl mx-auto">
      <header className="pb-5 border-b border-white/10">
        <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">Curated Wisdom</h2>
        <p className="text-sm sm:text-base text-brand-primary font-medium tracking-wide mt-1">Your collection of reflections and bookmarks</p>
      </header>

      <div className="divide-y divide-white/10">
        {bookmarks.map((bookmark) => (
          <motion.div 
            key={bookmark.number}
            layout
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="py-6 sm:py-8 transition-all relative group"
          >
             <div className="flex items-start justify-between gap-3 mb-5">
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                   <div className="w-10 h-10 bg-brand-primary/10 rounded-xl flex items-center justify-center text-brand-primary shrink-0">
                      <Bookmark size={18} fill="currentColor" />
                   </div>
                   <div className="min-w-0">
                      <h4 className="font-bold text-slate-200 text-sm sm:text-base truncate">
                        {getSurahName((bookmark as any).surahNumber)} &bull; Verse {bookmark.numberInSurah}
                      </h4>
                      <p className="text-[11px] text-brand-primary/80 uppercase tracking-widest font-bold tabular-nums">Ayah #{bookmark.number}</p>
                   </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                   <button 
                     onClick={() => onNavigate('resources', { resId: 'quran', surahNumber: (bookmark as any).surahNumber })}
                     className="min-w-[44px] min-h-[44px] p-2.5 text-brand-primary hover:bg-brand-primary/10 rounded-full transition-all flex items-center justify-center cursor-pointer"
                     title="Read in Context"
                   >
                      <ArrowRight size={20} />
                   </button>
                   <button 
                     onClick={() => onRemoveBookmark(bookmark)}
                     className="min-w-[44px] min-h-[44px] p-2.5 text-slate-400 hover:text-red-400 hover:bg-red-500/5 rounded-full transition-all flex items-center justify-center cursor-pointer"
                     title="Remove Bookmark"
                   >
                      <Trash2 size={20} />
                   </button>
                </div>
             </div>

             <p className="arabic-text text-2xl sm:text-4xl text-right mb-4 leading-relaxed text-brand-primary" dir="rtl">
                {bookmark.text}
             </p>
             <p className="text-slate-300 italic text-base sm:text-lg leading-relaxed font-light">
                "{bookmark.translation}"
             </p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
