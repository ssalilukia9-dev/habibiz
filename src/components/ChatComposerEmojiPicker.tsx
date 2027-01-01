import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Search, X } from 'lucide-react';

interface EmojiCategory {
  id: string;
  label: string;
  icon: string;
  emojis: string[];
}

const EMOJI_CATEGORIES: EmojiCategory[] = [
  {
    id: 'faith',
    label: 'Dua',
    icon: '🤲',
    emojis: [
      '🤲', '🤲🏽', '🤲🏿', '🕌', '🕋', '🌙', '☪️', '✨',
      '📿', '🤍', '💚', '🕊️', '📖', '🕯️', '⭐', '🌟',
      '🌸', '🌿', '☀️', '🌅', '🌠', '💫', '🫶', '🙏',
    ],
  },
  {
    id: 'smileys',
    label: 'Faces',
    icon: '😊',
    emojis: [
      '😊', '😀', '😁', '😄', '😅', '😂', '🤣', '🥹',
      '😍', '🥰', '😘', '😇', '🙂', '😉', '😌', '🤗',
      '🤭', '🤔', '😎', '🤩', '🥳', '😢', '😭', '😔',
      '😮', '😲', '😴', '🤯', '😤', '🥺', '😋', '🤝',
    ],
  },
  {
    id: 'hearts',
    label: 'Hearts',
    icon: '❤️',
    emojis: [
      '❤️', '🧡', '💛', '💚', '💙', '💜', '🤎', '🖤',
      '🤍', '💖', '💗', '💓', '💞', '💕', '💝', '❣️',
      '👍', '👍🏽', '👎', '👏', '🙌', '👌', '✌️', '🤞',
      '💪', '🫶', '👋', '🤙', '🌹', '💐', '🌻', '🌷',
    ],
  },
  {
    id: 'life',
    label: 'Life',
    icon: '☕',
    emojis: [
      '☕', '🍵', '🫖', '🌴', '🍯', '🍞', '🥗', '🍲',
      '🍛', '🍚', '🍎', '🍇', '🍉', '🍋', '🍰', '🎁',
      '🎉', '🎊', '🔥', '💯', '✅', '⚡', '💎', '👑',
      '🏠', '🚗', '✈️', '📱', '💼', '📚', '🎵', '⚽',
    ],
  },
];

// Clean searchable keywords for common emojis
const EMOJI_KEYWORDS: Record<string, string> = {
  '🤲': 'dua pray hands salam amin',
  '🕌': 'mosque masjid salah prayer',
  '🕋': 'kaaba makkah hajj umrah',
  '🌙': 'moon crescent ramadan eid hilal',
  '☪️': 'islam crescent star',
  '📿': 'tasbih dhikr beads',
  '📖': 'quran book read',
  '🕊️': 'peace dove salam',
  '🤍': 'white heart love pure',
  '💚': 'green heart islam love',
  '❤️': 'red heart love',
  '😊': 'smile happy warm',
  '😂': 'laugh funny lol tears',
  '🤣': 'rofl laugh funny',
  '😍': 'love heart eyes',
  '😭': 'cry sad tears',
  '🥺': 'pleading cute please',
  '🙏': 'thanks grateful',
  '👍': 'thumbs up good ok yes',
  '👏': 'clap bravo mashallah',
  '🙌': 'hands celebrate praise',
  '🔥': 'fire lit awesome',
  '💯': 'hundred perfect true',
  '✅': 'check done yes',
  '☕': 'coffee tea chai',
  '🌴': 'palm date ramadan',
  '🍯': 'honey sweet',
  '🎁': 'gift present eid',
  '🎉': 'party celebrate eid mubarak',
  '🌸': 'flower blossom',
  '🌹': 'rose flower',
};

interface ChatComposerEmojiPickerProps {
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

export const ChatComposerEmojiPicker: React.FC<ChatComposerEmojiPickerProps> = ({
  onSelect,
  onClose,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>('faith');
  const [search, setSearch] = useState('');

  const displayedEmojis = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) {
      return EMOJI_CATEGORIES.find((c) => c.id === activeCategory)?.emojis || EMOJI_CATEGORIES[0].emojis;
    }
    const all = Array.from(new Set(EMOJI_CATEGORIES.flatMap((c) => c.emojis)));
    return all.filter((emoji) => {
      const kw = EMOJI_KEYWORDS[emoji] || '';
      return kw.includes(q) || emoji.includes(q);
    });
  }, [activeCategory, search]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.98 }}
      transition={{ duration: 0.16 }}
      role="dialog"
      aria-label="Insert emoji"
      className="bg-brand-sidebar/98 border border-brand-border rounded-2xl shadow-2xl overflow-hidden backdrop-blur-xl"
    >
      {/* Search + Close */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-brand-border">
        <div className="flex-1 flex items-center gap-2 px-2.5 h-9 rounded-xl bg-brand-depth border border-brand-border focus-within:border-brand-primary/60">
          <Search size={14} className="text-app-text-dim shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search emojis (dua, heart, smile...)"
            className="flex-1 min-w-0 bg-transparent text-xs text-app-text placeholder:text-app-text-dim outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear emoji search"
              className="text-app-text-dim hover:text-app-text cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close emoji picker"
          className="w-9 h-9 rounded-xl flex items-center justify-center text-app-text-muted hover:text-app-text hover:bg-white/10 cursor-pointer shrink-0"
        >
          <X size={16} />
        </button>
      </div>

      {/* Category Tabs */}
      {!search.trim() && (
        <div className="flex items-center gap-1 px-2.5 py-1.5 border-b border-brand-border overflow-x-auto no-scrollbar">
          {EMOJI_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeCategory === cat.id
                  ? 'bg-brand-primary text-on-primary'
                  : 'text-app-text-muted hover:text-app-text hover:bg-white/10'
              }`}
            >
              <span className="text-sm leading-none">{cat.icon}</span>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Emoji Grid */}
      <div className="p-2.5 max-h-48 overflow-y-auto grid grid-cols-8 sm:grid-cols-10 gap-1">
        {displayedEmojis.length > 0 ? (
          displayedEmojis.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onSelect(emoji)}
              aria-label={`Insert ${emoji}`}
              className="h-9 w-full rounded-lg hover:bg-white/10 active:scale-90 flex items-center justify-center text-xl leading-none transition-all cursor-pointer"
            >
              {emoji}
            </button>
          ))
        ) : (
          <p className="col-span-full py-6 text-center text-xs text-app-text-dim">
            No matching emojis found.
          </p>
        )}
      </div>
    </motion.div>
  );
};
