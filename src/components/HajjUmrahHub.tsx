import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Map as MapIcon, 
  BookOpen, 
  Sparkles, 
  CheckSquare, 
  Compass, 
  ArrowRight,
  Navigation,
  ArrowLeft,
  Info,
  Clock,
  Heart,
  RotateCcw,
  Zap,
  Globe,
  Tent,
  Waves,
  Moon,
  Gamepad2,
  Train,
  Smartphone,
  ShieldCheck,
  CheckCircle2,
  Calendar,
  Layers,
  MapPin,
  Volume2,
  Users,
  Search,
  ExternalLink,
  Award,
  ChevronDown,
  X
} from 'lucide-react';
import HajjGame3D from './HajjGame3D.tsx';
import HajjMap from './HajjMap.tsx';
import kaabaPilgrimageBg from '../assets/images/resource_kaaba_pilgrimage_1795771955872.jpg';

interface HajjUmrahHubProps {
  onNavigate: (view: string, subView?: string) => void;
  addHasanat: (amount: number) => void;
  incrementDua: () => void;
}

const MODERN_LOGISTICS = [
  {
    title: "Nusuk App & Rawdah Permits",
    icon: Smartphone,
    color: "text-purple-400",
    bg: "bg-purple-400/10",
    desc: "Saudi Arabia's official unified platform. Required for booking your sacred slot into the Rawdah Ash-Sharifah in Madinah and verifying Umrah permits.",
    tips: [
      "Book your Rawdah permit immediately upon visa approval as slots fill weeks in advance.",
      "Separate visiting hours apply for men (early morning & late night) and women (morning & post-Isha).",
      "Keep digital Nusuk QR code readily accessible on your phone at gate checkpoints."
    ]
  },
  {
    title: "Haramain High-Speed Railway",
    icon: Train,
    color: "text-emerald-400",
    bg: "bg-emerald-400/10",
    desc: "State-of-the-art 300 km/h bullet train connecting Makkah, Jeddah Airport (JED), King Abdullah Economic City (KAEC), and Madinah.",
    tips: [
      "Travel time between Makkah and Madinah is only 2 hours and 20 minutes.",
      "Direct station located inside Terminal 1 of King Abdulaziz International Airport (Jeddah).",
      "Standard luggage allowance: 1 large suitcase (up to 25kg) and 1 handbag (up to 7kg)."
    ]
  },
  {
    title: "Makkah Route & Pre-Clearance",
    icon: ShieldCheck,
    color: "text-amber-400",
    bg: "bg-amber-400/10",
    desc: "Immigration pre-clearance initiative at departure airports allowing pilgrims to bypass customs in Saudi Arabia and have luggage sent straight to hotels.",
    tips: [
      "Available in selected partner countries (e.g., Malaysia, Indonesia, Pakistan, Morocco, Turkey, Bangladesh).",
      "Ensure all biometric visa forms are finalized before heading to departure airport terminal."
    ]
  },
  {
    title: "Zamzam Water Transport Rules",
    icon: Waves,
    color: "text-blue-400",
    bg: "bg-blue-400/10",
    desc: "Official automated 5-liter boxed Zamzam packages for departing international pilgrims.",
    tips: [
      "Available for purchase at designated airport kiosks in Jeddah and Madinah (~12.5 SAR).",
      "Most international airlines permit 1 complimentary 5L Zamzam box checked per ticketed passenger.",
      "Do not pack unsealed liquid bottles inside checked baggage to prevent confiscation."
    ]
  },
  {
    title: "Mobility & Golf Cart Services",
    icon: Navigation,
    color: "text-cyan-400",
    bg: "bg-cyan-400/10",
    desc: "Electric golf carts and manual wheelchair tracks available inside Masjid Al-Haram for seniors, disabled pilgrims, and families.",
    tips: [
      "Electric golf carts operate on the Mezzanine floor for Tawaf and on the upper deck for Sa'i.",
      "Official electric carts can be rented via the Tanaqol service app or directly at the Haram bridges.",
      "Free wheelchairs available at designated distribution points near King Abdulaziz Gate."
    ]
  }
];

