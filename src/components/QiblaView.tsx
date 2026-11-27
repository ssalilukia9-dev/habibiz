import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  InfoWindow,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Compass,
  Info,
  MapPin,
  X,
  Sparkles,
  Navigation,
  Locate,
  RefreshCw,
  Plus,
  Minus,
  ExternalLink,
  Clock,
  Footprints,
} from 'lucide-react';
import {
  DEMO_MAP_ID,
  GMP_ATTRIBUTION_IDS,
  GoogleMapCameraController,
  GoogleMapCircle,
  GoogleMapPolyline,
  getGoogleMapsApiKey,
  searchNearbyPlacesGoogle,
} from '../lib/googleMaps.ts';

type QiblaServiceCategory = 'all' | 'hotel' | 'restaurant' | 'park' | 'medical' | 'mosque' | 'transit';

interface NearbyServiceItem {
  id: string;
  name: string;
  category: Exclude<QiblaServiceCategory, 'all'>;
  subLabel: string;
  lat: number;
  lng: number;
  address: string;
  distanceKm: number;
  walkingMinutes: number;
  openingHours?: string;
}

const KAABA_COORDS = { lat: 21.4225, lng: 39.8262 };

const SERVICE_META: Record<
  Exclude<QiblaServiceCategory, 'all'>,
  { label: string; emoji: string; color: string }
> = {
  hotel: { label: 'Hotels', emoji: '🏨', color: '#3b82f6' },
  restaurant: { label: 'Restaurants', emoji: '🍽️', color: '#f97316' },
  park: { label: 'Parks', emoji: '🌳', color: '#22c55e' },
  medical: { label: 'Medical', emoji: '🏥', color: '#ef4444' },
  mosque: { label: 'Mosques', emoji: '🕌', color: '#10b981' },
  transit: { label: 'Transit', emoji: '🚆', color: '#06b6d4' },
};

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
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

function formatDist(km: number): string {
  if (km < 1) return `${Math.max(20, Math.round(km * 1000))} m`;
  return `${km.toFixed(1)} km`;
}

function classifyGooglePlaceType(
  primaryType: string,
  types: string[]
): { category: Exclude<QiblaServiceCategory, 'all'>; subLabel: string } | null {
  const all = [primaryType, ...types].map((t) => t.toLowerCase());
  if (all.some((t) => t.includes('mosque') || t.includes('place_of_worship'))) {
    return { category: 'mosque', subLabel: 'Mosque / Prayer Hall' };
  }
  if (all.some((t) => t.includes('hotel') || t.includes('lodging') || t.includes('guest_house'))) {
    return { category: 'hotel', subLabel: 'Hotel & Stay' };
  }
  if (all.some((t) => t.includes('restaurant') || t.includes('cafe') || t.includes('bakery') || t.includes('meal'))) {
    return { category: 'restaurant', subLabel: 'Restaurant & Dining' };
  }
  if (all.some((t) => t.includes('park') || t.includes('garden'))) {
    return { category: 'park', subLabel: 'Park & Rest Area' };
  }
  if (all.some((t) => t.includes('hospital') || t.includes('pharmacy') || t.includes('doctor') || t.includes('clinic'))) {
    return { category: 'medical', subLabel: all.some((t) => t.includes('pharmacy')) ? 'Pharmacy' : 'Medical Care' };
  }
  if (all.some((t) => t.includes('station') || t.includes('transit'))) {
    return { category: 'transit', subLabel: 'Transit Station' };
  }
  return null;
}

