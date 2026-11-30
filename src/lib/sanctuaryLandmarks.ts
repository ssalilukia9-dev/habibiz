export type LandmarkCategory =
  | 'mosque'
  | 'hotel'
  | 'restaurant'
  | 'park'
  | 'medical'
  | 'transit'
  | 'barber'
  | 'shop'
  | 'finance';

export type CoreLandmarkCategory = 'mosque' | 'hotel' | 'restaurant' | 'park' | 'medical' | 'transit';

export interface SanctuaryLandmark {
  id: string;
  name: string;
  arabicName?: string;
  category: LandmarkCategory;
  subLabel: string;
  lat: number;
  lng: number;
  address: string;
  cityZone?: 'Makkah' | 'Madinah' | 'Local';
  distanceKm: number;
  walkingMinutes: number;
  drivingMinutes: number;
  openingHours?: string;
  phone?: string;
  cuisine?: string;
  wheelchair?: boolean;
  isVerifiedHub?: boolean;
  notes?: string;
  hasJumuah?: boolean;
  hasWomensSection?: boolean;
}

export const CORE_LANDMARK_CATEGORIES: CoreLandmarkCategory[] = [
  'mosque',
  'hotel',
  'restaurant',
  'park',
  'medical',
  'transit',
];

export const LANDMARK_CATEGORY_META: Record<
  LandmarkCategory,
  { label: string; shortLabel: string; emoji: string; color: string; bgClass: string; textClass: string }
> = {
  mosque: {
    label: 'Mosques & Prayer Halls',
    shortLabel: 'Mosques',
    emoji: '🕌',
    color: '#10b981',
    bgClass: 'bg-emerald-500/15 border-emerald-500/30',
    textClass: 'text-emerald-300',
  },
  hotel: {
    label: 'Hotels & Stays',
    shortLabel: 'Hotels',
    emoji: '🏨',
    color: '#3b82f6',
    bgClass: 'bg-blue-500/15 border-blue-500/30',
    textClass: 'text-blue-300',
  },
  restaurant: {
    label: 'Restaurants & Cafés',
    shortLabel: 'Dining',
    emoji: '🍽️',
    color: '#f97316',
    bgClass: 'bg-orange-500/15 border-orange-500/30',
    textClass: 'text-orange-300',
  },
  park: {
    label: 'Parks & Rest Areas',
    shortLabel: 'Parks',
    emoji: '🌳',
    color: '#22c55e',
    bgClass: 'bg-green-500/15 border-green-500/30',
    textClass: 'text-green-300',
  },
  medical: {
    label: 'Medical & Pharmacies',
    shortLabel: 'Medical',
    emoji: '🏥',
    color: '#ef4444',
    bgClass: 'bg-rose-500/15 border-rose-500/30',
    textClass: 'text-rose-300',
  },
  transit: {
    label: 'Train, Bus & Transit',
    shortLabel: 'Transit',
    emoji: '🚆',
    color: '#06b6d4',
    bgClass: 'bg-cyan-500/15 border-cyan-500/30',
    textClass: 'text-cyan-300',
  },
  barber: {
    label: 'Barbers (Halq)',
    shortLabel: 'Barbers',
    emoji: '✂️',
    color: '#a855f7',
    bgClass: 'bg-purple-500/15 border-purple-500/30',
    textClass: 'text-purple-300',
  },
  shop: {
    label: 'Grocery & Water',
    shortLabel: 'Grocery',
    emoji: '🛒',
    color: '#14b8a6',
    bgClass: 'bg-teal-500/15 border-teal-500/30',
    textClass: 'text-teal-300',
  },
  finance: {
    label: 'ATMs & Exchange',
    shortLabel: 'ATMs',
    emoji: '💳',
    color: '#eab308',
    bgClass: 'bg-amber-500/15 border-amber-500/30',
    textClass: 'text-amber-300',
  },
};

export const MAKKAH_CENTER = { lat: 21.4225, lng: 39.8262 };
export const MADINAH_CENTER = { lat: 24.4672, lng: 39.6111 };

export function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function formatDistanceShort(km: number): string {
  if (km < 1) {
    return `${Math.max(20, Math.round(km * 1000))} m`;
  }
  return `${km.toFixed(1)} km`;
}

export type CuratedLandmarkSeed = Omit<SanctuaryLandmark, 'distanceKm' | 'walkingMinutes' | 'drivingMinutes'>;