const UMRAH_STEPS = [
  {
    step: 1,
    title: "Miqat & Ihram Consecration",
    arabic: "لَبَّيْكَ اللَّهُمَّ عُمْرَةً",
    transliteration: "Labbayk Allahumma 'Umrah",
    translation: "Here I am, O Allah, making the intention for Umrah.",
    desc: "Cleanse body (Ghusl), apply perfume (to body before wearing cloth only), and don the two white seamless unstitched cloths (Izar & Rida) for men, or modest normal clothing for women before crossing the designated Miqat perimeter. Make the Niyyah and begin reciting the Talbiyah continuously.",
    rules: ["No cutting nails or hair", "No perfume on Ihram cloth", "No hunting or cutting trees", "Men must not cover head with fitted cloth", "No marital relations"],
    location: "Designated Miqat (e.g. Dhul Hulaifah, Yalamlam, Qarn al-Manazil, Masjid Aisha for locals)"
  },
  {
    step: 2,
    title: "Entering Masjid Al-Haram",
    arabic: "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
    transliteration: "Allahumma-ftah li abwaba rahmatik",
    translation: "O Allah, open for me the doors of Your mercy.",
    desc: "Enter the Grand Mosque leading with your right foot. When your gaze first falls upon the Holy Kaaba, make heartfelt supplications as this is a blessed moment of answered Du'a. Cease reciting the Talbiyah upon commencing Tawaf.",
    rules: ["Maintain state of Wudu", "Lower gaze and remain serene", "Proceed to the Black Stone corner to align for Tawaf"],
    location: "Masjid Al-Haram, Makkah"
  },
  {
    step: 3,
    title: "Tawaf Al-Umrah (7 Circuits)",
    arabic: "بِسْمِ اللَّهِ وَاللَّهُ أَكْبَرُ",
    transliteration: "Bismillahi Allahu Akbar",
    translation: "In the name of Allah, Allah is the Greatest.",
    desc: "Perform 7 complete counter-clockwise circuits around the Kaaba, starting and ending at the corner of the Black Stone (Hajar al-Aswad). For men: practice Idtiba (uncovering right shoulder) throughout all 7 laps, and Ramal (quickened pace) in the first 3 laps. Between the Yemeni Corner (Rukn Al-Yamani) and the Black Stone, recite: 'Rabbana atina fid-dunya hasanah wa fil-akhirati hasanah wa qina 'adhaban-nar'.",
    rules: ["Keep Kaaba to your left", "Walk outside Hijr Ismail (Hateem)", "Point right palm to Black Stone if unable to kiss it"],
    location: "Mataf (Kaaba Courtyard)"
  },
  {
    step: 4,
    title: "Maqam Ibrahim & Drinking Zamzam",
    arabic: "وَاتَّخِذُوا مِن مَّقَامِ إِبْرَاهِيمَ مُصَلًّى",
    transliteration: "Wattakhidhu min maqami Ibrahima musalla",
    translation: "And take the Station of Abraham as a place of prayer. (2:125)",
    desc: "After completing 7 circuits, cover your right shoulder and offer 2 Rak'ahs of Sunnah prayer behind Maqam Ibrahim (or anywhere in the Haram if crowded), reciting Surah Al-Kafirun in the 1st Rak'ah and Surah Al-Ikhlas in the 2nd. Then proceed to the Zamzam water stations, drink plentifully while standing, face the Qibla, and make sincere Du'a.",
    rules: ["Pray without obstructing walking pilgrims", "Pour water over head for Barakah"],
    location: "Near Maqam Ibrahim & Zamzam Taps"
  },
  {
    step: 5,
    title: "Sa'i Between Safa & Marwa",
    arabic: "إِنَّ الصَّفَا وَالْمَرْوَةَ مِن شَعَائِرِ اللَّهِ",
    transliteration: "Innas-Safa wal-Marwata min sha'a'irillah",
    translation: "Indeed, Safa and Marwa are among the symbols of Allah. (2:158)",
    desc: "Proceed to Mount Safa to begin Sa'i. Face the Kaaba, raise your hands, praise Allah, and walk towards Marwa (1 lap). Complete 7 laps total (ending at Marwa). Men run/jog lightly between the green fluorescent markers. Supplicate abundantly throughout each lap.",
    rules: ["Start at Safa (Lap 1), end at Marwa (Lap 7)", "Wudu is recommended but not strictly mandatory for Sa'i", "Air-conditioned multi-level tracks available"],
    location: "Mas'a (Safa & Marwa Gallery)"
  },
  {
    step: 6,
    title: "Halq (Shaving) or Taqsir (Trimming)",
    arabic: "الْحَمْدُ لِلَّهِ عَلَى تَمَامِ الْعُمْرَةِ",
    transliteration: "Alhamdulillahi 'ala tamamil 'Umrah",
    translation: "All praise belongs to Allah for the completion of Umrah.",
    desc: "Men shave the entire head (Halq - triple reward) or trim hair evenly all around by at least 1-2 cm (Taqsir). Women trim approximately 1-2 cm (length of a fingertip) from the end of their braid or ponytail. With this ritual completed, all Ihram restrictions are lifted and your Umrah is fulfilled!",
    rules: ["Official barbers located at Marwa exit bridges and Clock Tower basements", "Sanitary single-use blades are legally enforced in Saudi Arabia"],
    location: "Marwa Exits / Certified Barbers"
  }
];

const HAJJ_DAYS = [
  {
    day: "Day 1 (8th Dhul Hijjah)",
    name: "Yawm at-Tarwiyah (Day of Deliberation)",
    summary: "Pilgrims enter Ihram for Hajj and travel to Mina, the City of Tents.",
    actions: [
      "Wear Ihram from hotel and pronounce Niyyah for Hajj: 'Labbayk Allahumma Hajjan'.",
      "Proceed to Mina before Dhuhr prayer.",
      "Pray Dhuhr, Asr, Maghrib, Isha, and Fajr of the 9th shortened but not combined in Mina tents.",
      "Spend the night in Mina engaged in Dhikr, Quran, and rest."
    ]
  },
  {
    day: "Day 2 (9th Dhul Hijjah)",
    name: "Yawm Arafah (The Pinnacle of Hajj)",
    summary: "The defining day: Standing on the plains of Arafah followed by night in Muzdalifah.",
    actions: [
      "Depart Mina for Arafat after sunrise.",
      "Listen to the Arafah Khutbah at Masjid Namirah (or in your tent via broadcast).",
      "Pray Dhuhr and Asr combined and shortened at Dhuhr time.",
      "Wuqoof (Standing): Spend the entire afternoon until sunset making deep, tearful Du'a and repentance.",
      "At sunset (without praying Maghrib), depart quietly to Muzdalifah.",
      "In Muzdalifah: Pray Maghrib and Isha combined with one Adhan and two Iqamahs. Sleep under open sky and gather 49-70 small pebbles (size of chickpeas)."
    ]
  },
  {
    day: "Day 3 (10th Dhul Hijjah)",
    name: "Yawm an-Nahr (Eid al-Adha)",
    summary: "The busiest day: Ramy, Sacrifice, Shaving, and Tawaf Ifadah.",
    actions: [
      "Pray Fajr in Muzdalifah at its earliest time, make Du'a at Al-Mash'ar Al-Haram, and proceed to Mina before sunrise.",
      "Ramy Jamarat Al-Aqaba: Throw 7 pebbles at the Big Pillar saying 'Allahu Akbar' with each throw.",
      "Qurbani (Hady): Sacrifice an animal (usually done via official automated coupons/Adahi app).",
      "Halq or Taqsir: Shave or trim hair. Now you enter 'First Tahallul' (all Ihram restrictions lifted except marital intimacy).",
      "Proceed to Makkah to perform Tawaf Al-Ifadah and Sa'i of Hajj. Return to Mina to spend the night."
    ]
  },
  {
    day: "Days 4 & 5 (11th & 12th Dhul Hijjah)",
    name: "Ayyam at-Tashreeq (Days of Drying Meat)",
    summary: "Stoning all three Jamarat and staying in Mina.",
    actions: [
      "Stay in Mina tents enjoying fellowship, prayer, and gratitude.",
      "After Dhuhr time each day, stone all 3 Jamarat: 7 pebbles at Jamarat as-Sughra (Small), 7 at Jamarat al-Wusta (Middle), and 7 at Jamarat al-Kubra (Big).",
      "Supplicate facing Qibla after stoning the Small and Middle pillars.",
      "If departing on 12th, leave Mina before Maghrib (Ta'ajjul). Otherwise stay for the 13th."
    ]
  },
  {
    day: "Farewell",
    name: "Tawaf Al-Wada (Farewell Circumambulation)",
    summary: "The final rite before departing Makkah.",
    actions: [
      "Perform 7 circuits of Tawaf around the Kaaba immediately before leaving Makkah.",
      "No Sa'i or shaving required after Tawaf Al-Wada.",
      "Depart with a pure, forgiven heart insha'Allah."
    ]
  }
];

