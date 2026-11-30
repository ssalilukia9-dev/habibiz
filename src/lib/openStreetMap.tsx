import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export type OsmMapStyle = 'roadmap' | 'terrain' | 'satellite' | 'dark';

export interface OsmMarkerItem {
  id: string;
  lat: number;
  lng: number;
  title: string;
  html: string;
  iconSize: [number, number];
  iconAnchor?: [number, number];
  zIndexOffset?: number;
  popupHtml?: string;
  onClick?: () => void;
}

export interface OsmPolylineItem {
  points: Array<{ lat: number; lng: number }>;
  color?: string;
  weight?: number;
  opacity?: number;
  dashArray?: string;
}

export interface OsmCircleItem {
  center: { lat: number; lng: number };
  radiusMeters: number;
  color?: string;
  fillColor?: string;
  fillOpacity?: number;
  weight?: number;
}

function getStadiaApiKey(): string {
  const envKey = (import.meta as any).env?.VITE_STADIA_MAPS_API_KEY;
  if (typeof envKey === 'string' && envKey.trim().length > 0) {
    return envKey.trim();
  }
  return '';
}

function createTileLayerForStyle(style: OsmMapStyle): L.TileLayer {
  const apiKey = getStadiaApiKey();
  const keyParam = apiKey ? `?api_key=${encodeURIComponent(apiKey)}` : '';
  const stadiaAttribution =
    '&copy; <a href="https://stadiamaps.com/" target="_blank" rel="noreferrer">Stadia Maps</a>, &copy; <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">OpenMapTiles</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>';

  const stadiaStyleMap: Record<OsmMapStyle, string> = {
    roadmap: 'osm_bright',
    dark: 'alidade_smooth_dark',
    terrain: 'stamen_terrain',
    satellite: 'alidade_satellite',
  };

  const fallbackUrlMap: Record<OsmMapStyle, string> = {
    roadmap: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    dark: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    terrain: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    satellite: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  };

  const stadiaSlug = stadiaStyleMap[style] || 'osm_bright';
  const ext = style === 'satellite' ? 'jpg' : 'png';
  const isLocalCapacitor =
    typeof window !== 'undefined' &&
    (window.location.href.startsWith('capacitor://') ||
      (window.location.hostname === 'localhost' && !window.location.port));

  // Use direct Stadia URL with VITE_STADIA_MAPS_API_KEY (or server proxy if key absent on hosted web)
  const primaryUrl =
    apiKey || isLocalCapacitor
      ? `https://tiles.stadiamaps.com/tiles/${stadiaSlug}/{z}/{x}/{y}{r}.${ext}${keyParam}`
      : `/api/proxy/stadia-tiles/${stadiaSlug}/{z}/{x}/{y}{r}.${ext}`;

  const layer = L.tileLayer(primaryUrl, {
    maxZoom: style === 'satellite' ? 19 : 20,
    attribution:
      style === 'terrain'
        ? `${stadiaAttribution} &copy; <a href="https://stamen.com/" target="_blank" rel="noreferrer">Stamen Design</a>`
        : stadiaAttribution,
  });

  // Resilient fallback to OSM/OpenTopoMap/Esri if Stadia tiles hit rate limit or unauthorized domain
  let switchedToFallback = false;
  let errorCount = 0;
  layer.on('tileerror', () => {
    errorCount += 1;
    if (!switchedToFallback && errorCount >= 4) {
      switchedToFallback = true;
      layer.setUrl(fallbackUrlMap[style] || fallbackUrlMap.roadmap);
    }
  });

  return layer;
}

export function getOsmDirectionsUrl(
  destLat: number,
  destLng: number,
  origin?: { lat: number; lng: number } | null
): string {
  if (origin && Number.isFinite(origin.lat) && Number.isFinite(origin.lng)) {
    return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${origin.lat}%2C${origin.lng}%3B${destLat}%2C${destLng}`;
  }
  return `https://www.openstreetmap.org/directions?to=${destLat}%2C${destLng}`;
}

export function getOsmPinUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;
}

