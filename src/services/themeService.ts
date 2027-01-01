/**
 * Theme Service for Habibi Sanctuary
 * Handles curated spiritual theme palettes, custom color customization,
 * mood matching, CSS root variable injection, and local storage synchronization.
 */

export interface SpiritualTheme {
  id: string;
  name: string;
  arabicTitle: string;
  mood: string;
  moodDescription: string;
  reflection: string;
  category: 'tranquility' | 'devotion' | 'focus' | 'dawn' | 'heritage' | 'custom' | 'light';
  colors: {
    primary: string;       // Main brand accent
    secondary: string;     // Supporting glow / contrast
    accent: string;        // Highlight / badge color
    depth: string;         // Background midnight obsidian or light canvas
    sidebar: string;       // Sidebar & bottom bar deep tone or light sidebar
    border: string;        // Border subtle tint
    text: string;          // Main text light color
    textMuted: string;     // Muted text color
    textDim: string;       // Dim helper text
  };
  glowColor: string;
  patternType?: 'star_quds' | 'mashrabiya' | 'arabesque' | 'minimal';
  isCustom?: boolean;
}

export interface CustomThemeConfig {
  id: string;
  name: string;
  arabicTitle?: string;
  moodDescription?: string;
  primary: string;
  secondary: string;
  accent: string;
  depth: string;
  sidebar: string;
  glowIntensity: 'subtle' | 'balanced' | 'radiant' | 'celestial';
  patternType: 'star_quds' | 'mashrabiya' | 'arabesque' | 'minimal';
  glassOpacity: number; // 0 to 1
  createdAt: number;
}

