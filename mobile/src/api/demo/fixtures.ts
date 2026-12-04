import {
  AuthResponse,
  Booking,
  ProfileStats,
  Trip,
  TripMember,
  TripTips,
  User,
} from '../types';
import { countryCodesFromBookings, countryTipsForCode } from './countryTips';

/** Stable IDs so navigation deep links stay predictable while you iterate on UI. */
export const DEMO_IDS = {
  me: 'a1111111-1111-4111-8111-111111111111',
  friend: 'a2222222-2222-4222-8222-222222222222',
  publicOwner: 'a3333333-3333-4333-8333-333333333333',
  tripBarcelona: 'b1111111-1111-4111-8111-111111111111',
  tripJapan: 'b2222222-2222-4222-8222-222222222222',
  tripPublic: 'b3333333-3333-4333-8333-333333333333',
  inboxBooking: 'c1111111-1111-4111-8111-111111111111',
} as const;

export const DEMO_USER: User = {
  id: DEMO_IDS.me,
  email: 'alex@example.com',
  displayName: 'Alex Traveller',
  homeCountryCode: 'DE',
  bio: 'Demo profile for UI work — no backend required.',
};

export const DEMO_FRIEND: User = {
  id: DEMO_IDS.friend,
  displayName: 'Sam Hiking',
  homeCountryCode: 'GB',
};

export const DEMO_PUBLIC_OWNER: User = {
  id: DEMO_IDS.publicOwner,
  displayName: 'Morgan Abroad',
  homeCountryCode: 'US',
};

export function demoSession(user: User = DEMO_USER): AuthResponse {
  return {
    accessToken: 'demo-access-token',
    refreshToken: 'demo-refresh-token',
    expiresInSeconds: 86_400,
    user,
  };
}

export function seedTrips(): Trip[] {
  return [
    {
      id: DEMO_IDS.tripBarcelona,
      title: 'Barcelona spring break',
      summary: 'Tapas, Gaudí, and a long weekend by the sea.',
      startDate: '2026-04-10',
      endDate: '2026-04-20',
      visibility: 'PRIVATE',
      baseCurrency: 'EUR',
      owner: DEMO_USER,
      memberCount: 2,
      myRole: 'OWNER',
      createdAt: '2026-01-15T10:00:00Z',
    },
    {
      id: DEMO_IDS.tripJapan,
      title: 'Japan in autumn',
      summary: 'Tokyo, Kyoto, and the maple season.',
      startDate: '2026-10-01',
      endDate: '2026-10-18',
      visibility: 'PRIVATE',
      baseCurrency: 'EUR',
      owner: DEMO_USER,
      memberCount: 1,
      myRole: 'OWNER',
      createdAt: '2026-02-01T08:00:00Z',
    },
    {
      id: DEMO_IDS.tripPublic,
      title: 'Iceland ring road',
      summary: 'Camping, waterfalls, and midnight sun.',
      startDate: '2025-07-05',
      endDate: '2025-07-20',
      visibility: 'PUBLIC',
      baseCurrency: 'EUR',
      owner: DEMO_PUBLIC_OWNER,
      memberCount: 4,
      createdAt: '2025-05-01T12:00:00Z',
    },
  ];
}