const PLACES_DIRECTORY = [
  {
    city: "Makkah",
    name: "Masjid Al-Haram & Holy Kaaba",
    arabic: "المسجد الحرام والكعبة المشرفة",
    category: "Sanctuary",
    coords: "21.4225° N, 39.8262° E",
    howToVisit: "Accessible 24/7. Pedestrian access from Ajyad, Ibrahim Al Khalil, and Jabal Omar streets. Free shuttle buses connect from Kudai and Rusaifa parking depots.",
    significance: "The holiest mosque on Earth. A single prayer here is rewarded as 100,000 prayers elsewhere.",
    highlights: ["Black Stone (Hajar al-Aswad)", "Maqam Ibrahim", "Hijr Ismail (Hateem)", "Well of Zamzam", "Safa & Marwa gallery"]
  },
  {
    city: "Makkah",
    name: "Jabal Al-Noor (Cave of Hira)",
    arabic: "جبل النور وغار حراء",
    category: "Historical Landmark",
    coords: "21.4583° N, 39.8583° E",
    howToVisit: "Take a taxi/Careem to Hira Cultural District. The modern paved mountain path features handrails, rest shelters, and a visitor center museum at the base.",
    significance: "Where Prophet Muhammad ﷺ received the very first revelation of the Holy Quran (Surah Al-Alaq) from Angel Jibreel.",
    highlights: ["Hira Cultural District Museum", "Ascent staircase (approx. 45-60 min hike)", "Breathtaking panoramic view of Makkah"]
  },
  {
    city: "Makkah",
    name: "Jabal Thawr (Cave of Thawr)",
    arabic: "جبل ثور",
    category: "Historical Landmark",
    coords: "21.3783° N, 39.8517° E",
    howToVisit: "Located in the southern district of Makkah. Accessible via taxi. Climb takes ~1.5 to 2 hours; best visited at sunrise.",
    significance: "Where the Prophet ﷺ and Abu Bakr (RA) took refuge for 3 nights during the blessed Hijrah migration to Madinah.",
    highlights: ["The historic protective cave", "Quranic reference in Surah At-Tawbah (9:40)"]
  },
  {
    city: "Makkah",
    name: "Mount Arafat & Jabal ar-Rahmah",
    arabic: "جبل الرحمة في عرفات",
    category: "Pilgrimage Plain",
    coords: "21.3547° N, 39.9842° E",
    howToVisit: "Located ~20km east of Makkah. Accessible via Makkah Metro Line during Hajj or taxi / private tour bus year-round.",
    significance: "The Mount of Mercy where Prophet Muhammad ﷺ delivered the historic Farewell Sermon (Khutbat al-Wada).",
    highlights: ["Jabal ar-Rahmah white pillar", "Masjid Namirah", "Vast spiritual plains"]
  },
  {
    city: "Madinah",
    name: "Al-Masjid An-Nabawi (Prophet's Mosque)",
    arabic: "المسجد النبوي الشريف",
    category: "Sanctuary",
    coords: "24.4672° N, 39.6111° E",
    howToVisit: "Located at the heart of Madinah. Steps from the central hotel district. Open 24/7. Huge automated shading umbrellas across the piazza.",
    significance: "Second holiest mosque in Islam. One prayer is equivalent to 1,000 prayers elsewhere.",
    highlights: ["Rawdah Ash-Sharifah (Garden of Paradise)", "The Green Dome", "Prophet's Tomb & Companions (Abu Bakr & Umar)", "Bab as-Salam"]
  },
  {
    city: "Madinah",
    name: "Masjid Quba",
    arabic: "مسجد قباء",
    category: "Historic Mosque",
    coords: "24.4394° N, 39.6172° E",
    howToVisit: "Walk along the scenic pedestrianized Quba Boulevard from the Prophet's Mosque (3 km paved boulevard) or take golf carts / buses.",
    significance: "The very first mosque built in Islamic history. The Prophet ﷺ said: 'Whoever purifies himself in his house and comes to Masjid Quba and prays two Rak'ahs will have a reward like an Umrah.'",
    highlights: ["Quba Avenue Walking Path", "Expanded courtyard & library", "Saturday morning visit Sunnah"]
  },
  {
    city: "Madinah",
    name: "Mount Uhud & Martyrs Cemetery",
    arabic: "جبل أحد ومقبرة الشهداء",
    category: "Historic Battle Site",
    coords: "24.5033° N, 39.6119° E",
    howToVisit: "Located 5 km north of Madinah center. Accessible by city bus, taxi, or hop-on hop-off tourist coaches.",
    significance: "Site of the Battle of Uhud (3 AH). The Prophet ﷺ said: 'Uhud is a mountain that loves us and we love it.' Contains the resting place of 70 beloved martyrs including Hamza bin Abdul-Muttalib (RA).",
    highlights: ["Mount of Archers (Jabal ar-Rumah)", "Uhud Martyrs Enclosure", "Uhud Battle Exhibition Center"]
  },
  {
    city: "Madinah",
    name: "Masjid Al-Qiblatayn (Two Qiblas)",
    arabic: "مسجد القبلتين",
    category: "Historic Mosque",
    coords: "24.4842° N, 39.5786° E",
    howToVisit: "Accessible via taxi or public transport on Khalid bin Al-Walid road.",
    significance: "Where the revelation was sent down commanding the change of Qibla from Jerusalem (Al-Quds) towards the Kaaba in Makkah during prayer.",
    highlights: ["Historic architectural markers", "Peaceful terraced gardens"]
  },
  {
    city: "Madinah",
    name: "Jannat Al-Baqi Cemetery",
    arabic: "بقيع الغرقد",
    category: "Sacred Burial Grounds",
    coords: "24.4681° N, 39.6167° E",
    howToVisit: "Immediately adjacent to the eastern plaza of Masjid An-Nabawi. Open daily after Fajr and Asr prayers for men.",
    significance: "Resting place of approximately 10,000 noble Companions, wives of the Prophet (Ummahat al-Mu'minin), and martyrs.",
    highlights: ["Serene reflection grounds", "Supplication of the Prophet ﷺ upon entering cemetery"]
  }
];

