import type { CountryTips } from '../types';

/** Bundled tips mirroring backend `countries.tsv` for demo mode. */
const BY_CODE: Record<string, CountryTips> = {
  ES: {
    countryCode: 'ES',
    countryName: 'Spain',
    currency: 'EUR',
    tipping: 'Round up or leave small change; 10% only for exceptional service.',
    plugs: 'C, F (230V)',
    drivingSide: 'right',
    emergencyNumber: '112',
    tips: [
      'Lunch is typically 14:00–16:00; dinner rarely before 21:00.',
      'Many museums offer free entry in the last hour.',
    ],
  },
  JP: {
    countryCode: 'JP',
    countryName: 'Japan',
    currency: 'JPY',
    tipping: 'Not customary.',
    plugs: 'A, B (100V)',
    drivingSide: 'left',
    emergencyNumber: '110',
    tips: ['Carry cash for smaller shrines and rural shops.'],
  },
  IS: {
    countryCode: 'IS',
    countryName: 'Iceland',
    currency: 'ISK',
    tipping: 'Not expected; service is included.',
    plugs: 'C, F (230V)',
    drivingSide: 'right',
    emergencyNumber: '112',
    tips: [
      'Card-only country — you barely need cash.',
      'Check road.is and weather every day before driving the ring road.',
    ],
  },
  DE: {
    countryCode: 'DE',
    countryName: 'Germany',
    currency: 'EUR',
    tipping: 'Round up to 5–10%, and say the total when paying.',
    plugs: 'C, F (230V)',
    drivingSide: 'right',
    emergencyNumber: '112',
    tips: ['Carry cash; plenty of places still refuse cards.'],
  },
};

export function countryTipsForCode(code: string): CountryTips | undefined {
  return BY_CODE[code.toUpperCase()];
}

export function countryCodesFromBookings(
  bookings: { place?: { countryCode?: string }; origin?: { countryCode?: string } }[],
): string[] {
  const codes = new Set<string>();
  for (const booking of bookings) {
    if (booking.place?.countryCode) {
      codes.add(booking.place.countryCode.toUpperCase());
    }
    if (booking.origin?.countryCode) {
      codes.add(booking.origin.countryCode.toUpperCase());
    }
  }
  return [...codes];
}