export type PillarVideoCategory =
  | 'Masterclass'
  | 'Step-by-Step'
  | 'Wudu & Prep'
  | 'Common Mistakes'
  | 'Pronunciation & Duas'
  | 'Animated Guide';

export const PILLAR_VIDEO_CATEGORIES: PillarVideoCategory[] = [
  'Masterclass',
  'Step-by-Step',
  'Wudu & Prep',
  'Common Mistakes',
  'Pronunciation & Duas',
  'Animated Guide',
];

export interface VideoTimestamp {
  time: string;
  seconds: number;
  title: string;
  note: string;
}

export interface VideoItem {
  id: string;
  title: string;
  subtitle: string;
  speaker: string;
  duration: string;
  videoUrl: string;
  embedId: string;
  thumbnailUrl: string;
  category: PillarVideoCategory;
  description: string;
  keyTimestamps: VideoTimestamp[];
}

export interface PillarMediaGuide {
  pillarId: string;
  pillarName: string;
  pillarArabic: string;
  videos: VideoItem[];
  animationDetails: {
    title: string;
    description: string;
    stages: { id: string; name: string; arabic: string; explanation: string }[];
  };
}

export const PILLAR_ORDER = ['shahada', 'salah', 'zakat', 'sawm', 'hajj'] as const;

