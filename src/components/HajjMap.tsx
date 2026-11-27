import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, Circle, Polyline } from 'react-leaflet';
import L from 'leaflet';
import {
  MapPin,
  Navigation,
  Locate,
  Footprints,
  Car,
  ChevronRight,
  Search,
  Utensils,
  BedDouble,
  Trees,
  Cross,
  Scissors,
  ShoppingCart,
  Landmark,
  Train,
  RefreshCw,
  ExternalLink,
  Plus,
  Minus,
  Phone,
  Clock,
  ShieldAlert,
  Compass,
  Sparkles,
  Copy,
  Check
} from 'lucide-react';

// Fix Leaflet default icon issues in Vite/React
// @ts-ignore
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
});

export type PlaceCategory =
  | 'all'
  | 'restaurant'
  | 'hotel'
  | 'park'
  | 'medical'
  | 'barber'
  | 'shop'
  | 'finance'
  | 'transit';

export interface SacredSite {
  id: string;
  name: string;
  arabic: string;
  city: 'Makkah' | 'Madinah';
  category: 'Kaaba & Sanctuary' | 'Hajj Plain' | 'Sacred Mountain' | 'Prophet Sanctuary' | 'Historical Site';
  lat: number;
  lng: number;
  hajjDay?: string;
  significance: string;
  ritualGuide: string;
  visitingTips: string;
  stepNumber?: number;
}

export interface ConvenientPlace {
  id: string;
  name: string;
  arabicName?: string;
  category: Exclude<PlaceCategory, 'all'>;
  subLabel: string;
  lat: number;
  lng: number;
  address: string;
  distanceKm: number;
  walkingMinutes: number;
  drivingMinutes: number;
  openingHours?: string;
  phone?: string;
  cuisine?: string;
  wheelchair?: boolean;
  isVerifiedHub?: boolean;
  notes?: string;
}

export const SACRED_HISTORICAL_SITES: SacredSite[] = [
  {
    id: 'kaaba',
    name: 'Al-Masjid Al-Haram (The Holy Kaaba)',
    arabic: 'المسجد الحرام والكعبة المشرفة',
    city: 'Makkah',
    category: 'Kaaba & Sanctuary',
    lat: 21.4225,
    lng: 39.8262,
    hajjDay: '8th, 10th-12th Dhul Hijjah',
    significance: 'The holiest site in Islam, the House of Allah built by Prophet Ibrahim and Ismail (AS). One prayer equals 100,000 prayers elsewhere.',
    ritualGuide: 'Tawaf (7 anti-clockwise circuits around Kaaba), 2 Rak\'ahs behind Maqam Ibrahim, drinking Zamzam water, and Sa\'i between Safa and Marwa.',
    visitingTips: 'Ground floor Mataf is reserved for pilgrims in Ihram. Mezzanine floor offers electric golf carts for elderly and solo pilgrims.',
    stepNumber: 1
  },
  {
    id: 'safa_marwa',
    name: 'Mount Safa & Mount Marwa (Mas\'a)',
    arabic: 'الصفا والمروة (المسعى)',
    city: 'Makkah',
    category: 'Kaaba & Sanctuary',
    lat: 21.4239,
    lng: 39.8277,
    hajjDay: 'Umrah & 10th Dhul Hijjah',
    significance: 'The historic path walked and run by Lady Hajar (RA) searching for water for infant Ismail (AS) before Zamzam welled up.',
    ritualGuide: 'Perform 7 laps starting at Safa and finishing at Marwa (~3.15 km total). Men jog lightly between the green fluorescent light markers.',
    visitingTips: 'Fully air-conditioned 4-story corridor with chilled Zamzam dispensers, resting benches, and direct exit to barber shops at Marwa.',
    stepNumber: 2
  },
  {
    id: 'mina',
    name: 'Mina (City of Tents)',
    arabic: 'منى (مدينة الخيام)',
    city: 'Makkah',
    category: 'Hajj Plain',
    lat: 21.4133,
    lng: 39.8933,
    hajjDay: '8th & 11th-13th Dhul Hijjah',
    significance: 'The great valley of fireproof air-conditioned tents where pilgrims camp during Hajj following the Sunnah.',
    ritualGuide: 'Pray Dhuhr, Asr, Maghrib, Isha (shortened to 2 Rak\'ahs) and Fajr on 8th Dhul Hijjah. Spend nights of Tashreeq here.',
    visitingTips: 'Pin your camp gate & street number on your phone map immediately upon arrival. Medical clinics and water stations sit on every main avenue.',
    stepNumber: 3
  },
  {
    id: 'arafat',
    name: 'Mount Arafat & Jabal ar-Rahmah',
    arabic: 'جبل الرحمة في عرفات',
    city: 'Makkah',
    category: 'Sacred Mountain',
    lat: 21.3547,
    lng: 39.9840,
    hajjDay: '9th Dhul Hijjah (Yawm Arafah)',
    significance: 'The core pillar of Hajj ("Al-Hajju Arafah"). Site of Prophet Muhammad\'s Farewell Sermon.',
    ritualGuide: 'Combine and shorten Dhuhr and Asr at Namirah Mosque, spend the afternoon until sunset in fervent Dua and Istighfar.',
    visitingTips: 'Carry an umbrella, electrolyte water, and stay near shaded mist-fans during midday heat.',
    stepNumber: 4
  },
  {
    id: 'muzdalifah',
    name: 'Muzdalifah (Al-Mash\'ar Al-Haram)',
    arabic: 'مزدلفة (المشعر الحرام)',
    city: 'Makkah',
    category: 'Hajj Plain',
    lat: 21.3881,
    lng: 39.9329,
    hajjDay: 'Night of 9th-10th Dhul Hijjah',
    significance: 'The open valley where pilgrims spend the night under the stars after departing Arafat at sunset.',
    ritualGuide: 'Pray Maghrib and Isha combined upon arrival. Collect 49-70 pea-sized pebbles for Jamarat.',
    visitingTips: 'Keep a light mat and power bank handy; pray Fajr early and depart for Mina before sunrise.',
    stepNumber: 5
  },
  {
    id: 'jamarat',
    name: 'Jamarat Complex (Stoning Pillars)',
    arabic: 'جسر الجمرات (رمي الجمار)',
    city: 'Makkah',
    category: 'Hajj Plain',
    lat: 21.4217,
    lng: 39.8772,
    hajjDay: '10th-13th Dhul Hijjah',
    significance: 'Where Prophet Ibrahim (AS) stoned the devil in steadfast obedience to Allah.',
    ritualGuide: 'Throw 7 small pebbles at Jamarat al-Aqaba on 10th Dhul Hijjah, then all 3 pillars during Tashreeq days.',
    visitingTips: 'Multi-level bridge features escalators, misting fans, and directional lanes; solo travelers move fastest outside peak midday hours.',
    stepNumber: 6
  },
  {
    id: 'cave_hira',
    name: 'Jabal An-Noor & Cave of Hira',
    arabic: 'جبل النور وغار حراء',
    city: 'Makkah',
    category: 'Historical Site',
    lat: 21.4583,
    lng: 39.8583,
    significance: 'Where Prophet Muhammad ﷺ received the first revelation of the Quran (Surah Al-Alaq).',
    ritualGuide: 'A place of historical reflection (Ziyarah). No specific ritual prayers prescribed.',
    visitingTips: 'Hira Cultural District at the base has clean cafes, rest areas, and a museum. Climb before sunrise for cooler air.',
    stepNumber: 7
  },
  {
    id: 'cave_thawr',
    name: 'Jabal Thawr & Cave of Thawr',
    arabic: 'جبل ثور وغار ثور',
    city: 'Makkah',
    category: 'Historical Site',
    lat: 21.3783,
    lng: 39.8517,
    significance: 'Where the Prophet ﷺ and Abu Bakr (RA) took refuge for 3 nights during the Hijrah.',
    ritualGuide: 'Ziyarah site referenced in Surah At-Tawbah (9:40).',
    visitingTips: 'Steep natural climb (~1.5–2h). If going alone, go in daylight, carry 2L water, and tell your hotel reception.',
    stepNumber: 8
  },
  {
    id: 'nabawi',
    name: 'Al-Masjid An-Nabawi (The Prophet\'s Mosque)',
    arabic: 'المسجد النبوي الشريف',
    city: 'Madinah',
    category: 'Prophet Sanctuary',
    lat: 24.4672,
    lng: 39.6111,
    significance: 'The second holiest sanctuary in Islam. One prayer equals 1,000 prayers elsewhere.',
    ritualGuide: 'Pray in Rawdah Ash-Sharifah and send Salam upon the Prophet ﷺ, Abu Bakr, and Umar (RA).',
    visitingTips: 'Book Rawdah permit in Nusuk App. Central piazzas have restaurants, hotels, pharmacies, and chilled Zamzam all around.',
    stepNumber: 9
  },
  {
    id: 'quba',
    name: 'Masjid Quba',
    arabic: 'مسجد قباء',
    city: 'Madinah',
    category: 'Prophet Sanctuary',
    lat: 24.4394,
    lng: 39.6172,
    significance: 'The first mosque built in Islam. Making Wudu at home and praying 2 Rak\'ahs here equals the reward of an Umrah.',
    ritualGuide: 'Offer 2 voluntary Rak\'ahs of Tahiyyat al-Masjid.',
    visitingTips: 'Connected to Masjid An-Nabawi via the shaded Quba Pedestrian Boulevard lined with parks, cafes, and seating.',
    stepNumber: 10
  },
  {
    id: 'uhud',
    name: 'Mount Uhud & Martyrs of Uhud',
    arabic: 'جبل أحد ومقبرة شهداء أحد',
    city: 'Madinah',
    category: 'Historical Site',
    lat: 24.5033,
    lng: 39.6119,
    significance: 'Site of the Battle of Uhud (3 AH) and resting place of 70 martyrs including Hamza (RA).',
    ritualGuide: 'Send Salam upon the martyrs from outside the enclosure.',
    visitingTips: 'Open plaza with rest stalls, exhibition center, and taxi stand.',
    stepNumber: 11
  },
  {
    id: 'qiblatayn',
    name: 'Masjid Al-Qiblatayn (Two Qiblas)',
    arabic: 'مسجد القبلتين',
    city: 'Madinah',
    category: 'Historical Site',
    lat: 24.4842,
    lng: 39.5786,
    significance: 'Where the Quranic command changed the Qibla from Jerusalem to the Holy Kaaba.',
    ritualGuide: 'Offer 2 Rak\'ahs upon entering.',
    visitingTips: 'Calm neighborhood with nearby grocery shops and easy taxi pickup.',
    stepNumber: 12
  },
  {
    id: 'baqi',
    name: 'Jannat Al-Baqi Cemetery',
    arabic: 'مقبرة بقيع الغرقد',
    city: 'Madinah',
    category: 'Historical Site',
    lat: 24.4681,
    lng: 39.6167,
    significance: 'Resting place of thousands of noble Companions and Ahl al-Bayt adjacent to Masjid An-Nabawi.',
    ritualGuide: 'Recite the Sunnah Dua upon entering or passing by.',
    visitingTips: 'Opens after Fajr and Asr for men; outer walkway offers peaceful view for all visitors.',
    stepNumber: 13
  }
];

