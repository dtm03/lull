import { Linking, Platform } from 'react-native';
import type { Booking, Place } from '../api/types';

function mapsUrlForPlace(place: Place, label: string): string | null {
  if (place.latitude != null && place.longitude != null) {
    const query = encodeURIComponent(`${place.latitude},${place.longitude}(${label})`);
    return `https://www.google.com/maps/search/?api=1&query=${query}`;
  }
  const text = [place.name, place.city, place.countryCode].filter(Boolean).join(', ');
  if (!text) {
    return null;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}`;
}

/** Opens the booking destination in Google Maps (browser or app via universal link). */
export async function openBookingInMaps(booking: Booking): Promise<boolean> {
  const label = booking.title;
  const place = booking.place;
  let url: string | null = null;

  if (place && !isEmptyPlace(place)) {
    url = mapsUrlForPlace(place, label);
  } else if (booking.origin && !isEmptyPlace(booking.origin)) {
    url = mapsUrlForPlace(booking.origin, label);
  } else if (booking.address) {
    url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(booking.address)}`;
  }

  if (!url) {
    return false;
  }

  if (Platform.OS === 'ios') {
    const native = `comgooglemaps://?q=${encodeURIComponent(label)}`;
    const canNative = await Linking.canOpenURL(native);
    if (canNative) {
      await Linking.openURL(native);
      return true;
    }
  }

  await Linking.openURL(url);
  return true;
}

function isEmptyPlace(place: Place): boolean {
  return !place.name && !place.city && !place.countryCode && place.latitude == null;
}