export const PILLAR_MEDIA_GUIDES: Record<string, PillarMediaGuide> = {
  shahada: {
    pillarId: 'shahada',
    pillarName: 'The Shahadah',
    pillarArabic: 'الشَّهَادَةُ',
    videos: [
      {
        id: 'shahada_main',
        title: 'The Essence & 7 Conditions of the Shahadah',
        subtitle: 'The foundational declaration of Islamic Monotheism (Tawhid)',
        speaker: 'Comprehensive Islamic Guide',
        duration: '14:20',
        videoUrl: 'https://www.youtube.com/watch?v=F_f8rZp5gY8',
        embedId: 'F_f8rZp5gY8',
        thumbnailUrl: 'https://images.unsplash.com/photo-1542816417-0983c9c9ad53?auto=format&fit=crop&w=1200&q=80',
        category: 'Masterclass',
        description: 'A profound visual exposition of the two testimonies: "Ash-hadu an la ilaha illallah wa ash-hadu anna Muhammadan Rasulullah." Understand the difference between mere tongue pronunciation and living the conditions of knowledge, certainty, sincere devotion, and love.',
        keyTimestamps: [
          { time: '00:00', seconds: 0, title: 'The Weight of the Kalimah', note: 'Heavier on the scale than the seven heavens and earth' },
          { time: '03:45', seconds: 225, title: 'Negation (La Ilaha) & Affirmation (Illallah)', note: 'Completely eradicating all false idols before affirming the Creator' },
          { time: '08:15', seconds: 495, title: 'The 7 Essential Conditions', note: 'Knowledge (Ilm), Certainty (Yaqeen), Sincerity (Ikhlas), Truthfulness (Sidq), Love (Mahabbah), Submission (Inqiyad), and Acceptance (Qabul)' },
          { time: '12:00', seconds: 720, title: 'The Testimony of Prophethood', note: 'Following the Sunnah and exemplary character of the Final Messenger ﷺ' }
        ]
      },
      {
        id: 'shahada_reverts',
        title: 'How to Take the Shahadah for Beginners & Reverts',
        subtitle: 'Arabic pronunciation, English translation, and immediate next steps',
        speaker: 'Step-by-Step New Muslim Guide',
        duration: '08:35',
        videoUrl: 'https://www.youtube.com/watch?v=W9j3_22v3vY',
        embedId: 'W9j3_22v3vY',
        thumbnailUrl: 'https://images.unsplash.com/photo-1590076215667-875d4ef2d7ee?auto=format&fit=crop&w=1200&q=80',
        category: 'Step-by-Step',
        description: 'Clear, phonetic step-by-step breakdown of how to recite the testimony of faith with conviction, understanding every word, followed by essential first practices (Ghusl, basic prayer steps, and community support).',
        keyTimestamps: [
          { time: '00:00', seconds: 0, title: 'Intention and Sincerity', note: 'Entering Islam with pure heart' },
          { time: '02:10', seconds: 130, title: 'Slow Phonetic Recitation', note: 'Practicing the Arabic syllables clearly' },
          { time: '05:00', seconds: 300, title: 'What Changes After Shahadah', note: 'All past sins forgiven, fresh clean slate' }
        ]
      }
    ],
    animationDetails: {
      title: 'Tawhid Radiant Starburst & Spiritual Affirmation',
      description: 'Watch the light of Monotheism disperse doubts and ignite the spiritual heart.',
      stages: [
        { id: '1', name: 'Al-Nafy (The Negation)', arabic: 'لا إِلٰهَ', explanation: 'Denial of all false deities, ego worshipping, materialism, and superstitions.' },
        { id: '2', name: 'Al-Ithbat (The Affirmation)', arabic: 'إِلَّا اللّٰهُ', explanation: 'Affirming singular, undisputed sovereignty and worship exclusively to Allah.' },
        { id: '3', name: 'Al-Risalah (The Messenger)', arabic: 'مُحَمَّدٌ رَسُولُ اللّٰهِ', explanation: 'Accepting the final revelation and following the living sunnah of Prophet Muhammad ﷺ.' }
      ]
    }
  },
  salah: {
    pillarId: 'salah',
    pillarName: 'The Salah (Prayer)',
    pillarArabic: 'الصَّلَاةُ',
    videos: [
      {
        id: 'salah_complete',
        title: 'The Complete Step-by-Step Salah Guide (2, 3 & 4 Rak’ats)',
        subtitle: 'Authentic guide to praying exactly as Prophet Muhammad ﷺ taught',
        speaker: 'One Islam Productions / Authentic Sunnah Guide',
        duration: '18:45',
        videoUrl: 'https://www.youtube.com/watch?v=k4m_w0rQvG4',
        embedId: 'k4m_w0rQvG4',
        thumbnailUrl: 'https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1200&q=80',
        category: 'Masterclass',
        description: 'The definitive visual prayer masterclass. Follow from the opening Takbiratul Ihram, hand placement, recitation of Surat Al-Fatiha, precise Ruku bowing, rising in I’tidal, dual Sujud prostration, sitting in Jalsah, Tashahhud recitation, and concluding Tasleem.',
        keyTimestamps: [
          { time: '00:00', seconds: 0, title: 'Prerequisites: Taharah & Qiblah', note: 'Purifying the body and orienting towards Makkah' },
          { time: '02:30', seconds: 150, title: 'Takbiratul Ihram & Qiyam', note: 'Raising hands and placing right over left' },
          { time: '06:10', seconds: 370, title: 'The Perfect Ruku (Bowing)', note: 'Flat back aligned horizontally with head' },
          { time: '10:45', seconds: 645, title: 'The Peak of Proximity: Sujud', note: 'Prostrating on seven bones with total humility' },
          { time: '15:20', seconds: 920, title: 'Tashahhud & Final Tasleem', note: 'Reciting At-Tahiyyat and turning right and left' }
        ]
      },
      {
        id: 'salah_wudu',
        title: 'How to Perform Wudu (Ablution) Step by Step',
        subtitle: 'The essential physical & spiritual purification key to prayer',
        speaker: 'Prophetic Method Tutorial',
        duration: '06:30',
        videoUrl: 'https://www.youtube.com/watch?v=kQj_3z7M068',
        embedId: 'kQj_3z7M068',
        thumbnailUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1200&q=80',
        category: 'Wudu & Prep',
        description: 'Complete guide to the ablution: washing hands 3 times, rinsing mouth and nose, washing face, arms up to elbows, wiping the head, ears, and washing feet up to ankles, with closing Dua.',
        keyTimestamps: [
          { time: '00:00', seconds: 0, title: 'Intention & Bismillah', note: 'Initiating Wudu with clean water' },
          { time: '01:15', seconds: 75, title: 'Washing Face & Forearms', note: 'Ensuring full coverage from hairline to chin' },
          { time: '03:40', seconds: 220, title: 'Wiping Head & Washing Feet', note: 'Completing the Sunnah sequence' },
          { time: '05:10', seconds: 310, title: 'Dua After Wudu', note: 'Eight gates of Paradise opened for the reciter' }
        ]
      },
      {
        id: 'salah_mistakes',
        title: 'Common Mistakes in Salah & How to Correct Them',
        subtitle: 'Rushing, improper back alignment, moving before the Imam, and distracted Khushu',
        speaker: 'Fiqh of Prayer Mastery',
        duration: '11:15',
        videoUrl: 'https://www.youtube.com/watch?v=I0mQYgG_bEQ',
        embedId: 'I0mQYgG_bEQ',
        thumbnailUrl: 'https://images.unsplash.com/photo-1507692049790-de58290a4334?auto=format&fit=crop&w=1200&q=80',
        category: 'Common Mistakes',
        description: 'Learn the most frequent errors made in daily prayers and how to achieve tranquility (Tuma’ninah) and deep focus in every single unit of prayer.',
        keyTimestamps: [
          { time: '00:00', seconds: 0, title: 'Lack of Tuma’ninah (Tranquility)', note: 'Pausing until all joints rest before moving' },
          { time: '03:20', seconds: 200, title: 'Looking Around & Eyes Focus', note: 'Fixing gaze upon the place of prostration' },
          { time: '07:15', seconds: 435, title: 'Incorrect Sujud Hand & Foot Posture', note: 'Keeping toes pointed forward to Qiblah' }
        ]
      }
    ],
    animationDetails: {
      title: '7-Stage Animated Salah Motion Visualizer',
      description: 'Step-by-step kinetic visualization of the physical and spiritual prayer positions.',
      stages: [
        { id: 'takbir', name: 'Takbiratul Ihram', arabic: 'تَكْبِيرَةُ الْإِحْرَامِ', explanation: 'Hands raised to earlobes/shoulders declaring Allah is Greater than everything.' },
        { id: 'qiyam', name: 'Qiyam (Standing)', arabic: 'الْقِيَامُ وَقِرَاءَةُ الْفَاتِحَةِ', explanation: 'Right hand over left upon the chest, reciting Surat Al-Fatihah with reverence.' },
        { id: 'ruku', name: 'Ruku (Bowing)', arabic: 'الرُّكُوعُ وَالتَّسْبِيحُ', explanation: 'Bowing with flat back, hands grasping knees: Subhana Rabbiyal Azeem.' },
        { id: 'itidal', name: 'I’tidal (Rising)', arabic: 'الِاعْتِدَالُ مِنَ الرُّكُوعِ', explanation: 'Standing straight: Sami Allahu liman hamidah, Rabbana wa lakal hamd.' },
        { id: 'sujud', name: 'Sujud (Prostration)', arabic: 'السُّجُودُ عَلَى سَبْعَةِ أَعْظَامٍ', explanation: 'Seven limbs touching the ground in total humility before the Divine.' },
        { id: 'jalsah', name: 'Jalsah (Sitting)', arabic: 'الْجُلُوسُ بَيْنَ السَّجْدَتَيْنِ', explanation: 'Peaceful pause between prostrations seeking forgiveness: Rabbighfir li.' },
        { id: 'tasleem', name: 'Tasleem (Salutations)', arabic: 'التَّسْلِيمُ يَمِينًا وَشِمَالًا', explanation: 'Turning right then left: Assalamu alaykum wa rahmatullah.' }
      ]
    }
  },
  zakat: {
    pillarId: 'zakat',
    pillarName: 'The Zakat (Purifying Charity)',
    pillarArabic: 'الزَّكَاةُ',
    videos: [
      {
        id: 'zakat_main',
        title: 'Zakat Explained: Calculating Nisab, Assets & The 8 Beneficiaries',
        subtitle: 'Visual breakdown of Islamic economic social justice and wealth purification',
        speaker: 'Islamic Relief / Global Scholars',
        duration: '15:10',
        videoUrl: 'https://www.youtube.com/watch?v=eBfG7eAdfu4',
        embedId: 'eBfG7eAdfu4',
        thumbnailUrl: 'https://images.unsplash.com/photo-1532629345422-7515f3d16bb6?auto=format&fit=crop&w=1200&q=80',
        category: 'Masterclass',
        description: 'Zakat is not voluntary tipping—it is a divine right of the poor upon the surplus wealth of the capable. Learn how 2.5% on qualifying wealth held for one lunar year purifies savings, eliminates poverty, and establishes social balance.',
        keyTimestamps: [
          { time: '00:00', seconds: 0, title: 'Why Zakat Means Purification & Growth', note: 'Wealth never decreases from giving charity' },
          { time: '04:15', seconds: 255, title: 'Understanding Nisab & The Hawl', note: 'The minimum threshold and 1 full lunar year condition' },
          { time: '08:40', seconds: 520, title: 'What is Zakatable? (Gold, Silver, Cash, Stocks)', note: 'Calculating net qualifying wealth easily' },
          { time: '12:30', seconds: 750, title: 'The 8 Quranic Categories of Beneficiaries', note: 'Explicitly detailed in Surah At-Tawbah 9:60' }
        ]
      },
      {
        id: 'zakat_calc',
        title: 'How to Calculate Your Zakat Step-by-Step',
        subtitle: 'Practical numbers, examples, and deductions',
        speaker: 'Practical Islamic Finance Guide',
        duration: '09:45',
        videoUrl: 'https://www.youtube.com/watch?v=4nU1Z5E3_6w',
        embedId: '4nU1Z5E3_6w',
        thumbnailUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=1200&q=80',
        category: 'Step-by-Step',
        description: 'Step-by-step arithmetic worksheet showing how to add cash, gold, trade inventory, subtract immediate debts, check against gold/silver Nisab, and calculate 2.5%.',
        keyTimestamps: [
          { time: '00:00', seconds: 0, title: 'Nisab Value Today', note: 'Using current gold and silver market prices' },
          { time: '03:10', seconds: 190, title: 'Deducting Liabilities', note: 'Subtracting immediate due expenses' },
          { time: '06:40', seconds: 400, title: 'Final 2.5% Multiplication', note: 'Paying promptly to qualified recipients' }
        ]
      }
    ],
    animationDetails: {
      title: 'Wealth Flow & 2.5% Purification Balance',
      description: 'Interactive visualization of how surplus wealth flows into societal nourishment.',
      stages: [
        { id: 'nisab', name: 'Nisab Threshold', arabic: 'نِصَابُ الزَّكَاةِ', explanation: 'Qualifying wealth exceeding approx 85g gold or 595g silver.' },
        { id: 'hawl', name: 'The Lunar Year (Hawl)', arabic: 'حَوْلَانُ الْحَوْلِ', explanation: 'Maintaining qualifying surplus across 354 lunar days.' },
        { id: 'purify', name: '2.5% Extraction', arabic: 'إِخْرَاجُ حَقِّ الْمَالِ', explanation: 'Deducting the pure 2.5% right belonging to the vulnerable.' },
        { id: 'distribution', name: '8 Deserving Groups', arabic: 'مَصَارِفُ الزَّكَاةِ الثَّمَانِيَةُ', explanation: 'Direct distribution to the poor, needy, indebted, and community pillars.' }
      ]
    }
  },
  sawm: {
    pillarId: 'sawm',
    pillarName: 'The Sawm (Fasting of Ramadan)',
    pillarArabic: 'الصَّوْمُ',
    videos: [
      {
        id: 'sawm_main',
        title: 'The Inner Secrets & Rules of Fasting in Ramadan',
        subtitle: 'A cinematic journey through dawn-to-sunset discipline, Quran, and Laylatul Qadr',
        speaker: 'Yaqeen Institute / Islamic Educational Cinema',
        duration: '16:50',
        videoUrl: 'https://www.youtube.com/watch?v=VzEw5hQ_5u4',
        embedId: 'VzEw5hQ_5u4',
        thumbnailUrl: 'https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&w=1200&q=80',
        category: 'Masterclass',
        description: 'Fasting is an intimate shield between the servant and Allah. Experience the daily rhythm of Suhoor, intentional restraint of tongue and eyes, the joy of Iftar at sunset, and the spiritual high of Taraweeh nightly prayers.',
        keyTimestamps: [
          { time: '00:00', seconds: 0, title: 'The Intention (Niyyah) & Suhoor', note: 'The blessed pre-dawn meal full of barakah' },
          { time: '04:30', seconds: 270, title: 'The True Fast of the Limbs', note: 'Abstaining from backbiting, anger, and vain talk' },
          { time: '09:15', seconds: 555, title: 'The Sweetness of Iftar', note: 'Two joys: one when breaking fast, one when meeting Lord' },
          { time: '13:00', seconds: 780, title: 'The Last Ten Nights & Laylatul Qadr', note: 'A single night better than a thousand months of worship' }
        ]
      },
      {
        id: 'sawm_rules',
        title: 'Essential Rules of Fasting: What Breaks & Does Not Break Fast',
        subtitle: 'Medical inhalers, injections, swallowing saliva, accidental eating, and travel exemptions',
        speaker: 'Fiqh of Ramadan Guide',
        duration: '10:20',
        videoUrl: 'https://www.youtube.com/watch?v=1T3PqU7vM8c',
        embedId: '1T3PqU7vM8c',
        thumbnailUrl: 'https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1200&q=80',
        category: 'Step-by-Step',
        description: 'Clear, reassuring fiqh answers on contemporary questions regarding what breaks the fast and what is permitted, ensuring peace of mind during Ramadan.',
        keyTimestamps: [
          { time: '00:00', seconds: 0, title: 'Things That Invalidate the Fast', note: 'Eating, drinking, and intentional relations' },
          { time: '03:45', seconds: 225, title: 'Things That DO NOT Break the Fast', note: 'Tasting food without swallowing, brushing teeth, eye drops' },
          { time: '07:20', seconds: 440, title: 'Exemptions & Making Up Days (Qada / Fidyah)', note: 'Pregnant, nursing, ill, and elderly guidelines' }
        ]
      }
    ],
    animationDetails: {
      title: 'Solar & Lunar Fasting Diurnal Cycle',
      description: 'Visual animation tracing the sun from Suhoor, through the day of patience, to sunset Iftar.',
      stages: [
        { id: 'suhoor', name: 'Suhoor & Niyyah', arabic: 'السُّحُورُ وَالنِّيَّةُ', explanation: 'Pre-dawn nourishment and firm inward intention before True Dawn (Fajr).' },
        { id: 'restraint', name: 'The Day of Patience (Sabr)', arabic: 'صَبْرُ النَّهَارِ وَحِفْظُ الْجَوَارِحِ', explanation: 'Guard the tongue, eyes, and heart while feeling empathy for the hungry.' },
        { id: 'iftar', name: 'Maghrib Iftar (Sunset Joy)', arabic: 'فَرْحَةُ الإِفْطَارِ عِنْدَ الْغُرُوبِ', explanation: 'Breaking fast on dates and water with the accepted supplication of the fasting person.' },
        { id: 'qiyam_night', name: 'Nightly Taraweeh & Quran', arabic: 'قِيَامُ اللَّيْلِ وَالتَّرَاوِيحُ', explanation: 'Immersing in communal recitation of the Holy Quran through the night.' }
      ]
    }
  },
  hajj: {
    pillarId: 'hajj',
    pillarName: 'The Hajj (Pilgrimage)',
    pillarArabic: 'الْحَجُّ',
    videos: [
      {
        id: 'hajj_main',
        title: 'The Visual 3D Step-by-Step Hajj Pilgrimage Walkthrough',
        subtitle: 'Following the blessed footsteps of Prophet Ibrahim and Muhammad ﷺ in Makkah',
        speaker: 'Visual Islamic Pilgrimage Series',
        duration: '22:15',
        videoUrl: 'https://www.youtube.com/watch?v=J8tQoT6qC7w',
        embedId: 'J8tQoT6qC7w',
        thumbnailUrl: 'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1200&q=80',
        category: 'Animated Guide',
        description: 'Hajj is the ultimate physical and spiritual journey of a lifetime. Follow the route from entering the sacred state of Ihram, circling the Kaaba (Tawaf), running between Safa and Marwa (Sa’i), standing on Mount Arafat, collecting pebbles in Muzdalifah, and stoning the Jamarat in Mina.',
        keyTimestamps: [
          { time: '00:00', seconds: 0, title: 'The Miqat & Entering Ihram', note: 'Donning two seamless white garments—shedding all earthly status' },
          { time: '05:20', seconds: 320, title: 'Tawaf around the Kaaba & Sa’i', note: 'Seven circuits aligning heart with the angels around the Throne' },
          { time: '09:40', seconds: 580, title: 'Day 9: The Standing on Mount Arafat', note: '"Hajj is Arafat" — the grand rehearsal for the Day of Judgment' },
          { time: '14:30', seconds: 870, title: 'Muzdalifah Night Under the Stars', note: 'Gathering pebbles in peaceful reflection' },
          { time: '18:15', seconds: 1095, title: 'Mina Jamarat & The Farewell Tawaf', note: 'Rejecting Satan and returning home pure of all sins' }
        ]
      },
      {
        id: 'hajj_daybyday',
        title: 'Day by Day Guide to Hajj & Umrah Rituals',
        subtitle: '8th Dhul Hijjah (Tarwiyah) through 13th Dhul Hijjah (Tashreeq)',
        speaker: 'Comprehensive Hajj Training Institute',
        duration: '14:50',
        videoUrl: 'https://www.youtube.com/watch?v=5P9vXy5u8qI',
        embedId: '5P9vXy5u8qI',
        thumbnailUrl: 'https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1200&q=80',
        category: 'Step-by-Step',
        description: 'Detailed daily checklist covering movement between Mina tent city, the plain of Arafat, Muzdalifah overnight stay, Ramy al-Jamarat stoning, sacrifice (Qurbani), shaving/trimming hair (Halq/Taqseer), and Tawaf Al-Ifadah.',
        keyTimestamps: [
          { time: '00:00', seconds: 0, title: 'Day 1 (8th Dhul Hijjah): Mina', note: 'Praying 5 prayers shortened in Mina' },
          { time: '04:10', seconds: 250, title: 'Day 2 (9th Dhul Hijjah): Arafat & Muzdalifah', note: 'The pillar of Hajj and evening departure' },
          { time: '08:30', seconds: 510, title: 'Day 3 (10th Dhul Hijjah): Eid Day in Mina', note: 'Jamarat, Qurbani, Halq, and Tawaf Ifadah' },
          { time: '12:00', seconds: 720, title: 'Days 4-6 (11th-13th): Tashreeq Days', note: 'Stoning all 3 Jamarat and Farewell Tawaf' }
        ]
      }
    ],
    animationDetails: {
      title: 'Dynamic Tawaf Orbit & Pilgrimage Geography Map',
      description: 'Kinetic 3D-styled Kaaba circumambulation and journey milestones.',
      stages: [
        { id: 'ihram', name: '1. Ihram & Talbiyah', arabic: 'الإِحْرَامُ وَالتَّلْبِيَةُ', explanation: 'Labbaik Allahumma Labbaik — responding to the eternal call of Allah.' },
        { id: 'tawaf', name: '2. Tawaf & Sa’i', arabic: 'الطَّوَافُ حَوْلَ الْكَعْبَةِ وَالسَّعْيُ', explanation: 'Circling the Kaaba 7 times and pacing between Safa and Marwa.' },
        { id: 'arafat', name: '3. Standing at Arafat', arabic: 'الْوُقُوفُ بِعَرَفَةَ (يَوْمُ الْحَجِّ الأَكْبَرُ)', explanation: 'The supreme afternoon of weeping, repentance, and universal forgiveness.' },
        { id: 'muzdalifah', name: '4. Muzdalifah & Mina Jamarat', arabic: 'الْمُزْدَلِفَةُ وَرَمْيُ الْجِمَارِ', explanation: 'Overnight beneath open skies, stoning the pillars of temptation.' },
        { id: 'wida', name: '5. Farewell Tawaf (Wida’)', arabic: 'طَوَافُ الْوَدَاعِ', explanation: 'Final affectionate circumambulation before departing the Sacred City.' }
      ]
    }
  }
};
