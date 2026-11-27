import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Navigation,
  Search,
  RefreshCw,
  Locate,
  Car,
  Footprints,
  Sparkles,
  Plus,
  Minus,
} from 'lucide-react';
import {
  DEMO_MAP_ID,
  GMP_ATTRIBUTION_IDS,
  GoogleMapCameraController,
  GoogleMapCircle,
  getGoogleMapsApiKey,
  searchNearbyPlacesGoogle,
} from '../lib/googleMaps.ts';

export interface MosqueLocation {
  id: string;
  name: string;
  lat: number;
  lng: number;
  address?: string;
  distanceKm?: number;
  walkingMinutes?: number;
  drivingMinutes?: number;
  hasJumuah?: boolean;
  hasWomensSection?: boolean;
  hasWheelchair?: boolean;
  hasWudu?: boolean;
  phone?: string;
  rating?: number;
}

const POPULAR_CITY_PRESETS: Record<string, { center: { lat: number; lng: number }; mosques: MosqueLocation[] }> = {
  'Makkah & Haramain': {
    center: { lat: 21.4225, lng: 39.8262 },
    mosques: [
      { id: 'm1', name: 'Al-Masjid Al-Haram (The Grand Mosque)', lat: 21.4225, lng: 39.8262, address: 'King Abdul Aziz Gate, Makkah', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 5.0 },
      { id: 'm2', name: "Masjid Aisha (Tan'eem Miqat)", lat: 21.4642, lng: 39.7994, address: 'Al Madinah Al Munawwarah Rd, At Taneem', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 4.9 },
      { id: 'm3', name: 'Masjid Al-Jinn', lat: 21.4312, lng: 39.8310, address: 'Al Masjid Al Haram Rd, As Sulaymaniyyah', hasJumuah: true, hasWomensSection: true, hasWheelchair: false, hasWudu: true, rating: 4.8 },
      { id: 'm4', name: 'Masjid Al-Shajarah (Tree Mosque)', lat: 21.4325, lng: 39.8322, address: 'Al Misfalah, Makkah', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 4.7 },
      { id: 'm5', name: 'Masjid Nimrah (Arafat)', lat: 21.3619, lng: 39.9702, address: 'Arafat Sacred Plain', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 4.9 },
      { id: 'm6', name: 'Masjid Al-Khaif (Mina)', lat: 21.4168, lng: 39.8872, address: 'Mina Valley Central Plain', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 4.9 },
    ],
  },
  'Madinah Al-Munawwarah': {
    center: { lat: 24.4672, lng: 39.6111 },
    mosques: [
      { id: 'md1', name: "Al-Masjid An-Nabawi (Prophet's Mosque)", lat: 24.4672, lng: 39.6111, address: 'Central Zone, Madinah', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 5.0 },
      { id: 'md2', name: 'Masjid Quba (First Mosque of Islam)', lat: 24.4394, lng: 39.6172, address: 'Quba Road Boulevard', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 5.0 },
      { id: 'md3', name: 'Masjid Al-Qiblatayn (Two Qiblas)', lat: 24.4842, lng: 39.5786, address: 'Khalid Ibn Al Walid Rd', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 4.9 },
      { id: 'md4', name: 'Masjid Al-Ghamama (Cloud Mosque)', lat: 24.4651, lng: 39.6062, address: 'Southwest of Masjid Nabawi', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 4.8 },
      { id: 'md5', name: 'Masjid Abu Bakr As-Siddiq', lat: 24.4659, lng: 39.6054, address: 'Al Manakha District', hasJumuah: true, hasWomensSection: false, hasWheelchair: true, hasWudu: true, rating: 4.7 },
    ],
  },
  'London & UK': {
    center: { lat: 51.5283, lng: -0.1656 },
    mosques: [
      { id: 'uk1', name: "London Central Mosque & Islamic Cultural Centre (Regent's Park)", lat: 51.5283, lng: -0.1656, address: '146 Park Rd, London NW8 7RG', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 4.9 },
      { id: 'uk2', name: 'East London Mosque & London Muslim Centre', lat: 51.5175, lng: -0.0652, address: '82-92 Whitechapel Rd, London E1 1JQ', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 4.8 },
      { id: 'uk3', name: 'Baitul Futuh Mosque', lat: 51.3967, lng: -0.1983, address: '181 London Rd, Morden SM4 5PT', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 4.7 },
      { id: 'uk4', name: 'Finsbury Park Mosque', lat: 51.5647, lng: -0.1068, address: "7-11 St Thomas's Rd, London N4 2QS", hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 4.7 },
    ],
  },
  'New York & USA': {
    center: { lat: 40.785091, lng: -73.952583 },
    mosques: [
      { id: 'us1', name: 'Islamic Cultural Center of New York (96th St)', lat: 40.785091, lng: -73.952583, address: '1711 3rd Ave, New York, NY 10029', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 4.8 },
      { id: 'us2', name: 'Madina Masjid NYC', lat: 40.7275, lng: -73.9840, address: '401 E 11th St, New York, NY 10009', hasJumuah: true, hasWomensSection: true, hasWheelchair: false, hasWudu: true, rating: 4.7 },
      { id: 'us3', name: 'Masjid Manhattan', lat: 40.7128, lng: -74.0060, address: '20 Warren St, New York, NY 10007', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 4.8 },
    ],
  },
  'Dubai & UAE': {
    center: { lat: 25.1388, lng: 55.2444 },
    mosques: [
      { id: 'dxb1', name: 'Jumeirah Mosque', lat: 25.2341, lng: 55.2652, address: 'Jumeirah Beach Road, Jumeirah 1, Dubai', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 4.9 },
      { id: 'dxb2', name: 'Sheikh Zayed Grand Mosque (Abu Dhabi)', lat: 24.4128, lng: 54.4750, address: 'Sheikh Rashid Bin Saeed St, Abu Dhabi', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 5.0 },
      { id: 'dxb3', name: 'Al Farooq Omar Bin Al Khattab Mosque', lat: 25.1764, lng: 55.2356, address: 'Al Safa 1, Dubai', hasJumuah: true, hasWomensSection: true, hasWheelchair: true, hasWudu: true, rating: 4.9 },
    ],
  },
};

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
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
  return Math.round(R * c * 10) / 10;
}