export function seedBookingsByTrip(): Map<string, Booking[]> {
  const barcelona: Booking[] = [
    {
      id: 'c2222222-2222-4222-8222-222222222222',
      tripId: DEMO_IDS.tripBarcelona,
      type: 'FLIGHT',
      title: 'Frankfurt → Barcelona',
      provider: 'Lufthansa',
      confirmationCode: 'XK7T2Q',
      startsAt: '2026-04-12T14:35:00Z',
      vehicleNumber: 'LH1130',
      seat: '23A',
      priceAmount: 189.4,
      priceCurrency: 'EUR',
      source: 'IMPORT_PDF',
      origin: {
        name: 'Frankfurt am Main',
        city: 'Frankfurt',
        countryCode: 'DE',
        latitude: 50.0379,
        longitude: 8.5622,
        iataCode: 'FRA',
      },
      place: {
        name: 'Barcelona El Prat',
        city: 'Barcelona',
        countryCode: 'ES',
        latitude: 41.2971,
        longitude: 2.0785,
        iataCode: 'BCN',
      },
      createdAt: '2026-03-01T09:00:00Z',
    },
    {
      id: 'c3333333-3333-4333-8333-333333333333',
      tripId: DEMO_IDS.tripBarcelona,
      type: 'HOTEL',
      title: 'Hotel Arts Barcelona',
      confirmationCode: '4471829365',
      startsAt: '2026-04-12T15:00:00Z',
      endsAt: '2026-04-19T11:00:00Z',
      priceAmount: 1248,
      priceCurrency: 'EUR',
      source: 'IMPORT_TEXT',
      place: {
        name: 'Hotel Arts Barcelona',
        city: 'Barcelona',
        countryCode: 'ES',
        latitude: 41.3869,
        longitude: 2.1962,
      },
      createdAt: '2026-03-01T09:05:00Z',
    },
    {
      id: 'c4444444-4444-4444-8444-444444444444',
      tripId: DEMO_IDS.tripBarcelona,
      type: 'RESTAURANT',
      title: 'Tickets Bar',
      provider: 'TheFork',
      startsAt: '2026-04-14T19:30:00Z',
      priceAmount: 142,
      priceCurrency: 'EUR',
      source: 'MANUAL',
      place: {
        name: 'Tickets Bar',
        city: 'Barcelona',
        countryCode: 'ES',
        latitude: 41.3789,
        longitude: 2.1754,
      },
      createdAt: '2026-03-10T18:00:00Z',
    },
    {
      id: 'c5555555-5555-4555-8555-555555555555',
      tripId: DEMO_IDS.tripBarcelona,
      type: 'ACTIVITY',
      title: 'Sagrada Familia guided tour',
      provider: 'GetYourGuide',
      startsAt: '2026-04-13T10:30:00Z',
      priceAmount: 78,
      priceCurrency: 'EUR',
      source: 'MANUAL',
      place: {
        name: 'Basílica de la Sagrada Família',
        city: 'Barcelona',
        countryCode: 'ES',
        latitude: 41.4036,
        longitude: 2.1744,
      },
      createdAt: '2026-03-10T18:05:00Z',
    },
  ];

  const japan: Booking[] = [
    {
      id: 'c6666666-6666-4666-8666-666666666666',
      tripId: DEMO_IDS.tripJapan,
      type: 'FLIGHT',
      title: 'Frankfurt → Tokyo',
      provider: 'ANA',
      startsAt: '2026-10-02T11:20:00Z',
      vehicleNumber: 'NH224',
      priceAmount: 892,
      priceCurrency: 'EUR',
      source: 'MANUAL',
      origin: {
        city: 'Frankfurt',
        countryCode: 'DE',
        latitude: 50.0379,
        longitude: 8.5622,
        iataCode: 'FRA',
      },
      place: {
        city: 'Tokyo',
        countryCode: 'JP',
        latitude: 35.5494,
        longitude: 139.7798,
        iataCode: 'HND',
      },
      createdAt: '2026-04-01T12:00:00Z',
    },
  ];

  const iceland: Booking[] = [
    {
      id: 'c3333333-3333-4333-8333-333333333333',
      tripId: DEMO_IDS.tripPublic,
      type: 'FLIGHT',
      title: 'Boston → Keflavik',
      provider: 'Icelandair',
      startsAt: '2025-07-05T14:00:00Z',
      origin: {
        name: 'Boston Logan',
        city: 'Boston',
        countryCode: 'US',
        latitude: 42.3656,
        longitude: -71.0096,
        iataCode: 'BOS',
      },
      place: {
        name: 'Keflavik',
        city: 'Reykjavik',
        countryCode: 'IS',
        latitude: 63.985,
        longitude: -22.6056,
        iataCode: 'KEF',
      },
      source: 'MANUAL',
      createdAt: '2025-05-01T12:00:00Z',
    },
    {
      id: 'c4444444-4444-4444-8444-444444444444',
      tripId: DEMO_IDS.tripPublic,
      type: 'ACTIVITY',
      title: 'Seljalandsfoss',
      startsAt: '2025-07-08T11:00:00Z',
      place: {
        name: 'Seljalandsfoss',
        city: 'South Iceland',
        countryCode: 'IS',
        latitude: 63.6156,
        longitude: -19.9886,
      },
      source: 'MANUAL',
      createdAt: '2025-05-01T12:00:00Z',
    },
  ];

  return new Map([
    [DEMO_IDS.tripBarcelona, barcelona],
    [DEMO_IDS.tripJapan, japan],
    [DEMO_IDS.tripPublic, iceland],
  ]);
}

