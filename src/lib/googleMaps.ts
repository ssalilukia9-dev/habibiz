import { useEffect } from 'react';
import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps';

declare const __SANCTUARY_GOOGLE_MAPS_KEY__: string | undefined;

export const GMP_ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];
export const DEMO_MAP_ID = 'DEMO_MAP_ID';

export function getGoogleMapsApiKey(): string {
  const viteKey = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY;
  if (typeof viteKey === 'string' && viteKey.trim().length > 0) {
    return viteKey.trim();
  }
  try {
    if (typeof __SANCTUARY_GOOGLE_MAPS_KEY__ === 'string' && __SANCTUARY_GOOGLE_MAPS_KEY__.trim().length > 0) {
      return __SANCTUARY_GOOGLE_MAPS_KEY__.trim();
    }
  } catch {
    // Defined only during Vite build
  }
  if (typeof window !== 'undefined' && typeof (window as any).__GOOGLE_MAPS_API_KEY__ === 'string') {
    return (window as any).__GOOGLE_MAPS_API_KEY__.trim();
  }
  return '';
}

export function notifyGmpQuotaExceeded(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

export function isGmpQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  const status = (err as any)?.status ?? (err as any)?.code;
  return (
    status === 429 ||
    status === 'RESOURCE_EXHAUSTED' ||
    status === 'OVER_QUERY_LIMIT' ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('OverQuota') ||
    msg.includes('QuotaExceeded') ||
    msg.includes('429')
  );
}

export function GoogleMapCameraController({
  center,
  zoom,
  flyNonce,
  onCameraChanged,
}: {
  center: { lat: number; lng: number };
  zoom: number;
  flyNonce: number;
  onCameraChanged?: (center: { lat: number; lng: number }, zoom: number) => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;
    if (flyNonce > 0) {
      map.panTo(center);
      map.setZoom(zoom);
    }
  }, [map, center.lat, center.lng, zoom, flyNonce]);

  useEffect(() => {
    if (!map || !onCameraChanged) return;
    const listener = map.addListener('idle', () => {
      const c = map.getCenter();
      const z = map.getZoom();
      if (c && typeof z === 'number') {
        onCameraChanged({ lat: c.lat(), lng: c.lng() }, z);
      }
    });
    return () => {
      listener.remove();
    };
  }, [map, onCameraChanged]);

  return null;
}

export function GoogleMapPolyline({
  path,
  strokeColor = '#10b981',
  strokeWeight = 4,
  strokeOpacity = 0.9,
  dashed = false,
}: {
  path: Array<{ lat: number; lng: number }>;
  strokeColor?: string;
  strokeWeight?: number;
  strokeOpacity?: number;
  dashed?: boolean;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');

  useEffect(() => {
    if (!map || !mapsLib || path.length < 2) return;

    const lineSymbol = dashed
      ? {
          path: 'M 0,-1 0,1',
          strokeOpacity,
          scale: Math.max(2, strokeWeight * 0.85),
        }
      : undefined;

    const polyline = new mapsLib.Polyline({
      path,
      geodesic: true,
      strokeColor,
      strokeOpacity: dashed ? 0 : strokeOpacity,
      strokeWeight,
      icons: lineSymbol
        ? [
            {
              icon: lineSymbol,
              offset: '0',
              repeat: '16px',
            },
          ]
        : undefined,
      map,
    });

    return () => {
      polyline.setMap(null);
    };
  }, [map, mapsLib, path, strokeColor, strokeWeight, strokeOpacity, dashed]);

  return null;
}

export function GoogleMapCircle({
  center,
  radiusMeters,
  strokeColor = '#3b82f6',
  fillColor = '#3b82f6',
  fillOpacity = 0.08,
  strokeWeight = 1.5,
}: {
  center: { lat: number; lng: number };
  radiusMeters: number;
  strokeColor?: string;
  fillColor?: string;
  fillOpacity?: number;
  strokeWeight?: number;
}) {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');

  useEffect(() => {
    if (!map || !mapsLib || radiusMeters <= 0) return;

    const circle = new mapsLib.Circle({
      map,
      center,
      radius: radiusMeters,
      strokeColor,
      strokeOpacity: 0.75,
      strokeWeight,
      fillColor,
      fillOpacity,
    });

    return () => {
      circle.setMap(null);
    };
  }, [map, mapsLib, center.lat, center.lng, radiusMeters, strokeColor, fillColor, fillOpacity, strokeWeight]);

  return null;
}

export interface GmpNormalizedPlace {
  id: string;
  name: string;
  lat: number;
  lng: number;
  address: string;
  primaryType: string;
  primaryTypeDisplay: string;
  types: string[];
  phone?: string;
  rating?: number;
  isOpenNow?: boolean;
}

/**
 * Calls Google Places API (New) Place.searchNearby via Maps JavaScript SDK (CORS-safe).
 * Includes mandatory attribution IDs and Two-Tier quota error handling.
 */
export async function searchNearbyPlacesGoogle(
  placesLib: google.maps.PlacesLibrary | null,
  params: {
    center: { lat: number; lng: number };
    radiusMeters: number;
    includedTypes: string[];
    maxResultCount?: number;
  }
): Promise<GmpNormalizedPlace[]> {
  if (!placesLib || !placesLib.Place?.searchNearby) {
    return [];
  }

  try {
    const request: google.maps.places.SearchNearbyRequest = {
      fields: [
        'id',
        'displayName',
        'location',
        'formattedAddress',
        'primaryType',
        'primaryTypeDisplayName',
        'types',
        'nationalPhoneNumber',
        'rating',
      ],
      locationRestriction: {
        center: params.center,
        radius: Math.min(50000, Math.max(100, params.radiusMeters)),
      },
      includedTypes: params.includedTypes,
      maxResultCount: Math.min(20, Math.max(1, params.maxResultCount ?? 20)),
      rankPreference: placesLib.SearchNearbyRankPreference.DISTANCE,
      internalUsageAttributionIds: GMP_ATTRIBUTION_IDS,
    };

    const response = await placesLib.Place.searchNearby(request);
    const list = Array.isArray(response?.places) ? response.places : [];

    const normalized: GmpNormalizedPlace[] = [];
    for (const p of list) {
      const loc = p.location;
      if (!loc) continue;
      const lat = typeof loc.lat === 'function' ? loc.lat() : Number((loc as any).lat);
      const lng = typeof loc.lng === 'function' ? loc.lng() : Number((loc as any).lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

      const name = p.displayName || 'Nearby Place';
      normalized.push({
        id: `gmp_${p.id || `${lat.toFixed(5)}_${lng.toFixed(5)}`}`,
        name,
        lat,
        lng,
        address: p.formattedAddress || 'Nearby Location',
        primaryType: p.primaryType || '',
        primaryTypeDisplay: p.primaryTypeDisplayName || p.primaryType || 'Place',
        types: Array.isArray(p.types) ? p.types : [],
        phone: p.nationalPhoneNumber || undefined,
        rating: typeof p.rating === 'number' ? p.rating : undefined,
      });
    }
    return normalized;
  } catch (err) {
    if (isGmpQuotaError(err)) {
      notifyGmpQuotaExceeded();
    }
    throw err;
  }
}