// Verified public civic/pilgrim landmarks (stations, public hospitals, public parks, plazas)
// Used immediately while live OpenStreetMap Overpass POIs load for hotels/restaurants/shops/etc.
const VERIFIED_SOLO_HUBS: Array<Omit<ConvenientPlace, 'distanceKm' | 'walkingMinutes' | 'drivingMinutes'>> = [
  {
    id: 'hub_haramain_makkah',
    name: 'Haramain High-Speed Rail Station (Makkah)',
    arabicName: 'محطة قطار الحرمين - مكة',
    category: 'transit',
    subLabel: 'High-Speed Train Terminal',
    lat: 21.4167,
    lng: 39.7897,
    address: 'Ar Rusayfah District, Makkah',
    openingHours: '24/7 (Train departures scheduled daily)',
    isVerifiedHub: true,
    notes: 'Direct 2h 20m train to Madinah & 55m to Jeddah Airport. Dedicated shuttle buses to Masjid Al-Haram.'
  },
  {
    id: 'hub_ajyad_hospital',
    name: 'Ajyad Emergency Hospital (Haram Gate)',
    arabicName: 'مستشفى أجياد للطوارئ',
    category: 'medical',
    subLabel: '24/7 Emergency Hospital',
    lat: 21.4193,
    lng: 39.8266,
    address: 'Ajyad Street, steps from Masjid Al-Haram',
    openingHours: 'Open 24 Hours',
    phone: '937 / +966 12 574 2222',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Closest emergency care for solo pilgrims right beside King Abdulaziz Gate.'
  },
  {
    id: 'hub_abraj_courtyard',
    name: 'Abraj Al Bait & Clock Tower Food & Mall Concourse',
    arabicName: 'ساحة أبراج البيت والمطاعم',
    category: 'restaurant',
    subLabel: 'Dining, Supermarket, Pharmacy & ATMs',
    lat: 21.4186,
    lng: 39.8256,
    address: 'King Abdulaziz Endowment, facing Haram Courtyard',
    openingHours: 'Open 24 Hours (varies by outlet)',
    wheelchair: true,
    isVerifiedHub: true,
    notes: '24/7 Halal food courts, grocery stores, pharmacies, SIM kiosks, ATMs, and certified barbers in lower levels.'
  },
  {
    id: 'hub_marwa_barbers',
    name: 'Al-Marwa Certified Barber & Exit Plaza',
    arabicName: 'منطقة الحلاقة - مخرج المروة',
    category: 'barber',
    subLabel: 'Halq / Taqsir Barber Zone',
    lat: 21.4254,
    lng: 39.8278,
    address: 'North-East Exit beside Mount Marwa, Makkah',
    openingHours: 'Open 24 Hours',
    isVerifiedHub: true,
    notes: 'Licensed sanitary barbers using single-use blades right where Sa\'i finishes.'
  },
  {
    id: 'hub_haramain_madinah',
    name: 'Haramain High-Speed Rail Station (Madinah)',
    arabicName: 'محطة قطار الحرمين - المدينة',
    category: 'transit',
    subLabel: 'High-Speed Train Terminal',
    lat: 24.4775,
    lng: 39.7131,
    address: 'King Abdulaziz Rd, East Madinah',
    openingHours: '24/7',
    isVerifiedHub: true,
    notes: 'High-speed rail to Makkah and Jeddah Airport; metered taxis and shuttle buses outside main concourse.'
  },
  {
    id: 'hub_king_fahd_park',
    name: 'King Fahd Central Park (Madinah)',
    arabicName: 'حديقة الملك فهد المركزية',
    category: 'park',
    subLabel: 'Major Public Park & Shaded Walkways',
    lat: 24.4267,
    lng: 39.5914,
    address: 'Quba / Al-Aqiq Corridor, Madinah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Expansive green lawns, shaded benches, walking paths, and family cafés for quiet rest.'
  },
  {
    id: 'hub_quba_boulevard',
    name: 'Quba Walking Boulevard & Gardens',
    arabicName: 'جادة قباء',
    category: 'park',
    subLabel: 'Pedestrian Parkway, Cafés & Shops',
    lat: 24.4530,
    lng: 39.6143,
    address: 'Between Masjid An-Nabawi & Masjid Quba, Madinah',
    openingHours: 'Open 24 Hours',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Safe, well-lit 3km solo-friendly pedestrian promenade with date shops, cafés, and rest benches.'
  },
  {
    id: 'hub_king_fahad_hospital',
    name: 'King Fahad General Hospital (Madinah)',
    arabicName: 'مستشفى الملك فهد العام',
    category: 'medical',
    subLabel: 'Major Public Hospital',
    lat: 24.4705,
    lng: 39.6606,
    address: 'Al Jamiat District, Madinah',
    openingHours: 'Open 24 Hours',
    phone: '937',
    wheelchair: true,
    isVerifiedHub: true,
    notes: 'Full medical emergency and outpatient support.'
  }
];