export const CURATED_THEMES: SpiritualTheme[] = [
  {
    id: 'light_cool',
    name: 'Polar Night & Aurora Frost (Light)',
    arabicTitle: 'النور القطبي والأخضر',
    mood: 'Frost White, Polar Night & Aurora Green',
    moodDescription: 'Pure Frost White canvas paired with deep Polar Night typography and crisp Aurora Green accents for daylight clarity.',
    reflection: '“Allah is the Light of the heavens and the earth.” (24:35)',
    category: 'light',
    colors: {
      primary: '#047857',      // Aurora Green
      secondary: '#0f172a',    // Polar Night
      accent: '#10b981',       // Luminous Aurora Green
      depth: '#f8fafc',        // Frost White Canvas
      sidebar: '#f1f5f9',      // Frost Mist Surface
      border: 'rgba(15, 23, 42, 0.14)',
      text: '#0f172a',         // Polar Night Ink
      textMuted: '#047857',    // Aurora Green Ink
      textDim: '#334155'       // Polar Night Muted Ink
    },
    glowColor: 'rgba(4, 120, 87, 0.22)',
    patternType: 'minimal'
  },
  {
    id: 'light_dawn',
    name: 'Aurora Sanctuary & Polar Night (Light)',
    arabicTitle: 'الفجر القطبي المضيء',
    mood: 'Crisp Frost White & Emerald Aurora',
    moodDescription: 'High-contrast Polar Night slate ink on pure Frost White surfaces illuminated by Aurora Green accents.',
    reflection: '“By the dawn and by the ten nights.” (89:1-2)',
    category: 'light',
    colors: {
      primary: '#059669',      // Deep Aurora Green
      secondary: '#1e293b',    // Polar Night Slate
      accent: '#10b981',       // Bright Aurora Green
      depth: '#ffffff',        // Pure Frost White Canvas
      sidebar: '#f8fafc',      // Frost White Surface
      border: 'rgba(4, 120, 87, 0.18)',
      text: '#0f172a',         // Polar Night Ink
      textMuted: '#047857',    // Aurora Green Ink
      textDim: '#334155'       // Polar Night Subtle
    },
    glowColor: 'rgba(16, 185, 129, 0.2)',
    patternType: 'arabesque'
  },
  {
    id: 'aloha',
    name: 'Aloha Royal Gold & Navy',
    arabicTitle: 'السكينة والتقويم الإيماني',
    mood: 'Serenity, Majesty & Reflection',
    moodDescription: 'Imperial desert gold paired with deep oceanic navy and starlight ivory, inspired by the Aloha Sanctuary.',
    reflection: '“And hold firmly to the rope of Allah all together and do not become divided.” (3:103)',
    category: 'tranquility',
    colors: {
      primary: '#d4af37',      // Imperial Desert Gold from crescent & lanterns
      secondary: '#163853',    // Deep Royal Navy from Aloha brand
      accent: '#f3d082',       // Warm Golden Starlight
      depth: '#0b1a28',        // Aloha Night Obsidian Canvas
      sidebar: '#06121d',      // Deep Ocean Abyss
      border: 'rgba(212, 175, 55, 0.25)',
      text: '#fcfbfa',         // Pure Starlight Ivory
      textMuted: '#cbdbe8',    // Soft Slate
      textDim: '#8ea3b8'       // Muted Steel Indigo
    },
    glowColor: 'rgba(212, 175, 55, 0.4)',
    patternType: 'arabesque'
  },
  {
    id: 'aloha_calendar',
    name: 'Aloha Sacred Calendar',
    arabicTitle: 'التقويم الإسلامي — ألوها',
    mood: 'Barakah, Clarity & Calendar Illumination',
    moodDescription: 'Warm bronze gold and Sandstone amber with coastal ocean navy for daily Islamic scheduling.',
    reflection: '“Indeed, the number of months with Allah is twelve [lunar] months.” (9:36)',
    category: 'tranquility',
    colors: {
      primary: '#c58f54',      // Warm Bronze Gold
      secondary: '#1b4d6e',    // Aloha Oceanic Blue
      accent: '#e8c37d',       // Radiant Sandstone Gold
      depth: '#0a1c2a',        // Deep Oceanic Obsidian
      sidebar: '#06121c',      // Night Abyss
      border: 'rgba(197, 143, 84, 0.25)',
      text: '#fdfbf7',
      textMuted: '#cbd5e1',
      textDim: '#94a3b8'
    },
    glowColor: 'rgba(197, 143, 84, 0.38)',
    patternType: 'star_quds'
  },
  {
    id: 'emerald',
    name: 'Imperial Emerald',
    arabicTitle: 'الروضة الشريفة',
    mood: 'Prophetic Peace & Heart Revival',
    moodDescription: 'Inspired by the sacred Green Dome and Rawdah of Masjid An-Nabawi in Madinah.',
    reflection: '“A fragrance of peace and eternal revival for the devoted soul.”',
    category: 'tranquility',
    colors: {
      primary: '#10b981',
      secondary: '#f59e0b',
      accent: '#34d399',
      depth: '#041913',
      sidebar: '#02120e',
      border: 'rgba(16, 185, 129, 0.2)',
      text: '#f0fdf4',
      textMuted: '#a7f3d0',
      textDim: '#6ee7b7'
    },
    glowColor: 'rgba(16, 185, 129, 0.35)',
    patternType: 'star_quds'
  },
  {
    id: 'amber',
    name: 'Desert Amber & Oud',
    arabicTitle: 'عنبر الصحراء',
    mood: 'Warmth, Gratitude & Devotion',
    moodDescription: 'Warm desert sunset and golden incense evoking evenings in Makkah.',
    reflection: '“And He found you lost and guided [you].” (93:7)',
    category: 'devotion',
    colors: {
      primary: '#f59e0b',
      secondary: '#fbbf24',
      accent: '#fde68a',
      depth: '#170f06',
      sidebar: '#0f0903',
      border: 'rgba(245, 158, 11, 0.2)',
      text: '#fffbeb',
      textMuted: '#fde68a',
      textDim: '#fcd34d'
    },
    glowColor: 'rgba(245, 158, 11, 0.35)',
    patternType: 'mashrabiya'
  },
  {
    id: 'sapphire',
    name: 'Sultani Royal Sapphire',
    arabicTitle: 'السلطاني الأزرق',
    mood: 'Night Prayers & Deep Contemplation',
    moodDescription: 'Rich Andalusian indigo twilight and celestial blues for late night Quran study.',
    reflection: '“And in part of the night, pray with it as additional [worship] for you.” (17:79)',
    category: 'focus',
    colors: {
      primary: '#38bdf8',
      secondary: '#0284c7',
      accent: '#7dd3fc',
      depth: '#061022',
      sidebar: '#030814',
      border: 'rgba(56, 189, 248, 0.2)',
      text: '#f0f9ff',
      textMuted: '#bae6fd',
      textDim: '#7dd3fc'
    },
    glowColor: 'rgba(56, 189, 248, 0.35)',
    patternType: 'star_quds'
  },
  {
    id: 'crimson',
    name: 'Velvet Kiswah Crimson',
    arabicTitle: 'كسوة الكعبة',
    mood: 'Awe, Reverence & Earnest Dua',
    moodDescription: 'Deep Kiswah velvet red and gold accents for moments of fervent supplication.',
    reflection: '“Call upon Me; I will respond to you.” (40:60)',
    category: 'devotion',
    colors: {
      primary: '#fb7185',
      secondary: '#f43f5e',
      accent: '#fda4af',
      depth: '#19050d',
      sidebar: '#0f0207',
      border: 'rgba(251, 113, 133, 0.2)',
      text: '#fff1f2',
      textMuted: '#fecdd3',
      textDim: '#fda4af'
    },
    glowColor: 'rgba(251, 113, 133, 0.35)',
    patternType: 'arabesque'
  },
  {
    id: 'purple',
    name: 'Ethereal Noor',
    arabicTitle: 'النور الأثيري',
    mood: 'Quiet Dhikr & Spiritual Elevation',
    moodDescription: 'Cosmic lavender and violet aura evoking heavenly tranquility and light.',
    reflection: '“Allah is the Light of the heavens and the earth.” (24:35)',
    category: 'focus',
    colors: {
      primary: '#a855f7',
      secondary: '#f472b6',
      accent: '#d8b4fe',
      depth: '#090314',
      sidebar: '#05010c',
      border: 'rgba(168, 85, 247, 0.2)',
      text: '#faf5ff',
      textMuted: '#d8b4fe',
      textDim: '#a855f7'
    },
    glowColor: 'rgba(168, 85, 247, 0.35)',
    patternType: 'star_quds'
  },
  {
    id: 'fajr',
    name: 'Fajr Dawn Aurora',
    arabicTitle: 'فجر الأمل',
    mood: 'Morning Barakah & Hope',
    moodDescription: 'Soft coral rose and sunrise amber capturing the blessed freshness of Fajr.',
    reflection: '“By the dawn, and [by] ten nights.” (89:1-2)',
    category: 'dawn',
    colors: {
      primary: '#fb923c',
      secondary: '#f43f5e',
      accent: '#fed7aa',
      depth: '#180a06',
      sidebar: '#100503',
      border: 'rgba(251, 146, 60, 0.22)',
      text: '#fff7ed',
      textMuted: '#ffedd5',
      textDim: '#fdba74'
    },
    glowColor: 'rgba(251, 146, 60, 0.35)',
    patternType: 'arabesque'
  },
  {
    id: 'olive',
    name: 'Olive Grove of Sham',
    arabicTitle: 'زيتون الشام',
    mood: 'Humility, Grounding & Steadfastness',
    moodDescription: 'Earthy sage, olive leaves, and desert sand inspired by the blessed lands.',
    reflection: '“Lit from a blessed tree - an olive, neither of the east nor of the west.” (24:35)',
    category: 'heritage',
    colors: {
      primary: '#84cc16',
      secondary: '#65a30d',
      accent: '#bef264',
      depth: '#0d1506',
      sidebar: '#070c03',
      border: 'rgba(132, 204, 22, 0.22)',
      text: '#f7fee7',
      textMuted: '#d9f99d',
      textDim: '#bef264'
    },
    glowColor: 'rgba(132, 204, 22, 0.35)',
    patternType: 'mashrabiya'
  },
  {
    id: 'samarkand',
    name: 'Turquoise Samarkand',
    arabicTitle: 'فيروز سمرقند',
    mood: 'Wisdom, Art & Islamic Heritage',
    moodDescription: 'Lapis lazuli and turquoise tilework of Silk Road mosques and madrasas.',
    reflection: '“Travel through the earth and observe how He began creation.” (29:20)',
    category: 'heritage',
    colors: {
      primary: '#06b6d4',
      secondary: '#0284c7',
      accent: '#67e8f9',
      depth: '#04151b',
      sidebar: '#020d12',
      border: 'rgba(6, 182, 212, 0.22)',
      text: '#ecfeff',
      textMuted: '#a5f3fc',
      textDim: '#67e8f9'
    },
    glowColor: 'rgba(6, 182, 212, 0.35)',
    patternType: 'star_quds'
  },
  {
    id: 'cordoba',
    name: 'Dusk of Cordoba',
    arabicTitle: 'أندلسيات قرطبة',
    mood: 'Historical Remembrance & Poetry',
    moodDescription: 'Terracotta arches and Andalusian plum dusk celebrating sacred architecture.',
    reflection: '“A timeless harmony of sacred geometry and divine praise.”',
    category: 'heritage',
    colors: {
      primary: '#e11d48',
      secondary: '#c026d3',
      accent: '#fda4af',
      depth: '#1a0610',
      sidebar: '#10030a',
      border: 'rgba(225, 29, 72, 0.22)',
      text: '#fff1f2',
      textMuted: '#fecdd3',
      textDim: '#fda4af'
    },
    glowColor: 'rgba(225, 29, 72, 0.35)',
    patternType: 'arabesque'
  },
  {
    id: 'aqsa',
    name: 'Al-Aqsa Sunbeam',
    arabicTitle: 'شمس الأقصى',
    mood: 'Sacred Light & Elevation',
    moodDescription: 'Radiant Dome of the Rock gold and pure ivory starlight.',
    reflection: '“Exalted is He who took His Servant by night from al-Masjid al-Haram to al-Masjid al-Aqsa.” (17:1)',
    category: 'devotion',
    colors: {
      primary: '#eab308',
      secondary: '#ca8a04',
      accent: '#fef08a',
      depth: '#151205',
      sidebar: '#0d0b02',
      border: 'rgba(234, 179, 8, 0.25)',
      text: '#fefce8',
      textMuted: '#fef08a',
      textDim: '#fde047'
    },
    glowColor: 'rgba(234, 179, 8, 0.4)',
    patternType: 'star_quds'
  },
  {
    id: 'dark',
    name: 'Midnight Obsidian',
    arabicTitle: 'الليل الهادئ',
    mood: 'Solitude & Focused Tahajjud',
    moodDescription: 'Pure deep obsidian and starlight silver for undistracted nighttime prayers.',
    reflection: '“And from the night, glorify Him and after prostration.” (50:40)',
    category: 'focus',
    colors: {
      primary: '#94a3b8',
      secondary: '#64748b',
      accent: '#cbd5e1',
      depth: '#090d12',
      sidebar: '#04070a',
      border: 'rgba(148, 163, 184, 0.18)',
      text: '#93c5fd',
      textMuted: '#60a5fa',
      textDim: '#38bdf8'
    },
    glowColor: 'rgba(148, 163, 184, 0.3)',
    patternType: 'minimal'
  }
];