const SACRED_PRAYERS = [
  {
    id: "niyyah_umrah",
    title: "Niyyah & Talbiyah for Umrah",
    arabic: "لَبَّيْكَ اللَّهُمَّ عُمْرَةً ، لَبَّيْكَ اللَّهُمَّ لَبَّيْك ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْك ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ ، لَا شَرِيكَ لَكَ",
    transliteration: "Labbayk Allahumma 'Umrah. Labbayk Allahumma labbayk, labbayka la sharika laka labbayk, innal-hamda wan-ni'mata laka wal-mulk, la sharika lak.",
    translation: "Here I am O Allah, making the intention for Umrah. Here I am at Your service, You have no partner, here I am at Your service. Truly all praise, blessing, and dominion belong to You, You have no partner."
  },
  {
    id: "seeing_kaaba",
    title: "Supplication upon First Gaze at Kaaba",
    arabic: "اللَّهُمَّ زِدْ هَذَا الْبَيْتَ تَشْرِيفًا وَتَعْظِيمًا وَتَكْرِيمًا وَمَهَابَةً ، وَزِدْ مَنْ شَرَّفَهُ وَعَظَّمَهُ مِمَّنْ حَجَّهُ أَوِ اعْتَمَرَهُ تَشْرِيفًا وَتَكْرِيمًا وَتَعْظِيمًا وَبِرًّا",
    transliteration: "Allahumma zid hadhal-bayta tashrifan wa ta'ziman wa takriman wa mahabah, wa zid man sharrafahu wa 'azzamahu mimman hajjahu awi'tamarahu tashrifan wa takriman wa ta'ziman wa birra.",
    translation: "O Allah, increase this House in honor, magnification, dignity, and awe; and increase those who honor and magnify it among those who perform Hajj or Umrah in honor, dignity, magnification, and righteousness."
  },
  {
    id: "tawaf_corner",
    title: "Between Yamani Corner & Black Stone",
    arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    transliteration: "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar.",
    translation: "Our Lord, give us good in this world and good in the Hereafter, and save us from the torment of the Fire. (2:201)"
  },
  {
    id: "safa_dua",
    title: "Supplication at Mount Safa & Marwa",
    arabic: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ ، أَنْجَزَ وَعْدَهُ ، وَنَصَرَ عَبْدَهُ ، وَهَزَمَ الْأَحْزَابَ وَحْدَهُ",
    transliteration: "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa huwa 'ala kulli shay'in qadir. La ilaha illallahu wahdah, anjaza wa'dah, wa nasara 'abdah, wa hazamal-ahzaba wahdah.",
    translation: "There is no deity worthy of worship except Allah alone, without partner. His is the sovereignty and His is all praise, and He is over all things competent. There is no god but Allah alone. He fulfilled His promise, granted victory to His servant, and defeated the allied factions alone."
  },
  {
    id: "arafah_dua",
    title: "Supreme Supplication of Arafah",
    arabic: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    transliteration: "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamd, wa huwa 'ala kulli shay'in qadir.",
    translation: "The best supplication is the supplication of the Day of Arafah, and the best that I and the prophets before me have said is: There is no deity but Allah alone, having no partner. His is the dominion and His is all praise, and He is over all things powerful."
  }
];

const PACKING_SECTIONS = [
  {
    id: 'gear',
    category: 'Physical & Gear',
    color: 'text-amber-400',
    items: [
      '2 Sets of white Ihram towels (for men)',
      'Ihram waist belt or pouch for valuables',
      'Comfortable walking shoes & flip-flops',
      'Unscented soap, shampoo, and sunscreen',
      'Small umbrella for sun protection',
      'Drawstring shoe bag for entering mosques',
      'Pocket prayer mat & power bank'
    ]
  },
  {
    id: 'spiritual',
    category: 'Spiritual & Mental',
    color: 'text-brand-primary',
    items: [
      'Memorize Talbiyah and core Tawaf Duas',
      'Prepare personal Dua list for loved ones',
      'Seek forgiveness and settle outstanding debts',
      'Learn the rulings and prohibitions of Ihram',
      'Study the life of Prophet Muhammad ﷺ in Madinah',
      'Set intention purely for the pleasure of Allah'
    ]
  },
  {
    id: 'digital',
    category: 'Digital & Travel',
    color: 'text-purple-400',
    items: [
      'Passport valid for at least 6 months',
      'Saudi eVisa / Umrah Visa printout',
      'Nusuk App installed with confirmed bookings',
      'Haramain Train e-tickets downloaded',
      'International roaming or Saudi eSIM card',
      'Emergency hotel contact card with Arabic address'
    ]
  }
];