const HAJJ_ROUTE_COORDS: [number, number][] = [
  [21.4225, 39.8262], // Masjid Al-Haram
  [21.4133, 39.8933], // Mina
  [21.3547, 39.9840], // Arafat
  [21.3881, 39.9329], // Muzdalifah
  [21.4217, 39.8772], // Jamarat
  [21.4225, 39.8262], // Masjid Al-Haram
  [21.4133, 39.8933]  // Mina
];

const PLACE_CATEGORY_META: Record<
  Exclude<PlaceCategory, 'all'>,
  { label: string; emoji: string; color: string; bgClass: string; textClass: string }
> = {
  restaurant: {
    label: 'Restaurants & Cafés',
    emoji: '🍽️',
    color: '#f97316',
    bgClass: 'bg-orange-500/15 border-orange-500/30',
    textClass: 'text-orange-300'
  },
  hotel: {
    label: 'Hotels & Stays',
    emoji: '🏨',
    color: '#3b82f6',
    bgClass: 'bg-blue-500/15 border-blue-500/30',
    textClass: 'text-blue-300'
  },
  park: {
    label: 'Parks & Rest Areas',
    emoji: '🌳',
    color: '#22c55e',
    bgClass: 'bg-emerald-500/15 border-emerald-500/30',
    textClass: 'text-emerald-300'
  },
  medical: {
    label: 'Medical & Pharmacy',
    emoji: '🏥',
    color: '#ef4444',
    bgClass: 'bg-rose-500/15 border-rose-500/30',
    textClass: 'text-rose-300'
  },
  barber: {
    label: 'Barbers (Halq)',
    emoji: '✂️',
    color: '#a855f7',
    bgClass: 'bg-purple-500/15 border-purple-500/30',
    textClass: 'text-purple-300'
  },
  shop: {
    label: 'Grocery & Water',
    emoji: '🛒',
    color: '#14b8a6',
    bgClass: 'bg-teal-500/15 border-teal-500/30',
    textClass: 'text-teal-300'
  },
  finance: {
    label: 'ATMs & Exchange',
    emoji: '💳',
    color: '#eab308',
    bgClass: 'bg-amber-500/15 border-amber-500/30',
    textClass: 'text-amber-300'
  },
  transit: {
    label: 'Train & Transit',
    emoji: '🚆',
    color: '#06b6d4',
    bgClass: 'bg-cyan-500/15 border-cyan-500/30',
    textClass: 'text-cyan-300'
  }
};

function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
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

function formatDistanceLabel(km: number): string {
  if (km < 1) {
    return `${Math.max(20, Math.round(km * 1000))} m`;
  }
  return `${km.toFixed(1)} km`;
}

const createSiteIcon = (site: SacredSite, isSelected: boolean) => {
  let emoji = '📍';
  let bgColor = '#8b5cf6';
  let borderColor = '#ffffff';

  if (site.id === 'kaaba') {
    emoji = '🕋';
    bgColor = '#d97706';
    borderColor = '#fbbf24';
  } else if (site.id === 'safa_marwa') {
    emoji = '👣';
    bgColor = '#059669';
  } else if (site.id === 'mina') {
    emoji = '⛺';
    bgColor = '#10b981';
  } else if (site.id === 'arafat') {
    emoji = '⛰️';
    bgColor = '#ea580c';
  } else if (site.id === 'muzdalifah') {
    emoji = '🌌';
    bgColor = '#4f46e5';
  } else if (site.id === 'jamarat') {
    emoji = '🎯';
    bgColor = '#e11d48';
  } else if (site.id === 'cave_hira') {
    emoji = '📜';
    bgColor = '#7c3aed';
  } else if (site.id === 'cave_thawr') {
    emoji = '🛡️';
    bgColor = '#6366f1';
  } else if (site.id === 'nabawi') {
    emoji = '🕌';
    bgColor = '#16a34a';
    borderColor = '#4ade80';
  } else if (site.id === 'quba') {
    emoji = '🏛️';
    bgColor = '#0284c7';
  } else if (site.id === 'uhud') {
    emoji = '⛰️';
    bgColor = '#c2410c';
  } else if (site.id === 'qiblatayn') {
    emoji = '🧭';
    bgColor = '#2563eb';
  } else if (site.id === 'baqi') {
    emoji = '🌿';
    bgColor = '#0d9488';
  }

  const size = isSelected ? 46 : 36;
  return L.divIcon({
    className: 'custom-hajj-marker',
    html: `
      <div style="
        width: ${size}px;
        height: ${size}px;
        background: ${bgColor};
        border: 3px solid ${borderColor};
        border-radius: 50%;
        box-shadow: 0 4px 14px rgba(0,0,0,0.55);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: ${isSelected ? '22px' : '17px'};
        cursor: pointer;
      ">${emoji}</div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 4)]
  });
};

const createPlaceIcon = (place: ConvenientPlace, isSelected: boolean) => {
  const meta = PLACE_CATEGORY_META[place.category];
  const size = isSelected ? 42 : 32;
  return L.divIcon({
    className: 'custom-convenient-marker',
    html: `
      <div style="
        width: ${size}px;
        height: ${size}px;
        background: ${meta.color};
        border: ${isSelected ? '3px solid #ffffff' : '2px solid rgba(255,255,255,0.9)'};
        border-radius: 12px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.45);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: ${isSelected ? '20px' : '15px'};
        cursor: pointer;
      ">${meta.emoji}</div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 4)]
  });
};

const createUserPinIcon = () => {
  return L.divIcon({
    className: 'custom-user-marker',
    html: `
      <div style="
        width: 20px;
        height: 20px;
        background: #3b82f6;
        border: 3px solid #ffffff;
        border-radius: 50%;
        box-shadow: 0 0 0 8px rgba(59, 130, 246, 0.35);
      "></div>
    `,
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });
};

function MapLifecycleController({
  center,
  zoom,
  flyTrigger,
  onMapReady,
  onMapMoved
}: {
  center: [number, number];
  zoom: number;
  flyTrigger: number;
  onMapReady: (map: L.Map) => void;
  onMapMoved?: (center: [number, number]) => void;
}) {
  const map = useMap();

  useEffect(() => {
    onMapReady(map);
    // Ensure Leaflet recalculates dimensions inside animated/flex tab containers
    const invalidate = () => map.invalidateSize({ animate: false });
    invalidate();
    const t1 = setTimeout(invalidate, 150);
    const t2 = setTimeout(invalidate, 500);

    const container = map.getContainer();
    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && container) {
      resizeObserver = new ResizeObserver(() => invalidate());
      resizeObserver.observe(container);
    }
    window.addEventListener('resize', invalidate);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('resize', invalidate);
    };
  }, [map, onMapReady]);

  useEffect(() => {
    if (flyTrigger > 0) {
      map.flyTo(center, zoom, { duration: 0.85 });
    }
  }, [flyTrigger, center, zoom, map]);

  useEffect(() => {
    if (!onMapMoved) return;
    const handleMoveEnd = () => {
      const c = map.getCenter();
      onMapMoved([c.lat, c.lng]);
    };
    map.on('moveend', handleMoveEnd);
    return () => {
      map.off('moveend', handleMoveEnd);
    };
  }, [map, onMapMoved]);

  return null;
}