export interface SpiritualMoodOption {
  id: string;
  label: string;
  arabicLabel: string;
  icon: string;
  recommendedThemeId: string;
  description: string;
  quranVerse: string;
}

export const SPIRITUAL_MOODS: SpiritualMoodOption[] = [
  {
    id: 'seeking_peace',
    label: 'Seeking Inner Peace & Calm',
    arabicLabel: 'طلب السكينة وطمأنينة القلب',
    icon: '🕊️',
    recommendedThemeId: 'emerald',
    description: 'When your heart feels overwhelmed and seeks the soothing shade of Prophetic peace.',
    quranVerse: '“Unquestionably, by the remembrance of Allah hearts are assured.” (13:28)'
  },
  {
    id: 'deep_tahajjud',
    label: 'Late Night Tahajjud & Solitude',
    arabicLabel: 'قيام الليل والمناجاة',
    icon: '🌌',
    recommendedThemeId: 'sapphire',
    description: 'For midnight conversations with the Creator in the quietest hours of the night.',
    quranVerse: '“Their sides forsake their beds, to invoke their Lord in fear and hope.” (32:16)'
  },
  {
    id: 'morning_barakah',
    label: 'Fajr Energy & Morning Barakah',
    arabicLabel: 'بركة البكور والصباح',
    icon: '🌅',
    recommendedThemeId: 'fajr',
    description: 'Invigorating dawn rays to start your day filled with gratitude and Quran.',
    quranVerse: '“And recite the Quran at dawn. Indeed, the recitation of dawn is ever witnessed.” (17:78)'
  },
  {
    id: 'earnest_dua',
    label: 'Earnest Dua & Awe of the Sacred',
    arabicLabel: 'الدعاء والتضرع والخشوع',
    icon: '🤲',
    recommendedThemeId: 'crimson',
    description: 'When pouring out your deepest desires, tears, and hopes before the Kaaba.',
    quranVerse: '“Indeed, my Lord is near and responsive.” (11:61)'
  },
  {
    id: 'quiet_dhikr',
    label: 'Quiet Dhikr & Contemplation',
    arabicLabel: 'الذكر الخفي والتأمل',
    icon: '✨',
    recommendedThemeId: 'purple',
    description: 'Celestial atmosphere for counting tasbih and meditating on Allah’s beautiful names.',
    quranVerse: '“Remember your Lord within yourself in humility and in fear.” (7:205)'
  },
  {
    id: 'gratitude_warmth',
    label: 'Warmth, Gratitude & Reflection',
    arabicLabel: 'الشكر والامتنان والدفء',
    icon: '🍂',
    recommendedThemeId: 'amber',
    description: 'Reflecting on countless blessings, family, and the gifts of sustenance.',
    quranVerse: '“If you are grateful, I will surely increase you [in favor].” (14:7)'
  },
  {
    id: 'sacred_elevation',
    label: 'Sacred Elevation & Divine Light',
    arabicLabel: 'النور والارتقاء الروحي',
    icon: '🕌',
    recommendedThemeId: 'aqsa',
    description: 'Radiant golden illumination reflecting the majesty of holy sanctuaries.',
    quranVerse: '“Allah is the Light of the heavens and the earth.” (24:35)'
  },
  {
    id: 'steadfast_humility',
    label: 'Steadfast Humility & Grounding',
    arabicLabel: 'الثبات والتواضع والصبر',
    icon: '🌿',
    recommendedThemeId: 'olive',
    description: 'Rooted like the blessed olive tree in patience, endurance, and quiet strength.',
    quranVerse: '“And seek help through patience and prayer.” (2:45)'
  }
];