function classifyServiceElement(tags: Record<string, string>): {
  category: Exclude<QiblaServiceCategory, 'all'>;
  subLabel: string;
} | null {
  const amenity = tags.amenity || '';
  const tourism = tags.tourism || '';
  const leisure = tags.leisure || '';
  const railway = tags.railway || '';

  if (amenity === 'place_of_worship' && tags.religion === 'muslim') {
    return { category: 'mosque', subLabel: 'Mosque / Prayer Hall' };
  }
  if (tourism === 'hotel' || tourism === 'guest_house' || tourism === 'hostel' || tourism === 'apartment') {
    return { category: 'hotel', subLabel: tourism === 'guest_house' ? 'Guest House' : 'Hotel & Stay' };
  }
  if (amenity === 'restaurant' || amenity === 'fast_food' || amenity === 'cafe') {
    return {
      category: 'restaurant',
      subLabel: amenity === 'cafe' ? 'Café' : amenity === 'fast_food' ? 'Quick Dining' : 'Restaurant',
    };
  }
  if (leisure === 'park' || leisure === 'garden') {
    return { category: 'park', subLabel: leisure === 'garden' ? 'Garden' : 'Park & Rest Area' };
  }
  if (amenity === 'hospital' || amenity === 'clinic' || amenity === 'pharmacy') {
    return {
      category: 'medical',
      subLabel: amenity === 'pharmacy' ? 'Pharmacy' : amenity === 'clinic' ? 'Clinic' : 'Hospital',
    };
  }
  if (railway === 'station' || railway === 'halt' || amenity === 'bus_station') {
    return { category: 'transit', subLabel: railway ? 'Rail / Metro Station' : 'Bus Station' };
  }
  return null;
}