function classifyOsmElement(tags: Record<string, string>): {
  category: Exclude<PlaceCategory, 'all'>;
  subLabel: string;
} | null {
  const amenity = tags.amenity || '';
  const tourism = tags.tourism || '';
  const leisure = tags.leisure || '';
  const shop = tags.shop || '';
  const railway = tags.railway || '';
  const publicTransport = tags.public_transport || '';

  if (tourism === 'hotel' || tourism === 'guest_house' || tourism === 'hostel' || tourism === 'apartment') {
    const labelMap: Record<string, string> = {
      hotel: 'Hotel',
      guest_house: 'Guest House',
      hostel: 'Hostel',
      apartment: 'Serviced Apartments'
    };
    return { category: 'hotel', subLabel: labelMap[tourism] || 'Accommodation' };
  }
  if (amenity === 'restaurant' || amenity === 'fast_food' || amenity === 'cafe' || amenity === 'food_court') {
    const labelMap: Record<string, string> = {
      restaurant: 'Halal Restaurant',
      fast_food: 'Quick Dining',
      cafe: 'Café & Beverages',
      food_court: 'Food Court'
    };
    return { category: 'restaurant', subLabel: labelMap[amenity] || 'Dining' };
  }
  if (leisure === 'park' || leisure === 'garden' || leisure === 'recreation_ground') {
    return { category: 'park', subLabel: leisure === 'garden' ? 'Garden & Rest Area' : 'Public Park' };
  }
  if (amenity === 'hospital' || amenity === 'clinic' || amenity === 'pharmacy' || amenity === 'doctors') {
    const labelMap: Record<string, string> = {
      hospital: 'Hospital',
      clinic: 'Medical Clinic',
      pharmacy: 'Pharmacy',
      doctors: 'Medical Center'
    };
    return { category: 'medical', subLabel: labelMap[amenity] || 'Medical Care' };
  }
  if (shop === 'hairdresser') {
    return { category: 'barber', subLabel: 'Barber / Halq & Taqsir' };
  }
  if (shop === 'supermarket' || shop === 'convenience' || shop === 'bakery' || shop === 'department_store') {
    return {
      category: 'shop',
      subLabel: shop === 'supermarket' ? 'Supermarket' : shop === 'bakery' ? 'Bakery' : 'Minimarket & Essentials'
    };
  }
  if (amenity === 'atm' || amenity === 'bank' || amenity === 'bureau_de_change') {
    return {
      category: 'finance',
      subLabel: amenity === 'bureau_de_change' ? 'Currency Exchange' : amenity === 'bank' ? 'Bank' : 'ATM'
    };
  }
  if (railway === 'station' || railway === 'halt' || amenity === 'bus_station' || publicTransport === 'station') {
    return {
      category: 'transit',
      subLabel: railway ? 'Train / Metro Station' : 'Bus & Shuttle Terminal'
    };
  }
  return null;
}