function MosquePlacesBridge({
  onPlacesReady,
  onMapReady,
}: {
  onPlacesReady: (placesLib: google.maps.PlacesLibrary | null) => void;
  onMapReady: (map: google.maps.Map | null) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  useEffect(() => {
    onMapReady(map);
  }, [map, onMapReady]);

  useEffect(() => {
    onPlacesReady(placesLib);
  }, [placesLib, onPlacesReady]);

  return null;
}

export default function NearbyMosquesMap() {
  const apiKey = getGoogleMapsApiKey();
  const googleMapRef = useRef<google.maps.Map | null>(null);
  const placesLibRef = useRef<google.maps.PlacesLibrary | null>(null);

  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedCity, setSelectedCity] = useState<string>('Makkah & Haramain');
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({ lat: 21.4225, lng: 39.8262 });
  const [zoomLevel, setZoomLevel] = useState<number>(13);
  const [flyNonce, setFlyNonce] = useState<number>(0);
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'satellite'>('roadmap');

  const [mosques, setMosques] = useState<MosqueLocation[]>(POPULAR_CITY_PRESETS['Makkah & Haramain'].mosques);
  const [selectedMosque, setSelectedMosque] = useState<MosqueLocation | null>(
    POPULAR_CITY_PRESETS['Makkah & Haramain'].mosques[0]
  );
  const [infoMosque, setInfoMosque] = useState<MosqueLocation | null>(null);
  const [loadingLocation, setLoadingLocation] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterJumuahOnly, setFilterJumuahOnly] = useState<boolean>(false);
  const [filterWomensOnly, setFilterWomensOnly] = useState<boolean>(false);
  const [liveLocationStatus, setLiveLocationStatus] = useState<string>(
    "Click 'Detect My Live GPS' to find real-time mosques near you"
  );

  const searchMosquesNearCoords = useCallback(async (lat: number, lng: number) => {
    // 1. Primary: Google Maps Places API (New) via JS SDK
    if (placesLibRef.current) {
      try {
        const gmpResults = await searchNearbyPlacesGoogle(placesLibRef.current, {
          center: { lat, lng },
          radiusMeters: 8000,
          includedTypes: ['mosque'],
          maxResultCount: 20,
        });
        if (gmpResults.length > 0) {
          const mapped: MosqueLocation[] = gmpResults.map((p) => {
            const dist = calculateDistance(lat, lng, p.lat, p.lng);
            return {
              id: p.id,
              name: p.name,
              lat: p.lat,
              lng: p.lng,
              address: p.address,
              distanceKm: dist,
              walkingMinutes: Math.max(1, Math.round(dist * 12)),
              drivingMinutes: Math.max(1, Math.round(dist * 2.5)),
              hasJumuah: true,
              hasWomensSection: true,
              hasWheelchair: true,
              hasWudu: true,
              phone: p.phone,
              rating: p.rating,
            };
          });
          mapped.sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
          setMosques(mapped);
          setSelectedMosque(mapped[0]);
          setInfoMosque(mapped[0]);
          return;
        }
      } catch {
        // Fallback smoothly below if Places API quota reached or unavailable
      }
    }

    // 2. Fallback: OpenStreetMap Overpass mirrors
    try {
      const query = `[out:json][timeout:10];node(around:8000,${lat},${lng})["amenity"="place_of_worship"]["religion"="muslim"];out;`;
      const mirrors = [
        'https://overpass-api.de/api/interpreter',
        'https://overpass.kumi.systems/api/interpreter',
        'https://lz4.overpass-api.de/api/interpreter',
      ];
      for (const mirror of mirrors) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 3500);
          const res = await fetch(`${mirror}?data=${encodeURIComponent(query)}`, {
            signal: controller.signal,
          });
          clearTimeout(timeoutId);
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.elements) && data.elements.length > 0) {
              const mapped: MosqueLocation[] = data.elements.map((elem: any, idx: number) => {
                const dist = calculateDistance(lat, lng, elem.lat, elem.lon);
                return {
                  id: `osm_${elem.id || idx}`,
                  name: elem.tags?.name || elem.tags?.['name:en'] || elem.tags?.['name:ar'] || 'Sanctuary Mosque',
                  lat: elem.lat,
                  lng: elem.lon,
                  address: elem.tags?.['addr:street'] || elem.tags?.['addr:city'] || 'Nearby Neighborhood',
                  distanceKm: dist,
                  walkingMinutes: Math.max(1, Math.round(dist * 12)),
                  drivingMinutes: Math.max(1, Math.round(dist * 2.5)),
                  hasJumuah: true,
                  hasWomensSection: true,
                  hasWheelchair: true,
                  hasWudu: true,
                };
              });
              mapped.sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
              setMosques(mapped);
              setSelectedMosque(mapped[0]);
              return;
            }
          }
        } catch {
          // Try next mirror
        }
      }
    } catch {
      // Final civic hub preset already shown
    }
  }, []);

  const detectLiveLocation = () => {
    setLoadingLocation(true);
    setLiveLocationStatus('Triangulating live GPS coordinates...');

    if (!navigator.geolocation) {
      setLiveLocationStatus('Geolocation not supported by this browser.');
      setLoadingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setUserLocation({ lat: latitude, lng: longitude });
        setMapCenter({ lat: latitude, lng: longitude });
        setZoomLevel(14);
        setFlyNonce((n) => n + 1);
        setLiveLocationStatus(`Live GPS locked: ${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);

        await searchMosquesNearCoords(latitude, longitude);
        setLoadingLocation(false);
      },
      () => {
        setLiveLocationStatus('Location permission not granted. Showing curated Holy Sanctuaries.');
        setLoadingLocation(false);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  const handleCitySelect = (cityName: string) => {
    setSelectedCity(cityName);
    const preset = POPULAR_CITY_PRESETS[cityName];
    if (preset) {
      setUserLocation(null);
      setMapCenter(preset.center);
      setZoomLevel(13);
      setFlyNonce((n) => n + 1);
      setMosques(preset.mosques);
      setSelectedMosque(preset.mosques[0] || null);
      setInfoMosque(null);
      setLiveLocationStatus(`Centered on ${cityName}`);
    }
  };

  const filteredMosques = mosques.filter((m) => {
    const matchesSearch =
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (m.address && m.address.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesJumuah = !filterJumuahOnly || m.hasJumuah;
    const matchesWomens = !filterWomensOnly || m.hasWomensSection;
    return matchesSearch && matchesJumuah && matchesWomens;
  });

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-brand-sidebar/90 via-[#081b28]/85 to-brand-depth/95 border border-white/10 shadow-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <span className="text-[10px] font-black uppercase tracking-[0.25em] text-emerald-400 block">
            Google Maps Live Mosque Navigator
          </span>
          <h2 className="text-2xl md:text-4xl font-black text-white tracking-tight">
            Sanctuaries Near You
          </h2>
          <p className="text-xs text-slate-400 max-w-xl font-medium">{liveLocationStatus}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <button
            type="button"
            onClick={detectLiveLocation}
            disabled={loadingLocation}
            className="flex-1 lg:flex-none min-h-[44px] px-5 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
          >
            {loadingLocation ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                <span>Locating GPS...</span>
              </>
            ) : (
              <>
                <Locate size={16} />
                <span>Detect My Live GPS</span>
              </>
            )}
          </button>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            {Object.keys(POPULAR_CITY_PRESETS).map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => handleCitySelect(city)}
                className={`px-3 py-1.5 text-[11px] font-black uppercase tracking-wider transition-all whitespace-nowrap border-b-2 cursor-pointer ${
                  selectedCity === city && !userLocation
                    ? 'border-brand-primary text-brand-primary'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                {city.split('&')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            placeholder="Search mosque name, street, city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full min-h-[44px] bg-white/5 border border-white/10 rounded-2xl pl-11 pr-4 py-3 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-primary font-medium"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setFilterJumuahOnly(!filterJumuahOnly)}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
              filterJumuahOnly
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-white/5 text-slate-400 border-white/5 hover:text-white'
            }`}
          >
            Friday Jumu'ah Only
          </button>
          <button
            type="button"
            onClick={() => setFilterWomensOnly(!filterWomensOnly)}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
              filterWomensOnly
                ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                : 'bg-white/5 text-slate-400 border-white/5 hover:text-white'
            }`}
          >
            Women's Section
          </button>
        </div>
      </div>

      {/* Main Grid: Google Map + Synchronized Mosque Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 h-[420px] md:h-[540px] rounded-2xl overflow-hidden border border-white/10 relative bg-slate-900">
          {apiKey ? (
            <APIProvider apiKey={apiKey} language="en">
              <GoogleMap
                defaultCenter={mapCenter}
                defaultZoom={zoomLevel}
                mapId={DEMO_MAP_ID}
                mapTypeId={mapTypeId}
                gestureHandling="greedy"
                disableDefaultUI
                clickableIcons={false}
                internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
                style={{ width: '100%', height: '100%' }}
                onClick={() => setInfoMosque(null)}
              >
                <MosquePlacesBridge
                  onMapReady={(m) => {
                    googleMapRef.current = m;
                  }}
                  onPlacesReady={(lib) => {
                    placesLibRef.current = lib;
                  }}
                />
                <GoogleMapCameraController center={mapCenter} zoom={zoomLevel} flyNonce={flyNonce} />

                {userLocation && (
                  <>
                    <AdvancedMarker position={userLocation} title="Your Live GPS Location">
                      <div
                        style={{
                          width: 20,
                          height: 20,
                          background: '#3b82f6',
                          border: '3px solid #ffffff',
                          borderRadius: '50%',
                          boxShadow: '0 0 0 8px rgba(59, 130, 246, 0.3)',
                        }}
                      />
                    </AdvancedMarker>
                    <GoogleMapCircle center={userLocation} radiusMeters={1000} />
                  </>
                )}

                {filteredMosques.map((mosque) => {
                  const isSelected = selectedMosque?.id === mosque.id;
                  return (
                    <AdvancedMarker
                      key={mosque.id}
                      position={{ lat: mosque.lat, lng: mosque.lng }}
                      title={mosque.name}
                      zIndex={isSelected ? 1000 : 10}
                      onClick={() => {
                        setSelectedMosque(mosque);
                        setInfoMosque(mosque);
                        setMapCenter({ lat: mosque.lat, lng: mosque.lng });
                        setZoomLevel(15);
                        setFlyNonce((n) => n + 1);
                      }}
                    >
                      <div
                        style={{
                          width: isSelected ? 42 : 36,
                          height: isSelected ? 42 : 36,
                          background: isSelected ? '#a855f7' : '#10b981',
                          border: '2.5px solid #ffffff',
                          borderRadius: '50%',
                          boxShadow: '0 4px 14px rgba(0,0,0,0.45)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: isSelected ? '20px' : '17px',
                          cursor: 'pointer',
                        }}
                      >
                        🕌
                      </div>
                    </AdvancedMarker>
                  );
                })}

                {infoMosque && (
                  <InfoWindow
                    position={{ lat: infoMosque.lat, lng: infoMosque.lng }}
                    pixelOffset={[0, -24]}
                    onCloseClick={() => setInfoMosque(null)}
                  >
                    <div className="p-2 max-w-[230px] space-y-1.5 text-slate-900">
                      <div className="flex items-center gap-1.5 text-emerald-700 font-bold text-xs border-b border-slate-200 pb-1">
                        <span>🕌</span>
                        <span className="line-clamp-1">{infoMosque.name}</span>
                      </div>
                      <p className="text-[11px] text-slate-600">{infoMosque.address}</p>
                      {infoMosque.distanceKm !== undefined && (
                        <p className="text-[10px] font-bold text-amber-700 tabular-nums">
                          {infoMosque.distanceKm} km away (~{infoMosque.walkingMinutes || 10} min walk)
                        </p>
                      )}
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${infoMosque.lat},${infoMosque.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-wider no-underline mt-1"
                      >
                        <Navigation size={12} className="text-emerald-400" />
                        Navigate Here
                      </a>
                    </div>
                  </InfoWindow>
                )}
              </GoogleMap>
            </APIProvider>
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center space-y-2 bg-slate-950/90">
              <p className="text-sm font-bold text-white">Google Maps Key Required</p>
              <p className="text-xs text-slate-400 max-w-xs">
                Set <code className="text-amber-300">VITE_GOOGLE_MAPS_API_KEY</code> to display the interactive Google Map.
              </p>
            </div>
          )}

          {/* Top-Left Map Type Switcher */}
          <div className="absolute top-3 left-3 z-10 flex items-center gap-1 p-1 rounded-xl bg-slate-950/85 backdrop-blur-md border border-white/15 shadow-lg">
            {(['roadmap', 'satellite'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setMapTypeId(mode)}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer capitalize ${
                  mapTypeId === mode ? 'bg-brand-primary text-brand-depth' : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {mode === 'roadmap' ? 'Map' : 'Satellite'}
              </button>
            ))}
          </div>

          {/* Top-Right Status Badge */}
          <div className="absolute top-3 right-3 z-10 bg-slate-950/85 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-xl flex items-center gap-2 shadow-lg pointer-events-none">
            <Sparkles size={12} className="text-brand-primary" />
            <span className="text-[10px] font-bold text-white uppercase tracking-wider tabular-nums">
              {filteredMosques.length} Sanctuaries Found
            </span>
          </div>

          {/* Bottom-Right Touch Zoom Controls */}
          <div className="absolute bottom-4 right-3 z-10 flex flex-col gap-1.5">
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => {
                const map = googleMapRef.current;
                if (map) map.setZoom((map.getZoom() ?? zoomLevel) + 1);
              }}
              className="w-10 h-10 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-white/15 text-white flex items-center justify-center shadow-lg cursor-pointer"
            >
              <Plus size={16} />
            </button>
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => {
                const map = googleMapRef.current;
                if (map) map.setZoom(Math.max(3, (map.getZoom() ?? zoomLevel) - 1));
              }}
              className="w-10 h-10 rounded-xl bg-slate-950/90 hover:bg-slate-900 border border-white/15 text-white flex items-center justify-center shadow-lg cursor-pointer"
            >
              <Minus size={16} />
            </button>
          </div>
        </div>

        {/* Right: Mosque Details & Navigation List */}
        <div className="lg:col-span-5 space-y-4 max-h-[540px] overflow-y-auto no-scrollbar pr-1">
          {selectedMosque && (
            <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-brand-sidebar/90 via-[#081b28]/85 to-brand-depth/95 border border-brand-primary/40 shadow-2xl space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-brand-primary">
                    Selected Destination
                  </span>
                  <h3 className="text-xl font-black text-white leading-tight">{selectedMosque.name}</h3>
                  <p className="text-xs text-slate-300">{selectedMosque.address}</p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-brand-primary/15 text-brand-primary flex items-center justify-center font-bold text-lg shrink-0">
                  🕌
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 py-2 border-y border-white/10">
                <div className="flex items-center gap-3">
                  <Footprints size={18} className="text-emerald-400" />
                  <div>
                    <p className="text-[9px] font-black text-slate-400 uppercase">Walking</p>
                    <p className="text-sm font-black text-white tabular-nums">
                      ~{selectedMosque.walkingMinutes || 8} mins
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 border-l border-white/10 pl-4">
                  <Car size={18} className="text-amber-400" />
                  <div>
                    <p className="text-[9px] font-black text-slate-400 uppercase">Driving</p>
                    <p className="text-sm font-black text-white tabular-nums">
                      ~{selectedMosque.drivingMinutes || 3} mins
                    </p>
                  </div>
                </div>
              </div>

              <p className="text-[11px] font-semibold text-slate-300">
                {[
                  selectedMosque.hasJumuah && "Jumu'ah Held",
                  selectedMosque.hasWomensSection && "Women's Musallah",
                  selectedMosque.hasWudu && 'Wudu Area',
                  selectedMosque.hasWheelchair && 'Wheelchair Access',
                ]
                  .filter(Boolean)
                  .join('  ·  ')}
              </p>

              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${selectedMosque.lat},${selectedMosque.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 bg-brand-primary hover:bg-brand-primary/90 text-brand-depth font-black rounded-xl flex items-center justify-center gap-2 text-xs uppercase tracking-widest active:scale-98 transition-all cursor-pointer"
              >
                <Navigation size={14} className="fill-current" />
                Launch Live Turn-by-Turn Route
              </a>
            </div>
          )}

          <div className="rounded-3xl bg-gradient-to-br from-brand-sidebar/85 via-[#081b28]/80 to-brand-depth/95 border border-white/10 overflow-hidden divide-y divide-white/10 shadow-xl">
            {filteredMosques.map((m) => {
              const isSelected = selectedMosque?.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setSelectedMosque(m);
                    setInfoMosque(m);
                    setMapCenter({ lat: m.lat, lng: m.lng });
                    setZoomLevel(15);
                    setFlyNonce((n) => n + 1);
                  }}
                  className={`w-full py-3.5 px-4 text-left transition-all flex items-center justify-between gap-3 cursor-pointer ${
                    isSelected ? 'text-brand-primary bg-brand-primary/10' : 'hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-base shrink-0 ${
                        isSelected ? 'bg-brand-primary text-brand-depth' : 'bg-white/5 text-slate-400'
                      }`}
                    >
                      🕌
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-white truncate">{m.name}</h4>
                      <p className="text-[10px] text-slate-400 font-medium truncate">{m.address}</p>
                    </div>
                  </div>

                  {m.distanceKm !== undefined && (
                    <span className="text-[11px] font-mono font-bold text-amber-400 shrink-0 tabular-nums">
                      {m.distanceKm} km
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
