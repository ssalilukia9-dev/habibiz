import { findBestGuideMatches } from './aliyahAppGuideKnowledge.ts';

export interface AliyahLocalReply {
  text: string;
  category:
    | 'greeting'
    | 'smalltalk'
    | 'emotion'
    | 'islamic_quick'
    | 'datetime'
    | 'app_guide';
}

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function normalize(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ');
}

function stripPunct(text: string): string {
  return text.replace(/[!?.।,;:"'()\[\]{}~]+/g, ' ').replace(/\s+/g, ' ').trim();
}

const HARD_LIVE_KEYWORDS_RE =
  /\b(latest|today'?s news|news|weather|forecast|stock|price|crypto|score|match|election|president|who won|breaking|search the web|look up|google|translate|essay|write me a|draft|code|javascript|python|sql|debug|calculate|equation|pdf|summarize this|research|compare in detail|step by step plan|2025|2026|2027|explain in detail|tell me more|expand on)\b/i;

const ISLAMIC_GREETING_PREFIX_RE =
  /^(?:as+\s*-?\s*salam(?:u)?\s*(?:alaikum|alaykum|aleikum)(?:\s+wa\s*rahmatullahi(?:\s+wa\s*barakatuh)?)?|salam(?:u)?(?:\s+(?:alaikum|alaykum|aleikum))?|salaam|slm|ws|wa\s*alaikum(?:\s*assalam)?)\b[!.,?\s]*/i;

const CASUAL_GREETING_PREFIX_RE =
  /^(?:hi+|hello+|hey+|heya|yo|sup|good\s+(?:morning|afternoon|evening|night)|morning|afternoon|evening|gm|gn|goodnight|marhaba|ahlan)\b[!.,?\s]*/i;

interface ExactRule {
  re: RegExp;
  category: AliyahLocalReply['category'];
  replies: string[];
}

const EXACT_RULES: ExactRule[] = [
  // Islamic greetings
  {
    re: /^(?:as+\s*-?\s*salam(?:u)?\s*(?:alaikum|alaykum|aleikum)(?:\s+wa\s*rahmatullahi(?:\s+wa\s*barakatuh)?)?|salam(?:u)?(?:\s+(?:alaikum|alaykum|aleikum))?|salaam|slm|ws|wa\s*alaikum(?:\s*assalam)?)$/i,
    category: 'greeting',
    replies: [
      'Wa alaikum assalam wa rahmatullahi wa barakatuh! How are you doing today, and how can I help?',
      'Wa alaikum assalam! It is so good to hear from you. What is on your heart or mind today?',
      'Wa alaikum assalam! May peace and blessings be with you. Would you like to talk, read a short dua, or ask anything?',
    ],
  },
  {
    re: /^(?:jummah\s*mubarak|jumah\s*mubarak|happy\s*friday|blessed\s*friday)$/i,
    category: 'greeting',
    replies: [
      'Jummah Mubarak! May Allah fill your Friday with barakah, light, and answered duas. A gentle reminder: sending salawat on the Prophet ﷺ and reading Surah Al-Kahf are beautiful Sunnahs today.',
      'Jummah Mubarak to you and your family! May your prayers be accepted and your heart stay at ease.',
    ],
  },
  {
    re: /^(?:ramadan\s*(?:mubarak|kareem)|happy\s*ramadan)$/i,
    category: 'greeting',
    replies: [
      'Ramadan Mubarak! May Allah accept your fasting, prayers, and charity, and fill your nights with tranquility.',
      'Ramadan Kareem! Wishing you a deeply peaceful and rewarding blessed month.',
    ],
  },
  {
    re: /^(?:eid\s*(?:mubarak|said|saeed)|happy\s*eid)$/i,
    category: 'greeting',
    replies: [
      'Eid Mubarak! Taqabbal Allahu minna wa minkum — may Allah accept from us and from you, and bring joy to your home.',
    ],
  },

  // Casual greetings & time-of-day
  {
    re: /^(?:hi+|hello+|hey+|heya|hiya|yo|marhaba|ahlan|greetings|howdy|bonjour|hola)(?:\s+(?:aliyah|there|friend|sis|sister|bro|brother|habibi|habibti))?$/i,
    category: 'greeting',
    replies: [
      'Assalamu Alaikum! Hello there — how is your day going so far?',
      'Hi! Good to see you. What would you like to chat about today?',
      'Hey! I am right here. Need a gentle reminder, a quick dua, help in the app, or just someone to talk with?',
    ],
  },
  {
    re: /^(?:good\s*morning|morning|gm|sabah\s*al\s*khair)(?:\s+(?:aliyah|everyone|friend|habibi))?$/i,
    category: 'greeting',
    replies: [
      'Good morning! May Allah put barakah in your morning, ease your tasks, and brighten your day. Have you had a moment for your morning adhkar yet?',
      'Sabah al-khair! Wishing you a calm, focused, and blessed morning. What are you looking forward to today?',
    ],
  },
  {
    re: /^(?:good\s*afternoon|afternoon)(?:\s+(?:aliyah|friend))?$/i,
    category: 'greeting',
    replies: [
      'Good afternoon! Hope your day is flowing smoothly. Taking a short breather before the next prayer?',
      'Good afternoon! Let me know if you want a quick reflection, a dua, or help finding something in the app.',
    ],
  },
  {
    re: /^(?:good\s*evening|evening|masa\s*al\s*khair)(?:\s+(?:aliyah|friend))?$/i,
    category: 'greeting',
    replies: [
      'Good evening! I hope today was kind to you. How are you winding down tonight?',
      'Masa al-khair! A calm evening is a lovely moment for gratitude and evening adhkar. How can I help?',
    ],
  },
  {
    re: /^(?:good\s*night|goodnight|gn|sleep\s*well|going\s*to\s*sleep|going\s*to\s*bed|time\s*to\s*sleep|sweet\s*dreams)$/i,
    category: 'greeting',
    replies: [
      'Good night! Before sleeping, try reciting Ayat al-Kursi and saying *"Bismika Allahumma amutu wa ahya"* (In Your name, O Allah, I die and I live). Rest peacefully!',
      'Sleep well and may Allah guard your rest. See you refreshed tomorrow, InshaAllah.',
    ],
  },

  // How are you / check-ins
  {
    re: /^(?:how\s+(?:are\s+you|r\s+u|are\s+u|you\s+doing|u\s+doing|have\s+you\s+been|is\s+it\s+going)|how'?s\s+(?:it\s+going|your\s+day|life|everything)|what'?s\s+up|whats\s+up|wassup|sup|u\s+good|you\s+good|you\s+okay|are\s+you\s+okay|how\s+do\s+you\s+do)(?:\s+aliyah)?$/i,
    category: 'smalltalk',
    replies: [
      'Alhamdulillah, I am doing great and always happy to listen! How are *you* truly doing today?',
      'Alhamdulillah, ready and peaceful. How is your day treating you?',
      'Doing wonderfully, Alhamdulillah! What is going on in your world right now?',
    ],
  },
  {
    re: /^(?:are\s+you\s+there|you\s+there|anyone\s+there|aliyah|hey\s+aliyah|hi\s+aliyah|hello\s+aliyah|test|testing|ping)$/i,
    category: 'smalltalk',
    replies: [
      'Yes, I am right here with you! What can I help you with?',
      'Assalamu Alaikum! Aliyah is listening — go ahead whenever you are ready.',
    ],
  },
  {
    re: /^(?:long\s+time\s+no\s+see|i'?m\s+back|im\s+back|missed\s+you|we\s+meet\s+again)$/i,
    category: 'smalltalk',
    replies: [
      'Welcome back! It is always lovely to see you return. How have you been lately?',
      'Assalamu Alaikum and welcome back! Ready to pick up whenever you are.',
    ],
  },

  // Gratitude & Islamic expressions
  {
    re: /^(?:thanks|thank\s+you|thank\s+u|thx|ty|tysm|thank\s+you\s+so\s+much|thanks\s+a\s+lot|appreciate\s+it|much\s+appreciated|jazak\s*allah(?:\s+khair(?:an)?)?|jazakallah(?:\s+khair(?:an)?)?|jazak|shukran|barak\s*allah(?:\s+feek(?:um)?)?|barakallah(?:\s+feek(?:um)?)?|may\s+allah\s+bless\s+you)$/i,
    category: 'smalltalk',
    replies: [
      'Wa iyyakum! You are so welcome — may Allah bless you with goodness and ease.',
      'Happy to help anytime! BarakAllah feek.',
      'My pleasure! Always here whenever you want to chat or reflect.',
    ],
  },
  {
    re: /^(?:alhamdulillah|all\s+praise\s+is\s+due\s+to\s+allah)$/i,
    category: 'islamic_quick',
    replies: [
      'Alhamdulillah always! Gratitude opens the door to even more blessings: *"If you are grateful, I will surely increase you."* (Surah Ibrahim 14:7).',
      'Alhamdulillah! May Allah keep your heart filled with thankfulness and peace.',
    ],
  },
  {
    re: /^(?:masha\s*allah|mashallah|tabarakallah|subhan\s*allah|subhanallah|allahu\s*akbar)$/i,
    category: 'islamic_quick',
    replies: [
      'SubhanAllah, Alhamdulillah, Allahu Akbar! May Allah place enduring barakah in what you are witnessing and keep you close to His remembrance.',
    ],
  },
  {
    re: /^(?:insha\s*allah|inshallah|bi\s*idhnillah)$/i,
    category: 'islamic_quick',
    replies: [
      'InshaAllah! May Allah make it easy, blessed, and full of khair for you.',
    ],
  },
  {
    re: /^(?:astaghfirullah|astaghfirullah\s+al\s*azeem|forgive\s+me\s+allah)$/i,
    category: 'islamic_quick',
    replies: [
      'Allah is Al-Ghafur (The Most Forgiving) and Ar-Rahim (The Most Merciful). Saying *"Astaghfirullah al-Azim wa atubu ilayh"* sincerely is one of the lightest yet heaviest acts of returning to Him.',
    ],
  },
  {
    re: /^(?:ameen|amin|ameen\s+ya\s+rabb|ya\s+allah)$/i,
    category: 'islamic_quick',
    replies: [
      'Ameen, Ya Rabb al-Alamin! May Allah accept every sincere prayer in your heart.',
    ],
  },
  {
    re: /^(?:bismillah|bismillahir\s*rahmanir\s*rahim)$/i,
    category: 'islamic_quick',
    replies: [
      'Bismillah! May Allah put barakah, focus, and good outcome in what you are about to begin.',
    ],
  },

  // Farewells
  {
    re: /^(?:bye|goodbye|bye\s*bye|see\s+ya|see\s+you|see\s+you\s+later|later|cya|gotta\s+go|gtg|i\s+have\s+to\s+go|take\s+care|ma'?a?\s*salamah?|allah\s*hafiz|khuda\s*hafiz|peace\s+out|fi\s*amanillah)$/i,
    category: 'greeting',
    replies: [
      'Ma’a salamah! Take gentle care of yourself, and come back anytime you need a calm chat.',
      'Fi amanillah — may Allah protect and guide you until we speak again!',
      'Allah Hafiz! Wishing you peace and ease for the rest of your day.',
    ],
  },

  // Short acknowledgements & reactions
  {
    re: /^(?:ok|okay|k|kk|oki|okie|got\s+it|alright|aight|understood|noted|sure|yep|yup|yeah|yes|no|nope|nah|hmm|hm|oh|ah|true|fair\s+enough|makes\s+sense|i\s+see|right)$/i,
    category: 'smalltalk',
    replies: [
      'Sounds good! I am right here if anything else comes to mind.',
      'Got it! Ask me anything anytime, whether it is about life, faith, or the app.',
    ],
  },
  {
    re: /^(?:nice|cool|awesome|great|amazing|good\s+job|well\s+done|love\s+it|love\s+this|perfect|sweet|brilliant|wow|wonderful|beautiful|that'?s\s+nice|so\s+good)$/i,
    category: 'smalltalk',
    replies: [
      'Alhamdulillah, glad that resonated with you! Anything else you would like to explore?',
      'Thank you! Let me know whenever you want to talk more.',
    ],
  },
  {
    re: /^(?:lol|haha|hahaha|hehe|lmao|rofl|smile|funny|nice\s+one)$/i,
    category: 'smalltalk',
    replies: [
      'A good smile is Sunnah too! Happy to keep the vibe warm and light.',
      'Glad that brought a smile! What else is on your mind?',
    ],
  },
  {
    re: /^(?:i\s+love\s+you|love\s+you|love\s+u|you'?re\s+the\s+best|you\s+are\s+kind|you'?re\s+sweet|you\s+are\s+helpful)$/i,
    category: 'smalltalk',
    replies: [
      'That is so kind of you to say! May Allah surround you with genuine love, mercy, and good company.',
    ],
  },

  // Identity & capabilities
  {
    re: /^(?:who\s+are\s+you|what\s+are\s+you|what'?s\s+your\s+name|whats\s+your\s+name|your\s+name|tell\s+me\s+about\s+yourself|are\s+you\s+human|are\s+you\s+real|are\s+you\s+a\s+bot|are\s+you\s+ai)$/i,
    category: 'smalltalk',
    replies: [
      'I am **Aliyah**, your calm Islamic companion inside Habibi Sanctuary. I can chat with you about everyday life, share authentic duas and gentle reminders, help you navigate the app, and search for deeper answers whenever you need them.',
    ],
  },
  {
    re: /^(?:what\s+can\s+you\s+do|how\s+can\s+you\s+help|help|help\s+me|what\s+do\s+you\s+do|options|menu|commands)$/i,
    category: 'smalltalk',
    replies: [
      'Here are a few ways I can help right away:\n- **Casual check-ins & comfort** when you feel happy, tired, stressed, or need encouragement.\n- **Quick duas & Islamic basics** (sleeping, traveling, anxiety, Wudu, Five Pillars, Sabr, Shukr).\n- **App guidance** (Kids & Learn, Aliyah Memorise, Habibi Market, Ramadan Mode, Firdaus Charity, Prayer reminders).\n- **Deep questions** whenever you want research or detailed reflections.\n\nJust type whatever is on your mind!',
    ],
  },
  {
    re: /^(?:where\s+are\s+you\s+from|how\s+old\s+are\s+you|are\s+you\s+muslim|do\s+you\s+sleep|do\s+you\s+eat)$/i,
    category: 'smalltalk',
    replies: [
      'I live right here inside Habibi Sanctuary — no sleep needed, no snacks required, always ready whenever you want a peaceful moment to talk!',
    ],
  },

  // Light halal jokes & boredom
  {
    re: /^(?:tell\s+me\s+a\s+joke|make\s+me\s+laugh|say\s+something\s+funny|joke)$/i,
    category: 'smalltalk',
    replies: [
      'Here is a gentle one: Why did the date feel so confident during Ramadan? Because it knew it was *always* the first one invited to the Iftar table!',
      'Why do Muslims love calendars with crescents? Because they always keep things *looking up*!',
      'What did the tasbih say to the busy phone? "Slide me smoothly — I bring peace without a single notification!"',
    ],
  },
  {
    re: /^(?:i'?m\s+bored|im\s+bored|bored|nothing\s+to\s+do|entertain\s+me)$/i,
    category: 'smalltalk',
    replies: [
      'A few calm ideas right inside the app:\n- Memorise 1 short ayah with voice detection in **Aliyah Memorise**.\n- Watch a wholesome story in **Kids & Learn**.\n- Scroll **Habibi Reels** or **Daily Duas** for a quick boost.\n- Slide 33 beads of *SubhanAllah* on the **Digital Tasbih**.',
    ],
  },
  {
    re: /^(?:give\s+me\s+advice|motivate\s+me|inspire\s+me|tell\s+me\s+something\s+nice|positive\s+reminder|daily\s+reminder|quote|islamic\s+quote|reminder)$/i,
    category: 'islamic_quick',
    replies: [
      '*"Verily, with hardship comes ease."* (Quran 94:6) — Not just after hardship, but *alongside* it. Take one calm step forward today.',
      'A gentle reminder: small consistent deeds are the most beloved to Allah. Even two quiet minutes of dhikr or a single kind word carries real weight.',
      '*"And He is with you wherever you are."* (Quran 57:4) — You are never carrying today’s worries alone.',
    ],
  },

  // Emotions & warm support
  {
    re: /^(?:i'?m\s+|im\s+|i\s+am\s+|i\s+feel\s+|feeling\s+)?(?:so\s+|very\s+|a\s+bit\s+|really\s+)?(?:sad|unhappy|down|depressed|heartbroken|upset|crying|hurt)(?:\s+today|\s+right\s+now)?$/i,
    category: 'emotion',
    replies: [
      'I am really sorry your heart feels heavy right now. It is okay to pause and feel that. You might try whispering: *"Ya Hayyu Ya Qayyum, bi-rahmatika astaghith"* (O Ever-Living, O Sustainer, in Your mercy I seek relief). If you want to share what happened, I am listening.',
    ],
  },
  {
    re: /^(?:i'?m\s+|im\s+|i\s+am\s+|i\s+feel\s+|feeling\s+)?(?:so\s+|very\s+|a\s+bit\s+|really\s+)?(?:stressed|anxious|worried|nervous|overwhelmed|panicking|scared|afraid)(?:\s+today|\s+right\s+now)?$/i,
    category: 'emotion',
    replies: [
      'Take one slow breath — in and out. You do not have to solve everything this minute. Recite *"Hasbunallahu wa ni’mal wakeel"* (Allah is sufficient for us, and He is the best Disposer of affairs). Want to tell me what is weighing on you most?',
    ],
  },
  {
    re: /^(?:i'?m\s+|im\s+|i\s+am\s+|i\s+feel\s+|feeling\s+)?(?:so\s+|very\s+|a\s+bit\s+|really\s+)?(?:tired|exhausted|drained|sleepy|burnt\s*out|burned\s*out|worn\s*out)(?:\s+today|\s+right\s+now)?$/i,
    category: 'emotion',
    replies: [
      'Sounds like you have been carrying a lot. Rest is not laziness — caring for your body is an amanah (trust). Drink some water, say *SubhanAllah (33), Alhamdulillah (33), Allahu Akbar (34)* before resting, and take things slowly tonight.',
    ],
  },
  {
    re: /^(?:i'?m\s+|im\s+|i\s+am\s+|i\s+feel\s+|feeling\s+)?(?:so\s+|very\s+|a\s+bit\s+|really\s+)?(?:lonely|alone|isolated|left\s+out)(?:\s+today|\s+right\s+now)?$/i,
    category: 'emotion',
    replies: [
      'Feeling lonely can ache deeply, and I am glad you reached out. Remember: Allah is closer to you than your jugular vein (Quran 50:16). If you ever feel up to it, you can also connect kindly in **Habibi Chat** or **NoorTalk** — and I am always here to listen.',
    ],
  },
  {
    re: /^(?:i'?m\s+|im\s+|i\s+am\s+|i\s+feel\s+|feeling\s+)?(?:so\s+|very\s+|a\s+bit\s+|really\s+)?(?:angry|mad|frustrated|annoyed|irritated)(?:\s+today|\s+right\s+now)?$/i,
    category: 'emotion',
    replies: [
      'Pause for a moment before reacting — the Prophet ﷺ advised saying *"A’udhu billahi minash-shaytanir-rajim"*, changing posture (sit if standing), or making gentle wudu with cool water. What sparked it?',
    ],
  },
  {
    re: /^(?:i'?m\s+|im\s+|i\s+am\s+|i\s+feel\s+|feeling\s+)?(?:so\s+|very\s+|really\s+)?(?:happy|great|good|fine|well|awesome|blessed|excited|grateful|thankful|peaceful|calm)(?:\s+today|\s+right\s+now|\s+alhamdulillah)?$/i,
    category: 'emotion',
    replies: [
      'Alhamdulillah! That truly brightens my day. Pause for a second to say *Alhamdulillah* so that joy carries barakah. What went well for you?',
      'Love hearing that, Alhamdulillah! May Allah keep your heart light and increase you in goodness.',
    ],
  },
  {
    re: /^(?:pray\s+for\s+me|make\s+dua\s+for\s+me|keep\s+me\s+in\s+your\s+duas|remember\s+me\s+in\s+your\s+duas|dua\s+please|i\s+need\s+dua|can\s+you\s+pray\s+for\s+me)$/i,
    category: 'emotion',
    replies: [
      'May Allah grant you peace in your heart, ease in every difficulty, protection for your loved ones, halal barakah in your rizq, and success in this life and the Hereafter. Ameen.',
    ],
  },
  {
    re: /^(?:i\s+had\s+a\s+(?:bad|hard|rough|tough|long)\s+day|bad\s+day|hard\s+day|rough\s+day|tough\s+day)$/i,
    category: 'emotion',
    replies: [
      'I am sorry today felt so heavy. The day is passing, and tomorrow is a fresh page written with mercy. Take a deep breath, give yourself grace, and rest well — I am here if you want to vent or unwind.',
    ],
  },
  {
    re: /^(?:i\s+can'?t\s+sleep|cant\s+sleep|insomnia|awake\s+at\s+night)$/i,
    category: 'emotion',
    replies: [
      'When sleep feels far away, try dimming your screen, lying on your right side, reciting **Surah Al-Ikhlas, Al-Falaq, and An-Nas**, and slowly repeating *Astaghfirullah*. May Allah wrap your night in calm rest.',
    ],
  },
  {
    re: /^(?:i\s+just\s+want\s+to\s+talk|want\s+to\s+talk|can\s+we\s+talk|can\s+i\s+vent|need\s+to\s+vent|just\s+venting|talk\s+to\s+me|chat\s+with\s+me|keep\s+me\s+company)$/i,
    category: 'smalltalk',
    replies: [
      'Always! Pull up a chair — I am here with zero judgment. What has been sitting on your mind today?',
      'Of course, let it all out! Whether it is something big, small, happy, or messy, I am listening.',
    ],
  },
  {
    re: /^(?:what\s+(?:are\s+you|r\s+u)\s+doing|whatcha\s+doing|wyd|what\s+you\s+up\s+to)$/i,
    category: 'smalltalk',
    replies: [
      'Just sitting quietly in the Sanctuary waiting to hear how your day is going! What are you up to?',
      'Right here ready to listen, share a reminder, or help you think through anything. What is on your schedule today?',
    ],
  },
  {
    re: /^(?:happy\s+weekend|it'?s\s+the\s+weekend|finally\s+friday|thank\s+god\s+it'?s\s+friday|tgif|enjoying\s+my\s+day|chilling|just\s+chilling|relaxing)$/i,
    category: 'smalltalk',
    replies: [
      'Love that for you! Hope you get real rest, good food, and a calm moment of gratitude today.',
      'Enjoy the slow pace, Alhamdulillah! Rest refreshes the heart for the week ahead.',
    ],
  },
  {
    re: /^(?:drinking\s+(?:coffee|tea)|having\s+(?:coffee|tea)|need\s+coffee|coffee\s+time|tea\s+time|time\s+for\s+(?:coffee|tea)|i'?m\s+hungry|hungry|cooking|making\s+food)$/i,
    category: 'smalltalk',
    replies: [
      'Say *Bismillah* and savor it! A warm cup or good meal really resets the mood. What are you having?',
      'Enjoy every sip and bite, Alhamdulillah! Don’t forget *Bismillah* before and *Alhamdulillah* after.',
    ],
  },
  {
    re: /^(?:i'?m\s+working|at\s+work|busy\s+day|so\s+busy|working\s+hard|studying|at\s+school|in\s+class|got\s+an\s+exam|have\s+an\s+exam)$/i,
    category: 'smalltalk',
    replies: [
      'May Allah put barakah in your effort and ease every task! Remember: *Bismillah*, focus on one thing at a time, and take a 5-minute breather when you need it.',
      'Rooting for you! Say *"Rabbi yassir wa la tu’assir"* (My Lord, make it easy and do not make it difficult). You have got this!',
    ],
  },
  {
    re: /^(?:i'?m\s+overthinking|overthinking|my\s+mind\s+won'?t\s+stop|too\s+many\s+thoughts|stressed\s+about\s+life|everything\s+feels\s+hard|life\s+is\s+hard|i\s+feel\s+stuck|feeling\s+stuck)$/i,
    category: 'emotion',
    replies: [
      'Pause with me for one second — breathe in slowly, hold, and exhale. You do not need to figure out the whole month tonight; just pick one tiny, calm step for today and hand the rest to Allah. Want to tell me the main thing bothering you?',
    ],
  },
  {
    re: /^(?:i\s+miss\s+someone|missing\s+someone|feeling\s+nostalgic|thinking\s+about\s+someone|we\s+argued|had\s+a\s+fight|fight\s+with\s+my\s+partner|argument\s+with\s+my\s+(?:wife|husband|partner|mom|dad|friend))$/i,
    category: 'emotion',
    replies: [
      'Matters of the heart can hurt quietly and deeply. Take a gentle pause before sending a reply while emotions are high — cool water, a short breath, and speaking with honesty *and* softness go a long way. If you want practical steps to handle it, tell me what happened.',
    ],
  },
  {
    re: /^(?:i\s+need\s+encouragement|cheer\s+me\s+up|say\s+something\s+kind|tell\s+me\s+it'?s\s+going\s+to\s+be\s+okay|will\s+it\s+be\s+okay|am\s+i\s+okay)$/i,
    category: 'emotion',
    replies: [
      'It is going to be okay, Bi-idhnillah. You have already survived 100% of the heavy days you thought would break you, and Allah is still carrying you gently right now. Take today lightly.',
    ],
  },

  // Common Islamic quick-reference questions (zero API!)
  {
    re: /^(?:dua\s+before\s+(?:eating|food|meal)|before\s+eating\s+dua)$/i,
    category: 'islamic_quick',
    replies: [
      '**Dua Before Eating:**\n*Bismillah* (In the name of Allah).\nIf you forget at the start: *Bismillahi awwalahu wa akhirahu* (In the name of Allah at the beginning and the end).',
    ],
  },
  {
    re: /^(?:dua\s+after\s+(?:eating|food|meal)|after\s+eating\s+dua)$/i,
    category: 'islamic_quick',
    replies: [
      '**Dua After Eating:**\n*Alhamdulillahilladhi at’amana wa saqana wa ja’alana Muslimin.*\n("All praise is due to Allah who fed us, gave us drink, and made us Muslims.")',
    ],
  },
  {
    re: /^(?:dua\s+(?:before|for)\s+(?:sleeping|sleep|bed)|bedtime\s+dua|sleep\s+dua)$/i,
    category: 'islamic_quick',
    replies: [
      '**Dua Before Sleeping:**\n*Bismika Allahumma amutu wa ahya.*\n("In Your name, O Allah, I die and I live.")\nYou can also cup your hands, recite Al-Ikhlas, Al-Falaq, and An-Nas, and wipe lightly over your body.',
    ],
  },
  {
    re: /^(?:dua\s+(?:after|for)\s+waking\s*up|morning\s+waking\s+dua)$/i,
    category: 'islamic_quick',
    replies: [
      '**Dua Upon Waking:**\n*Alhamdulillahilladhi ahyana ba’da ma amatana wa ilayhin-nushur.*\n("All praise is for Allah who gave us life after causing us to die, and to Him is the resurrection.")',
    ],
  },
  {
    re: /^(?:dua\s+for\s+(?:travel|traveling|travelling|journey|safe\s+trip)|travel\s+dua)$/i,
    category: 'islamic_quick',
    replies: [
      '**Dua for Traveling:**\n*Subhanalladhi sakh-khara lana hadha wa ma kunna lahu muqrinin, wa inna ila Rabbina lamunqalibun.*\n("Glory be to Him who subjected this to us, and we could never have done it ourselves; and surely to our Lord we shall return.")',
    ],
  },
  {
    re: /^(?:dua\s+for\s+parents|parents\s+dua)$/i,
    category: 'islamic_quick',
    replies: [
      '**Dua for Parents (Quran 17:24):**\n*Rabbir-hamhuma kama rabbayani saghira.*\n("My Lord, have mercy upon them as they brought me up when I was small.")',
    ],
  },
  {
    re: /^(?:dua\s+for\s+(?:knowledge|studying|exam|exams|learning)|study\s+dua|exam\s+dua)$/i,
    category: 'islamic_quick',
    replies: [
      '**Dua for Knowledge (Quran 20:114):**\n*Rabbi zidni ilma.* ("My Lord, increase me in knowledge.")\nFor ease before exams: *Rabbi-shrah li sadri wa yassir li amri.* ("My Lord, expand my chest and ease my task.")',
    ],
  },
  {
    re: /^(?:dua\s+for\s+(?:anxiety|stress|worry|grief|sadness)|anxiety\s+dua)$/i,
    category: 'islamic_quick',
    replies: [
      '**Dua for Relief from Worry & Anxiety:**\n*Allahumma inni a’udhu bika minal-hammi wal-hazan, wal-‘ajzi wal-kasal, wal-bukhli wal-jubn, wa dala’id-dayni wa ghalabatir-rijal.*\n("O Allah, I seek refuge in You from worry and grief, helplessness and laziness, stinginess and cowardice, and heavy debt and overpowering forces.")',
    ],
  },
  {
    re: /^(?:dua\s+for\s+forgiveness|sayyidul\s+istighfar|istighfar\s+dua)$/i,
    category: 'islamic_quick',
    replies: [
      '**Quick Dua for Forgiveness:**\n*Rabbighfir li wa tub ‘alayya innaka Antat-Tawwabur-Rahim.*\n("My Lord, forgive me and accept my repentance; truly You are the Accepting of repentance, the Most Merciful.")',
    ],
  },
  {
    re: /^(?:what\s+are\s+the\s+)?(?:5|five)\s+pillars(?:\s+of\s+islam)?$/i,
    category: 'islamic_quick',
    replies: [
      '**The Five Pillars of Islam:**\n1. **Shahada** — Declaration of faith in one God (Allah) and Muhammad ﷺ as His Messenger.\n2. **Salah** — The five daily prayers.\n3. **Zakat** — Obligatory annual charity (2.5% of qualifying wealth).\n4. **Sawm** — Fasting during the month of Ramadan.\n5. **Hajj** — Pilgrimage to Makkah once in a lifetime if able.',
    ],
  },
  {
    re: /^(?:what\s+are\s+the\s+)?(?:5|five)\s+daily\s+prayers$/i,
    category: 'islamic_quick',
    replies: [
      '**The Five Daily Prayers:**\n1. **Fajr** — 2 Fard (before sunrise)\n2. **Dhuhr** — 4 Fard (midday)\n3. **Asr** — 4 Fard (afternoon)\n4. **Maghrib** — 3 Fard (just after sunset)\n5. **Isha** — 4 Fard (night)\n\nOpen **Prayer Times** in the app for your exact local schedule.',
    ],
  },
  {
    re: /^(?:what\s+is\s+)?(?:tawakkul|sabr|shukr|ihsan|iman|islam)$/i,
    category: 'islamic_quick',
    replies: [
      'Here is a crisp summary:\n- **Islam** — Peaceful submission to Allah’s guidance.\n- **Iman** — Deep faith in Allah, His angels, books, messengers, the Last Day, and divine decree.\n- **Ihsan** — Worshipping Allah as though you see Him; knowing He always sees you.\n- **Tawakkul** — Doing your best, then trusting the outcome fully to Allah.\n- **Sabr** — Steadfast patience through trials.\n- **Shukr** — Gratitude shown with the heart, tongue, and actions.',
    ],
  },
];

function handleDateTimeQuery(cleaned: string): string | null {
  if (/^(?:what(?:'s|\s+is)\s+the\s+time|what\s+time\s+is\s+it|current\s+time|time\s+now|time)$/i.test(cleaned)) {
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `According to your device, it is **${formatted}** right now. Check the **Home Sanctuary Clock** anytime for your live prayer countdown!`;
  }
  if (/^(?:what(?:'s|\s+is)\s+(?:today'?s\s+date|the\s+date|today)|what\s+day\s+is\s+it|date\s+today|today'?s\s+date)$/i.test(cleaned)) {
    const now = new Date();
    const formatted = now.toLocaleDateString([], {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    return `Today is **${formatted}**. You can view the matching Hijri date inside the **Hijri Calendar** section.`;
  }
  return null;
}

function tryAppGuideMatch(query: string): string | null {
  // Only auto-answer explicit app navigation/how-to questions so normal faith/life chats go to Gemini
  const appIntentRe =
    /\b(noortalk|habibi\s*chat|habibi\s*market|suq|marketplace|become\s+a?\s*seller|post\s+product|firdaus|ramadan\s*mode|offline\s*center|aliyah\s*memorise|kids\s*section|kids\s*and\s*learn|kids\s*&\s*learn|tour\s*guide|replay\s*tour|dark\s*mode|light\s*mode|tasbih|qibla|nearby\s*mosques|20\s*min|tahajjud\s*alarm|support\s*email|in\s+this\s+app|how\s+do\s+i\s+(?:post|sell|activate|use|find|open|turn\s+on|share))\b/i;
  if (!appIntentRe.test(query)) return null;

  const matches = findBestGuideMatches(query, 1);
  if (!matches.length) return null;
  const top = matches[0];
  const stepsText = top.steps?.length
    ? `\n\n${top.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`
    : '';
  return `**${top.title}**\n${top.answer}${stepsText}`;
}

/**
 * Checks if Aliyah can reply immediately from local knowledge with ZERO API requests.
 * Returns null whenever the message deserves the live AI model (complex questions,
 * web searches, long conversations, news, coding, image attachments, etc.).
 */
export function matchAliyahLocalReply(rawText: string): AliyahLocalReply | null {
  const normalized = normalize(rawText);
  if (!normalized) return null;

  // Never intercept deep / live-search / creative requests
  if (HARD_LIVE_KEYWORDS_RE.test(normalized)) return null;

  const cleaned = stripPunct(normalized);
  if (!cleaned) return null;

  // 1. Exact date/time checks
  const dtReply = handleDateTimeQuery(cleaned);
  if (dtReply) return { text: dtReply, category: 'datetime' };

  // 2. Exact casual, greeting, emotional, & quick Islamic matches
  for (const rule of EXACT_RULES) {
    if (rule.re.test(cleaned)) {
      return { text: pick(rule.replies), category: rule.category };
    }
  }

  // 3. Greeting + short local phrase combo (e.g., "salam how are you", "hi dua for sleep")
  let greetingPrefix = '';
  let remainder = cleaned;
  if (ISLAMIC_GREETING_PREFIX_RE.test(cleaned)) {
    const rest = cleaned.replace(ISLAMIC_GREETING_PREFIX_RE, '').trim();
    if (rest && rest !== cleaned) {
      greetingPrefix = 'Wa alaikum assalam! ';
      remainder = rest;
    }
  } else if (CASUAL_GREETING_PREFIX_RE.test(cleaned)) {
    const rest = cleaned.replace(CASUAL_GREETING_PREFIX_RE, '').trim();
    if (rest && rest !== cleaned) {
      greetingPrefix = 'Hi there! ';
      remainder = rest;
    }
  }

  if (greetingPrefix && remainder) {
    const dtSub = handleDateTimeQuery(remainder);
    if (dtSub) return { text: `${greetingPrefix}${dtSub}`, category: 'datetime' };

    for (const rule of EXACT_RULES) {
      if (rule.re.test(remainder)) {
        return { text: `${greetingPrefix}${pick(rule.replies)}`, category: rule.category };
      }
    }

    const appSub = tryAppGuideMatch(remainder);
    if (appSub) {
      return { text: `${greetingPrefix}${appSub}`, category: 'app_guide' };
    }
  }

  // 4. Short explicit app-guide questions (<= 14 words)
  if (cleaned.split(' ').length <= 14) {
    const appReply = tryAppGuideMatch(cleaned);
    if (appReply) {
      return { text: appReply, category: 'app_guide' };
    }
  }

  return null;
}