export const MAKKAH_CURATED_LANDMARKS: CuratedLandmarkSeed[] = [
  // --- MOSQUES ---
  {
    id: 'mak_mosque_haram',
    name: 'Al-Masjid Al-Haram (The Grand Mosque)',
    arabicName: 'المسجد الحرام',
    category: 'mosque',
    subLabel: 'Sacred Sanctuary · Holy Kaaba',
    lat: 21.4225,
    lng: 39.8262,
    address: 'King Abdulaziz Gate, Central Haram, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    hasJumuah: true,
    hasWomensSection: true,
    notes: 'Heart of Makkah housing the Holy Kaaba, Maqam Ibrahim, Zamzam, and Safa-Marwa.',
  },
  {
    id: 'mak_mosque_taneem',
    name: "Masjid Aisha (At-Tan'eem Miqat)",
    arabicName: 'مسجد السيدة عائشة - التنعيم',
    category: 'mosque',
    subLabel: 'Umrah Miqat Mosque',
    lat: 21.4642,
    lng: 39.7994,
    address: "Al-Madinah Al-Munawwarah Rd, At-Tan'eem, Makkah",
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    hasJumuah: true,
    hasWomensSection: true,
    notes: 'Nearest Miqat boundary from Masjid Al-Haram (~7.5 km) with full Ihram & Wudu facilities.',
  },
  {
    id: 'mak_mosque_jinn',
    name: 'Masjid Al-Jinn',
    arabicName: 'مسجد الجن',
    category: 'mosque',
    subLabel: 'Historic Mosque',
    lat: 21.4312,
    lng: 39.831,
    address: 'Al-Masjid Al-Haram Rd, As-Sulaymaniyyah, Makkah',
    cityZone: 'Makkah',
    openingHours: 'All Daily Prayers',
    isVerifiedHub: true,
    hasJumuah: true,
    hasWomensSection: true,
    notes: 'Historic mosque near Jannat al-Mualla where Surah Al-Jinn verses were recited.',
  },
  {
    id: 'mak_mosque_khaif',
    name: 'Masjid Al-Khaif (Mina)',
    arabicName: 'مسجد الخيف - منى',
    category: 'mosque',
    subLabel: 'Hajj Valley Mosque',
    lat: 21.4168,
    lng: 39.8872,
    address: 'Mina Valley Central Plain, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open Daily (Expanded during Hajj)',
    wheelchair: true,
    isVerifiedHub: true,
    hasJumuah: true,
    hasWomensSection: true,
    notes: 'Large sanctuary in Mina where seventy Prophets prayed.',
  },
  {
    id: 'mak_mosque_nimrah',
    name: 'Masjid Nimrah (Arafat)',
    arabicName: 'مسجد نمرة - عرفات',
    category: 'mosque',
    subLabel: 'Yawm Arafah Mosque',
    lat: 21.3619,
    lng: 39.9702,
    address: 'Mount Arafat Plain, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 9th Dhul Hijjah & Visiting Hours',
    wheelchair: true,
    isVerifiedHub: true,
    hasJumuah: true,
    hasWomensSection: true,
    notes: 'Site of the Arafah Khutbah and combined Dhuhr-Asr prayer on the 9th of Dhul Hijjah.',
  },

  // --- HOTELS ---
  {
    id: 'mak_hotel_fairmont',
    name: 'Fairmont Makkah Clock Royal Tower',
    arabicName: 'فندق فيرمونت برج الساعة الملكي',
    category: 'hotel',
    subLabel: 'Luxury Sanctuary Hotel',
    lat: 21.4187,
    lng: 39.8256,
    address: 'King Abdulaziz Endowment, Abraj Al Bait, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Direct elevator access to Masjid Al-Haram southern piazza and shopping concourse.',
  },
  {
    id: 'mak_hotel_swissotel',
    name: 'Swissôtel Makkah',
    arabicName: 'سويس أوتيل مكة',
    category: 'hotel',
    subLabel: 'Haram Piazza Hotel',
    lat: 21.4191,
    lng: 39.8266,
    address: 'Ajyad Street, Abraj Al Bait Complex, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Direct entrance steps from Ajyad Gate and Masjid Al-Haram courtyard.',
  },
  {
    id: 'mak_hotel_conrad',
    name: 'Conrad Jabal Omar Makkah',
    arabicName: 'كونراد جبل عمر مكة',
    category: 'hotel',
    subLabel: 'Jabal Omar Hotel',
    lat: 21.4214,
    lng: 39.8211,
    address: 'Ibrahim Al Khalil St, Jabal Omar, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'West-side Haram access via shaded escalators, steps from Souk Al-Khalil.',
  },
  {
    id: 'mak_hotel_hilton_suites',
    name: 'Hilton Suites Jabal Omar Makkah',
    arabicName: 'أجنحة هيلتون جبل عمر',
    category: 'hotel',
    subLabel: 'Pilgrim Suites & Hotel',
    lat: 21.4222,
    lng: 39.8204,
    address: 'Jabal Omar District, facing King Fahd Expansion, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Connected directly to Jabal Omar shopping mall, dining halls, and prayer gallery.',
  },
  {
    id: 'mak_hotel_anjum',
    name: 'Anjum Hotel Makkah',
    arabicName: 'فندق أنجم مكة',
    category: 'hotel',
    subLabel: 'Pilgrim Hotel',
    lat: 21.4258,
    lng: 39.8206,
    address: 'Umm Al Qura Rd, Jabal Al Kaaba, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Private shaded tunnel connecting straight to King Abdullah Expansion gate.',
  },

  // --- RESTAURANTS & CAFÉS ---
  {
    id: 'mak_rest_abraj',
    name: 'Abraj Al Bait Halal Food Courts & Restaurants',
    arabicName: 'ردهة مطاعم أبراج البيت',
    category: 'restaurant',
    subLabel: '24/7 Halal Food Court',
    lat: 21.4186,
    lng: 39.8256,
    address: 'Podium Levels P3–P4, Abraj Al Bait, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours (varies by outlet)',
    cuisine: 'Arabic, Turkish, South Asian, International Halal',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Dozens of quick meals, fresh juices, coffee, and family seating steps from Haram.',
  },
  {
    id: 'mak_rest_jabal_omar',
    name: 'Souk Al-Khalil Dining & AlBaik (Jabal Omar)',
    arabicName: 'سوق الخليل والمطاعم - جبل عمر',
    category: 'restaurant',
    subLabel: 'Restaurant & Quick Dining',
    lat: 21.4212,
    lng: 39.8216,
    address: 'Jabal Omar Plaza, Ibrahim Al Khalil St, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    cuisine: 'Middle Eastern, Grilled Chicken, Cafés',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Popular pilgrim stop for quick affordable meals, tea, and espresso bars.',
  },
  {
    id: 'mak_rest_safa_tower',
    name: 'Al-Safwah Towers Dining & Bakery Hall',
    arabicName: 'مطاعم أبراج الصفوة',
    category: 'restaurant',
    subLabel: 'Halal Dining & Bakery',
    lat: 21.4198,
    lng: 39.8277,
    address: 'Ajyad Courtyard, Al-Safwah Tower, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    cuisine: 'Saudi, Egyptian, Levantine, Fresh Pastries',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Convenient for Suhoor, Iftar, and warm flatbreads right next to Ajyad Gate.',
  },
  {
    id: 'mak_rest_hira_cafes',
    name: 'Hira Cultural District Cafés & Courtyard',
    arabicName: 'حي حراء الثقافي - المقاهي',
    category: 'restaurant',
    subLabel: 'Café & Pilgrim Lounge',
    lat: 21.4547,
    lng: 39.8559,
    address: 'Base of Jabal An-Noor, Makkah',
    cityZone: 'Makkah',
    openingHours: '07:00 AM – 11:30 PM',
    cuisine: 'Arabic Coffee, Desserts, Light Meals',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Modern shaded dining courtyard with restrooms and museum access before Jabal An-Noor.',
  },

  // --- PARKS & REST AREAS ---
  {
    id: 'mak_park_king_abdullah',
    name: 'King Abdullah Park (Al-Kaakiyyah / Makkah)',
    arabicName: 'حديقة الملك عبدالله - مكة',
    category: 'park',
    subLabel: 'Public Park & Green Lawns',
    lat: 21.3847,
    lng: 39.8116,
    address: 'Ibrahim Al Khalil Extension, Al-Kaakiyyah, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Expansive shaded lawns, walking paths, family seating, and cool evening breeze.',
  },
  {
    id: 'mak_park_rusayfah',
    name: 'Al-Rusayfah Park & Walkway',
    arabicName: 'حديقة الرصيفة وممشى مكة',
    category: 'park',
    subLabel: 'Park & Walking Promenade',
    lat: 21.4094,
    lng: 39.7945,
    address: 'Al-Rusayfah District near Haramain Station, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Tree-lined promenade and rest benches convenient before or after Haramain Rail travel.',
  },
  {
    id: 'mak_park_husayniyyah',
    name: 'Al-Husayniyyah Park & Gardens',
    arabicName: 'حديقة الحسينية العامة',
    category: 'park',
    subLabel: 'Shaded Family Garden',
    lat: 21.3672,
    lng: 39.8768,
    address: 'Al-Husayniyyah District, South Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Quiet public green park away from central crowds.',
  },

  // --- MEDICAL & PHARMACIES ---
  {
    id: 'mak_med_ajyad',
    name: 'Ajyad Emergency Hospital (Haram Gate)',
    arabicName: 'مستشفى أجياد للطوارئ',
    category: 'medical',
    subLabel: '24/7 Emergency Hospital',
    lat: 21.4193,
    lng: 39.8266,
    address: 'Ajyad Street, steps from King Abdulaziz Gate, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    phone: '937 / +966 12 574 2222',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Closest emergency care for pilgrims right beside Masjid Al-Haram.',
  },
  {
    id: 'mak_med_haram_center',
    name: 'Al-Haram Emergency Medical Center (Gate 88)',
    arabicName: 'مركز طوارئ الحرم الصحي',
    category: 'medical',
    subLabel: 'Haram Medical Clinic',
    lat: 21.4241,
    lng: 39.8251,
    address: 'North Courtyard, Masjid Al-Haram, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    phone: '937',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Rapid triage for heat exhaustion, dehydration, and minor pilgrim injuries.',
  },
  {
    id: 'mak_med_king_faisal',
    name: 'King Faisal Hospital (Makkah)',
    arabicName: 'مستشفى الملك فيصل التخصصي بمكة',
    category: 'medical',
    subLabel: 'Major Public Hospital',
    lat: 21.4417,
    lng: 39.8473,
    address: 'Ash Shisha District, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    phone: '937',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Full inpatient, emergency, and specialist clinic services.',
  },
  {
    id: 'mak_med_nahdi',
    name: 'Nahdi 24h Pharmacy (Abraj Al Bait)',
    arabicName: 'صيدلية النهدي - أبراج البيت',
    category: 'medical',
    subLabel: '24/7 Pharmacy',
    lat: 21.4188,
    lng: 39.8252,
    address: 'Ground Level, Abraj Al Bait Mall, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Electrolytes, unscented Ihram essentials, bandages, prescriptions, and first-aid supplies.',
  },

  // --- TRANSIT & STATIONS ---
  {
    id: 'mak_trans_haramain',
    name: 'Haramain High-Speed Rail Station (Makkah)',
    arabicName: 'محطة قطار الحرمين السريع - مكة',
    category: 'transit',
    subLabel: 'High-Speed Rail Terminal',
    lat: 21.4167,
    lng: 39.7897,
    address: 'Ar Rusayfah District, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Direct 2h 20m train to Madinah & 55m to Jeddah Airport with dedicated Haram shuttles.',
  },
  {
    id: 'mak_trans_jabal_omar',
    name: 'Jabal Omar Haram Bus & Shuttle Terminal',
    arabicName: 'محطة حافلات جبل عمر',
    category: 'transit',
    subLabel: 'Bus & Shuttle Hub',
    lat: 21.4216,
    lng: 39.8195,
    address: 'King Abdulaziz Rd / Jabal Omar Tunnel, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Makkah Buses & Haramain shuttle drop-off steps from western Haram gates.',
  },
  {
    id: 'mak_trans_kudai',
    name: 'Kudai Park & Ride Shuttle Station',
    arabicName: 'محطة كدي للنقل الترددي',
    category: 'transit',
    subLabel: 'Pilgrim Shuttle Station',
    lat: 21.4004,
    lng: 39.8326,
    address: 'Kudai Parking Hub, South Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Express buses directly to Ajyad Courtyard beside Masjid Al-Haram.',
  },
  {
    id: 'mak_trans_mina_metro',
    name: 'Mina 1 (Al-Mashaaer Metro Station)',
    arabicName: 'محطة قطار المشاعر - منى 1',
    category: 'transit',
    subLabel: 'Mashaaer Hajj Metro',
    lat: 21.4148,
    lng: 39.8981,
    address: 'Mina Valley, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Hajj Season Operations',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Connects Mina, Muzdalifah, and Mount Arafat during Hajj days.',
  },

  // --- BARBERS, GROCERY, ATMS ---
  {
    id: 'mak_barber_marwa',
    name: 'Al-Marwa Certified Barber & Exit Plaza',
    arabicName: 'منطقة الحلاقة - مخرج المروة',
    category: 'barber',
    subLabel: 'Halq / Taqsir Barber Zone',
    lat: 21.4254,
    lng: 39.8278,
    address: 'North-East Exit beside Mount Marwa, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    isVerifiedHub: true,
    notes: "Licensed sanitary barbers using single-use blades right where Sa'i finishes.",
  },
  {
    id: 'mak_shop_bindawood',
    name: 'BinDawood Supermarket (Abraj Al Bait)',
    arabicName: 'سوبرماركت بن داود - أبراج البيت',
    category: 'shop',
    subLabel: '24/7 Supermarket & Water',
    lat: 21.4184,
    lng: 39.8249,
    address: 'Lower Ground, Abraj Al Bait, Makkah',
    cityZone: 'Makkah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Fresh fruit, bottled water, Ihram belts, sandals, umbrellas, and snacks.',
  },
  {
    id: 'mak_fin_alrajhi',
    name: 'Al Rajhi Bank & Currency Exchange (Haram Courtyard)',
    arabicName: 'مصرف الراجحي وصرافة العملات',
    category: 'finance',
    subLabel: 'ATM & Currency Exchange',
    lat: 21.4194,
    lng: 39.8258,
    address: 'Abraj Al Bait Plaza, Makkah',
    cityZone: 'Makkah',
    openingHours: 'ATMs 24/7',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Multi-currency ATMs and SAR exchange near King Abdulaziz Gate.',
  },
];