// Local Storage Keys
const ACTIVE_THEME_KEY = 'app-theme';
const COLOR_MODE_KEY = 'sanctuary-color-mode';
const CUSTOM_THEMES_KEY = 'sanctuary-custom-themes';
const ACTIVE_CUSTOM_THEME_KEY = 'sanctuary-active-custom-theme-data';

export type ThemeColorMode = 'dark' | 'light';

interface ResolvedColorPalette {
  primary: string;
  secondary: string;
  accent: string;
  depth: string;
  sidebar: string;
  border: string;
  text: string;
  textMuted: string;
  textDim: string;
  onPrimary: string;
  // Creative Light Mode atmospheric & surface tokens
  surface?: string;
  surfaceMuted?: string;
  gold?: string;
  goldSoft?: string;
  glow1?: string;
  glow2?: string;
  accentSoft?: string;
  patternColor?: string;
}

/**
 * Curated Sunlit Sanctuary Daylight Palettes
 * Warm architectural layering, crisp porcelain cards, subtle antique-brass accents,
 * and WCAG-AA readable ink so Light Mode feels crafted and alive across every theme.
 */
const ANDALUSIAN_IVORY_LIGHT: ResolvedColorPalette = {
  primary: '#046c4e',       // Deep sanctuary emerald
  secondary: '#141e2b',     // Warm slate-obsidian ink
  accent: '#059669',        // Luminous oasis emerald
  depth: '#f6f2e9',         // Sunlit limestone ivory canvas
  sidebar: '#ebe4d6',       // Warm travertine sidebar & chrome
  border: 'rgba(20, 30, 43, 0.11)',
  text: '#141e2b',          // Crisp rich ink
  textMuted: '#3b4a5b',     // Readable supporting slate
  textDim: '#525f6f',       // Accessible subtle caption ink (WCAG AA)
  onPrimary: '#ffffff',
  surface: '#fffdfa',
  surfaceMuted: '#f0eadf',
  gold: '#865700',
  goldSoft: 'rgba(180, 130, 38, 0.12)',
  glow1: 'rgba(217, 164, 65, 0.14)',
  glow2: 'rgba(4, 120, 87, 0.10)',
  accentSoft: 'rgba(4, 108, 78, 0.09)',
  patternColor: '#046c4e',
};

const COASTAL_CERAMIC_LIGHT: ResolvedColorPalette = {
  primary: '#0b5f6e',       // Deep Aegean ceramic teal
  secondary: '#102030',     // Deep harbor ink
  accent: '#0e7490',        // Clear tilework cyan-teal
  depth: '#eff5f7',         // Cool Silk-Road mist canvas
  sidebar: '#e1ecef',       // Ceramic tide sidebar
  border: 'rgba(16, 32, 48, 0.10)',
  text: '#102030',
  textMuted: '#3b4f61',
  textDim: '#5b6f82',
  onPrimary: '#ffffff',
  surface: '#fcfeff',
  surfaceMuted: '#e7f0f3',
  gold: '#9a6700',
  goldSoft: 'rgba(180, 130, 38, 0.11)',
  glow1: 'rgba(14, 116, 144, 0.13)',
  glow2: 'rgba(217, 164, 65, 0.10)',
  accentSoft: 'rgba(11, 95, 110, 0.09)',
  patternColor: '#0b5f6e',
};

const DAWN_LINEN_LIGHT: ResolvedColorPalette = {
  primary: '#066e56',       // Grounded emerald-cedar
  secondary: '#241a1d',     // Warm espresso-slate ink
  accent: '#b45309',        // Soft sunrise amber
  depth: '#faf3ed',         // Sunlit dawn linen canvas
  sidebar: '#f0e4da',       // Blush-sand architectural rail
  border: 'rgba(36, 26, 29, 0.10)',
  text: '#241a1d',
  textMuted: '#544348',
  textDim: '#715d63',
  onPrimary: '#ffffff',
  surface: '#fffcfa',
  surfaceMuted: '#f3e9e0',
  gold: '#a16207',
  goldSoft: 'rgba(217, 119, 6, 0.12)',
  glow1: 'rgba(244, 140, 96, 0.16)',
  glow2: 'rgba(217, 164, 65, 0.12)',
  accentSoft: 'rgba(6, 110, 86, 0.09)',
  patternColor: '#b45309',
};

const GARNET_ARCH_LIGHT: ResolvedColorPalette = {
  primary: '#8c2d4b',       // Refined Cordoba garnet
  secondary: '#22181c',     // Deep plum-charcoal ink
  accent: '#be123c',        // Rich rosewood highlight
  depth: '#f9f2f2',         // Soft rose-limestone canvas
  sidebar: '#efe2e3',       // Muted terracotta-stone sidebar
  border: 'rgba(34, 24, 28, 0.10)',
  text: '#22181c',
  textMuted: '#523e44',
  textDim: '#6e5860',
  onPrimary: '#ffffff',
  surface: '#fffcfc',
  surfaceMuted: '#f2e8e9',
  gold: '#9a6700',
  goldSoft: 'rgba(180, 130, 38, 0.12)',
  glow1: 'rgba(190, 24, 93, 0.10)',
  glow2: 'rgba(217, 164, 65, 0.13)',
  accentSoft: 'rgba(140, 45, 75, 0.09)',
  patternColor: '#8c2d4b',
};

const RAWDAH_SAGE_LIGHT: ResolvedColorPalette = {
  primary: '#046c4e',       // Rich Rawdah emerald
  secondary: '#122019',     // Deep cypress ink
  accent: '#15803d',        // Fresh olive-leaf green
  depth: '#f1f6f1',         // Serene garden daylight canvas
  sidebar: '#e2ece3',       // Soft sage-stone sidebar
  border: 'rgba(18, 32, 25, 0.11)',
  text: '#122019',          // Deep cypress ink (>14:1 contrast)
  textMuted: '#34493f',     // Crisp muted cypress (>8.8:1 contrast)
  textDim: '#4d6257',       // Accessible caption ink (>5.7:1 even on sidebar)
  onPrimary: '#ffffff',
  surface: '#fbfdfb',       // Pure whisper-sage porcelain cards
  surfaceMuted: '#e6efe7',  // Soft recessed sage well
  gold: '#7a5c12',          // Antique brass (>5.3:1 contrast on daylight sage)
  goldSoft: 'rgba(180, 140, 38, 0.12)',
  glow1: 'rgba(4, 108, 78, 0.10)',
  glow2: 'rgba(165, 130, 38, 0.09)',
  accentSoft: 'rgba(4, 108, 78, 0.09)',
  patternColor: '#046c4e',
};

