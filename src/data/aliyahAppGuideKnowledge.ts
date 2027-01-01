export interface AppGuideEntry {
  id: string;
  category: 'Find a Section' | 'How To' | 'How It Works' | 'Smooth Running' | 'Troubleshooting';
  title: string;
  keywords: string[];
  answer: string;
  steps?: string[];
  navTarget?: {
    tab: string;
    extra?: Record<string, any>;
    label: string;
  };
}

export const QUICK_GUIDE_PROMPTS: string[] = [
  'How do I post on NoorTalk?',
  'How do I become a seller?',
  'How does Firdaus Charity work?',
  'How to use Habibi Chat',
  'Activate Ramadan Mode',
  'Fix mic in Aliyah Memorise',
];

export const ALIYAH_APP_GUIDE_ENTRIES: AppGuideEntry[] = [
  {
    id: 'post-noortalk',
    category: 'How To',
    title: 'How to Post on NoorTalk & Habibi Reels',
    keywords: [
      'noortalk', 'noor talk', 'post', 'posting', 'create post', 'feed', 'share post',
      'story', 'stories', 'poll', 'hashtag', 'hashtags', 'photo', 'filter', 'privacy',
      'upload', 'publish', 'community post', 'reels', 'habibis', 'habibi reels', 'video'
    ],
    answer:
      'You can share reflections, duas, images, filters, and polls directly in NoorTalk, and switch to Habibis for vertical Reels.',
    steps: [
      'Open NoorTalk from the navigation menu.',
      'Tap "Create Post" at the top of the Stream bar.',
      'Choose a template or feeling, write your message, pick a topic and hashtags, or attach a photo with optional filters or a poll.',
      'Set privacy to Public or Friends, then tap Post to publish.',
      'Tap the "Habibis" tab beside "Stream" to watch short Reels.',
    ],
    navTarget: { tab: 'noortalk', label: 'Open NoorTalk' },
  },
  {
    id: 'become-seller',
    category: 'How To',
    title: 'How to Become a Seller on Habibi Market',
    keywords: [
      'seller', 'become a seller', 'become seller', 'sell', 'selling', 'market seller',
      'post product', 'add product', 'list item', 'listing', 'store', 'store profile',
      'onboarding', 'seller onboarding', 'vendor', 'merchant', 'shop', 'open store', 'start selling'
    ],
    answer:
      'Selling on Habibi Market follows a quick 3-step verified setup so buyers trust every listing:',
    steps: [
      'Open Habibi Market from the navigation menu.',
      'Tap the gold button at the top right — it says "Become a Seller" if you still need active Premium eligibility.',
      'Once eligible, tap "Seller Onboarding" and complete the short store questionnaire (store name, WhatsApp contact, dispatch city, delivery times, and return policy).',
      'After saving, the button changes to "Post Product" and you get your own Store Profile to list and manage items.',
    ],
    navTarget: { tab: 'market', label: 'Open Habibi Market' },
  },
  {
    id: 'buy-habibi-market',
    category: 'How To',
    title: 'Browsing, Buying & Noor Coins in Habibi Market',
    keywords: [
      'buy', 'buying', 'market', 'marketplace', 'order', 'cart', 'noor coins',
      'coins', 'coin shop', 'hasanat exchange', 'report listing', 'halal market', 'purchase'
    ],
    answer:
      'Browse halal products by category, contact sellers directly, or exchange Hasanat for Noor Coins inside the Market.',
    steps: [
      'Open Market and browse aisles or search for an item.',
      'Tap any product card to check seller delivery info, countries served, and message or unlock details.',
      'Tap the Hasanat strip at the top to open the Coin Shop and exchange Hasanat for Noor Coins.',
      'Use the flag/report option on any listing if something looks inaccurate.',
    ],
    navTarget: { tab: 'market', label: 'Open Habibi Market' },
  },
  {
    id: 'habibi-chat',
    category: 'How To',
    title: 'How to Use Habibi Chat (DMs, Groups & Voice Notes)',
    keywords: [
      'habibi chat', 'chat', 'message', 'messages', 'dm', 'direct message', 'group',
      'create group', 'channel', 'voice note', 'audio message', 'requests', 'chat request',
      'explore chat', 'forward', 'search chat', 'friends', 'inbox', 'talk'
    ],
    answer:
      'Habibi Chat lets you send private messages, accept chat requests, join community groups, and record voice notes.',
    steps: [
      'Open Habibi Chat from the menu or bottom/side navigation.',
      'Use the 3 tabs at the top: "Chats" (active conversations), "Explore" (public rooms & members), and "Requests" (pending invites).',
      'Tap the "+" button in the sidebar header to create a new group or channel (Community, Quran, Business, or Charity).',
      'Inside a chat, use the mic icon for voice notes, the search icon to find messages, or tap a message to forward it.',
    ],
    navTarget: { tab: 'chat', label: 'Open Habibi Chat' },
  },
  {
    id: 'firdaus-charity',
    category: 'How It Works',
    title: 'How Firdaus Charity Actually Works',
    keywords: [
      'firdaus', 'firdaws', 'charity', 'donate', 'donation', 'sadaqah', 'zakat charity',
      'jariyah', 'lillah', 'paytrust', 'momo', 'mtn', 'airtel', 'bank transfer', 'water',
      'orphan', 'food parcel', 'verified', 'transparent', 'stewardship', 'relief', 'how firdaus works'
    ],
    answer:
      'Firdaus Charity Organisation is our verified humanitarian partner supporting clean water boreholes, orphan tuition, food parcels, medical aid, and masjid support.',
    steps: [
      'Stewardship split: 88% goes to direct humanitarian relief, 7% to local logistics & field delivery, and 5% to verification & donor reporting.',
      'Pick a specific campaign or "Where Most Needed — General Relief Fund", then choose your intention (Sadaqah, Zakat, Jariyah, or Lillah).',
      'Pay via PayTrust (card/online), MTN MoMo, Airtel Money, Bank/SWIFT, or Noor Coins (Noor Coin gifts also award +100 Hasanat).',
      'You get a receipt after donating, plus live field photo updates and direct community access via "Open Group Chat".',
    ],
    navTarget: { tab: 'firdaus-charity', label: 'Open Firdaus Charity' },
  },
  {
    id: 'activate-ramadan',
    category: 'How To',
    title: 'How to Activate Ramadan Mode (Not Preview)',
    keywords: [
      'ramadan', 'activate', 'enable', 'turn on', 'preview', 'mode', 'fasting',
      'lantern', 'lanterns', 'clock', 'sanctuary clock', 'start ramadan', 'real'
    ],
    answer:
      'Activating Ramadan Mode switches the Sanctuary Clock to the twilight crescent & hanging lanterns design and unlocks the full Ramadan Hub.',
    steps: [
      'Open Settings from the menu.',
      'Expand the Ramadan Mode dropdown.',
      'Turn on "Activate Ramadan Mode" — avoid tapping "Preview" if you want full active mode.',
      'Go back Home to see the twilight sapphire clock with hanging lanterns and the fasting tracker.',
    ],
    navTarget: { tab: 'ramadan', label: 'Open Ramadan Hub' },
  },
  {
    id: 'ramadan-offline-center',
    category: 'Find a Section',
    title: 'Ramadan Offline Notification Center',
    keywords: [
      'offline', 'notification center', 'ramadan notifications', 'suhoor',
      'imsak', 'iftar', 'taraweeh', 'offline center', 'no internet', 'everyday'
    ],
    answer:
      'The Offline Notification Center runs without internet to organize your daily Ramadan reminders, intentions, and du’as.',
    steps: [
      'Open Ramadan Hub and tap the "Offline Center" tab.',
      'Expand any dropdown you need (they stay closed until you open them).',
      'Tap "Sync Local Alarms" once while times are loaded so alerts stay saved offline.',
    ],
    navTarget: { tab: 'ramadan', label: 'Open Ramadan Hub' },
  },
  {
    id: 'prayer-times-20min',
    category: 'How To',
    title: 'Prayer Times & 20-Minute Post-Prayer Reminders',
    keywords: [
      'prayer', 'prayers', '20', 'twenty', '20 minute', '20min', 'reminder',
      'reminders', 'have you prayed', 'adhan', 'athan', 'salah', 'notification', 'notifications'
    ],
    answer:
      'Prayer Times manages your GPS schedule, Adhan calls, and the 20-minute "Have you prayed?" notifications.',
    steps: [
      'Go to Resources → Prayer Times (or tap the prayer console on Home).',
      'Open the reminders dropdown to toggle Adhan calls and 20-minute post-prayer alerts.',
      'Allow notifications and set Android Battery usage to "Unrestricted" so reminders fire reliably.',
    ],
    navTarget: { tab: 'prayers', label: 'Open Prayer Times' },
  },
  {
    id: 'tahajjud-alarm',
    category: 'How To',
    title: 'Tahajjud Night Alarm (Calm Adhan)',
    keywords: [
      'tahajjud', 'alarm', 'night', 'wake', 'fajr', 'calm', 'madinah', 'sound',
      'vigil', 'last third', 'quiet'
    ],
    answer:
      'The Tahajjud alarm automatically calculates the last third of the night and plays a calmer Madinah Adhan.',
    steps: [
      'Open Resources → Prayer Times and expand the Tahajjud dropdown.',
      'Turn on the alarm and pick how many minutes before Fajr you want to wake.',
      'Test the sound once to check your phone volume.',
    ],
    navTarget: { tab: 'prayers', label: 'Open Prayer Times' },
  },
  {
    id: 'aliyah-memorise',
    category: 'Troubleshooting',
    title: 'Aliyah Memorise & Android Mic Tips',
    keywords: [
      'memorise', 'memorize', 'memories', 'hifz', 'mic', 'microphone', 'aliyah', 'android',
      'pause', 'jump', 'page change', 'auto page', 'hasanat', 'reset', 'voice', 'recite', 'grade'
    ],
    answer:
      'Aliyah Memorise listens as you recite Quran aloud, advances pages automatically, and awards grading and Hasanat when you complete a Surah.',
    steps: [
      'Open Aliyah Memorise from the menu or Resources → Aliyah Memorise.',
      'Allow microphone access and speak steadily in a quiet room.',
      'On Android, brief pauses automatically resume listening — just wait a second.',
      'Tap any word or ayah to jump straight to it, or use Reset for a clean restart.',
    ],
    navTarget: { tab: 'memorise', label: 'Open Aliyah Memorise' },
  },
  {
    id: 'quran-autoscroll',
    category: 'Find a Section',
    title: 'Holy Quran & Auto-Scrolling Audio',
    keywords: [
      'quran', 'reciter', 'reciters', 'surah', 'juz', 'audio', 'scroll',
      'auto scroll', 'autoscroll', 'full quran', 'alafasy', 'sudais', 'minshawi'
    ],
    answer:
      'Read all 114 Surahs and 30 Juz with background audio playback and auto-scroll that tracks your reciter.',
    steps: [
      'Open Quran from the bottom bar or Resources → Quran.',
      'Pick a Surah or Juz and select any reciter.',
      'Press Play — the reader scrolls along with each ayah and keeps playing in the background.',
    ],
    navTarget: { tab: 'quran', label: 'Open Quran' },
  },
  {
    id: 'duas-hadith',
    category: 'Find a Section',
    title: 'Duas, Adhkar & Hadith Search & Repeat Counters',
    keywords: [
      'dua', 'duas', 'adhkar', 'hadith', 'search', 'repeat', '3 times', 'count',
      'daily', 'complete', 'completion', 'check', 'auto scroll', 'audio', 'small'
    ],
    answer:
      'Duas and Hadith are compact on mobile with live search bars, Dua audio auto-scroll, and repeat-based daily completion checkmarks.',
    steps: [
      'Open Resources → Daily Duas & Athkar or Hadith Library.',
      'Use the search bar at the top to filter by keyword or topic.',
      'Tap each counter according to its repeat count (e.g., 3x) to mark it complete for the day.',
    ],
    navTarget: { tab: 'resources', extra: { resId: 'adhkar' }, label: 'Open Duas & Adhkar' },
  },
  {
    id: 'five-pillars',
    category: 'Find a Section',
    title: 'Five Pillars Master Guide & Videos',
    keywords: [
      'five pillars', '5 pillars', 'pillars', 'arkan', 'shahada', 'salah', 'zakat', 'sawm',
      'hajj pillar', 'master guide', 'videos', 'video tutorials', 'admin videos'
    ],
    answer:
      'The Five Pillars guide explains Shahada, Salah, Zakat, Sawm, and Hajj with step-by-step cards, benefits, and tutorial videos.',
    steps: [
      'Open Resources → 5 Pillars of Islam.',
      'Switch between pillars at the top and expand any video chapters dropdown when you want timestamps.',
      'Admins can add, edit, reorder, or reset guide videos from Admin Panel → Five Pillars Videos.',
    ],
    navTarget: { tab: 'resources', extra: { resId: 'five_pillars' }, label: 'Open 5 Pillars' },
  },
  {
    id: 'hajj-umrah',
    category: 'Find a Section',
    title: 'Hajj & Umrah Guide',
    keywords: [
      'hajj', 'hajji', 'umrah', 'ummrah', 'pilgrimage', 'ihram', 'tawaf', 'sai',
      'packing', 'checklist', 'makkah', 'madinah', 'sacred places', 'pilgrim duas'
    ],
    answer:
      'Everything for Hajj & Umrah is organized with a global search bar and compact collapsible dropdowns.',
    steps: [
      'Open Resources → Hajj & Umrah Guide.',
      'Use the search bar to filter Umrah steps, Hajj days, Logistics, Sacred Places, Pilgrim Duas, and Packing Checklist.',
      'Tap any dropdown to expand it, check off packing items, or claim +2 Hasanat on Pilgrim Duas.',
    ],
    navTarget: { tab: 'resources', extra: { resId: 'hajj_umrah' }, label: 'Open Hajj & Umrah' },
  },
  {
    id: 'marriage-duas',
    category: 'Find a Section',
    title: 'Marriage & Spouse Duas',
    keywords: ['marriage', 'spouse', 'wife', 'husband', 'nikah', 'family dua', 'wedding', 'couple'],
    answer:
      'Find authentic duas for righteous spouses, harmony, mercy, and family blessings in Marriage & Spouse Duas.',
    steps: [
      'Open Resources → Marriage Duas.',
      'Cards stay compact on mobile with Arabic, transliteration, translation, and quick copy/share actions.',
    ],
    navTarget: { tab: 'resources', extra: { resId: 'marriage_duas' }, label: 'Open Marriage Duas' },
  },
  {
    id: 'five-daily-prayers',
    category: 'Find a Section',
    title: 'Five Daily Prayers Guide & Qadha Tracker',
    keywords: [
      'five daily prayers', 'how to pray', 'rakah', 'qadha', 'missed', 'wudu',
      'learn prayer', 'fajr', 'dhuhr', 'asr', 'maghrib', 'isha'
    ],
    answer:
      'Step-by-step prayer instructions, virtues, and your missed-prayer (Qadha) tracker live inside Five Daily Prayers.',
    steps: [
      'Open the menu or Resources → Prayer section.',
      'Tap any closed dropdown to read that prayer’s steps.',
      'Use the Qadha tab to log and catch up on missed prayers gradually.',
    ],
    navTarget: { tab: 'resources', extra: { resId: 'prayer_times' }, label: 'Open Prayer Section' },
  },
  {
    id: 'tasbih',
    category: 'Find a Section',
    title: 'Digital Tasbih (Slide Beads to Count)',
    keywords: [
      'tasbih', 'dhikr', 'bead', 'beads', 'slide', 'drag', 'tap', 'counter', 'zikr'
    ],
    answer:
      'To stop accidental taps, Tasbih only counts when you physically slide a bead from one side to the other.',
    steps: [
      'Open Resources → Tasbih.',
      'Drag a bead smoothly across the track to count each dhikr.',
      'Pick a preset phrase or set your own target.',
    ],
    navTarget: { tab: 'resources', extra: { resId: 'tasbih' }, label: 'Open Tasbih' },
  },
  {
    id: 'qibla',
    category: 'Find a Section',
    title: 'Qibla Compass Calibration',
    keywords: ['qibla', 'compass', 'kaaba', 'makkah', 'direction', 'calibrate', 'north'],
    answer:
      'Qibla focuses strictly on aligning you toward the Holy Kaaba using your compass or the Kaaba Beam Map. Nearby Mosques is now a separate standalone page.',
    steps: [
      'Open Qibla from the menu or Library.',
      'Hold your phone flat away from magnets or thick metal cases.',
      'Wave the phone in a gentle figure-8 motion if you need to recalibrate.',
    ],
    navTarget: { tab: 'qibla', label: 'Open Qibla Compass' },
  },
  {
    id: 'nearby-mosques',
    category: 'Find a Section',
    title: 'Nearby Mosques Map',
    keywords: ['nearby mosque', 'nearby mosques', 'mosque', 'mosques', 'masjid', 'masjids', 'find mosque', 'prayer place'],
    answer:
      'Nearby Mosques now lives in its own dedicated standalone map — separate from both Hajj & Umrah and Qibla.',
    steps: [
      'Open Library (Resources) → Nearby Mosques.',
      'Allow GPS location to discover mosques around you with walking distance and directions.',
    ],
    navTarget: { tab: 'resources', extra: { resId: 'mosques' }, label: 'Open Nearby Mosques' },
  },
  {
    id: 'support-contact',
    category: 'Troubleshooting',
    title: 'Contact Support (Email)',
    keywords: ['support', 'email', 'contact', 'helpdesk', 'bug', 'issue', 'problem', 'report', 'feedback', 'developer', 'team', 'reach out', 'gmail', 'muslimhabibi06'],
    answer:
      'For account help, bugs, seller questions, or feedback, email our support team directly at muslimhabibi06@gmail.com.',
    steps: [
      'Send an email to muslimhabibi06@gmail.com with a short note describing your issue.',
      'Mention your phone model or screenshot if it is a display or audio issue so we can help faster.',
    ],
  },
  {
    id: 'share-download-now',
    category: 'How To',
    title: 'Sharing Content & the Play Store Link',
    keywords: ['share', 'sharing', 'download', 'download now', 'play store', 'link', 'whatsapp', 'copy link', 'invite'],
    answer:
      'When you share verses, reflections, posts, or invites to another app, Habibi automatically attaches our Play Store link cleanly labeled "Download Now".',
    steps: [
      'Tap Share on any verse, quote, post, or profile card.',
      'Choose WhatsApp, Telegram, X, Facebook, Copy Link, or native Share.',
      'The full Play Store URL stays neatly tucked behind "Download Now".',
    ],
  },
  {
    id: 'smooth-running',
    category: 'Smooth Running',
    title: 'How to Run the App Smoothly & Load Faster',
    keywords: [
      'smooth', 'smoothly', 'fast', 'faster', 'slow', 'lag', 'laggy', 'loading',
      'performance', 'battery', 'cache', 'storage', 'crash', 'freeze', 'tips'
    ],
    answer:
      'A few quick habits keep the app fast, light on battery, and dependable offline:',
    steps: [
      'Trim unused offline downloads in Settings → Offline Manager if storage runs low.',
      'On Android, set Battery usage to "Unrestricted" so Adhan and 20-minute alerts arrive on time.',
      'Close heavy background apps when using Aliyah Memorise voice recognition.',
      'Refresh GPS on the Home clock whenever you travel to a new city.',
    ],
    navTarget: { tab: 'settings', label: 'Open Settings' },
  },
  {
    id: 'themes-light-mode',
    category: 'How To',
    title: 'Light Mode, Dark Mode & Text Size',
    keywords: [
      'light', 'light mode', 'white', 'dark', 'dark mode', 'theme', 'themes',
      'color', 'appearance', 'font', 'text size', 'font size'
    ],
    answer:
      'Switch between Sunlit Sanctuary light mode, dark palettes, and comfortable text sizes in Settings or the menu drawer.',
    steps: [
      'Open Settings and expand Appearance / Themes.',
      'Pick Light Mode or a dark palette — contrast adjusts automatically.',
      'Change UI Text Size inside the drawer’s More menu or Settings.',
    ],
    navTarget: { tab: 'settings', label: 'Open Settings' },
  },
  {
    id: 'other-sections',
    category: 'Find a Section',
    title: 'Khatam, Calendar, Baby Names, Zakat & More',
    keywords: [
      'khatam', 'calendar', 'hijri', 'baby names', 'names', 'zakat', '99 names', 'allah',
      'bookmark', 'bookmarks', 'mosques', 'nearby mosques', 'leaderboard', 'profile', 'ummah'
    ],
    answer:
      'Extra tools live cleanly in the Resources Hub and navigation menu:',
    steps: [
      'Khatam Journey, Hijri Calendar, 99 Names, Baby Names, Zakat Calculator, and Nearby Mosques: open Resources.',
      'Saved Bookmarks: open Bookmarks from the menu.',
      'Leaderboard, Ummah Hub & Profile: open from the main navigation bar or drawer.',
    ],
    navTarget: { tab: 'resources', label: 'Open Resources' },
  },
  {
    id: 'replay-tour',
    category: 'Find a Section',
    title: 'How to Replay the Spotlight Tour Guide',
    keywords: ['tour', 'tour guide', 'walkthrough', 'spotlight', 'highlight', 'tutorial', 'intro', 'how to use'],
    answer:
      'You can replay the exact-section spotlight tour anytime to walk through every key screen including Aliyah Memorise.',
    steps: [
      'Tap "Replay Tour" in this panel header, or open Settings → Help & Tour Guide.',
      'Each step highlights the real section on screen with Next / Back / Skip controls.',
      'Use the step counter dropdown to jump directly to any section.',
    ],
  },
  {
    id: 'about-this-bot',
    category: 'Smooth Running',
    title: 'About Aliyah App Guide (100% Offline)',
    keywords: ['offline bot', 'api', 'internet', 'aliyah guide', 'disappear', 'timer', 'minute', 'floating'],
    answer:
      'I’m Aliyah’s built-in offline App Guide — zero API calls, instant answers even without internet.',
    steps: [
      'My icon reappears when you switch sections and hides after 1 min 30 sec.',
      'Opening this chat pauses the countdown so it never vanishes while you read.',
      'Reopen me anytime from Settings → Help & Tour Guide.',
    ],
  },
];