export const MADINAH_CURATED_LANDMARKS: CuratedLandmarkSeed[] = [
  {
    id: 'mad_mosque_nabawi',
    name: "Al-Masjid An-Nabawi (The Prophet's Mosque)",
    arabicName: 'المسجد النبوي الشريف',
    category: 'mosque',
    subLabel: 'Prophet Sanctuary',
    lat: 24.4672,
    lng: 39.6111,
    address: 'Central Zone, Madinah',
    cityZone: 'Madinah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    hasJumuah: true,
    hasWomensSection: true,
  },
  {
    id: 'mad_mosque_quba',
    name: 'Masjid Quba',
    arabicName: 'مسجد قباء',
    category: 'mosque',
    subLabel: 'First Mosque in Islam',
    lat: 24.4394,
    lng: 39.6172,
    address: 'Quba Boulevard, Madinah',
    cityZone: 'Madinah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    hasJumuah: true,
    hasWomensSection: true,
  },
  {
    id: 'mad_trans_haramain',
    name: 'Haramain High-Speed Rail Station (Madinah)',
    arabicName: 'محطة قطار الحرمين - المدينة',
    category: 'transit',
    subLabel: 'High-Speed Train Terminal',
    lat: 24.4775,
    lng: 39.7131,
    address: 'King Abdulaziz Rd, East Madinah',
    cityZone: 'Madinah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'High-speed rail to Makkah and Jeddah Airport; metered taxis and shuttle buses outside.',
  },
  {
    id: 'mad_park_king_fahd',
    name: 'King Fahd Central Park (Madinah)',
    arabicName: 'حديقة الملك فهد المركزية',
    category: 'park',
    subLabel: 'Major Public Park & Walkways',
    lat: 24.4267,
    lng: 39.5914,
    address: 'Quba / Al-Aqiq Corridor, Madinah',
    cityZone: 'Madinah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
  },
  {
    id: 'mad_park_quba_blvd',
    name: 'Quba Walking Boulevard & Gardens',
    arabicName: 'جادة قباء',
    category: 'park',
    subLabel: 'Pedestrian Parkway & Cafés',
    lat: 24.453,
    lng: 39.6143,
    address: 'Between Masjid An-Nabawi & Masjid Quba, Madinah',
    cityZone: 'Madinah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
  },
  {
    id: 'mad_med_king_fahad',
    name: 'King Fahad General Hospital (Madinah)',
    arabicName: 'مستشفى الملك فهد العام',
    category: 'medical',
    subLabel: 'Major Public Hospital',
    lat: 24.4705,
    lng: 39.6606,
    address: 'Al Jamiat District, Madinah',
    cityZone: 'Madinah',
    openingHours: 'Open 24 Hours',
    phone: '937',
    wheelchair: true,
    isVerifiedHub: true,
  },
];