function QiblaMapBridge({
  onMapReady,
  onPlacesReady,
}: {
  onMapReady: (map: google.maps.Map | null) => void;
  onPlacesReady: (places: google.maps.PlacesLibrary | null) => void;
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

export default function QiblaView() {
  const apiKey = getGoogleMapsApiKey();
  const googleMapRef = useRef<google.maps.Map | null>(null);
  const placesLibRef = useRef<google.maps.PlacesLibrary | null>(null);
  const lastFetchedCoordsRef = useRef<{ lat: number; lng: number } | null>(null);

  const [heading, setHeading] = useState(0);
  const [qiblaDirection, setQiblaDirection] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [hasSensorSignal, setHasSensorSignal] = useState(false);
  const [calibrationProgress, setCalibrationProgress] = useState(0);

  const [activeView, setActiveView] = useState<'split' | 'map' | 'compass'>('split');
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>(KAABA_COORDS);
  const [mapZoom, setMapZoom] = useState<number>(15);
  const [flyNonce, setFlyNonce] = useState<number>(0);
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'satellite'>('roadmap');
  const [selectedServiceCat, setSelectedServiceCat] = useState<QiblaServiceCategory>('all');
  const [services, setServices] = useState<NearbyServiceItem[]>([]);
  const [selectedService, setSelectedService] = useState<NearbyServiceItem | null>(null);
  const [infoAnchorType, setInfoAnchorType] = useState<'kaaba' | 'user' | 'service' | null>(null);
  const [loadingServices, setLoadingServices] = useState<boolean>(false);

  useEffect(() => {
    let interval: any;
    if (isCalibrating) {
      setCalibrationProgress(0);
      interval = setInterval(() => {
        setCalibrationProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            return 100;
          }
          return prev + 5;
        });
      }, 150);
    }
    return () => clearInterval(interval);
  }, [isCalibrating]);

  const calculateQibla = (lat: number, lng: number) => {
    const kaabaLat = KAABA_COORDS.lat;
    const kaabaLng = KAABA_COORDS.lng;

    const φ1 = (lat * Math.PI) / 180;
    const φ2 = (kaabaLat * Math.PI) / 180;
    const Δλ = ((kaabaLng - lng) * Math.PI) / 180;

    const y = Math.sin(Δλ);
    const x = Math.cos(φ1) * Math.tan(φ2) - Math.sin(φ1) * Math.cos(Δλ);
    let qibla = (Math.atan2(y, x) * 180) / Math.PI;
    qibla = (qibla + 360) % 360;
    return qibla;
  };

  const fetchNearbyEssentialServices = useCallback(async (lat: number, lng: number) => {
    setLoadingServices(true);
    lastFetchedCoordsRef.current = { lat, lng };

    // 1. Primary: Google Maps Places API (New) Search Nearby
    if (placesLibRef.current) {
      try {
        const gmpResults = await searchNearbyPlacesGoogle(placesLibRef.current, {
          center: { lat, lng },
          radiusMeters: 2800,
          includedTypes: ['hotel', 'restaurant', 'cafe', 'park', 'hospital', 'pharmacy', 'mosque', 'train_station', 'bus_station'],
          maxResultCount: 20,
        });

        if (gmpResults.length > 0) {
          const mapped: NearbyServiceItem[] = [];
          for (const p of gmpResults) {
            const classified = classifyGooglePlaceType(p.primaryType, p.types);
            if (!classified) continue;
            const dist = haversineKm(lat, lng, p.lat, p.lng);
            mapped.push({
              id: p.id,
              name: p.name,
              category: classified.category,
              subLabel: p.primaryTypeDisplay || classified.subLabel,
              lat: p.lat,
              lng: p.lng,
              address: p.address,
              distanceKm: dist,
              walkingMinutes: Math.max(1, Math.round(dist * 12)),
            });
          }
          if (mapped.length > 0) {
            mapped.sort((a, b) => a.distanceKm - b.distanceKm);
            setServices(mapped);
            setLoadingServices(false);
            return;
          }
        }
      } catch {
        // Fallback to Overpass below on quota/unavailable
      }
    }

    // 2. Fallback: OpenStreetMap Overpass API
    const query = `[out:json][timeout:12];
(
  nwr(around:2800,${lat},${lng})["tourism"~"hotel|guest_house|hostel|apartment"];
  nwr(around:2800,${lat},${lng})["amenity"~"restaurant|fast_food|cafe|hospital|clinic|pharmacy|bus_station"];
  nwr(around:2800,${lat},${lng})["amenity"="place_of_worship"]["religion"="muslim"];
  nwr(around:2800,${lat},${lng})["leisure"~"park|garden"];
  nwr(around:2800,${lat},${lng})["railway"~"station|halt"];
);
out center 90;`;

    const mirrors = [
      'https://overpass-api.de/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter',
      'https://lz4.overpass-api.de/api/interpreter',
    ];

    let elements: any[] = [];
    for (const mirror of mirrors) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5500);
        const res = await fetch(`${mirror}?data=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.elements)) {
            elements = data.elements;
            break;
          }
        }
      } catch {
        // Fallback to next mirror
      }
    }

    const parsed: NearbyServiceItem[] = [];
    const seen: Record<string, boolean> = {};

    for (const el of elements) {
      const tags = el.tags || {};
      const name = tags['name:en'] || tags.name || tags['name:ar'];
      if (!name) continue;

      const elLat: number | undefined = el.lat ?? el.center?.lat;
      const elLng: number | undefined = el.lon ?? el.center?.lon;
      if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;

      const classified = classifyServiceElement(tags);
      if (!classified) continue;

      const key = `${classified.category}_${name.toLowerCase()}_${elLat.toFixed(3)}_${elLng.toFixed(3)}`;
      if (seen[key]) continue;
      seen[key] = true;

      const dist = haversineKm(lat, lng, elLat, elLng);
      const addr = [tags['addr:street'], tags['addr:district'], tags['addr:city']].filter(Boolean).join(', ');

      parsed.push({
        id: `qibla_osm_${el.type}_${el.id}`,
        name,
        category: classified.category,
        subLabel: classified.subLabel,
        lat: elLat,
        lng: elLng,
        address: addr || `${classified.subLabel} · ${formatDist(dist)} away`,
        distanceKm: dist,
        walkingMinutes: Math.max(1, Math.round(dist * 12)),
        openingHours: tags.opening_hours,
      });
    }

    parsed.sort((a, b) => a.distanceKm - b.distanceKm);
    setServices(parsed);
    setLoadingServices(false);
  }, []);

  const detectGpsLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser. Showing Holy Kaaba area services.');
      setLocation(KAABA_COORDS);
      setQiblaDirection(calculateQibla(KAABA_COORDS.lat, KAABA_COORDS.lng));
      fetchNearbyEssentialServices(KAABA_COORDS.lat, KAABA_COORDS.lng);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setError(null);
        setLocation({ lat: latitude, lng: longitude });
        setQiblaDirection(calculateQibla(latitude, longitude));
        setMapCenter({ lat: latitude, lng: longitude });
        setMapZoom(15);
        setFlyNonce((n) => n + 1);
        fetchNearbyEssentialServices(latitude, longitude);
      },
      () => {
        setError('Location access declined. Displaying Qibla & nearby services around Masjid Al-Haram.');
        setLocation(KAABA_COORDS);
        setQiblaDirection(0);
        setMapCenter(KAABA_COORDS);
        setMapZoom(15);
        setFlyNonce((n) => n + 1);
        fetchNearbyEssentialServices(KAABA_COORDS.lat, KAABA_COORDS.lng);
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  }, [fetchNearbyEssentialServices]);

  useEffect(() => {
    detectGpsLocation();

    const handleOrientation = (e: DeviceOrientationEvent) => {
      setHasSensorSignal(true);
      if ((e as any).webkitCompassHeading) {
        setHeading((e as any).webkitCompassHeading);
      } else if (e.alpha !== null) {
        setHeading(360 - e.alpha);
      }
    };

    if ('ondeviceorientationabsolute' in window) {
      (window as any).addEventListener('deviceorientationabsolute', handleOrientation);
    } else if ('ondeviceorientation' in window) {
      (window as any).addEventListener('deviceorientation', handleOrientation);
    }

    return () => {
      (window as any).removeEventListener('deviceorientationabsolute', handleOrientation);
      (window as any).removeEventListener('deviceorientation', handleOrientation);
    };
  }, [detectGpsLocation]);

  const relativeQibla = (qiblaDirection - heading + 360) % 360;
  const isAligned = Math.abs(relativeQibla) < 5 || Math.abs(relativeQibla - 360) < 5;

  const filteredServices = useMemo(() => {
    if (selectedServiceCat === 'all') return services;
    return services.filter((s) => s.category === selectedServiceCat);
  }, [services, selectedServiceCat]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: services.length };
    services.forEach((s) => {
      counts[s.category] = (counts[s.category] || 0) + 1;
    });
    return counts;
  }, [services]);

  const qiblaBearingPath = useMemo(() => {
    if (!location) return [];
    if (
      Math.abs(location.lat - KAABA_COORDS.lat) < 0.0005 &&
      Math.abs(location.lng - KAABA_COORDS.lng) < 0.0005
    ) {
      return [];
    }
    return [location, KAABA_COORDS];
  }, [location]);

  return (
    <div className="max-w-5xl mx-auto space-y-6 py-4 px-2 sm:px-4">
      <header className="text-center space-y-3 rounded-3xl bg-gradient-to-br from-brand-sidebar/90 via-[#081b28]/85 to-brand-depth/95 border border-white/10 p-6 sm:p-8 shadow-2xl">
        <div className="flex justify-center">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${
              isAligned
                ? 'bg-brand-primary text-brand-depth shadow-[0_0_32px_rgba(168,85,247,0.4)]'
                : 'bg-brand-primary/10 text-brand-primary'
            }`}
          >
            <Compass size={28} />
          </div>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight uppercase italic">
          Qibla <span className="text-brand-primary">Finder & Map</span>
        </h1>
        <p className="text-slate-300 text-xs sm:text-sm max-w-md mx-auto font-medium">
          Align towards the Holy Kaaba and explore clickable nearby hotels, restaurants, parks, mosques, and clinics powered by Google Maps.
        </p>

        <div className="inline-flex items-center gap-1 p-1 bg-white/5 border border-white/10 rounded-xl">
          {(
            [
              { id: 'split', label: 'Compass + Map' },
              { id: 'map', label: 'Interactive Map' },
              { id: 'compass', label: 'Compass Only' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveView(tab.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                activeView === tab.id ? 'bg-brand-primary text-brand-depth' : 'text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* INTERACTIVE GOOGLE QIBLA MAP WITH ESSENTIAL SERVICES OVERLAY */}
      {(activeView === 'split' || activeView === 'map') && (
        <section className="space-y-4">
          <div className="relative h-[430px] sm:h-[500px] rounded-3xl overflow-hidden border border-brand-border shadow-2xl bg-slate-900">
            {apiKey ? (
              <APIProvider apiKey={apiKey} language="en">
                <GoogleMap
                  defaultCenter={mapCenter}
                  defaultZoom={mapZoom}
                  mapId={DEMO_MAP_ID}
                  mapTypeId={mapTypeId}
                  gestureHandling="greedy"
                  disableDefaultUI
                  clickableIcons={false}
                  internalUsageAttributionIds={GMP_ATTRIBUTION_IDS}
                  style={{ width: '100%', height: '100%' }}
                  onClick={() => setInfoAnchorType(null)}
                >
                  <QiblaMapBridge
                    onMapReady={(m) => {
                      googleMapRef.current = m;
                    }}
                    onPlacesReady={(lib) => {
                      const wasNull = !placesLibRef.current;
                      placesLibRef.current = lib;
                      if (wasNull && lib && lastFetchedCoordsRef.current) {
                        fetchNearbyEssentialServices(
                          lastFetchedCoordsRef.current.lat,
                          lastFetchedCoordsRef.current.lng
                        );
                      }
                    }}
                  />
                  <GoogleMapCameraController center={mapCenter} zoom={mapZoom} flyNonce={flyNonce} />

                  {qiblaBearingPath.length === 2 && (
                    <GoogleMapPolyline path={qiblaBearingPath} strokeColor="#d4af37" strokeWeight={3} dashed />
                  )}

                  {/* Kaaba Marker */}
                  <AdvancedMarker
                    position={KAABA_COORDS}
                    title="Holy Kaaba · Masjid Al-Haram"
                    zIndex={900}
                    onClick={() => setInfoAnchorType('kaaba')}
                  >
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        background: '#d97706',
                        border: '3px solid #fde68a',
                        borderRadius: '50%',
                        boxShadow: '0 4px 16px rgba(217,119,6,0.55)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '22px',
                        cursor: 'pointer',
                      }}
                    >
                      🕋
                    </div>
                  </AdvancedMarker>

                  {infoAnchorType === 'kaaba' && (
                    <InfoWindow
                      position={KAABA_COORDS}
                      pixelOffset={[0, -26]}
                      onCloseClick={() => setInfoAnchorType(null)}
                    >
                      <div className="p-1.5 space-y-1 text-slate-900">
                        <p className="font-bold text-xs">Holy Kaaba · Masjid Al-Haram</p>
                        <p className="text-[11px] text-slate-600">Qibla Destination (21.4225° N, 39.8262° E)</p>
                      </div>
                    </InfoWindow>
                  )}

                  {/* User Location Marker */}
                  {location && (
                    <>
                      <AdvancedMarker
                        position={location}
                        title="Your Active Location"
                        zIndex={850}
                        onClick={() => setInfoAnchorType('user')}
                      >
                        <div
                          style={{
                            width: 20,
                            height: 20,
                            background: '#3b82f6',
                            border: '3px solid #ffffff',
                            borderRadius: '50%',
                            boxShadow: '0 0 0 8px rgba(59,130,246,0.3)',
                          }}
                        />
                      </AdvancedMarker>
                      <GoogleMapCircle center={location} radiusMeters={2800} fillOpacity={0.05} />
                      {infoAnchorType === 'user' && (
                        <InfoWindow
                          position={location}
                          pixelOffset={[0, -14]}
                          onCloseClick={() => setInfoAnchorType(null)}
                        >
                          <div className="p-1.5 text-slate-900">
                            <p className="font-bold text-xs">Your Active Location</p>
                            <p className="text-[11px] text-slate-600">Qibla Angle: {Math.round(qiblaDirection)}° N</p>
                          </div>
                        </InfoWindow>
                      )}
                    </>
                  )}

                  {/* Clickable Nearby Essential Service Icons */}
                  {filteredServices.map((svc) => {
                    const meta = SERVICE_META[svc.category];
                    const isSelected = selectedService?.id === svc.id;
                    const size = isSelected ? 42 : 34;
                    return (
                      <AdvancedMarker
                        key={svc.id}
                        position={{ lat: svc.lat, lng: svc.lng }}
                        title={svc.name}
                        zIndex={isSelected ? 1000 : 20}
                        onClick={() => {
                          setSelectedService(svc);
                          setInfoAnchorType('service');
                          setMapCenter({ lat: svc.lat, lng: svc.lng });
                          setMapZoom(16);
                          setFlyNonce((n) => n + 1);
                        }}
                      >
                        <div
                          style={{
                            width: size,
                            height: size,
                            background: meta.color,
                            border: isSelected ? '3px solid #ffffff' : '2px solid rgba(255,255,255,0.92)',
                            borderRadius: 12,
                            boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: isSelected ? '20px' : '16px',
                            cursor: 'pointer',
                          }}
                        >
                          {meta.emoji}
                        </div>
                      </AdvancedMarker>
                    );
                  })}

                  {infoAnchorType === 'service' && selectedService && (
                    <InfoWindow
                      position={{ lat: selectedService.lat, lng: selectedService.lng }}
                      pixelOffset={[0, -24]}
                      onCloseClick={() => setInfoAnchorType(null)}
                    >
                      <div className="p-1.5 max-w-[230px] space-y-1 text-slate-900">
                        <p className="text-[10px] font-bold uppercase text-slate-600">
                          {SERVICE_META[selectedService.category].emoji} {selectedService.subLabel}
                        </p>
                        <h4 className="font-bold text-sm leading-snug">{selectedService.name}</h4>
                        <p className="text-[11px] text-slate-600">{selectedService.address}</p>
                        <p className="text-xs font-bold text-emerald-700 tabular-nums">
                          {formatDist(selectedService.distanceKm)} · ~{selectedService.walkingMinutes} min walk
                        </p>
                      </div>
                    </InfoWindow>
                  )}
                </GoogleMap>
              </APIProvider>
            ) : (
              <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center space-y-2 bg-slate-950/90">
                <p className="text-sm font-bold text-white">Google Maps Key Required</p>
                <p className="text-xs text-slate-400 max-w-xs">
                  Set <code className="text-amber-300">VITE_GOOGLE_MAPS_API_KEY</code> to display the interactive Qibla Google Map.
                </p>
              </div>
            )}

            {/* Top Filter Icons Strip */}
            <div className="absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-2 pointer-events-none">
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide p-1.5 rounded-2xl bg-slate-950/85 backdrop-blur-md border border-white/15 shadow-xl pointer-events-auto max-w-full">
                <button
                  type="button"
                  onClick={() => setSelectedServiceCat('all')}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedServiceCat === 'all'
                      ? 'bg-brand-primary text-brand-depth'
                      : 'text-slate-200 hover:bg-white/10'
                  }`}
                >
                  All ({categoryCounts.all || 0})
                </button>
                {(Object.keys(SERVICE_META) as Array<Exclude<QiblaServiceCategory, 'all'>>).map((cat) => {
                  const meta = SERVICE_META[cat];
                  const active = selectedServiceCat === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedServiceCat(cat)}
                      className={`min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active ? 'bg-brand-primary text-brand-depth' : 'text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      <span>{meta.emoji}</span>
                      <span>{meta.label}</span>
                      <span className="opacity-75 tabular-nums">({categoryCounts[cat] || 0})</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom-Right Map Controls */}
            <div className="absolute bottom-4 right-3 z-10 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setMapTypeId((s) => (s === 'roadmap' ? 'satellite' : 'roadmap'))}
                className="min-h-[40px] px-3 rounded-xl bg-slate-950/90 border border-white/15 text-[11px] font-bold text-white shadow-lg cursor-pointer"
              >
                {mapTypeId === 'roadmap' ? 'Satellite' : 'Map'}
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => {
                  const m = googleMapRef.current;
                  if (m) m.setZoom((m.getZoom() ?? mapZoom) + 1);
                }}
                className="w-10 h-10 self-end rounded-xl bg-slate-950/90 border border-white/15 text-white flex items-center justify-center shadow-lg cursor-pointer"
              >
                <Plus size={16} />
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => {
                  const m = googleMapRef.current;
                  if (m) m.setZoom(Math.max(3, (m.getZoom() ?? mapZoom) - 1));
                }}
                className="w-10 h-10 self-end rounded-xl bg-slate-950/90 border border-white/15 text-white flex items-center justify-center shadow-lg cursor-pointer"
              >
                <Minus size={16} />
              </button>
              <button
                type="button"
                aria-label="Locate my position"
                onClick={detectGpsLocation}
                className="w-10 h-10 self-end rounded-xl bg-brand-primary text-brand-depth flex items-center justify-center shadow-lg cursor-pointer"
              >
                {loadingServices ? <RefreshCw size={15} className="animate-spin" /> : <Locate size={16} />}
              </button>
            </div>

            {/* Selected Service Floating Card */}
            {selectedService && (
              <div className="absolute bottom-4 left-3 right-16 sm:right-auto sm:w-80 z-10 p-4 rounded-2xl bg-slate-950/92 backdrop-blur-xl border border-brand-primary/40 shadow-2xl space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-brand-primary flex items-center gap-1">
                      <span>{SERVICE_META[selectedService.category].emoji}</span>
                      <span>{selectedService.subLabel}</span>
                    </p>
                    <h4 className="text-sm font-bold text-white truncate">{selectedService.name}</h4>
                    <p className="text-[11px] text-slate-300 truncate">{selectedService.address}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedService(null)}
                    aria-label="Close service card"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
                  >
                    <X size={15} />
                  </button>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-200 tabular-nums">
                  <span className="font-semibold text-emerald-400 flex items-center gap-1">
                    <Footprints size={13} />
                    {formatDist(selectedService.distanceKm)} (~{selectedService.walkingMinutes}m walk)
                  </span>
                  {selectedService.openingHours && (
                    <span className="text-[11px] text-slate-400 flex items-center gap-1 truncate">
                      <Clock size={12} /> {selectedService.openingHours}
                    </span>
                  )}
                </div>

                <div className="flex gap-2">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${selectedService.lat},${selectedService.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 min-h-[38px] bg-brand-primary text-brand-depth font-bold rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    <Navigation size={13} />
                    Navigate
                  </a>
                  <a
                    href={`https://maps.apple.com/?daddr=${selectedService.lat},${selectedService.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] px-3 bg-white/10 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-1"
                  >
                    <ExternalLink size={13} />
                    Apple
                  </a>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* QIBLA COMPASS SECTION */}
      {(activeView === 'split' || activeView === 'compass') && (
        <div className="max-w-xl mx-auto space-y-6 p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-brand-sidebar/85 via-[#081b28]/80 to-brand-depth/95 border border-white/10 shadow-2xl">
          <div className="relative flex justify-center py-8">
            <div className="w-64 h-64 md:w-72 md:h-72 rounded-full border border-white/10 bg-white/[0.02] flex items-center justify-center relative">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="absolute text-[10px] font-black text-slate-600"
                  style={{ transform: `rotate(${i * 45}deg) translateY(-125px)` }}
                >
                  {['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][i]}
                </div>
              ))}

              <motion.div
                className="absolute z-20 flex flex-col items-center"
                animate={{ rotate: relativeQibla }}
                transition={{ type: 'spring', stiffness: 50, damping: 20 }}
              >
                <div className="w-1.5 h-32 bg-gradient-to-t from-brand-primary to-transparent rounded-full flex flex-col items-center justify-start">
                  <div
                    className={`w-4 h-4 rounded-full mt-[-8px] transition-all duration-500 ${
                      isAligned ? 'bg-brand-primary scale-125 shadow-[0_0_20px_#a855f7]' : 'bg-slate-500'
                    }`}
                  />
                  {isAligned && (
                    <motion.div
                      initial={{ opacity: 0, y: -20 }}
                      animate={{ opacity: 1, y: -36 }}
                      className="absolute whitespace-nowrap bg-brand-primary text-brand-depth px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest"
                    >
                      Aligned
                    </motion.div>
                  )}
                </div>
              </motion.div>

              <motion.div
                className="w-full h-full absolute flex items-center justify-center"
                animate={{ rotate: -heading }}
                transition={{ type: 'spring', stiffness: 50, damping: 20 }}
              >
                <div className="w-1 h-32 bg-white/10 rounded-full" />
                <div className="w-32 h-1 bg-white/10 rounded-full absolute" />
              </motion.div>

              <div className="z-10 text-center">
                <p className="text-4xl font-black text-white tracking-tighter tabular-nums">{Math.round(heading)}°</p>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Heading</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              id="btn-trigger-calibration"
              type="button"
              onClick={() => setIsCalibrating(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-full text-[10px] font-black uppercase tracking-widest transition-all border border-white/10 active:scale-95 cursor-pointer"
            >
              <Sparkles size={12} className="text-brand-primary" />
              Calibrate Sensor
            </button>
            {!hasSensorSignal && (
              <p className="text-[11px] text-slate-400 font-medium text-center">
                Compass sensor inactive on desktop. Tap Calibrate for manual alignment test.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 divide-x divide-white/10 border-t border-white/10 pt-4">
            <div className="pr-4 space-y-1">
              <div className="flex items-center gap-1.5 text-brand-primary">
                <MapPin size={14} />
                <span className="text-[10px] font-bold uppercase tracking-widest">My Location</span>
              </div>
              <p className="text-xs font-semibold text-slate-200 tabular-nums">
                {location ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}` : 'Searching...'}
              </p>
            </div>
            <div className="pl-4 space-y-1">
              <div className="flex items-center gap-1.5 text-brand-primary">
                <Compass size={14} />
                <span className="text-[10px] font-bold uppercase tracking-widest">Qibla Angle</span>
              </div>
              <p className="text-xs font-semibold text-slate-200 tabular-nums">
                {qiblaDirection ? `${Math.round(qiblaDirection)}° N` : '--'}
              </p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-start gap-3">
          <Info className="text-amber-400 shrink-0 mt-0.5" size={18} />
          <p className="text-xs text-amber-200 font-medium leading-relaxed">{error}</p>
        </div>
      )}

      <AnimatePresence>
        {isCalibrating && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-depth/90 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              className="max-w-md w-full p-7 rounded-3xl border border-white/15 space-y-6 relative overflow-hidden bg-brand-sidebar shadow-2xl"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-black text-brand-primary uppercase tracking-widest">Device Calibration</p>
                  <h3 className="text-xl font-bold text-white">Align Compass Sensors</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCalibrating(false)}
                  className="p-2 hover:bg-white/5 rounded-xl text-slate-400 hover:text-white cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-400">
                  <span>Progress</span>
                  <span className="text-brand-primary tabular-nums">{calibrationProgress}%</span>
                </div>
                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-primary rounded-full transition-all"
                    style={{ width: `${calibrationProgress}%` }}
                  />
                </div>
              </div>

              {!hasSensorSignal && (
                <div className="space-y-2 p-4 bg-white/5 rounded-2xl border border-white/5">
                  <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase">
                    <span>Manual Heading Test</span>
                    <span className="text-brand-primary tabular-nums">{Math.round(heading)}°</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="359"
                    value={heading}
                    onChange={(e) => setHeading(Number(e.target.value))}
                    className="w-full accent-brand-primary h-1.5 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsCalibrating(false)}
                className="w-full py-3.5 bg-brand-primary text-brand-depth font-black text-xs uppercase tracking-widest rounded-2xl cursor-pointer"
              >
                Done
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