export function seedInbox(): Booking[] {
  return [
    {
      id: DEMO_IDS.inboxBooking,
      type: 'TRAIN',
      title: 'Madrid → Barcelona',
      provider: 'Renfe',
      confirmationCode: 'RENF9981',
      startsAt: '2026-04-11T09:15:00Z',
      vehicleNumber: 'AVE 03121',
      priceAmount: 62.5,
      priceCurrency: 'EUR',
      source: 'IMPORT_TEXT',
      origin: {
        city: 'Madrid',
        countryCode: 'ES',
        latitude: 40.4719,
        longitude: -3.5626,
        iataCode: 'MAD',
      },
      place: {
        city: 'Barcelona',
        countryCode: 'ES',
        latitude: 41.2971,
        longitude: 2.0785,
        iataCode: 'BCN',
      },
      createdAt: '2026-03-20T07:00:00Z',
    },
  ];
}

export function seedMembers(tripId: string): TripMember[] {
  if (tripId !== DEMO_IDS.tripBarcelona) {
    return [
      {
        id: 'd1111111-1111-4111-8111-111111111111',
        user: DEMO_USER,
        role: 'OWNER',
        joinedAt: '2026-01-15T10:00:00Z',
      },
    ];
  }
  return [
    {
      id: 'd1111111-1111-4111-8111-111111111111',
      user: DEMO_USER,
      role: 'OWNER',
      joinedAt: '2026-01-15T10:00:00Z',
    },
    {
      id: 'd2222222-2222-4222-8222-222222222222',
      user: DEMO_FRIEND,
      role: 'EDITOR',
      joinedAt: '2026-01-20T14:00:00Z',
    },
  ];
}

export const DEMO_PROFILE_STATS: ProfileStats = {
  tripCount: 2,
  bookingCount: 5,
  countryCount: 3,
  cityCount: 4,
  countries: [
    { code: 'DE', name: 'Germany', cityCount: 1, bookingCount: 2, firstVisit: '2026-04-12' },
    { code: 'ES', name: 'Spain', cityCount: 1, bookingCount: 4, firstVisit: '2026-04-11' },
    { code: 'JP', name: 'Japan', cityCount: 1, bookingCount: 1, firstVisit: '2026-10-02' },
  ],
  cities: [
    {
      city: 'Frankfurt',
      countryCode: 'DE',
      countryName: 'Germany',
      latitude: 50.0379,
      longitude: 8.5622,
      visits: 2,
      firstVisit: '2026-04-12',
    },
    {
      city: 'Barcelona',
      countryCode: 'ES',
      countryName: 'Spain',
      latitude: 41.2971,
      longitude: 2.0785,
      visits: 4,
      firstVisit: '2026-04-11',
    },
    {
      city: 'Madrid',
      countryCode: 'ES',
      countryName: 'Spain',
      latitude: 40.4719,
      longitude: -3.5626,
      visits: 1,
      firstVisit: '2026-04-11',
    },
    {
      city: 'Tokyo',
      countryCode: 'JP',
      countryName: 'Japan',
      latitude: 35.5494,
      longitude: 139.7798,
      visits: 1,
      firstVisit: '2026-10-02',
    },
  ],
  spendByCurrency: { EUR: 2412.9 },
};

export function demoTipsFor(_tripId: string, bookings: Booking[]): TripTips {
  const codes = countryCodesFromBookings(bookings);
  const countries = codes
    .map((code) => countryTipsForCode(code))
    .filter((c): c is NonNullable<typeof c> => !!c);

  if (!bookings.length) {
    return {
      reminders: [
        'Add flights and activities with a location and tips will match where you go.',
      ],
      countries: [],
    };
  }
  if (!countries.length) {
    return {
      reminders: ['Add a city or country to your bookings so we know what to prepare for.'],
      countries: [],
    };
  }

  const reminders: string[] = [
    'Online check-in usually opens 24 hours before your flight.',
  ];
  for (const country of countries) {
    if (country.emergencyNumber) {
      reminders.push(`Emergency number in ${country.countryName}: ${country.emergencyNumber}.`);
    }
  }
  return { reminders, countries };
}