const TWILIGHT_PEARL_LIGHT: ResolvedColorPalette = {
  primary: '#4f3585',       // Royal plum-indigo
  secondary: '#1b152a',     // Midnight-plum ink
  accent: '#6d28d9',        // Luminous violet
  depth: '#f4f1f9',         // Iridescent pearl canvas
  sidebar: '#e7e1f1',       // Lavender-ash rail
  border: 'rgba(27, 21, 42, 0.10)',
  text: '#1b152a',
  textMuted: '#4a4160',
  textDim: '#675c7f',
  onPrimary: '#ffffff',
  surface: '#fdfcff',
  surfaceMuted: '#ece7f5',
  gold: '#9b701d',
  goldSoft: 'rgba(180, 130, 38, 0.11)',
  glow1: 'rgba(124, 58, 237, 0.12)',
  glow2: 'rgba(217, 164, 65, 0.10)',
  accentSoft: 'rgba(79, 53, 133, 0.09)',
  patternColor: '#4f3585',
};

const LIGHT_MODE_OVERRIDES: Record<string, ResolvedColorPalette> = {
  light_cool: COASTAL_CERAMIC_LIGHT,
  light_dawn: DAWN_LINEN_LIGHT,
  aloha: ANDALUSIAN_IVORY_LIGHT,
  aloha_calendar: ANDALUSIAN_IVORY_LIGHT,
  emerald: RAWDAH_SAGE_LIGHT,
  amber: {
    ...ANDALUSIAN_IVORY_LIGHT,
    primary: '#9a5b04',
    accent: '#b45309',
    depth: '#f8f3ea',
    sidebar: '#eee5d5',
    surfaceMuted: '#f1e9db',
    glow1: 'rgba(217, 119, 6, 0.16)',
    glow2: 'rgba(180, 130, 38, 0.13)',
    accentSoft: 'rgba(154, 91, 4, 0.09)',
    patternColor: '#9a5b04',
  },
  sapphire: {
    ...COASTAL_CERAMIC_LIGHT,
    primary: '#1d4f8a',
    accent: '#0369a1',
    glow1: 'rgba(29, 79, 138, 0.12)',
    glow2: 'rgba(14, 165, 233, 0.11)',
    accentSoft: 'rgba(29, 79, 138, 0.09)',
    patternColor: '#1d4f8a',
  },
  crimson: GARNET_ARCH_LIGHT,
  purple: TWILIGHT_PEARL_LIGHT,
  fajr: DAWN_LINEN_LIGHT,
  olive: {
    ...RAWDAH_SAGE_LIGHT,
    primary: '#3f6212',
    accent: '#4d7c0f',
    depth: '#f4f6ee',
    sidebar: '#e8ece0',
    surfaceMuted: '#ebeede',
    glow1: 'rgba(101, 163, 13, 0.13)',
    glow2: 'rgba(202, 164, 64, 0.12)',
    accentSoft: 'rgba(63, 98, 18, 0.09)',
    patternColor: '#3f6212',
  },
  samarkand: COASTAL_CERAMIC_LIGHT,
  cordoba: GARNET_ARCH_LIGHT,
  aqsa: {
    ...ANDALUSIAN_IVORY_LIGHT,
    primary: '#046c4e',
    glow1: 'rgba(234, 179, 8, 0.18)',
    glow2: 'rgba(4, 108, 78, 0.11)',
  },
  dark: ANDALUSIAN_IVORY_LIGHT,
};

const DARK_MODE_OVERRIDES_FOR_LIGHT_THEMES: Record<string, Partial<ResolvedColorPalette>> = {
  light_cool: {
    primary: '#10b981',
    secondary: '#38bdf8',
    accent: '#34d399',
    depth: '#061311',
    sidebar: '#030c0b',
    border: 'rgba(16, 185, 129, 0.22)',
    text: '#93c5fd',
    textMuted: '#60a5fa',
    textDim: '#38bdf8',
  },
  light_dawn: {
    primary: '#f59e0b',
    secondary: '#fb923c',
    accent: '#fde68a',
    depth: '#171007',
    sidebar: '#0e0903',
    border: 'rgba(245, 158, 11, 0.22)',
    text: '#93c5fd',
    textMuted: '#60a5fa',
    textDim: '#38bdf8',
  },
};

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = String(hex || '').trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b) ? null : [r, g, b];
  }
  return null;
}

function getRelativeLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0.5;
  const [r, g, b] = rgb.map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function darkenHexForLightSurface(hex: string, factor: number = 0.68): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#047857';
  const lum = getRelativeLuminance(hex);
  if (lum < 0.24) return hex;
  const [r, g, b] = rgb.map((v) => Math.max(0, Math.min(255, Math.round(v * factor))));
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function mixHex(hexA: string, hexB: string, weightA: number): string {
  const rgbA = hexToRgb(hexA);
  const rgbB = hexToRgb(hexB);
  if (!rgbA || !rgbB) return hexB;
  const wA = Math.max(0, Math.min(1, weightA));
  const wB = 1 - wA;
  const r = Math.round(rgbA[0] * wA + rgbB[0] * wB);
  const g = Math.round(rgbA[1] * wA + rgbB[1] * wB);
  const b = Math.round(rgbA[2] * wA + rgbB[2] * wB);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

function getContrastOnColor(hex: string, mode: ThemeColorMode = 'dark'): string {
  if (mode === 'light') {
    return getRelativeLuminance(hex) > 0.36 ? '#0f172a' : '#f8fafc';
  }
  return getRelativeLuminance(hex) > 0.36 ? '#073763' : '#bae6fd';
}

export class ThemeService {
  static getColorMode(): ThemeColorMode {
    if (typeof localStorage === 'undefined') return 'light';
    const saved = localStorage.getItem(COLOR_MODE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return 'light';
  }

  static setColorMode(mode: ThemeColorMode): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(COLOR_MODE_KEY, mode);
    }
    const activeTheme = this.getActiveTheme();
    const customConfig = activeTheme === 'custom' ? this.getActiveCustomThemeData() : undefined;
    this.applyTheme(activeTheme, customConfig, mode);
  }

  static toggleColorMode(): ThemeColorMode {
    const next: ThemeColorMode = this.getColorMode() === 'dark' ? 'light' : 'dark';
    this.setColorMode(next);
    return next;
  }

  static getResolvedThemeColors(
    themeId: string,
    mode: ThemeColorMode,
    customConfig?: CustomThemeConfig | null
  ): ResolvedColorPalette {
    if (themeId === 'custom' && customConfig) {
      if (mode === 'light') {
        const lightPrimary = darkenHexForLightSurface(customConfig.primary, 0.56);
        const lightAccent = darkenHexForLightSurface(customConfig.accent, 0.62);
        const lightCanvas = mixHex(customConfig.primary, '#f8f5ef', 0.055);
        const lightSidebar = mixHex(customConfig.primary, '#efe9df', 0.085);
        const lightMuted = mixHex(customConfig.primary, '#f1ece2', 0.07);
        const rgb = hexToRgb(lightPrimary) || [4, 108, 78];
        return {
          ...ANDALUSIAN_IVORY_LIGHT,
          primary: lightPrimary,
          accent: lightAccent,
          depth: lightCanvas,
          sidebar: lightSidebar,
          surfaceMuted: lightMuted,
          glow1: `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.13)`,
          glow2: 'rgba(217, 164, 65, 0.12)',
          accentSoft: `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.09)`,
          patternColor: lightPrimary,
          onPrimary: '#ffffff',
        };
      }
      return {
        primary: customConfig.primary,
        secondary: customConfig.secondary,
        accent: customConfig.accent,
        depth: customConfig.depth,
        sidebar: customConfig.sidebar,
        border: `${customConfig.primary}33`,
        text: '#93c5fd',
        textMuted: '#60a5fa',
        textDim: '#38bdf8',
        onPrimary: getContrastOnColor(customConfig.primary, 'dark'),
      };
    }

    const preset = CURATED_THEMES.find((t) => t.id === themeId) || CURATED_THEMES[2];
    if (mode === 'light') {
      const override = LIGHT_MODE_OVERRIDES[preset.id] || ANDALUSIAN_IVORY_LIGHT;
      return {
        ...ANDALUSIAN_IVORY_LIGHT,
        ...override,
        onPrimary: '#ffffff',
      };
    }

    const darkOverride = DARK_MODE_OVERRIDES_FOR_LIGHT_THEMES[preset.id];
    const primary = darkOverride?.primary || preset.colors.primary;
    return {
      primary,
      secondary: darkOverride?.secondary || preset.colors.secondary,
      accent: darkOverride?.accent || preset.colors.accent,
      depth: darkOverride?.depth || preset.colors.depth,
      sidebar: darkOverride?.sidebar || preset.colors.sidebar,
      border: darkOverride?.border || preset.colors.border,
      text: darkOverride?.text || '#93c5fd',
      textMuted: darkOverride?.textMuted || '#60a5fa',
      textDim: darkOverride?.textDim || '#38bdf8',
      onPrimary: getContrastOnColor(primary),
    };
  }

  /**
   * Apply Theme to DOM and dynamically set CSS variables
   */
  static applyTheme(
    themeId: string,
    customConfig?: CustomThemeConfig | null,
    explicitMode?: ThemeColorMode
  ): void {
    if (typeof document === 'undefined') return;

    const mode: ThemeColorMode = explicitMode || this.getColorMode();
    localStorage.setItem(ACTIVE_THEME_KEY, themeId);
    localStorage.setItem(COLOR_MODE_KEY, mode);

    const root = document.documentElement;
    root.setAttribute('data-theme', themeId);
    root.setAttribute('data-color-mode', mode);
    root.style.colorScheme = mode;

    if (mode === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }

    if (themeId === 'custom' && customConfig) {
      localStorage.setItem(ACTIVE_CUSTOM_THEME_KEY, JSON.stringify(customConfig));
    }

    const resolved = this.getResolvedThemeColors(themeId, mode, customConfig);
    root.style.setProperty('--color-brand-primary', resolved.primary);
    root.style.setProperty('--color-brand-secondary', resolved.secondary);
    root.style.setProperty('--color-brand-accent', resolved.accent);
    root.style.setProperty('--color-brand-depth', resolved.depth);
    root.style.setProperty('--color-brand-sidebar', resolved.sidebar);
    root.style.setProperty('--color-brand-border', resolved.border);
    root.style.setProperty('--color-app-text', resolved.text);
    root.style.setProperty('--color-app-text-muted', resolved.textMuted);
    root.style.setProperty('--color-app-text-dim', resolved.textDim);
    root.style.setProperty('--color-on-primary', resolved.onPrimary);
    root.style.setProperty('--light-surface', resolved.surface || '#fffdfa');
    root.style.setProperty('--light-surface-muted', resolved.surfaceMuted || '#f0eadf');
    root.style.setProperty('--light-gold', resolved.gold || '#9a6700');
    root.style.setProperty('--light-gold-soft', resolved.goldSoft || 'rgba(180, 130, 38, 0.12)');
    root.style.setProperty('--light-glow-1', resolved.glow1 || 'rgba(217, 164, 65, 0.16)');
    root.style.setProperty('--light-glow-2', resolved.glow2 || 'rgba(4, 120, 87, 0.11)');
    root.style.setProperty('--light-accent-soft', resolved.accentSoft || 'rgba(4, 108, 78, 0.09)');
    root.style.setProperty('--light-pattern-color', resolved.patternColor || resolved.primary);
    root.style.setProperty('--color-polar-night', '#141e2b');
    root.style.setProperty('--color-polar-night-soft', '#2b394a');
    root.style.setProperty('--color-frost-white', '#fffdfa');
    root.style.setProperty('--color-aurora-green', '#046c4e');
    root.style.setProperty('--color-aurora-bright', '#059669');

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', resolved.depth);
    }

    if (root.classList.contains('cap-maplibre-native-active')) {
      try {
        (window as any).AndroidAudioBridge?.setNativeWindowBackground?.(
          mode === 'light' ? resolved.depth : resolved.depth
        );
      } catch {}
    }

    // Dispatch global event for instant reactivity across all views
    window.dispatchEvent(
      new CustomEvent('app_theme_changed', {
        detail: {
          theme: themeId,
          colorMode: mode,
          customConfig: customConfig || null,
        },
      })
    );
  }

  /**
   * Get Active Theme ID
   */
  static getActiveTheme(): string {
    if (typeof localStorage === 'undefined') return 'emerald';
    return localStorage.getItem(ACTIVE_THEME_KEY) || 'emerald';
  }

  /**
   * Get Saved Custom Themes
   */
  static getSavedCustomThemes(): CustomThemeConfig[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const saved = localStorage.getItem(CUSTOM_THEMES_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }

  /**
   * Save a new Custom Theme
   */
  static saveCustomTheme(config: CustomThemeConfig): void {
    const existing = this.getSavedCustomThemes();
    const updated = [config, ...existing.filter(t => t.id !== config.id)];
    localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(updated));
  }

  /**
   * Delete a Custom Theme
   */
  static deleteCustomTheme(id: string): void {
    const existing = this.getSavedCustomThemes();
    const updated = existing.filter(t => t.id !== id);
    localStorage.setItem(CUSTOM_THEMES_KEY, JSON.stringify(updated));
  }

  /**
   * Get Active Custom Theme Data
   */
  static getActiveCustomThemeData(): CustomThemeConfig | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      const saved = localStorage.getItem(ACTIVE_CUSTOM_THEME_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }

  /**
   * Get Theme by ID
   */
  static getThemeById(id: string): SpiritualTheme | undefined {
    return CURATED_THEMES.find(t => t.id === id);
  }

  /**
   * Typography & Font Style Management
   */
  static applyFontStyle(styleId: string): void {
    if (typeof document === 'undefined') return;
    const preset = FONT_STYLE_PRESETS.find(f => f.id === styleId) || FONT_STYLE_PRESETS[0];
    localStorage.setItem('sanctuary_font_style', preset.id);
    document.documentElement.setAttribute('data-font-style', preset.id);

    const root = document.documentElement;
    root.style.setProperty('--font-sans', preset.fontSans);
    root.style.setProperty('--font-display', preset.fontDisplay);
    root.style.setProperty('--font-serif', preset.fontSerif);
    root.style.setProperty('--font-arabic', preset.fontArabic);
    root.style.setProperty('--font-mono', preset.fontMono);

    window.dispatchEvent(new CustomEvent('font_style_changed', { 
      detail: { fontStyle: preset.id, config: preset } 
    }));
  }

  static getActiveFontStyle(): string {
    if (typeof localStorage === 'undefined') return 'modern_sanctum';
    return localStorage.getItem('sanctuary_font_style') || 'modern_sanctum';
  }

  static applyArabicFont(arabicFontId: string): void {
    if (typeof document === 'undefined') return;
    const option = ARABIC_FONT_OPTIONS.find(a => a.id === arabicFontId) || ARABIC_FONT_OPTIONS[0];
    localStorage.setItem('sanctuary_arabic_font', option.id);
    document.documentElement.setAttribute('data-arabic-font', option.id);
    document.documentElement.style.setProperty('--font-arabic', option.fontFamily);

    window.dispatchEvent(new CustomEvent('arabic_font_changed', { 
      detail: { arabicFont: option.id, fontFamily: option.fontFamily } 
    }));
  }

  static getActiveArabicFont(): string {
    if (typeof localStorage === 'undefined') return 'amiri_quran';
    return localStorage.getItem('sanctuary_arabic_font') || 'amiri_quran';
  }

  static applyFontSize(size: 'compact' | 'standard' | 'comfort' | 'grand'): void {
    if (typeof document === 'undefined') return;
    localStorage.setItem('sanctuary_font_size', size);
    document.documentElement.setAttribute('data-font-size', size);

    const scaleMap: Record<string, { px: string; factor: string }> = {
      compact: { px: '15px', factor: '0.94' },
      standard: { px: '16px', factor: '1' },
      comfort: { px: '18px', factor: '1.125' },
      grand: { px: '20px', factor: '1.25' }
    };
    const chosen = scaleMap[size] || scaleMap.standard;
    document.documentElement.style.fontSize = chosen.px;
    document.documentElement.style.setProperty('--app-content-scale', chosen.factor);

    window.dispatchEvent(new CustomEvent('font_size_changed', { 
      detail: { fontSize: size } 
    }));
  }

  static getActiveFontSize(): 'compact' | 'standard' | 'comfort' | 'grand' {
    if (typeof localStorage === 'undefined') return 'standard';
    return (localStorage.getItem('sanctuary_font_size') as any) || 'standard';
  }
}

