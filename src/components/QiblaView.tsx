import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Compass,
  Info,
  MapPin,
  X,
  Sparkles,
  Locate,
  RefreshCw,
  Plus,
  Minus,
  ExternalLink,
  Navigation,
} from 'lucide-react';
import {
  OpenStreetMapView,
  OsmMapController,
  OsmMapStyle,
  OsmMarkerItem,
  OsmPolylineItem,
} from '../lib/openStreetMap.tsx';
import {
  getSavedGpsLocation,
  resolveCurrentLocation,
} from '../services/geolocationService.ts';
import { MAKKAH_CENTER } from '../lib/sanctuaryLandmarks';

const KAABA_COORDS = MAKKAH_CENTER;

function computeGreatCirclePoints(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
  segments = 48
): Array<{ lat: number; lng: number }> {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;

  const φ1 = toRad(from.lat);
  const λ1 = toRad(from.lng);
  const φ2 = toRad(to.lat);
  const λ2 = toRad(to.lng);

  const sinΔ = Math.sqrt(
    Math.sin((φ2 - φ1) / 2) ** 2 +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin((λ2 - λ1) / 2) ** 2
  );
  const d = 2 * Math.asin(Math.min(1, sinΔ));
  if (d < 1e-6) return [from, to];

  const pts: Array<{ lat: number; lng: number }> = [];
  for (let i = 0; i <= segments; i += 1) {
    const f = i / segments;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(φ1) * Math.cos(λ1) + B * Math.cos(φ2) * Math.cos(λ2);
    const y = A * Math.cos(φ1) * Math.sin(λ1) + B * Math.cos(φ2) * Math.sin(λ2);
    const z = A * Math.sin(φ1) + B * Math.sin(φ2);
    pts.push({
      lat: toDeg(Math.atan2(z, Math.sqrt(x * x + y * y))),
      lng: toDeg(Math.atan2(y, x)),
    });
  }
  return pts;
}