export interface CasualAnalysis {
  pureCasualReply: string | null;
  greetingPrefix: string;
  strippedQuery: string;
}

const ISLAMIC_GREETING_RE =
  /^(?:as+\s*-?\s*salam(?:u)?\s*(?:alaikum|alaykum|aleikum)?|salam(?:u)?(?:\s+(?:alaikum|alaykum|aleikum))?|salaam|slm|ws|wa\s*alaikum(?:\s*assalam)?)\b[!.,?\s]*/i;

const CASUAL_GREETING_RE =
  /^(?:hi+|hello+|hey+|heya|yo|sup|good\s+(?:morning|afternoon|evening|night)|morning|afternoon|evening|gm|gn|goodnight)\b[!.,?\s]*/i;

const SHORT_EXACT_CASUAL: Array<{ re: RegExp; reply: string }> = [
  {
    re: /^(?:as+\s*-?\s*salam(?:u)?\s*(?:alaikum|alaykum|aleikum)?|salam(?:u)?(?:\s+(?:alaikum|alaykum|aleikum))?|salaam|slm|ws|wa\s*alaikum(?:\s*assalam)?)[!.,?\s]*$/i,
    reply: 'Wa alaikum assalam! How can I help you around the app?',
  },
  {
    re: /^(?:good\s*morning|morning|gm)[!.,?\s]*$/i,
    reply: 'Good morning! May your day be peaceful and blessed. What do you need help with?',
  },
  {
    re: /^(?:good\s*afternoon|afternoon)[!.,?\s]*$/i,
    reply: 'Good afternoon! Looking for a section or quick tip?',
  },
  {
    re: /^(?:good\s*evening|evening)[!.,?\s]*$/i,
    reply: 'Good evening! Ask me anything about navigating the app.',
  },
  {
    re: /^(?:good\s*night|goodnight|gn)[!.,?\s]*$/i,
    reply: 'Good night, rest well and sleep peacefully!',
  },
  {
    re: /^(?:hi+|hello+|hey+|heya|yo)[!.,?\s]*$/i,
    reply: 'Hi there! Need help finding anything in the app?',
  },
  {
    re: /^(?:how\s+(?:are\s+you|r\s+u|u\s+doing|you\s+doing|is\s+it\s+going)|how['’]?s\s+it\s+going|what['’]?s\s+up|whats\s+up|sup|u\s+good|you\s+good)[!.,?\s]*$/i,
    reply: 'Alhamdulillah, doing great and ready to help! What can I show you?',
  },
  {
    re: /^(?:thanks|thank\s+you|thank\s+u|thx|ty|tysm|jazak\s*allah(?:\s*khair(?:an)?)?|jazakallah(?:\s*khair(?:an)?)?|jazak|shukran|barak\s*allah(?:\s*feek)?|barakallah(?:\s*feek)?|appreciate\s+it)[!.,?\s]*$/i,
    reply: 'You’re welcome! BarakAllah feek — happy to help.',
  },
  {
    re: /^(?:bye|goodbye|see\s+ya|see\s+you|later|cya|take\s+care|ma['’]?a?\s*salamah?|allah\s*hafiz|khuda\s*hafiz|peace\s+out)[!.,?\s]*$/i,
    reply: 'Ma’a salamah! Take care and come back anytime.',
  },
  {
    re: /^(?:who\s+are\s+you|what\s+are\s+you|what['’]?s\s+your\s+name|your\s+name|are\s+you\s+real|are\s+you\s+ai|do\s+you\s+use\s+(?:ai|internet|api)|are\s+you\s+offline)[!.,?\s]*$/i,
    reply: 'I’m Aliyah’s offline App Guide — zero APIs, just instant help with every section of the app.',
  },
  {
    re: /^(?:what\s+can\s+you\s+do|help\s+me|help|options)[!.,?\s]*$/i,
    reply: 'Ask me how to post on NoorTalk, become a seller, use Habibi Chat, how Firdaus Charity works, or activate Ramadan Mode.',
  },
  {
    re: /^(?:alhamdulillah|mashallah|masha\s*allah|subhanallah|subhan\s*allah|inshallah|insha\s*allah|ameen|amin)[!.,?\s]*$/i,
    reply: 'Alhamdulillah! Always lovely to hear — let me know if you need anything.',
  },
  {
    re: /^(?:nice|cool|awesome|great|amazing|good\s+job|well\s+done|love\s+it|love\s+this|perfect|sweet|brilliant|wow)[!.,?\s]*$/i,
    reply: 'Glad that helped! Ask anytime if you need another quick pointer.',
  },
  {
    re: /^(?:ok|okay|k|kk|got\s+it|alright|aight|understood|noted|sure|yep|yeah|yes|no|nope|nah|hmm|hm)[!.,?\s]*$/i,
    reply: 'Sounds good! I’m right here if you need anything else.',
  },
  {
    re: /^(?:i['’]?m\s+|im\s+|feeling\s+)?(?:tired|sleepy|exhausted)[!.,?\s]*$/i,
    reply: 'Take it easy and get some rest — I’m here whenever you’re back.',
  },
  {
    re: /^(?:i['’]?m\s+|im\s+|feeling\s+)?(?:stressed|anxious|worried|overwhelmed|sad|down|lonely)[!.,?\s]*$/i,
    reply: 'May Allah bring ease to your heart. Try Salam to the Soul or Duas & Athkar for a calm moment.',
  },
  {
    re: /^(?:support|contact|email|support\s+email)[!.,?\s]*$/i,
    reply: 'You can reach support anytime at muslimhabibi06@gmail.com.',
  },
  {
    re: /^(?:i['’]?m\s+|im\s+|feeling\s+)?(?:happy|good|great|fine|blessed|excited)[!.,?\s]*$/i,
    reply: 'Alhamdulillah, love to hear that! What would you like to explore?',
  },
  {
    re: /^(?:i['’]?m\s+|im\s+|feeling\s+)?(?:bored)[!.,?\s]*$/i,
    reply: 'Try browsing Habibi Reels, practicing a quick ayah in Aliyah Memorise, or exploring Khatam Journey!',
  },
  {
    re: /^(?:lol|haha|hehe|lmao|smile)[!.,?\s]*$/i,
    reply: 'Glad to keep things light! What can I help you find?',
  },
];

/**
 * Handles short greetings and small casual talk warmly & briefly.
 * If the user combines a greeting with an actual question (e.g. "salam how to sell"),
 * returns a greetingPrefix and the stripped question so the guide matcher still answers!
 */
export function analyzeGreetingAndCasual(rawQuery: string): CasualAnalysis {
  const cleaned = rawQuery.trim();
  if (!cleaned) {
    return { pureCasualReply: null, greetingPrefix: '', strippedQuery: '' };
  }

  for (const item of SHORT_EXACT_CASUAL) {
    if (item.re.test(cleaned)) {
      return { pureCasualReply: item.reply, greetingPrefix: '', strippedQuery: '' };
    }
  }

  // Handle "salam, <question>" or "hi <question>"
  if (ISLAMIC_GREETING_RE.test(cleaned)) {
    const rest = cleaned.replace(ISLAMIC_GREETING_RE, '').trim();
    if (!rest) {
      return {
        pureCasualReply: 'Wa alaikum assalam! How can I help you around the app?',
        greetingPrefix: '',
        strippedQuery: '',
      };
    }
    return { pureCasualReply: null, greetingPrefix: 'Wa alaikum assalam! ', strippedQuery: rest };
  }

  if (CASUAL_GREETING_RE.test(cleaned)) {
    const rest = cleaned.replace(CASUAL_GREETING_RE, '').trim();
    if (!rest) {
      return {
        pureCasualReply: 'Hi there! Need help finding anything in the app?',
        greetingPrefix: '',
        strippedQuery: '',
      };
    }
    return { pureCasualReply: null, greetingPrefix: 'Hi! ', strippedQuery: rest };
  }

  return { pureCasualReply: null, greetingPrefix: '', strippedQuery: cleaned };
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
}

/**
 * Pure local zero-API matcher. Instant, deterministic, and completely offline.
 */
export function findBestGuideMatches(query: string, limit = 3): AppGuideEntry[] {
  const cleaned = query.trim().toLowerCase();
  if (!cleaned) return ALIYAH_APP_GUIDE_ENTRIES.slice(0, 3);

  const tokens = tokenize(cleaned);
  if (tokens.length === 0) return [];

  const scored = ALIYAH_APP_GUIDE_ENTRIES.map((entry) => {
    let score = 0;
    const titleLower = entry.title.toLowerCase();
    const answerLower = entry.answer.toLowerCase();
    const stepsLower = (entry.steps || []).join(' ').toLowerCase();

    for (const kw of entry.keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const kwRe = new RegExp(`\\b${escaped}\\b`, 'i');
      if (kwRe.test(cleaned)) {
        score += kw.includes(' ') ? 9 : 5.5;
      } else if (kw.includes(' ') && cleaned.includes(kw)) {
        score += 7;
      }
    }

    for (const tok of tokens) {
      if (titleLower.includes(tok)) score += 4;
      if (entry.keywords.some((k) => k === tok)) score += 5;
      else if (entry.keywords.some((k) => k.split(/\s+/).includes(tok))) score += 2.5;
      if (answerLower.includes(tok)) score += 1.5;
      if (stepsLower.includes(tok)) score += 1;
    }

    return { entry, score };
  });

  return scored
    .filter((item) => item.score >= 3)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.entry);
}