export function escapeOsmHtml(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getNativeGeoUri(lat: number, lng: number, label?: string): string {
  const safeLabel = encodeURIComponent(label || 'Destination');
  return `geo:${lat},${lng}?q=${lat},${lng}(${safeLabel})`;
}

export async function geocodePlaceOsm(
  searchText: string
): Promise<{ lat: number; lng: number; displayName: string } | null> {
  const trimmed = searchText.trim();
  if (!trimmed) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(trimmed)}`,
      {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
        },
      }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) {
      const lat = parseFloat(data[0].lat);
      const lng = parseFloat(data[0].lon);
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        return {
          lat,
          lng,
          displayName: data[0].display_name || trimmed,
        };
      }
    }
  } catch {
    // Offline or blocked network
  }
  return null;
}

export function OpenStreetMapView({
  center,
  zoom,
  flyNonce = 0,
  tileStyle = 'roadmap',
  markers,
  polylines = [],
  circles = [],
  activePopupId = null,
  onMapReady,
  onCameraChanged,
  onMapClick,
  className = 'w-full h-full',
}: {
  center: { lat: number; lng: number };
  zoom: number;
  flyNonce?: number;
  tileStyle?: OsmMapStyle;
  markers: OsmMarkerItem[];
  polylines?: OsmPolylineItem[];
  circles?: OsmCircleItem[];
  activePopupId?: string | null;
  onMapReady?: (map: L.Map) => void;
  onCameraChanged?: (center: { lat: number; lng: number }, zoom: number) => void;
  onMapClick?: () => void;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const shapeLayerRef = useRef<L.LayerGroup | null>(null);
  const markerInstancesRef = useRef<Map<string, L.Marker>>(new Map());

  const onCameraChangedRef = useRef(onCameraChanged);
  const onMapClickRef = useRef(onMapClick);
  const onMapReadyRef = useRef(onMapReady);

  useEffect(() => {
    onCameraChangedRef.current = onCameraChanged;
    onMapClickRef.current = onMapClick;
    onMapReadyRef.current = onMapReady;
  }, [onCameraChanged, onMapClick, onMapReady]);

  // Initialize Leaflet Map instance once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [center.lat, center.lng],
      zoom,
      zoomControl: false,
      attributionControl: true,
    });

    map.attributionControl?.setPrefix(false);

    const tileLayer = createTileLayerForStyle(tileStyle);
    tileLayer.addTo(map);
    tileLayerRef.current = tileLayer;

    const shapeGroup = L.layerGroup().addTo(map);
    const markerGroup = L.layerGroup().addTo(map);
    shapeLayerRef.current = shapeGroup;
    markerLayerRef.current = markerGroup;

    map.on('moveend', () => {
      const c = map.getCenter();
      const z = map.getZoom();
      onCameraChangedRef.current?.({ lat: c.lat, lng: c.lng }, z);
    });

    map.on('click', () => {
      onMapClickRef.current?.();
    });

    mapRef.current = map;
    onMapReadyRef.current?.(map);

    // Ensure crisp tiles after mount or container resize
    const rafId = requestAnimationFrame(() => {
      map.invalidateSize();
    });

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        map.invalidateSize();
      });
      ro.observe(el);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      shapeLayerRef.current = null;
      markerLayerRef.current = null;
      markerInstancesRef.current.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch tile layer style (OpenStreetMap Street / OpenTopoMap Terrain / Esri Satellite)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const nextLayer = createTileLayerForStyle(tileStyle);
    nextLayer.addTo(map);
    tileLayerRef.current = nextLayer;
  }, [tileStyle]);

  // Camera pan/zoom triggered by parent flyNonce
  useEffect(() => {
    const map = mapRef.current;
    if (!map || flyNonce <= 0) return;
    map.flyTo([center.lat, center.lng], zoom, { duration: 0.65 });
  }, [center.lat, center.lng, zoom, flyNonce]);

  // Render polylines & circles
  useEffect(() => {
    const shapeGroup = shapeLayerRef.current;
    if (!shapeGroup) return;

    shapeGroup.clearLayers();

    for (const line of polylines) {
      if (line.points.length < 2) continue;
      L.polyline(
        line.points.map((pt) => [pt.lat, pt.lng] as [number, number]),
        {
          color: line.color || '#10b981',
          weight: line.weight ?? 4,
          opacity: line.opacity ?? 0.9,
          dashArray: line.dashArray,
        }
      ).addTo(shapeGroup);
    }

    for (const circle of circles) {
      if (circle.radiusMeters <= 0) continue;
      L.circle([circle.center.lat, circle.center.lng], {
        radius: circle.radiusMeters,
        color: circle.color || '#3b82f6',
        weight: circle.weight ?? 1.5,
        opacity: 0.75,
        fillColor: circle.fillColor || '#3b82f6',
        fillOpacity: circle.fillOpacity ?? 0.08,
      }).addTo(shapeGroup);
    }
  }, [polylines, circles]);

  // Render custom HTML markers & popups
  useEffect(() => {
    const markerGroup = markerLayerRef.current;
    if (!markerGroup) return;

    markerGroup.clearLayers();
    markerInstancesRef.current.clear();

    for (const item of markers) {
      const icon = L.divIcon({
        className: 'sanctuary-osm-marker',
        html: item.html,
        iconSize: item.iconSize,
        iconAnchor: item.iconAnchor || [item.iconSize[0] / 2, item.iconSize[1] / 2],
        popupAnchor: [0, -Math.round(item.iconSize[1] / 2) - 4],
      });

      const marker = L.marker([item.lat, item.lng], {
        icon,
        title: item.title,
        zIndexOffset: item.zIndexOffset ?? 0,
      });

      if (item.popupHtml) {
        marker.bindPopup(item.popupHtml, {
          maxWidth: 260,
          className: 'sanctuary-osm-popup',
        });
      }

      if (item.onClick) {
        marker.on('click', (e) => {
          L.DomEvent.stopPropagation(e);
          item.onClick?.();
        });
      }

      marker.addTo(markerGroup);
      markerInstancesRef.current.set(item.id, marker);
    }

    if (activePopupId) {
      const target = markerInstancesRef.current.get(activePopupId);
      if (target && target.getPopup()) {
        target.openPopup();
      }
    }
  }, [markers, activePopupId]);

  return <div ref={containerRef} className={className} />;
}