export interface FontStyleOption {
  id: string;
  name: string;
  arabicName: string;
  tag: string;
  description: string;
  fontSans: string;
  fontDisplay: string;
  fontSerif: string;
  fontArabic: string;
  fontMono: string;
  badgeBg: string;
  sampleEn: string;
  sampleAr: string;
  iconName?: string;
}

export const FONT_STYLE_PRESETS: FontStyleOption[] = [
  {
    id: 'modern_sanctum',
    name: 'Modern Sanctum (Default)',
    arabicName: 'الحرم العصري',
    tag: 'Modern & Clean',
    description: 'Crisp geometric humanist typeface paired with modern Quranic calligraphy for superior mobile clarity.',
    fontSans: "'Plus Jakarta Sans', 'Outfit', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
    fontDisplay: "'Outfit', 'Plus Jakarta Sans', system-ui, sans-serif",
    fontSerif: "'Playfair Display', 'Cinzel', serif",
    fontArabic: "'Amiri Quran', 'Amiri', 'Scheherazade New', 'Noto Naskh Arabic', serif",
    fontMono: "'JetBrains Mono', monospace",
    badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    sampleEn: 'Peace & Tranquility in Daily Worship',
    sampleAr: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'
  },
  {
    id: 'sacred_medina',
    name: 'Sacred Medina (Classical)',
    arabicName: 'المدينة المنورة',
    tag: 'Spiritual & Traditional',
    description: 'Classical literary serif with authentic Ottoman and Madinah Mushaf Arabic calligraphy script.',
    fontSans: "'Amiri', 'Noto Naskh Arabic', 'Plus Jakarta Sans', Georgia, serif",
    fontDisplay: "'Cinzel', 'Playfair Display', serif",
    fontSerif: "'Cinzel', 'Playfair Display', Georgia, serif",
    fontArabic: "'Amiri Quran', 'Amiri', serif",
    fontMono: "'JetBrains Mono', monospace",
    badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    sampleEn: 'In Remembrance of Allah Hearts Find Rest',
    sampleAr: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ'
  },
  {
    id: 'royal_heritage',
    name: 'Royal Heritage (Imperial)',
    arabicName: 'التراث السلطاني',
    tag: 'Majestic & Editorial',
    description: 'High-contrast luxury serif display font with Scheherazade calligraphy for noble presence.',
    fontSans: "'Playfair Display', 'Cormorant Garamond', 'Plus Jakarta Sans', Georgia, serif",
    fontDisplay: "'Cinzel', 'Playfair Display', serif",
    fontSerif: "'Cinzel', 'Cormorant Garamond', Georgia, serif",
    fontArabic: "'Scheherazade New', 'Amiri', serif",
    fontMono: "'JetBrains Mono', monospace",
    badgeBg: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    sampleEn: 'Majesty, Divine Light & Eternal Reverence',
    sampleAr: 'اللَّهُ نُورُ السَّمَاوَاتِ وَالْأَرْضِ'
  },
  {
    id: 'minimal_noor',
    name: 'Minimal Noor (Contemporary)',
    arabicName: 'النور النقي',
    tag: 'Minimal & Focus',
    description: 'Ultra-sleek, distraction-free modern typography designed for contemplative focus.',
    fontSans: "'Outfit', 'Alexandria', 'Plus Jakarta Sans', sans-serif",
    fontDisplay: "'Outfit', 'Alexandria', sans-serif",
    fontSerif: "'Playfair Display', serif",
    fontArabic: "'Noto Naskh Arabic', 'Tajawal', 'Amiri', serif",
    fontMono: "'JetBrains Mono', monospace",
    badgeBg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
    sampleEn: 'Clarity, Barakah and Daily Reflection',
    sampleAr: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً'
  },
  {
    id: 'alexandria_modern',
    name: 'Alexandria Geometric',
    arabicName: 'الإسكندرية المعاصرة',
    tag: 'Contemporary Arabic',
    description: 'Distinctive contemporary Arabic geometric typography with sleek modern proportions.',
    fontSans: "'Alexandria', 'Tajawal', 'Plus Jakarta Sans', sans-serif",
    fontDisplay: "'Alexandria', 'Outfit', sans-serif",
    fontSerif: "'Playfair Display', serif",
    fontArabic: "'Alexandria', 'Tajawal', 'Noto Naskh Arabic', sans-serif",
    fontMono: "'JetBrains Mono', monospace",
    badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
    sampleEn: 'Illuminated Path & Spiritual Awakening',
    sampleAr: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ'
  },
  {
    id: 'obsidian_mono',
    name: 'Obsidian Precision (Mono)',
    arabicName: 'البيان المحكم',
    tag: 'Precise & Structured',
    description: 'Technical monospace styling for seekers who value tabular prayer precision and clean metrics.',
    fontSans: "'JetBrains Mono', 'Plus Jakarta Sans', monospace",
    fontDisplay: "'JetBrains Mono', sans-serif",
    fontSerif: "'Playfair Display', serif",
    fontArabic: "'Amiri', 'Noto Naskh Arabic', serif",
    fontMono: "'JetBrains Mono', monospace",
    badgeBg: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
    sampleEn: 'Fajr 05:12 • Dhuhr 12:45 • Maghrib 18:30',
    sampleAr: 'وَأَقِمِ الصَّلَاةَ لِذِكْرِي'
  }
];

