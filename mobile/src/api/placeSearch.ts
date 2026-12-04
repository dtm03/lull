import type { Place } from './types';

const PHOTON = 'https://photon.komoot.io/api/';

/**
 * OpenStreetMap-backed place search (Photon). Free, no API key — not Google Places,
 * but results include coordinates that open fine in Google Maps.
 */
export async function searchPlacesOnline(query: string, limit = 10): Promise<Place[]> {
  const q = query.trim();
  if (q.length < 2) {
    return [];
  }
  const url = `${PHOTON}?q=${encodeURIComponent(q)}&limit=${limit}&lang=en`;
  const response = await fetch(url);
  if (!response.ok) {
    return [];
  }
  const body = (await response.json()) as PhotonResponse;
  const places: Place[] = [];
  const seen = new Set<string>();

  for (const feature of body.features ?? []) {
    const mapped = photonToPlace(feature);
    if (!mapped) {
      continue;
    }
    const key = `${mapped.latitude?.toFixed(4)}:${mapped.longitude?.toFixed(4)}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    places.push(mapped);
  }
  return places;
}

type PhotonResponse = {
  features?: PhotonFeature[];
};

type PhotonFeature = {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    name?: string;
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
    countrycode?: string;
    street?: string;
    housenumber?: string;
    osm_value?: string;
  };
};

function photonToPlace(feature: PhotonFeature): Place | null {
  const coords = feature.geometry?.coordinates;
  if (!coords || coords.length < 2) {
    return null;
  }
  const [lon, lat] = coords;
  const p = feature.properties ?? {};
  const city =
    p.city ?? p.town ?? p.village ?? p.state ?? p.name;
  if (!city && !p.name) {
    return null;
  }
  const streetLine =
    p.street && p.housenumber ? `${p.street} ${p.housenumber}` : p.street;
  const name = p.name ?? streetLine ?? city ?? 'Place';
  return {
    name,
    city: city ?? name,
    countryCode: p.countrycode?.toUpperCase(),
    latitude: lat,
    longitude: lon,
  };
}

export function mergePlaces(local: Place[], remote: Place[]): Place[] {
  const out: Place[] = [];
  const seen = new Set<string>();
  for (const place of [...local, ...remote]) {
    if (place.latitude == null || place.longitude == null) {
      continue;
    }
    const key = `${place.latitude.toFixed(4)}:${place.longitude.toFixed(4)}`;
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    out.push(place);
  }
  return out.slice(0, 15);
}