function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export default function QiblaView({
  addHasanat: _addHasanat,
  incrementDua: _incrementDua,
}: {
  addHasanat?: (amount: number) => void;
  incrementDua?: () => void;
} = {}) {
  const navigate = useNavigate();
  const leafletMapRef = useRef<OsmMapController | null>(null);
  const locationRef = useRef<{ lat: number; lng: number } | null>(null);

  const [heading, setHeading] = useState(0);
  const [qiblaDirection, setQiblaDirection] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [loadingGps, setLoadingGps] = useState(false);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [hasSensorSignal, setHasSensorSignal] = useState(false);
  const [calibrationProgress, setCalibrationProgress] = useState(0);

  // Clean focused Qibla views (Nearby Mosques & Landmarks are now separate)
  const [activeView, setActiveView] = useState<'compass' | 'map'>('compass');
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>(KAABA_COORDS);
  const [mapZoom, setMapZoom] = useState<number>(4);
  const [flyNonce, setFlyNonce] = useState<number>(0);
  const [mapStyle, setMapStyle] = useState<OsmMapStyle>('roadmap');
  const [activePopupId, setActivePopupId] = useState<string | null>(null);

  const calculateQibla = (lat: number, lng: number) => {
    const φ1 = (lat * Math.PI) / 180;
    const φ2 = (KAABA_COORDS.lat * Math.PI) / 180;
    const Δλ = ((KAABA_COORDS.lng - lng) * Math.PI) / 180;
    const y = Math.sin(Δλ);
    const x = Math.cos(φ1) * Math.tan(φ2) - Math.sin(φ1) * Math.cos(Δλ);
    let qibla = (Math.atan2(y, x) * 180) / Math.PI;
    qibla = (qibla + 360) % 360;
    return qibla;
  };

  const detectGpsLocation = useCallback(async () => {
    setLoadingGps(true);
    setError(null);
    const cached = getSavedGpsLocation();
    if (cached && !locationRef.current) {
      locationRef.current = { lat: cached.lat, lng: cached.lng };
      setLocation({ lat: cached.lat, lng: cached.lng });
      setQiblaDirection(calculateQibla(cached.lat, cached.lng));
      setMapCenter({ lat: (cached.lat + KAABA_COORDS.lat) / 2, lng: (cached.lng + KAABA_COORDS.lng) / 2 });
    }

    const resolved = await resolveCurrentLocation();
    setLoadingGps(false);

    if (resolved) {
      locationRef.current = { lat: resolved.lat, lng: resolved.lng };
      setLocation({ lat: resolved.lat, lng: resolved.lng });
      setQiblaDirection(calculateQibla(resolved.lat, resolved.lng));
      setMapCenter({ lat: (resolved.lat + KAABA_COORDS.lat) / 2, lng: (resolved.lng + KAABA_COORDS.lng) / 2 });
      const dist = haversineKm(resolved, KAABA_COORDS);
      setMapZoom(dist < 50 ? 11 : dist < 500 ? 7 : dist < 2500 ? 4 : 3);
      setFlyNonce((n) => n + 1);
      return;
    }

    if (!locationRef.current) {
      setError('Location unavailable. Enable GPS to calculate your exact Qibla bearing toward Masjid Al-Haram.');
      setQiblaDirection(0);
      setMapCenter(KAABA_COORDS);
      setMapZoom(14);
    }
  }, []);

  useEffect(() => {
    void detectGpsLocation();
  }, [detectGpsLocation]);

  useEffect(() => {
    const handleOrientation = (event: DeviceOrientationEvent) => {
      const webkitHeading = (event as any).webkitCompassHeading;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        setHasSensorSignal(true);
        setHeading(webkitHeading);
      } else if (typeof event.alpha === 'number' && !Number.isNaN(event.alpha)) {
        setHasSensorSignal(true);
        setHeading((360 - event.alpha) % 360);
      }
    };

    window.addEventListener('deviceorientationabsolute', handleOrientation as EventListener, true);
    window.addEventListener('deviceorientation', handleOrientation as EventListener, true);
    return () => {
      window.removeEventListener('deviceorientationabsolute', handleOrientation as EventListener, true);
      window.removeEventListener('deviceorientation', handleOrientation as EventListener, true);
    };
  }, []);

  useEffect(() => {
    if (!isCalibrating) return;
    setCalibrationProgress(0);
    const id = window.setInterval(() => {
      setCalibrationProgress((p) => {
        if (p >= 100) {
          window.clearInterval(id);
          return 100;
        }
        return p + 10;
      });
    }, 180);
    return () => window.clearInterval(id);
  }, [isCalibrating]);

  const relativeQibla = (qiblaDirection - heading + 360) % 360;
  const isAligned = Math.abs(relativeQibla) < 5 || Math.abs(relativeQibla - 360) < 5;
  const distanceToKaabaKm = location ? Math.round(haversineKm(location, KAABA_COORDS)) : null;

  const osmMarkers = useMemo<OsmMarkerItem[]>(() => {
    const list: OsmMarkerItem[] = [
      {
        id: '__kaaba__',
        lat: KAABA_COORDS.lat,
        lng: KAABA_COORDS.lng,
        title: 'Holy Kaaba · Masjid Al-Haram',
        iconSize: [44, 44],
        zIndexOffset: 900,
        html: `<div style="width:44px;height:44px;background:#d97706;border:3px solid #fde68a;border-radius:50%;box-shadow:0 4px 16px rgba(217,119,6,0.55);display:flex;align-items:center;justify-content:center;font-size:22px;cursor:pointer;">🕋</div>`,
        popupHtml: `<div style="padding:4px 2px;color:#0f172a;"><p style="font-weight:700;font-size:12px;margin:0 0 2px;">Holy Kaaba · Masjid Al-Haram</p><p style="font-size:11px;color:#475569;margin:0;">Qibla Destination (21.4225° N, 39.8262° E)</p></div>`,
        onClick: () => setActivePopupId('__kaaba__'),
      },
    ];

    if (location) {
      list.push({
        id: '__user__',
        lat: location.lat,
        lng: location.lng,
        title: 'Your Active Location',
        iconSize: [22, 22],
        zIndexOffset: 850,
        html: `<div style="width:20px;height:20px;background:#047857;border:3px solid #f8fafc;border-radius:50%;box-shadow:0 0 0 8px rgba(4,120,87,0.3);"></div>`,
        popupHtml: `<div style="padding:4px 2px;color:#0f172a;"><p style="font-weight:700;font-size:12px;margin:0 0 2px;">Your Location</p><p style="font-size:11px;color:#475569;margin:0;">Qibla Angle: ${Math.round(qiblaDirection)}° N</p></div>`,
        onClick: () => setActivePopupId('__user__'),
      });
    }
    return list;
  }, [location, qiblaDirection]);

  const osmPolylines = useMemo<OsmPolylineItem[]>(() => {
    if (!location) return [];
    return [
      {
        points: computeGreatCirclePoints(location, KAABA_COORDS, 52),
        color: '#f59e0b',
        weight: 3,
        opacity: 0.9,
        dashArray: '8 6',
      },
    ];
  }, [location]);

  return (
    <div className="max-w-3xl mx-auto space-y-5 py-3 sm:py-5 px-2 sm:px-4 pb-24">
      <header className="text-center space-y-3 rounded-3xl bg-gradient-to-br from-brand-sidebar/90 via-[#081b28]/85 to-brand-depth/95 border border-white/10 p-5 sm:p-7 shadow-2xl">
        <div className="flex justify-center">
          <div
            className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center transition-all ${
              isAligned
                ? 'bg-brand-primary text-on-primary shadow-[0_0_28px_var(--color-brand-primary)]'
                : 'bg-brand-primary/10 text-brand-primary'
            }`}
          >
            <Compass size={26} />
          </div>
        </div>
        <h1 className="text-2xl sm:text-4xl font-black text-white tracking-tight uppercase italic">
          Qibla <span className="text-brand-primary">Finder</span>
        </h1>
        <p className="text-slate-300 text-xs sm:text-sm max-w-md mx-auto font-medium">
          Align accurately toward the Holy Kaaba using your device compass or the focused Kaaba direction beam map.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <div className="inline-flex items-center gap-1 p-1 bg-white/5 border border-white/10 rounded-xl">
            {(
              [
                { id: 'compass', label: 'Compass' },
                { id: 'map', label: 'Kaaba Beam Map' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tab.id)}
                className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  activeView === tab.id ? 'bg-brand-primary text-on-primary' : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => navigate('/resources?resId=mosques')}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-emerald-400/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Navigation size={13} />
            <span>Nearby Mosques</span>
            <ExternalLink size={12} className="opacity-70" />
          </button>
        </div>
      </header>

      {/* DEDICATED COMPASS VIEW */}
      {activeView === 'compass' && (
        <div className="max-w-xl mx-auto space-y-5 p-5 sm:p-8 rounded-3xl bg-gradient-to-br from-brand-sidebar/85 via-[#081b28]/80 to-brand-depth/95 border border-white/10 shadow-2xl">
          <div className="relative flex justify-center py-6 sm:py-8">
            <div className="w-60 h-60 sm:w-72 sm:h-72 rounded-full border border-white/10 bg-white/[0.02] flex items-center justify-center relative">
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="absolute text-[10px] font-black text-slate-500"
                  style={{ transform: `rotate(${i * 45}deg) translateY(-112px)` }}
                >
                  {['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][i]}
                </div>
              ))}

              <motion.div
                className="absolute z-20 flex flex-col items-center"
                animate={{ rotate: relativeQibla }}
                transition={{ type: 'spring', stiffness: 50, damping: 20 }}
              >
                <div className="w-1.5 h-28 sm:h-32 bg-gradient-to-t from-brand-primary to-transparent rounded-full flex flex-col items-center justify-start">
                  <div
                    className={`w-4 h-4 rounded-full mt-[-8px] transition-all duration-500 ${
                      isAligned
                        ? 'bg-brand-primary scale-125 shadow-[0_0_20px_var(--color-brand-primary)]'
                        : 'bg-slate-500'
                    }`}
                  />
                  {isAligned && (
                    <motion.div
                      initial={{ opacity: 0, y: -18 }}
                      animate={{ opacity: 1, y: -32 }}
                      className="text-base"
                    >
                      🕋
                    </motion.div>
                  )}
                </div>
                <div className="w-28 h-1 bg-white/10 rounded-full absolute" />
              </motion.div>

              <div className="z-10 text-center">
                <p className="text-4xl font-black text-white tracking-tighter tabular-nums">
                  {Math.round(heading)}°
                </p>
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                  {isAligned ? 'Aligned to Kaaba' : 'Heading'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              id="btn-trigger-calibration"
              type="button"
              onClick={() => setIsCalibrating(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/5 hover:bg-white/10 text-slate-200 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all border border-white/10 active:scale-95 cursor-pointer"
            >
              <Sparkles size={12} className="text-brand-primary" />
              Calibrate Sensor
            </button>

            <button
              type="button"
              onClick={() => void detectGpsLocation()}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-brand-primary/15 hover:bg-brand-primary/25 text-brand-primary rounded-full text-[11px] font-bold uppercase tracking-wider transition-all border border-brand-primary/30 active:scale-95 cursor-pointer"
            >
              <RefreshCw size={12} className={loadingGps ? 'animate-spin' : ''} />
              Refresh GPS
            </button>
          </div>

          {!hasSensorSignal && (
            <p className="text-[11px] text-slate-400 font-medium text-center">
              Compass sensor inactive on desktop. Tap Calibrate for manual alignment test.
            </p>
          )}

          <div className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-4 text-center">
            <div className="px-2 space-y-1">
              <div className="flex items-center justify-center gap-1 text-brand-primary">
                <MapPin size={12} />
                <span className="text-[10px] font-bold uppercase tracking-wider">GPS</span>
              </div>
              <p className="text-[11px] font-semibold text-slate-200 tabular-nums truncate">
                {location ? `${location.lat.toFixed(2)}, ${location.lng.toFixed(2)}` : 'Searching…'}
              </p>
            </div>
            <div className="px-2 space-y-1">
              <div className="flex items-center justify-center gap-1 text-brand-primary">
                <Compass size={12} />
                <span className="text-[10px] font-bold uppercase tracking-wider">Bearing</span>
              </div>
              <p className="text-[11px] font-semibold text-slate-200 tabular-nums">
                {qiblaDirection ? `${Math.round(qiblaDirection)}° N` : '--'}
              </p>
            </div>
            <div className="px-2 space-y-1">
              <div className="flex items-center justify-center gap-1 text-amber-400">
                <Navigation size={12} />
                <span className="text-[10px] font-bold uppercase tracking-wider">Distance</span>
              </div>
              <p className="text-[11px] font-semibold text-slate-200 tabular-nums">
                {distanceToKaabaKm !== null ? `${distanceToKaabaKm.toLocaleString()} km` : '--'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* FOCUSED KAABA DIRECTION BEAM MAP (NO NEARBY MOSQUES / LANDMARKS) */}
      {activeView === 'map' && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-xs font-semibold text-slate-300">
              Great-circle Qibla line from your GPS to Masjid Al-Haram
              {distanceToKaabaKm !== null ? ` · ${distanceToKaabaKm.toLocaleString()} km` : ''}
            </p>
            <div className="flex items-center gap-1.5">
              {location && (
                <button
                  type="button"
                  onClick={() => {
                    setMapCenter(location);
                    setMapZoom(12);
                    setFlyNonce((n) => n + 1);
                  }}
                  className="min-h-[34px] px-3 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold cursor-pointer"
                >
                  My GPS
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMapCenter(KAABA_COORDS);
                  setMapZoom(15);
                  setFlyNonce((n) => n + 1);
                }}
                className="min-h-[34px] px-3 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold cursor-pointer"
              >
                Holy Kaaba
              </button>
            </div>
          </div>

          <div
            data-maplibre-wrapper="true"
            className="relative isolate z-0 h-[360px] sm:h-[440px] rounded-3xl overflow-hidden border border-brand-border shadow-2xl bg-slate-100 dark:bg-slate-900"
          >
            <OpenStreetMapView
              center={mapCenter}
              zoom={mapZoom}
              flyNonce={flyNonce}
              tileStyle={mapStyle}
              markers={osmMarkers}
              polylines={osmPolylines}
              activePopupId={activePopupId}
              onMapReady={(m) => {
                leafletMapRef.current = m;
              }}
              onMapClick={() => setActivePopupId(null)}
            />

            <div data-keep-dark="true" data-maplibre-overlay="true" className="absolute top-3 right-3 z-20">
              <button
                type="button"
                onClick={() => setMapStyle((s) => (s === 'roadmap' ? 'satellite' : 'roadmap'))}
                className="min-h-[36px] px-3 rounded-xl bg-slate-950/92 border border-white/15 text-[11px] font-bold text-white shadow-lg cursor-pointer active:scale-95"
              >
                {mapStyle === 'roadmap' ? 'Satellite' : 'Street Map'}
              </button>
            </div>

            <div data-keep-dark="true" data-maplibre-overlay="true" className="absolute bottom-6 right-2.5 z-20 flex flex-col gap-1.5">
              <button
                type="button"
                aria-label="Zoom in"
                onClick={() => {
                  const m = leafletMapRef.current;
                  if (m) m.setZoom((m.getZoom() ?? mapZoom) + 1);
                }}
                className="w-9 h-9 rounded-xl bg-slate-950/92 border border-white/15 text-white flex items-center justify-center shadow-lg cursor-pointer"
              >
                <Plus size={15} />
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                onClick={() => {
                  const m = leafletMapRef.current;
                  if (m) m.setZoom(Math.max(2, (m.getZoom() ?? mapZoom) - 1));
                }}
                className="w-9 h-9 rounded-xl bg-slate-950/92 border border-white/15 text-white flex items-center justify-center shadow-lg cursor-pointer"
              >
                <Minus size={15} />
              </button>
              <button
                type="button"
                aria-label="Locate my position"
                onClick={() => void detectGpsLocation()}
                className="w-9 h-9 rounded-xl bg-brand-primary text-on-primary flex items-center justify-center shadow-lg cursor-pointer"
              >
                {loadingGps ? <RefreshCw size={14} className="animate-spin" /> : <Locate size={15} />}
              </button>
            </div>
          </div>
        </section>
      )}

      {error && (
        <div className="p-3.5 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-start gap-2.5">
          <Info className="text-amber-400 shrink-0 mt-0.5" size={16} />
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
              className="max-w-md w-full p-6 rounded-3xl border border-white/15 space-y-5 relative overflow-hidden bg-brand-sidebar shadow-2xl"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-black text-brand-primary uppercase tracking-widest">Device Calibration</p>
                  <h3 className="text-lg font-bold text-white">Align Compass Sensors</h3>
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
                className="w-full py-3 bg-brand-primary text-on-primary font-black text-xs uppercase tracking-widest rounded-2xl cursor-pointer"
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