export function materializeCuratedLandmarks(
  seeds: CuratedLandmarkSeed[],
  origin: { lat: number; lng: number }
): SanctuaryLandmark[] {
  return seeds.map((seed) => {
    const distKm = haversineDistanceKm(origin.lat, origin.lng, seed.lat, seed.lng);
    return {
      ...seed,
      distanceKm: distKm,
      walkingMinutes: Math.max(1, Math.round(distKm * 12)),
      drivingMinutes: Math.max(1, Math.round(distKm * 2.4)),
    };
  });
}

export function classifyOsmLandmark(tags: Record<string, string>): {
  category: LandmarkCategory;
  subLabel: string;
} | null {
  const amenity = tags.amenity || '';
  const tourism = tags.tourism || '';
  const leisure = tags.leisure || '';
  const shop = tags.shop || '';
  const railway = tags.railway || '';
  const publicTransport = tags.public_transport || '';
  const highway = tags.highway || '';

  if (amenity === 'place_of_worship' && (tags.religion === 'muslim' || /masjid|mosque/i.test(tags.name || ''))) {
    return { category: 'mosque', subLabel: 'Mosque / Prayer Hall' };
  }
  if (
    tourism === 'hotel' ||
    tourism === 'motel' ||
    tourism === 'guest_house' ||
    tourism === 'hostel' ||
    tourism === 'apartment'
  ) {
    const labelMap: Record<string, string> = {
      hotel: 'Hotel',
      motel: 'Motel / Inn',
      guest_house: 'Guest House',
      hostel: 'Hostel',
      apartment: 'Serviced Apartments',
    };
    return { category: 'hotel', subLabel: labelMap[tourism] || 'Accommodation' };
  }
  if (amenity === 'restaurant' || amenity === 'fast_food' || amenity === 'cafe' || amenity === 'food_court') {
    const labelMap: Record<string, string> = {
      restaurant: 'Restaurant',
      fast_food: 'Quick Dining',
      cafe: 'Café & Beverages',
      food_court: 'Food Court',
    };
    return { category: 'restaurant', subLabel: labelMap[amenity] || 'Dining' };
  }
  if (leisure === 'park' || leisure === 'garden' || leisure === 'recreation_ground' || leisure === 'nature_reserve') {
    return { category: 'park', subLabel: leisure === 'garden' ? 'Garden & Rest Area' : 'Public Park' };
  }
  if (amenity === 'hospital' || amenity === 'clinic' || amenity === 'pharmacy' || amenity === 'doctors') {
    const labelMap: Record<string, string> = {
      hospital: 'Hospital',
      clinic: 'Medical Clinic',
      pharmacy: 'Pharmacy',
      doctors: 'Medical Center',
    };
    return { category: 'medical', subLabel: labelMap[amenity] || 'Medical Care' };
  }
  if (
    railway === 'station' ||
    railway === 'halt' ||
    railway === 'subway_entrance' ||
    railway === 'tram_stop' ||
    amenity === 'bus_station' ||
    amenity === 'ferry_terminal' ||
    publicTransport === 'station' ||
    highway === 'bus_stop'
  ) {
    return {
      category: 'transit',
      subLabel: railway
        ? 'Train / Metro Station'
        : highway === 'bus_stop'
          ? 'Bus Stop'
          : amenity === 'ferry_terminal'
            ? 'Ferry Terminal'
            : 'Bus & Transit Hub',
    };
  }
  if (shop === 'hairdresser') {
    return { category: 'barber', subLabel: 'Barber / Haircare' };
  }
  if (shop === 'supermarket' || shop === 'convenience' || shop === 'bakery' || shop === 'department_store') {
    return {
      category: 'shop',
      subLabel: shop === 'supermarket' ? 'Supermarket' : shop === 'bakery' ? 'Bakery' : 'Minimarket & Essentials',
    };
  }
  if (amenity === 'atm' || amenity === 'bank' || amenity === 'bureau_de_change') {
    return {
      category: 'finance',
      subLabel: amenity === 'bureau_de_change' ? 'Currency Exchange' : amenity === 'bank' ? 'Bank' : 'ATM',
    };
  }
  return null;
}