export default function HajjUmrahHub({ onNavigate, addHasanat, incrementDua }: HajjUmrahHubProps) {
  const [activeTab, setActiveTab] = useState<'map' | 'umrah' | 'hajj' | 'logistics' | 'places' | 'prayers' | 'checklist'>('umrah');
  const [mapInitialMode, setMapInitialMode] = useState<'sacred' | 'convenient' | 'both'>('both');
  const [showGame, setShowGame] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [cityFilter, setCityFilter] = useState<'all' | 'Makkah' | 'Madinah'>('all');
  const [completedDuas, setCompletedDuas] = useState<Record<string, boolean>>({});
  const [checkedPacking, setCheckedPacking] = useState<Record<string, boolean>>({});
  // All dropdowns stay closed until the user opens them
  const [openDropdowns, setOpenDropdowns] = useState<Record<string, boolean>>({});

  const toggleDropdown = (key: string) => {
    setOpenDropdowns(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleClaimDua = (id: string) => {
    if (!completedDuas[id]) {
      setCompletedDuas(prev => ({ ...prev, [id]: true }));
      addHasanat(2);
      incrementDua();
      window.dispatchEvent(new CustomEvent('hasanat_earned_popup', {
        detail: { amount: 2, reason: "Sacred Pilgrimage Du'a Completed! +2 Hasanat" }
      }));
    }
  };

  const q = globalSearch.trim().toLowerCase();

  const filteredUmrah = UMRAH_STEPS.filter(step =>
    !q ||
    step.title.toLowerCase().includes(q) ||
    step.desc.toLowerCase().includes(q) ||
    step.location.toLowerCase().includes(q) ||
    step.transliteration.toLowerCase().includes(q) ||
    step.translation.toLowerCase().includes(q) ||
    step.rules.some(r => r.toLowerCase().includes(q))
  );

  const filteredHajj = HAJJ_DAYS.filter(d =>
    !q ||
    d.day.toLowerCase().includes(q) ||
    d.name.toLowerCase().includes(q) ||
    d.summary.toLowerCase().includes(q) ||
    d.actions.some(a => a.toLowerCase().includes(q))
  );

  const filteredLogistics = MODERN_LOGISTICS.filter(item =>
    !q ||
    item.title.toLowerCase().includes(q) ||
    item.desc.toLowerCase().includes(q) ||
    item.tips.some(t => t.toLowerCase().includes(q))
  );

  const filteredPlaces = PLACES_DIRECTORY.filter(place => {
    const matchesCity = cityFilter === 'all' || place.city === cityFilter;
    const matchesSearch = !q ||
      place.name.toLowerCase().includes(q) ||
      place.significance.toLowerCase().includes(q) ||
      place.category.toLowerCase().includes(q) ||
      place.howToVisit.toLowerCase().includes(q) ||
      place.highlights.some(h => h.toLowerCase().includes(q));
    return matchesCity && matchesSearch;
  });

  const filteredPrayers = SACRED_PRAYERS.filter(p =>
    !q ||
    p.title.toLowerCase().includes(q) ||
    p.transliteration.toLowerCase().includes(q) ||
    p.translation.toLowerCase().includes(q)
  );

  const filteredPacking = PACKING_SECTIONS.map(sec => ({
    ...sec,
    items: !q ? sec.items : sec.items.filter(item => item.toLowerCase().includes(q) || sec.category.toLowerCase().includes(q))
  })).filter(sec => sec.items.length > 0);

  const totalSearchMatches =
    filteredUmrah.length +
    filteredHajj.length +
    filteredLogistics.length +
    filteredPlaces.length +
    filteredPrayers.length +
    filteredPacking.reduce((acc, s) => acc + s.items.length, 0);

  const togglePackingItem = (key: string) => {
    setCheckedPacking(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-5 sm:space-y-7 px-1.5 sm:px-4 pb-28">
      {/* Atmospheric Kaaba Hero Container (Compact on mobile) */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-amber-400/20 bg-gradient-to-br from-brand-sidebar/90 via-[#081b28]/85 to-brand-depth/95 shadow-xl p-4 sm:p-7 space-y-4 sm:space-y-6">
        <img
          src={kaabaPilgrimageBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none select-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-depth/95 via-brand-depth/75 to-brand-depth/60 pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-2 sm:space-y-3 max-w-2xl">
            <div className="flex items-center gap-2 text-brand-primary">
              <Globe size={15} />
              <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.25em]">
                Pilgrimage Companion &amp; Guide
              </span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-white italic uppercase tracking-tighter leading-tight">
              Hajj &amp; Umrah <span className="text-brand-primary">Guide</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 font-medium leading-relaxed">
              Organized step-by-step Umrah protocols, Hajj day-by-day schedule, Nusuk logistics, sacred sites, duas, and packing list — tap any section below to expand.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex lg:flex-col gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                setMapInitialMode('convenient');
                setActiveTab('map');
              }}
              className="min-h-[40px] sm:min-h-[44px] px-3.5 sm:px-5 py-2.5 bg-brand-primary text-brand-depth rounded-xl font-black text-[10px] sm:text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
            >
              <MapPin size={14} /> <span>Nearby Map</span>
            </button>
            <button
              type="button"
              onClick={() => setShowGame(true)}
              className="min-h-[40px] sm:min-h-[44px] px-3.5 sm:px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white hover:text-brand-primary font-black text-[10px] sm:text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Gamepad2 size={14} /> <span>3D Guide</span>
            </button>
          </div>
        </div>

        {/* Hairline-Divided Metrics Strip */}
        <div className="relative z-10 grid grid-cols-4 gap-2 sm:gap-4 pt-3.5 sm:pt-5 border-t border-white/10 tabular-nums">
          <div>
            <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-wider">Umrah</p>
            <p className="text-xs sm:text-lg font-black text-white font-mono mt-0.5">{UMRAH_STEPS.length} Steps</p>
          </div>
          <div>
            <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-wider">Hajj</p>
            <p className="text-xs sm:text-lg font-black text-amber-400 font-mono mt-0.5">5–6 Days</p>
          </div>
          <div>
            <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-wider">Train</p>
            <p className="text-xs sm:text-lg font-black text-emerald-400 font-mono mt-0.5">2h 20m</p>
          </div>
          <div>
            <p className="text-[8px] sm:text-[9px] font-black text-slate-400 uppercase tracking-wider">Sites</p>
            <p className="text-xs sm:text-lg font-black text-purple-400 font-mono mt-0.5">{PLACES_DIRECTORY.length} GPS</p>
          </div>
        </div>
      </div>

      {/* Global Search Bar across ALL Hajj & Umrah sections */}
      <div className="space-y-2">
        <div className="relative">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={globalSearch}
            onChange={(e) => setGlobalSearch(e.target.value)}
            placeholder="Search Umrah steps, Hajj days, Tawaf, Arafat, Nusuk, Zamzam, duas, packing..."
            className="w-full pl-10 pr-9 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl bg-black/45 border border-white/15 focus:border-brand-primary text-xs sm:text-sm text-white placeholder-slate-400 outline-none transition-all shadow-inner"
          />
          {globalSearch && (
            <button
              type="button"
              onClick={() => setGlobalSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
        {q && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-300 px-1">
            <span>
              <strong className="text-brand-primary tabular-nums">{totalSearchMatches}</strong> matches across guide:
            </span>
            {[
              { id: 'umrah', label: 'Umrah', count: filteredUmrah.length },
              { id: 'hajj', label: 'Hajj', count: filteredHajj.length },
              { id: 'logistics', label: 'Logistics', count: filteredLogistics.length },
              { id: 'places', label: 'Places', count: filteredPlaces.length },
              { id: 'prayers', label: 'Duas', count: filteredPrayers.length },
              { id: 'checklist', label: 'Checklist', count: filteredPacking.reduce((a, s) => a + s.items.length, 0) },
            ].filter(t => t.count > 0).map(chip => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setActiveTab(chip.id as any)}
                className={`px-2 py-0.5 rounded-md font-bold cursor-pointer transition-colors ${
                  activeTab === chip.id
                    ? 'bg-brand-primary text-brand-depth'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {chip.label} ({chip.count})
              </button>
            ))}
          </div>
        )}
      </div>

      {showGame && (
        <HajjGame3D onClose={() => setShowGame(false)} addHasanat={addHasanat} />
      )}

      {/* Open Underline Navigation Sub-Tabs */}
      <div className="flex items-center gap-3.5 sm:gap-5 overflow-x-auto no-scrollbar border-b border-white/10">
        {[
          { id: 'umrah', label: 'Umrah Steps', count: q ? filteredUmrah.length : UMRAH_STEPS.length, icon: BookOpen },
          { id: 'hajj', label: 'Hajj Days', count: q ? filteredHajj.length : HAJJ_DAYS.length, icon: Tent },
          { id: 'logistics', label: 'Nusuk & Logistics', count: q ? filteredLogistics.length : MODERN_LOGISTICS.length, icon: Smartphone },
          { id: 'places', label: 'Sacred Places', count: q ? filteredPlaces.length : PLACES_DIRECTORY.length, icon: MapPin },
          { id: 'prayers', label: 'Pilgrim Duas', count: q ? filteredPrayers.length : SACRED_PRAYERS.length, icon: Sparkles },
          { id: 'checklist', label: 'Packing List', count: q ? filteredPacking.reduce((a, s) => a + s.items.length, 0) : undefined, icon: CheckSquare },
          { id: 'map', label: 'Sacred Map', icon: MapIcon },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-1.5 py-2.5 sm:py-3 text-[11px] sm:text-xs font-black uppercase tracking-wider border-b-2 transition-all cursor-pointer whitespace-nowrap min-h-[40px] ${
                isActive 
                  ? 'border-brand-primary text-brand-primary' 
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <Icon size={14} />
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span className="text-[10px] opacity-70 tabular-nums">({tab.count})</span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 0: SACRED & CONVENIENT PLACES MAP (Interactive Map Kept Intact) */}
      {activeTab === 'map' && (
        <div className="space-y-6">
          <HajjMap key={mapInitialMode} initialMapMode={mapInitialMode} />
        </div>
      )}

      {/* TAB 1: UMRAH STEP-BY-STEP (Collapsible dropdowns, closed by default) */}
      {activeTab === 'umrah' && (
        <div className="space-y-4">
          <div className="space-y-1 text-center max-w-xl mx-auto">
            <h2 className="text-xl sm:text-3xl font-black text-white italic uppercase tracking-tight">
              Umrah Step-by-Step
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400 font-medium">
              Tap any step below to open the authentic Sunnah instructions, Arabic dua, and rules.
            </p>
          </div>

          <div className="space-y-2.5 sm:space-y-3">
            {filteredUmrah.map((step) => {
              const key = `umrah_${step.step}`;
              const isOpen = !!openDropdowns[key];
              return (
                <div
                  key={step.step}
                  className="rounded-xl sm:rounded-2xl bg-gradient-to-br from-brand-sidebar/85 via-[#081b28]/80 to-brand-depth/95 border border-white/10 shadow-lg overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleDropdown(key)}
                    className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-base sm:text-xl font-black text-brand-primary tabular-nums shrink-0 w-7 text-center">
                        0{step.step}
                      </span>
                      <div className="min-w-0">
                        <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-brand-primary block truncate">
                          {step.location}
                        </span>
                        <h3 className="text-sm sm:text-base font-black text-white tracking-tight truncate">
                          {step.title}
                        </h3>
                      </div>
                    </div>
                    <ChevronDown
                      size={17}
                      className={`text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-primary' : ''}`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-3.5 sm:px-5 pb-4 pt-2 border-t border-white/10 space-y-3">
                          <div className="py-2.5 px-3 rounded-xl bg-black/25 border border-white/5 space-y-1.5">
                            <p className="arabic-text text-lg sm:text-2xl text-brand-primary text-right leading-relaxed font-bold">
                              {step.arabic}
                            </p>
                            <p className="text-[11px] font-mono font-bold text-amber-300">
                              "{step.transliteration}"
                            </p>
                            <p className="text-xs text-slate-300 italic">
                              "{step.translation}"
                            </p>
                          </div>

                          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                            {step.desc}
                          </p>

                          <div className="pt-1">
                            <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
                              Key Rules &amp; Protocols:
                            </p>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {step.rules.map((r, i) => (
                                <li key={i} className="text-xs text-slate-300 flex items-start gap-2">
                                  <CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                                  <span>{r}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
            {filteredUmrah.length === 0 && (
              <p className="text-center text-xs text-slate-400 py-8">No Umrah steps match "{globalSearch}".</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: HAJJ DAY-BY-DAY (Collapsible dropdowns, closed by default) */}
      {activeTab === 'hajj' && (
        <div className="space-y-4">
          <div className="space-y-1 text-center max-w-xl mx-auto">
            <h2 className="text-xl sm:text-3xl font-black text-white italic uppercase tracking-tight">
              Hajj Day-by-Day
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400 font-medium">
              Tap any day from 8th to 13th Dhul Hijjah to expand its full schedule of deeds.
            </p>
          </div>

          <div className="space-y-2.5 sm:space-y-3">
            {filteredHajj.map((hajjDay, index) => {
              const key = `hajj_${index}`;
              const isOpen = !!openDropdowns[key];
              return (
                <div
                  key={index}
                  className="rounded-xl sm:rounded-2xl bg-gradient-to-br from-brand-sidebar/85 via-[#081b28]/80 to-brand-depth/95 border border-white/10 shadow-lg overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => toggleDropdown(key)}
                    className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-amber-400 block">
                        {hajjDay.day}
                      </span>
                      <h3 className="text-sm sm:text-base font-black text-white tracking-tight truncate">
                        {hajjDay.name}
                      </h3>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">{hajjDay.summary}</p>
                    </div>
                    <ChevronDown
                      size={17}
                      className={`text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-amber-400' : ''}`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-3.5 sm:px-5 pb-4 pt-2 border-t border-white/10 space-y-2">
                          <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Schedule of Deeds:
                          </p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2">
                            {hajjDay.actions.map((act, i) => (
                              <div key={i} className="py-1.5 border-b border-white/5 flex items-start gap-2.5">
                                <span className="text-amber-400 text-xs font-black font-mono tabular-nums shrink-0 mt-0.5">
                                  {i + 1}.
                                </span>
                                <p className="text-xs text-slate-300 leading-relaxed">{act}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
            {filteredHajj.length === 0 && (
              <p className="text-center text-xs text-slate-400 py-8">No Hajj days match "{globalSearch}".</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: MODERN LOGISTICS & NUSUK (Collapsible dropdowns, closed by default) */}
      {activeTab === 'logistics' && (
        <div className="space-y-4">
          <div className="space-y-1 text-center max-w-xl mx-auto">
            <h2 className="text-xl sm:text-3xl font-black text-white italic uppercase tracking-tight">
              Nusuk &amp; Logistics
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400 font-medium">
              Tap any topic for practical pilgrim tips on permits, trains, Zamzam, and mobility.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3.5">
            {filteredLogistics.map((item, idx) => {
              const Icon = item.icon;
              const key = `logistics_${idx}`;
              const isOpen = !!openDropdowns[key];
              return (
                <div
                  key={idx}
                  className="rounded-xl sm:rounded-2xl bg-gradient-to-br from-brand-sidebar/80 via-[#081b28]/75 to-brand-depth/90 border border-white/10 shadow-lg overflow-hidden h-fit"
                >
                  <button
                    type="button"
                    onClick={() => toggleDropdown(key)}
                    className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-9 h-9 rounded-lg ${item.bg} flex items-center justify-center shrink-0`}>
                        <Icon size={17} className={item.color} />
                      </div>
                      <h3 className="text-sm sm:text-base font-black text-white tracking-tight truncate">
                        {item.title}
                      </h3>
                    </div>
                    <ChevronDown
                      size={16}
                      className={`text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-primary' : ''}`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-3.5 sm:px-4 pb-4 pt-2 border-t border-white/10 space-y-2.5">
                          <p className="text-xs text-slate-300 leading-relaxed">{item.desc}</p>
                          <div className="space-y-1.5 pt-1">
                            <p className="text-[9px] font-black uppercase tracking-widest text-brand-primary">Essential Tips:</p>
                            <ul className="space-y-1">
                              {item.tips.map((t, i) => (
                                <li key={i} className="text-xs text-slate-300 flex items-start gap-2">
                                  <span className="text-brand-primary">•</span>
                                  <span>{t}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
          {filteredLogistics.length === 0 && (
            <p className="text-center text-xs text-slate-400 py-8">No logistics topics match "{globalSearch}".</p>
          )}
        </div>
      )}

      {/* TAB 4: SACRED SITES DIRECTORY (Compact collapsible dropdowns, closed by default) */}
      {activeTab === 'places' && (
        <div className="space-y-4">
          <div className="flex items-center gap-4 border-b border-white/10 pb-2">
            {(['all', 'Makkah', 'Madinah'] as const).map((city) => (
              <button
                key={city}
                onClick={() => setCityFilter(city)}
                className={`py-1.5 text-xs font-black uppercase tracking-widest border-b-2 transition-all cursor-pointer ${
                  cityFilter === city
                    ? 'border-brand-primary text-brand-primary'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                {city === 'all' ? 'All Holy Sites' : city}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3.5">
            {filteredPlaces.map((place, idx) => {
              const key = `place_${idx}`;
              const isOpen = !!openDropdowns[key];
              return (
                <div
                  key={idx}
                  className="rounded-xl sm:rounded-2xl bg-gradient-to-br from-brand-sidebar/80 via-[#081b28]/75 to-brand-depth/90 border border-white/10 hover:border-brand-primary/30 shadow-lg overflow-hidden h-fit transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => toggleDropdown(key)}
                    className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest">
                        <span className={place.city === 'Makkah' ? 'text-amber-400' : 'text-emerald-400'}>
                          {place.city}
                        </span>
                        <span className="text-white/20">·</span>
                        <span className="text-slate-400 truncate">{place.category}</span>
                      </div>
                      <h3 className="text-sm sm:text-base font-black text-white mt-0.5 truncate">{place.name}</h3>
                      <p className="arabic-text text-xs text-brand-primary truncate">{place.arabic}</p>
                    </div>
                    <ChevronDown
                      size={16}
                      className={`text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-primary' : ''}`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-3.5 sm:px-4 pb-4 pt-2 border-t border-white/10 space-y-2.5">
                          <div className="text-slate-400 font-mono text-[10px] flex items-center gap-1.5 tabular-nums">
                            <MapPin size={12} className="text-brand-primary" />
                            <span>{place.coords}</span>
                          </div>
                          <p className="text-xs text-slate-300 leading-relaxed">{place.significance}</p>
                          <div className="space-y-0.5">
                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">How to Visit:</p>
                            <p className="text-xs text-slate-300 leading-relaxed">{place.howToVisit}</p>
                          </div>
                          <div>
                            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-0.5">Highlights:</p>
                            <p className="text-xs font-medium text-slate-300">{place.highlights.join(' · ')}</p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
          {filteredPlaces.length === 0 && (
            <p className="text-center text-xs text-slate-400 py-8">No sacred sites match your search.</p>
          )}
        </div>
      )}

      {/* TAB 5: PILGRIM SUPPLICATIONS (Compact collapsible dropdowns, closed by default) */}
      {activeTab === 'prayers' && (
        <div className="space-y-4">
          <div className="space-y-1 text-center max-w-xl mx-auto">
            <h2 className="text-xl sm:text-3xl font-black text-white italic uppercase tracking-tight">
              Pilgrim Supplications
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400 font-medium">
              Tap any dua to open its Arabic text, transliteration, and claim Hasanat upon reciting.
            </p>
          </div>

          <div className="space-y-2.5 sm:space-y-3">
            {filteredPrayers.map((dua) => {
              const isClaimed = completedDuas[dua.id];
              const key = `prayer_${dua.id}`;
              const isOpen = !!openDropdowns[key];
              return (
                <div
                  key={dua.id}
                  className={`rounded-xl sm:rounded-2xl border shadow-lg overflow-hidden ${
                    isClaimed
                      ? 'bg-gradient-to-br from-emerald-950/60 via-[#081b28]/85 to-brand-depth/95 border-emerald-500/35'
                      : 'bg-gradient-to-br from-brand-sidebar/85 via-[#081b28]/80 to-brand-depth/95 border-white/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleDropdown(key)}
                    className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="min-w-0">
                      <span className="text-[9px] font-black uppercase tracking-widest text-brand-primary">
                        {isClaimed ? 'Completed ✓' : 'Authentic Sunnah'}
                      </span>
                      <h3 className="text-sm sm:text-base font-black text-white tracking-tight truncate">{dua.title}</h3>
                    </div>
                    <ChevronDown
                      size={16}
                      className={`text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-primary' : ''}`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-3.5 sm:px-5 pb-4 pt-2 border-t border-white/10 space-y-3">
                          <p className="arabic-text text-xl sm:text-3xl text-right leading-relaxed text-brand-primary font-bold">
                            {dua.arabic}
                          </p>
                          <p className="text-[11px] font-mono font-bold text-amber-300">
                            "{dua.transliteration}"
                          </p>
                          <p className="text-xs text-slate-300 italic leading-relaxed">
                            "{dua.translation}"
                          </p>
                          <button
                            onClick={() => handleClaimDua(dua.id)}
                            className={`w-full sm:w-auto px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer ${
                              isClaimed 
                                ? 'text-emerald-300 bg-emerald-500/15 border border-emerald-500/30'
                                : 'bg-brand-primary text-brand-depth hover:brightness-110 active:scale-95'
                            }`}
                          >
                            <CheckCircle2 size={14} />
                            <span>{isClaimed ? 'Completed (+2 Hasanat)' : 'Mark Recited (+2 Hasanat)'}</span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
            {filteredPrayers.length === 0 && (
              <p className="text-center text-xs text-slate-400 py-8">No duas match "{globalSearch}".</p>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: SMART PACKING CHECKLIST (Collapsible dropdowns, closed by default) */}
      {activeTab === 'checklist' && (
        <div className="space-y-4">
          <div className="space-y-1 text-center max-w-xl mx-auto">
            <h2 className="text-xl sm:text-3xl font-black text-white italic uppercase tracking-tight">
              Pilgrim Packing Checklist
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400 font-medium">
              Tap a category to open and check off your preparation items.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-4">
            {filteredPacking.map((section) => {
              const key = `pack_${section.id}`;
              const isOpen = !!openDropdowns[key];
              const doneCount = section.items.filter(it => checkedPacking[`${section.id}:${it}`]).length;
              return (
                <div
                  key={section.id}
                  className="rounded-xl sm:rounded-2xl bg-gradient-to-br from-brand-sidebar/80 via-[#081b28]/75 to-brand-depth/90 border border-white/10 shadow-lg overflow-hidden h-fit"
                >
                  <button
                    type="button"
                    onClick={() => toggleDropdown(key)}
                    className="w-full p-3.5 sm:p-4 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-white/[0.03] transition-colors"
                  >
                    <div>
                      <h3 className={`text-xs sm:text-sm font-black uppercase tracking-wider ${section.color}`}>
                        {section.category}
                      </h3>
                      <span className="text-[10px] text-slate-400 font-mono tabular-nums">
                        {doneCount} / {section.items.length} checked
                      </span>
                    </div>
                    <ChevronDown
                      size={16}
                      className={`text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-primary' : ''}`}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <ul className="px-3.5 sm:px-4 pb-4 pt-2 border-t border-white/10 space-y-2">
                          {section.items.map((item, i) => {
                            const itemKey = `${section.id}:${item}`;
                            const isChecked = !!checkedPacking[itemKey];
                            return (
                              <li key={i}>
                                <button
                                  type="button"
                                  onClick={() => togglePackingItem(itemKey)}
                                  className={`w-full flex items-start gap-2.5 text-left text-xs leading-relaxed cursor-pointer transition-colors ${
                                    isChecked ? 'text-emerald-300/80 line-through' : 'text-slate-300 hover:text-white'
                                  }`}
                                >
                                  <CheckCircle2
                                    size={15}
                                    className={`shrink-0 mt-0.5 ${isChecked ? 'text-emerald-400' : 'text-slate-600'}`}
                                  />
                                  <span>{item}</span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
          {filteredPacking.length === 0 && (
            <p className="text-center text-xs text-slate-400 py-8">No checklist items match "{globalSearch}".</p>
          )}
        </div>
      )}
    </div>
  );
}