export interface ArabicFontOption {
  id: string;
  name: string;
  arabicName: string;
  fontFamily: string;
  style: string;
  sample: string;
}

export const ARABIC_FONT_OPTIONS: ArabicFontOption[] = [
  {
    id: 'amiri_quran',
    name: 'Amiri Quran',
    arabicName: 'أميري مصحف',
    fontFamily: "'Amiri Quran', 'Amiri', serif",
    style: 'Madinah Mushaf Classical',
    sample: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'
  },
  {
    id: 'noto_naskh',
    name: 'Noto Naskh Arabic',
    arabicName: 'خط النسخ العربي',
    fontFamily: "'Noto Naskh Arabic', serif",
    style: 'Crisp Digital Naskh',
    sample: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ'
  },
  {
    id: 'scheherazade',
    name: 'Scheherazade New',
    arabicName: 'شهرزاد التراثية',
    fontFamily: "'Scheherazade New', 'Amiri', serif",
    style: 'Classical Ottoman & Indo-Pak',
    sample: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ'
  },
  {
    id: 'alexandria',
    name: 'Alexandria',
    arabicName: 'الإسكندرية الحديث',
    fontFamily: "'Alexandria', sans-serif",
    style: 'Modern Geometric Display',
    sample: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ'
  },
  {
    id: 'tajawal',
    name: 'Tajawal',
    arabicName: 'خط تجوال الأنيق',
    fontFamily: "'Tajawal', sans-serif",
    style: 'Clean Contemporary Sans',
    sample: 'مَالِكِ يَوْمِ الدِّينِ'
  }
];

export interface FontSizeOption {
  id: 'compact' | 'standard' | 'comfort' | 'grand';
  label: string;
  scale: string;
  description: string;
}

export const FONT_SIZE_OPTIONS: FontSizeOption[] = [
  { id: 'compact', label: 'Compact', scale: '90%', description: 'Dense & high information density' },
  { id: 'standard', label: 'Standard', scale: '100%', description: 'Default balanced proportions' },
  { id: 'comfort', label: 'Comfort', scale: '112%', description: 'Relaxed reading & larger touch targets' },
  { id: 'grand', label: 'Grand', scale: '125%', description: 'Maximum legibility & high readability' }
];