export async function fetchOsmLandmarksAround(
  lat: number,
  lng: number,
  radiusKm = 3,
  distanceOrigin?: { lat: number; lng: number } | null,
  options?: { includeExtras?: boolean; cityZone?: 'Makkah' | 'Madinah' | 'Local' }
): Promise<{ items: SanctuaryLandmark[]; succeeded: boolean }> {
  const origin = distanceOrigin || { lat, lng };
  const radiusMeters = Math.max(800, Math.min(8000, Math.round(radiusKm * 1000)));
  const transitRadius = Math.min(radiusMeters, 2500);
  const includeExtras = options?.includeExtras ?? false;
  const cityZone = options?.cityZone || 'Local';

  const extraQuery = includeExtras
    ? `\n  nwr(around:${radiusMeters},${lat},${lng})["shop"~"supermarket|convenience|hairdresser|bakery"];\n  nwr(around:${radiusMeters},${lat},${lng})["amenity"~"atm|bank|bureau_de_change"];`
    : '';

  const query = `[out:json][timeout:14];
(
  nwr(around:${radiusMeters},${lat},${lng})["amenity"="place_of_worship"]["religion"="muslim"];
  nwr(around:${radiusMeters},${lat},${lng})["tourism"~"hotel|motel|guest_house|hostel|apartment"];
  nwr(around:${radiusMeters},${lat},${lng})["amenity"~"restaurant|fast_food|cafe|food_court|hospital|clinic|pharmacy|doctors|bus_station"];
  nwr(around:${radiusMeters},${lat},${lng})["leisure"~"park|garden|recreation_ground"];
  nwr(around:${transitRadius},${lat},${lng})["railway"~"station|halt|subway_entrance|tram_stop"];
  nwr(around:${transitRadius},${lat},${lng})["public_transport"="station"];${extraQuery}
);
out center 140;`;

  const mirrors = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://lz4.overpass-api.de/api/interpreter',
  ];

  let elements: any[] = [];
  let succeeded = false;

  for (const mirror of mirrors) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(`${mirror}?data=${encodeURIComponent(query)}`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.elements)) {
          elements = json.elements;
          succeeded = true;
          break;
        }
      }
    } catch {
      // Try next Overpass mirror
    }
  }

  const parsed: SanctuaryLandmark[] = [];
  const seen = new Set<string>();

  for (const el of elements) {
    const tags = el.tags || {};
    const classified = classifyOsmLandmark(tags);
    if (!classified) continue;

    const rawName = tags['name:en'] || tags.name || tags['name:ar'];
    const name = rawName || (classified.category === 'mosque' ? 'Neighborhood Mosque' : classified.subLabel);
    if (!name) continue;

    const elLat: number | undefined = el.lat ?? el.center?.lat;
    const elLng: number | undefined = el.lon ?? el.center?.lon;
    if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;

    const dedupeKey = `${classified.category}_${name.toLowerCase().trim()}_${elLat.toFixed(3)}_${elLng.toFixed(3)}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const distKm = haversineDistanceKm(origin.lat, origin.lng, elLat, elLng);
    const addrParts = [tags['addr:street'], tags['addr:district'], tags['addr:city']].filter(Boolean);

    parsed.push({
      id: `osm_${el.type}_${el.id}`,
      name,
      arabicName: tags['name:ar'] && tags['name:ar'] !== name ? tags['name:ar'] : undefined,
      category: classified.category,
      subLabel: classified.subLabel,
      lat: elLat,
      lng: elLng,
      address: addrParts.length > 0 ? addrParts.join(', ') : `${classified.subLabel} · ${formatDistanceShort(distKm)}`,
      cityZone,
      distanceKm: distKm,
      walkingMinutes: Math.max(1, Math.round(distKm * 12)),
      drivingMinutes: Math.max(1, Math.round(distKm * 2.4)),
      openingHours: tags.opening_hours,
      phone: tags.phone || tags['contact:phone'],
      cuisine: tags.cuisine ? String(tags.cuisine).replace(/;/g, ', ') : undefined,
      wheelchair: tags.wheelchair === 'yes',
      hasJumuah: classified.category === 'mosque' ? true : undefined,
      hasWomensSection: classified.category === 'mosque' ? tags.female !== 'no' : undefined,
    });
  }

  parsed.sort((a, b) => a.distanceKm - b.distanceKm);
  return { items: parsed, succeeded };
}