export default function HajjMap({
  initialMapMode = 'both'
}: {
  isPremium?: boolean;
  onShowPremium?: () => void;
  initialMapMode?: 'sacred' | 'convenient' | 'both';
}) {
  const mapRef = useRef<L.Map | null>(null);
  const [mapMode, setMapMode] = useState<'sacred' | 'convenient' | 'both'>(initialMapMode);
  const [tileStyle, setTileStyle] = useState<'voyager' | 'osm' | 'satellite'>('voyager');
  const [cityFilter, setCityFilter] = useState<'Makkah' | 'Madinah' | 'all'>('Makkah');
  const [placeCategory, setPlaceCategory] = useState<PlaceCategory>('all');
  const [searchRadiusKm, setSearchRadiusKm] = useState<number>(3);
  const [showHajjRoute, setShowHajjRoute] = useState<boolean>(true);

  const [mapCenter, setMapCenter] = useState<[number, number]>([21.4225, 39.8262]);
  const [currentViewCenter, setCurrentViewCenter] = useState<[number, number]>([21.4225, 39.8262]);
  const [zoomLevel, setZoomLevel] = useState<number>(14);
  const [flyTrigger, setFlyTrigger] = useState<number>(0);

  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locatingGps, setLocatingGps] = useState<boolean>(false);
  const [locationStatus, setLocationStatus] = useState<string>(
    'Centered on Masjid Al-Haram · Tap Locate GPS for live distance from you'
  );

  const [selectedSite, setSelectedSite] = useState<SacredSite | null>(SACRED_HISTORICAL_SITES[0]);
  const [selectedPlace, setSelectedPlace] = useState<ConvenientPlace | null>(null);

  const [livePlaces, setLivePlaces] = useState<ConvenientPlace[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState<boolean>(false);
  const [placesStatus, setPlacesStatus] = useState<string>('Loading nearby restaurants, hotels, parks & services...');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedCoords, setCopiedCoords] = useState<string | null>(null);

  const activeOrigin = useMemo(() => {
    if (userLocation) return userLocation;
    if (cityFilter === 'Madinah') return { lat: 24.4672, lng: 39.6111 };
    return { lat: 21.4225, lng: 39.8262 };
  }, [userLocation, cityFilter]);

  const flyToLocation = useCallback((lat: number, lng: number, zoom: number) => {
    setMapCenter([lat, lng]);
    setZoomLevel(zoom);
    setFlyTrigger((t) => t + 1);
  }, []);

  const fetchConvenientPlaces = useCallback(
    async (lat: number, lng: number, radiusKm: number) => {
      setLoadingPlaces(true);
      setPlacesStatus(`Searching within ${radiusKm} km for solo-travel essentials...`);

      const radiusMeters = Math.round(radiusKm * 1000);
      const query = `[out:json][timeout:14];
(
  nwr(around:${radiusMeters},${lat},${lng})["amenity"~"restaurant|fast_food|cafe|hospital|clinic|pharmacy|atm|bank|bureau_de_change|bus_station"];
  nwr(around:${radiusMeters},${lat},${lng})["tourism"~"hotel|guest_house|hostel|apartment"];
  nwr(around:${radiusMeters},${lat},${lng})["leisure"~"park|garden"];
  nwr(around:${radiusMeters},${lat},${lng})["shop"~"supermarket|convenience|hairdresser|bakery"];
  nwr(around:${radiusMeters},${lat},${lng})["railway"~"station|halt"];
);
out center 110;`;

      const mirrors = [
        'https://overpass-api.de/api/interpreter',
        'https://overpass.kumi.systems/api/interpreter',
        'https://lz4.overpass-api.de/api/interpreter',
        'https://overpass.osm.ch/api/interpreter'
      ];

      let elements: any[] = [];
      let succeeded = false;

      for (const mirror of mirrors) {
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 7000);
          const res = await fetch(`${mirror}?data=${encodeURIComponent(query)}`, {
            signal: controller.signal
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

      const parsedPlaces: ConvenientPlace[] = [];
      const seenKeys = new Set<string>();

      for (const el of elements) {
        const tags = el.tags || {};
        const name = tags['name:en'] || tags.name || tags['name:ar'];
        if (!name) continue;

        const elLat: number | undefined = el.lat ?? el.center?.lat;
        const elLng: number | undefined = el.lon ?? el.center?.lon;
        if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;

        const classified = classifyOsmElement(tags);
        if (!classified) continue;

        const dedupeKey = `${classified.category}_${name.toLowerCase().trim()}_${elLat.toFixed(3)}_${elLng.toFixed(3)}`;
        if (seenKeys.has(dedupeKey)) continue;
        seenKeys.add(dedupeKey);

        const distKm = calculateDistanceKm(activeOrigin.lat, activeOrigin.lng, elLat, elLng);
        const streetParts = [tags['addr:street'], tags['addr:district'], tags['addr:city']].filter(Boolean);

        parsedPlaces.push({
          id: `osm_${el.type}_${el.id}`,
          name,
          arabicName: tags['name:ar'] && tags['name:ar'] !== name ? tags['name:ar'] : undefined,
          category: classified.category,
          subLabel: classified.subLabel,
          lat: elLat,
          lng: elLng,
          address: streetParts.length > 0 ? streetParts.join(', ') : `${classified.subLabel} · ${formatDistanceLabel(distKm)}`,
          distanceKm: distKm,
          walkingMinutes: Math.max(1, Math.round(distKm * 12)),
          drivingMinutes: Math.max(1, Math.round(distKm * 2.5)),
          openingHours: tags.opening_hours,
          phone: tags.phone || tags['contact:phone'],
          cuisine: tags.cuisine ? tags.cuisine.replace(/;/g, ', ') : undefined,
          wheelchair: tags.wheelchair === 'yes'
        });
      }

      // Merge verified civic/pilgrim hubs within range (e.g. Makkah / Madinah core hubs)
      VERIFIED_SOLO_HUBS.forEach((hub) => {
        const distFromSearch = calculateDistanceKm(lat, lng, hub.lat, hub.lng);
        if (distFromSearch <= Math.max(radiusKm + 2, 6)) {
          const distFromOrigin = calculateDistanceKm(activeOrigin.lat, activeOrigin.lng, hub.lat, hub.lng);
          parsedPlaces.push({
            ...hub,
            distanceKm: distFromOrigin,
            walkingMinutes: Math.max(1, Math.round(distFromOrigin * 12)),
            drivingMinutes: Math.max(1, Math.round(distFromOrigin * 2.5))
          });
        }
      });

      parsedPlaces.sort((a, b) => a.distanceKm - b.distanceKm);
      setLivePlaces(parsedPlaces);

      if (succeeded) {
        setPlacesStatus(`Showing ${parsedPlaces.length} nearby places within ${radiusKm} km`);
      } else if (parsedPlaces.length > 0) {
        setPlacesStatus(`Showing ${parsedPlaces.length} verified pilgrim hubs (tap Refresh to retry live places)`);
      } else {
        setPlacesStatus('No nearby places loaded yet. Tap Refresh Places or zoom into a city.');
      }

      setLoadingPlaces(false);
    },
    [activeOrigin.lat, activeOrigin.lng]
  );

  // Fetch nearby places on initial load (Makkah)
  useEffect(() => {
    fetchConvenientPlaces(21.4225, 39.8262, searchRadiusKm);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCitySelect = (city: 'Makkah' | 'Madinah' | 'all') => {
    setCityFilter(city);
    setSelectedPlace(null);
    if (city === 'Makkah') {
      flyToLocation(21.4225, 39.8262, 14);
      setSelectedSite(SACRED_HISTORICAL_SITES[0]);
      setLocationStatus('Centered on Makkah · Masjid Al-Haram');
      fetchConvenientPlaces(21.4225, 39.8262, searchRadiusKm);
    } else if (city === 'Madinah') {
      flyToLocation(24.4672, 39.6111, 14);
      const nabawi = SACRED_HISTORICAL_SITES.find((s) => s.id === 'nabawi') || SACRED_HISTORICAL_SITES[0];
      setSelectedSite(nabawi);
      setLocationStatus('Centered on Madinah · Masjid An-Nabawi');
      fetchConvenientPlaces(24.4672, 39.6111, searchRadiusKm);
    } else {
      flyToLocation(22.9, 39.7, 7);
      setLocationStatus('Viewing both Makkah & Madinah sanctuaries');
    }
  };

  const locatePilgrim = () => {
    if (!navigator.geolocation) {
      setLocationStatus('Geolocation is not supported in this browser.');
      return;
    }
    setLocatingGps(true);
    setLocationStatus('Detecting your live GPS position...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserLocation({ lat: latitude, lng: longitude });
        flyToLocation(latitude, longitude, 15);
        setLocationStatus(`Live GPS active (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`);
        setLocatingGps(false);
        fetchConvenientPlaces(latitude, longitude, searchRadiusKm);
      },
      () => {
        setLocationStatus('GPS unavailable — showing Makkah & Madinah landmarks and nearby essentials.');
        setLocatingGps(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleSelectSite = (site: SacredSite) => {
    setSelectedPlace(null);
    setSelectedSite(site);
    flyToLocation(site.lat, site.lng, 15);
  };

  const handleSelectPlace = (place: ConvenientPlace) => {
    setSelectedSite(null);
    setSelectedPlace(place);
    flyToLocation(place.lat, place.lng, 16);
  };

  const handleCopyCoords = (lat: number, lng: number) => {
    const text = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedCoords(text);
    setTimeout(() => setCopiedCoords(null), 2000);
  };

  const filteredSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SACRED_HISTORICAL_SITES.filter((site) => {
      const matchesCity = cityFilter === 'all' || site.city === cityFilter;
      const matchesSearch =
        !q ||
        site.name.toLowerCase().includes(q) ||
        site.arabic.includes(searchQuery) ||
        site.significance.toLowerCase().includes(q) ||
        site.category.toLowerCase().includes(q);
      return matchesCity && matchesSearch;
    });
  }, [cityFilter, searchQuery]);

  const filteredPlaces = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return livePlaces.filter((p) => {
      const matchesCat = placeCategory === 'all' || p.category === placeCategory;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.arabicName && p.arabicName.includes(searchQuery)) ||
        p.subLabel.toLowerCase().includes(q) ||
        p.address.toLowerCase().includes(q) ||
        (p.cuisine && p.cuisine.toLowerCase().includes(q));
      return matchesCat && matchesSearch;
    });
  }, [livePlaces, placeCategory, searchQuery]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: livePlaces.length };
    livePlaces.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });
    return counts;
  }, [livePlaces]);

  const tileConfig = useMemo(() => {
    if (tileStyle === 'satellite') {
      return {
        url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        attribution: 'Tiles &copy; Esri'
      };
    }
    if (tileStyle === 'osm') {
      return {
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; OpenStreetMap contributors'
      };
    }
    return {
      url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
      attribution: '&copy; OpenStreetMap &copy; CARTO'
    };
  }, [tileStyle]);

  const showSacredMarkers = mapMode === 'sacred' || mapMode === 'both';
  const showPlaceMarkers = mapMode === 'convenient' || mapMode === 'both';

  return (
    <div className="space-y-5">
      {/* Map Controls & Hub Header */}
      <div className="p-5 sm:p-6 rounded-3xl bg-brand-sidebar/85 border border-brand-border shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Sacred Map & Solo Pilgrim Essentials
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 font-medium">
              {locationStatus}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={locatePilgrim}
              disabled={locatingGps}
              className="min-h-[44px] px-4 py-2.5 bg-brand-primary text-brand-depth rounded-xl font-bold text-xs uppercase tracking-wider flex items-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {locatingGps ? <RefreshCw size={15} className="animate-spin" /> : <Locate size={15} />}
              <span>{locatingGps ? 'Locating...' : 'My Live GPS'}</span>
            </button>

            <div className="flex items-center gap-1 p-1 bg-white/5 rounded-xl border border-white/10">
              {(['Makkah', 'Madinah', 'all'] as const).map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => handleCitySelect(city)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    cityFilter === city
                      ? 'bg-brand-primary text-brand-depth'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {city === 'all' ? 'Both Cities' : city}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowHajjRoute(!showHajjRoute)}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                showHajjRoute
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:text-white'
              }`}
            >
              <Footprints size={14} />
              <span>{showHajjRoute ? 'Hajj Trail On' : 'Hajj Trail Off'}</span>
            </button>
          </div>
        </div>

        {/* Layer Mode + Search + Radius */}
        <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between pt-3 border-t border-white/10">
          <div className="flex items-center gap-1 p-1 bg-white/5 rounded-xl border border-white/10 overflow-x-auto scrollbar-hide">
            {(
              [
                { id: 'both', label: 'Sites & Essentials' },
                { id: 'convenient', label: 'Nearby Convenient Places' },
                { id: 'sacred', label: 'Sacred Sites Only' }
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setMapMode(mode.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mapMode === mode.id
                    ? 'bg-white text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 md:max-w-lg">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
              <input
                type="text"
                placeholder="Search restaurants, hotels, parks, clinics, Kaaba..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-h-[44px] bg-white/5 border border-white/10 rounded-xl pl-10 pr-3 py-2 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-brand-primary"
              />
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <select
                aria-label="Search radius"
                value={searchRadiusKm}
                onChange={(e) => {
                  const r = Number(e.target.value);
                  setSearchRadiusKm(r);
                  fetchConvenientPlaces(currentViewCenter[0], currentViewCenter[1], r);
                }}
                className="min-h-[44px] bg-white/5 border border-white/10 rounded-xl px-3 text-xs font-semibold text-white focus:outline-none focus:border-brand-primary cursor-pointer"
              >
                <option value={1.5} className="bg-slate-900">1.5 km</option>
                <option value={3} className="bg-slate-900">3 km</option>
                <option value={5} className="bg-slate-900">5 km</option>
              </select>

              <button
                type="button"
                onClick={() =>
                  fetchConvenientPlaces(currentViewCenter[0], currentViewCenter[1], searchRadiusKm)
                }
                disabled={loadingPlaces}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <RefreshCw size={14} className={loadingPlaces ? 'animate-spin' : ''} />
                <span>Search Area</span>
              </button>
            </div>
          </div>
        </div>

        {/* Convenient Places Category Filter Strip */}
        {showPlaceMarkers && (
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-0.5">
            <button
              type="button"
              onClick={() => setPlaceCategory('all')}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                placeCategory === 'all'
                  ? 'bg-brand-primary text-brand-depth border-brand-primary'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              All Nearby ({categoryCounts.all || 0})
            </button>
            {(Object.keys(PLACE_CATEGORY_META) as Array<Exclude<PlaceCategory, 'all'>>).map((cat) => {
              const meta = PLACE_CATEGORY_META[cat];
              const count = categoryCounts[cat] || 0;
              const isActive = placeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPlaceCategory(cat)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-brand-primary text-brand-depth border-brand-primary'
                      : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <span>{meta.emoji}</span>
                  <span>{meta.label}</span>
                  <span className="opacity-75 tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Interactive Map + Details & Directory Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Fixed & Reliable Leaflet Map */}
        <div className="lg:col-span-7 h-[420px] sm:h-[480px] lg:h-[600px] rounded-3xl overflow-hidden border border-brand-border shadow-2xl relative bg-slate-900">
          <MapContainer
            center={mapCenter}
            zoom={zoomLevel}
            style={{ height: '100%', width: '100%', background: '#0f172a' }}
            zoomControl={false}
            scrollWheelZoom={false}
          >
            <TileLayer
              key={tileStyle}
              attribution={tileConfig.attribution}
              url={tileConfig.url}
              eventHandlers={{
                tileerror: () => {
                  if (tileStyle === 'osm') {
                    setTileStyle('voyager');
                  }
                }
              }}
            />

            <MapLifecycleController
              center={mapCenter}
              zoom={zoomLevel}
              flyTrigger={flyTrigger}
              onMapReady={(map) => {
                mapRef.current = map;
              }}
              onMapMoved={(c) => setCurrentViewCenter(c)}
            />

            {/* Hajj Circuit Polyline */}
            {showHajjRoute && (
              <Polyline
                positions={HAJJ_ROUTE_COORDS}
                pathOptions={{
                  color: '#10b981',
                  weight: 4,
                  dashArray: '8, 8',
                  opacity: 0.9
                }}
              />
            )}

            {/* User Live GPS Marker & Proximity Circle */}
            {userLocation && (
              <>
                <Marker position={[userLocation.lat, userLocation.lng]} icon={createUserPinIcon()}>
                  <Popup>
                    <div className="p-1.5 text-center">
                      <p className="font-bold text-xs text-slate-900">Your Live Location</p>
                      <p className="text-[11px] text-slate-600">Distances calculated from here</p>
                    </div>
                  </Popup>
                </Marker>
                <Circle
                  center={[userLocation.lat, userLocation.lng]}
                  radius={searchRadiusKm * 1000}
                  pathOptions={{ color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.06, weight: 1.5 }}
                />
              </>
            )}

            {/* Sacred Landmarks Markers */}
            {showSacredMarkers &&
              filteredSites.map((site) => {
                const isSelected = selectedSite?.id === site.id;
                const distFromOrigin = calculateDistanceKm(
                  activeOrigin.lat,
                  activeOrigin.lng,
                  site.lat,
                  site.lng
                );
                return (
                  <Marker
                    key={site.id}
                    position={[site.lat, site.lng]}
                    icon={createSiteIcon(site, isSelected)}
                    eventHandlers={{
                      click: () => handleSelectSite(site)
                    }}
                  >
                    <Popup>
                      <div className="p-2 max-w-[240px] space-y-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase text-amber-700">
                            {site.city} · {site.category}
                          </p>
                          <h4 className="font-bold text-slate-900 text-sm leading-snug">{site.name}</h4>
                          <p className="text-xs font-semibold text-slate-700 mt-0.5">
                            {formatDistanceLabel(distFromOrigin)} away
                          </p>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-3">{site.significance}</p>
                        <div className="flex gap-1.5 pt-1">
                          <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${site.lat},${site.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 bg-slate-900 text-white font-bold py-2 px-2.5 rounded-lg flex items-center justify-center gap-1.5 text-[11px] no-underline"
                          >
                            <Navigation size={12} />
                            Directions
                          </a>
                          <button
                            type="button"
                            onClick={() => handleSelectSite(site)}
                            className="bg-slate-200 text-slate-900 font-bold py-2 px-2.5 rounded-lg text-[11px] cursor-pointer"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}

            {/* Nearby Convenient Places Markers */}
            {showPlaceMarkers &&
              filteredPlaces.map((place) => {
                const isSelected = selectedPlace?.id === place.id;
                const meta = PLACE_CATEGORY_META[place.category];
                return (
                  <Marker
                    key={place.id}
                    position={[place.lat, place.lng]}
                    icon={createPlaceIcon(place, isSelected)}
                    eventHandlers={{
                      click: () => handleSelectPlace(place)
                    }}
                  >
                    <Popup>
                      <div className="p-2 max-w-[240px] space-y-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-600">
                            {meta.emoji} {place.subLabel}
                          </p>
                          <h4 className="font-bold text-slate-900 text-sm leading-snug">{place.name}</h4>
                          <p className="text-[11px] text-slate-600 mt-0.5">{place.address}</p>
                          <p className="text-xs font-bold text-emerald-700 mt-1">
                            {formatDistanceLabel(place.distanceKm)} · ~{place.walkingMinutes} min walk
                          </p>
                        </div>
                        {place.openingHours && (
                          <p className="text-[11px] text-slate-600">Hours: {place.openingHours}</p>
                        )}
                        <div className="flex gap-1.5 pt-1">
                          <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 bg-slate-900 text-white font-bold py-2 px-2.5 rounded-lg flex items-center justify-center gap-1.5 text-[11px] no-underline"
                          >
                            <Navigation size={12} />
                            Directions
                          </a>
                          <button
                            type="button"
                            onClick={() => handleSelectPlace(place)}
                            className="bg-slate-200 text-slate-900 font-bold py-2 px-2.5 rounded-lg text-[11px] cursor-pointer"
                          >
                            Info
                          </button>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
          </MapContainer>

          {/* Top-Left Map Style Switcher */}
          <div className="absolute top-3 left-3 z-[450] flex items-center gap-1 p-1 rounded-xl bg-slate-950/85 backdrop-blur-md border border-white/15 shadow-lg">
            {(
              [
                { id: 'voyager', label: 'Map' },
                { id: 'osm', label: 'Street' },
                { id: 'satellite', label: 'Satellite' }
              ] as const
            ).map((style) => (
              <button
                key={style.id}
                type="button"
                onClick={() => setTileStyle(style.id)}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                  tileStyle === style.id
                    ? 'bg-brand-primary text-brand-depth'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {style.label}
              </button>
            ))}
          </div>

          {/* Top-Right Status Count */}
          <div className="absolute top-3 right-3 z-[450] bg-slate-950/85 backdrop-blur-md border border-white/15 px-3 py-1.5 rounded-xl shadow-lg pointer-events-none">
            <p className="text-[11px] font-semibold text-white tabular-nums">
              {showSacredMarkers ? `${filteredSites.length} Sites` : ''}
              {showSacredMarkers && showPlaceMarkers ? ' · ' : ''}
              {showPlaceMarkers ? `${filteredPlaces.length} Nearby` : ''}
            </p>
          </div>

          {/* Bottom-Left Floating Interactive Service Icons Overlay */}
          <div className="absolute bottom-4 left-3 right-16 z-[450] flex items-center gap-1.5 overflow-x-auto scrollbar-hide p-1.5 rounded-2xl bg-slate-950/88 backdrop-blur-md border border-white/15 shadow-xl">
            <button
              type="button"
              onClick={() => {
                setMapMode('both');
                setPlaceCategory('all');
              }}
              title="Show All Services"
              className={`min-h-[38px] px-2.5 rounded-xl text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                placeCategory === 'all' && showPlaceMarkers
                  ? 'bg-brand-primary text-brand-depth'
                  : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              All
            </button>
            {(Object.keys(PLACE_CATEGORY_META) as Array<Exclude<PlaceCategory, 'all'>>).map((cat) => {
              const meta = PLACE_CATEGORY_META[cat];
              const isActive = placeCategory === cat && showPlaceMarkers;
              return (
                <button
                  key={cat}
                  type="button"
                  title={meta.label}
                  onClick={() => {
                    if (mapMode === 'sacred') setMapMode('both');
                    setPlaceCategory(cat);
                    const firstMatch = livePlaces.find((p) => p.category === cat);
                    if (firstMatch) {
                      handleSelectPlace(firstMatch);
                    }
                  }}
                  className={`min-h-[38px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-brand-primary text-brand-depth'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  <span>{meta.emoji}</span>
                  <span className="hidden sm:inline text-[11px]">{meta.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>

          {/* Bottom-Right Custom Touch Zoom Controls */}
          <div className="absolute bottom-4 right-3 z-[450] flex flex-col gap-1.5">
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => mapRef.current?.zoomIn()}
              className="w-11 h-11 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-white/15 text-white flex items-center justify-center shadow-lg cursor-pointer"
            >
              <Plus size={18} />
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => mapRef.current?.zoomOut()}
              className="w-11 h-11 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-white/15 text-white flex items-center justify-center shadow-lg cursor-pointer"
            >
              <Minus size={18} />
            </button>
            <button
              type="button"
              aria-label="Recenter map"
              onClick={() =>
                flyToLocation(
                  userLocation ? userLocation.lat : cityFilter === 'Madinah' ? 24.4672 : 21.4225,
                  userLocation ? userLocation.lng : cityFilter === 'Madinah' ? 39.6111 : 39.8262,
                  14
                )
              }
              className="w-11 h-11 rounded-xl bg-brand-primary text-brand-depth flex items-center justify-center shadow-lg cursor-pointer"
            >
              <Compass size={18} />
            </button>
          </div>
        </div>

        {/* Right: Selected Item Drawer + Scrollable Places & Landmarks List */}
        <div className="lg:col-span-5 flex flex-col gap-4 lg:h-[600px]">
          {/* Active Selection Detail Card */}
          {selectedPlace ? (
            <div className="p-5 rounded-3xl bg-brand-sidebar/90 border border-brand-primary/40 shadow-xl space-y-4 shrink-0">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-brand-primary font-semibold">
                    <span>{PLACE_CATEGORY_META[selectedPlace.category].emoji}</span>
                    <span>{selectedPlace.subLabel}</span>
                    {selectedPlace.isVerifiedHub && (
                      <>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-emerald-400">Verified Hub</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-white leading-snug">
                    {selectedPlace.name}
                  </h3>
                  {selectedPlace.arabicName && (
                    <p className="arabic-text text-sm text-brand-primary font-semibold">
                      {selectedPlace.arabicName}
                    </p>
                  )}
                  <p className="text-xs text-slate-300">{selectedPlace.address}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyCoords(selectedPlace.lat, selectedPlace.lng)}
                  title="Copy GPS coordinates"
                  className="min-h-[40px] min-w-[40px] rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  {copiedCoords ? <Check size={16} className="text-emerald-400" /> : <Copy size={15} />}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Distance</p>
                  <p className="text-sm font-bold text-white tabular-nums">
                    {formatDistanceLabel(selectedPlace.distanceKm)}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Walk</p>
                  <p className="text-sm font-bold text-emerald-400 tabular-nums">
                    ~{selectedPlace.walkingMinutes} min
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-white/5 border border-white/5">
                  <p className="text-[10px] text-slate-400 uppercase font-semibold">Drive</p>
                  <p className="text-sm font-bold text-amber-400 tabular-nums">
                    ~{selectedPlace.drivingMinutes} min
                  </p>
                </div>
              </div>

              {(selectedPlace.openingHours || selectedPlace.phone || selectedPlace.cuisine || selectedPlace.notes) && (
                <div className="p-3 rounded-2xl bg-black/30 border border-white/5 space-y-1.5 text-xs text-slate-200">
                  {selectedPlace.notes && <p className="leading-relaxed">{selectedPlace.notes}</p>}
                  {selectedPlace.cuisine && <p className="text-slate-300">Cuisine: {selectedPlace.cuisine}</p>}
                  {selectedPlace.openingHours && (
                    <p className="flex items-center gap-1.5 text-slate-300">
                      <Clock size={13} className="text-brand-primary shrink-0" />
                      <span>{selectedPlace.openingHours}</span>
                    </p>
                  )}
                  {selectedPlace.phone && (
                    <p className="flex items-center gap-1.5 text-slate-300">
                      <Phone size={13} className="text-emerald-400 shrink-0" />
                      <span>{selectedPlace.phone}</span>
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selectedPlace.lat},${selectedPlace.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] bg-brand-primary text-brand-depth font-bold rounded-xl flex items-center justify-center gap-2 text-xs uppercase tracking-wider hover:brightness-110 transition-all"
                >
                  <Navigation size={14} />
                  Google Maps
                </a>
                <a
                  href={`https://maps.apple.com/?daddr=${selectedPlace.lat},${selectedPlace.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] bg-white/10 hover:bg-white/15 text-white font-bold rounded-xl flex items-center justify-center gap-2 text-xs uppercase tracking-wider border border-white/10 transition-all"
                >
                  <ExternalLink size={14} />
                  Apple Maps
                </a>
              </div>
            </div>
          ) : selectedSite ? (
            <div className="p-5 rounded-3xl bg-brand-sidebar/90 border border-brand-primary/40 shadow-xl space-y-3.5 shrink-0">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-brand-primary">
                    {selectedSite.city} · {selectedSite.category}
                    {selectedSite.hajjDay ? ` · ${selectedSite.hajjDay}` : ''}
                  </p>
                  <h3 className="text-lg sm:text-xl font-bold text-white leading-snug">
                    {selectedSite.name}
                  </h3>
                  <p className="arabic-text text-base text-brand-primary font-bold">
                    {selectedSite.arabic}
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20 shrink-0 tabular-nums">
                  {formatDistanceLabel(
                    calculateDistanceKm(activeOrigin.lat, activeOrigin.lng, selectedSite.lat, selectedSite.lng)
                  )}
                </span>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">{selectedSite.significance}</p>

              <div className="p-3 rounded-2xl bg-black/30 border border-white/5 space-y-1.5 text-xs">
                <p className="font-bold text-emerald-400">Ritual & Solo Tip</p>
                <p className="text-slate-200 leading-relaxed">{selectedSite.ritualGuide}</p>
                <p className="text-slate-400 leading-relaxed">{selectedSite.visitingTips}</p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${selectedSite.lat},${selectedSite.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] bg-brand-primary text-brand-depth font-bold rounded-xl flex items-center justify-center gap-2 text-xs uppercase tracking-wider hover:brightness-110 transition-all"
                >
                  <Navigation size={14} />
                  Google Maps
                </a>
                <a
                  href={`https://maps.apple.com/?daddr=${selectedSite.lat},${selectedSite.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] bg-white/10 hover:bg-white/15 text-white font-bold rounded-xl flex items-center justify-center gap-2 text-xs uppercase tracking-wider border border-white/10 transition-all"
                >
                  <ExternalLink size={14} />
                  Apple Maps
                </a>
              </div>
            </div>
          ) : null}

          {/* Scrollable Directory Drawer: Convenient Places & Sacred Sites */}
          <div className="flex-1 min-h-[260px] bg-brand-sidebar/75 border border-brand-border rounded-3xl overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-white">
                {showPlaceMarkers ? placesStatus : `Sacred Landmarks (${filteredSites.length})`}
              </p>
              {loadingPlaces && <RefreshCw size={14} className="animate-spin text-brand-primary shrink-0" />}
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-white/10">
              {/* Convenient Places List */}
              {showPlaceMarkers &&
                filteredPlaces.map((place) => {
                  const meta = PLACE_CATEGORY_META[place.category];
                  const isSelected = selectedPlace?.id === place.id;
                  return (
                    <button
                      key={place.id}
                      type="button"
                      onClick={() => handleSelectPlace(place)}
                      className={`w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isSelected ? 'bg-brand-primary/15' : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center text-base shrink-0 ${meta.bgClass}`}
                        >
                          {meta.emoji}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                            {place.name}
                          </h4>
                          <p className="text-[11px] text-slate-400 truncate">
                            {place.subLabel} · ~{place.walkingMinutes} min walk
                          </p>
                        </div>
                      </div>
                      <span className="text-xs font-mono font-semibold text-brand-primary shrink-0 tabular-nums">
                        {formatDistanceLabel(place.distanceKm)}
                      </span>
                    </button>
                  );
                })}

              {/* Sacred Landmarks List */}
              {showSacredMarkers &&
                filteredSites.map((s) => {
                  const isSelected = selectedSite?.id === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleSelectSite(s)}
                      className={`w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        isSelected ? 'bg-brand-primary/15' : 'hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="min-w-0">
                        <h4 className="text-xs sm:text-sm font-bold text-white truncate">{s.name}</h4>
                        <p className="text-[11px] text-slate-400">
                          {s.city} · {s.category}
                        </p>
                      </div>
                      <ChevronRight
                        size={16}
                        className={isSelected ? 'text-brand-primary shrink-0' : 'text-slate-500 shrink-0'}
                      />
                    </button>
                  );
                })}

              {showPlaceMarkers && !loadingPlaces && filteredPlaces.length === 0 && !showSacredMarkers && (
                <div className="p-8 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-300">No matching nearby places found</p>
                  <p className="text-xs text-slate-400">
                    Try expanding the radius to 5 km, selecting All Nearby, or tapping Search Area.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Solo Pilgrim Safety & Quick Assistance Strip */}
      <div className="p-5 rounded-3xl bg-brand-sidebar/75 border border-brand-border space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <ShieldAlert size={18} className="text-brand-primary shrink-0" />
            <h3 className="text-sm sm:text-base font-bold text-white">
              Going Alone? Essential Numbers & Solo Pilgrim Tips
            </h3>
          </div>
          <span className="text-xs text-slate-400">Kingdom of Saudi Arabia · 24/7 Support</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <a
            href="tel:911"
            className="p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
          >
            <p className="text-[11px] text-slate-400 font-medium">Unified Emergency</p>
            <p className="text-lg font-bold font-mono text-rose-400 tabular-nums mt-0.5">911</p>
          </a>
          <a
            href="tel:997"
            className="p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
          >
            <p className="text-[11px] text-slate-400 font-medium">Ambulance (Red Crescent)</p>
            <p className="text-lg font-bold font-mono text-amber-400 tabular-nums mt-0.5">997</p>
          </a>
          <a
            href="tel:937"
            className="p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
          >
            <p className="text-[11px] text-slate-400 font-medium">Health Helpline</p>
            <p className="text-lg font-bold font-mono text-emerald-400 tabular-nums mt-0.5">937</p>
          </a>
          <a
            href="tel:1966"
            className="p-3.5 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
          >
            <p className="text-[11px] text-slate-400 font-medium">Haramain Pilgrim Care</p>
            <p className="text-lg font-bold font-mono text-brand-primary tabular-nums mt-0.5">1966</p>
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-300">
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5">
            <p className="font-bold text-white mb-1">1. Pin Your Hotel Before Tawaf</p>
            <p className="leading-relaxed text-slate-300">
              Note your Masjid exit gate number (e.g. Gate 79 King Fahd) and keep your hotel card photo offline on your phone.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5">
            <p className="font-bold text-white mb-1">2. Dining, Parks & Rest Stops</p>
            <p className="leading-relaxed text-slate-300">
              Use the category filters above to find nearby restaurants, hotels, shaded parks, grocery shops, and 24h pharmacies around you.
            </p>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/5">
            <p className="font-bold text-white mb-1">3. Safe Solo Transit</p>
            <p className="leading-relaxed text-slate-300">
              Travel between Makkah and Madinah safely via the Haramain High-Speed Railway, or use licensed green taxis, Careem, or Uber.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
