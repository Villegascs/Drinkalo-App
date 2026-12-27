import type { GeoPoint } from '@/components/RouteMapView';

export const CARACAS = { lat: 10.493, lng: -66.855 };

export function validPoint(p?: GeoPoint): p is GeoPoint {
  return !!p && Number.isFinite(p.lat) && Math.abs(p.lat) <= 85 &&
    Number.isFinite(p.lng) && Math.abs(p.lng) <= 180;
}

export type Place = { address: string; point: GeoPoint };

export async function searchPlaces(query: string, signal: AbortSignal): Promise<Place[]> {
  const url = 'https://photon.komoot.io/api/?limit=5&lat=' + CARACAS.lat +
    '&lon=' + CARACAS.lng + '&q=' + encodeURIComponent(query);
  const response = await fetch(url, {signal});
  if (!response.ok) throw new Error('Search unavailable');
  const { features } = await response.json();
  const results: Place[] = [];
  for (const feature of features) {
    const [lng, lat] = feature.geometry.coordinates;
    const p = feature.properties;
    const address = [...new Set([p.name, p.street, p.housenumber, p.district, p.city,
      p.state, p.country].filter(Boolean))].join(', ');
    if (address && validPoint({lat,lng})) results.push({ address, point: {lat,lng} });
  }
  return results;
}
