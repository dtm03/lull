import { ApiError } from '../client';
import {
  AuthResponse,
  Booking,
  CreateBookingInput,
  CreateTripInput,
  ImportResponse,
  Place,
  ProfileStats,
  Trip,
  TripMember,
  TripRole,
  TripSuggestion,
  TripTips,
  User,
} from '../types';
import { mergePlaces, searchPlacesOnline } from '../placeSearch';
import {
  DEMO_PROFILE_STATS,
  demoSession,
  demoTipsFor,
  seedMembers,
} from './fixtures';
import { demoStore, demoSuggestionsForInbox } from './store';

const PLACE_CATALOG: Place[] = [
  {
    name: 'Barcelona El Prat',
    city: 'Barcelona',
    countryCode: 'ES',
    latitude: 41.2971,
    longitude: 2.0785,
    iataCode: 'BCN',
  },
  {
    name: 'Frankfurt am Main',
    city: 'Frankfurt',
    countryCode: 'DE',
    latitude: 50.0379,
    longitude: 8.5622,
    iataCode: 'FRA',
  },
  {
    name: 'Tokyo Haneda',
    city: 'Tokyo',
    countryCode: 'JP',
    latitude: 35.5494,
    longitude: 139.7798,
    iataCode: 'HND',
  },
  {
    name: 'Keflavik',
    city: 'Reykjavik',
    countryCode: 'IS',
    latitude: 63.985,
    longitude: -22.6056,
    iataCode: 'KEF',
  },
];

function fail(status: number, message: string): never {
  throw new ApiError(status, message);
}

export const authApi = {
  async register(input: {
    email: string;
    password: string;
    displayName: string;
    homeCountryCode?: string;
  }): Promise<AuthResponse> {
    demoStore.setUser({
      ...demoStore.getUser(),
      email: input.email,
      displayName: input.displayName,
      homeCountryCode: input.homeCountryCode,
    });
    return demoSession(demoStore.getUser());
  },

  async login(_input: { email: string; password: string }): Promise<AuthResponse> {
    return demoSession(demoStore.getUser());
  },

  async me(): Promise<User> {
    return demoStore.getUser();
  },

  async logout(): Promise<void> {},
};

export const tripsApi = {
  mine: async () => demoStore.listMyTrips(),
  discover: async () => demoStore.listDiscover(),
  get: async (tripId: string) => demoStore.getTrip(tripId) ?? fail(404, 'Trip not found'),
  create: async (input: CreateTripInput) => demoStore.createTrip(input),
  update: async (tripId: string, input: Partial<CreateTripInput>) =>
    demoStore.updateTrip(tripId, input),
  remove: async (tripId: string) => {
    demoStore.deleteTrip(tripId);
  },
  members: async (tripId: string): Promise<TripMember[]> => seedMembers(tripId),
  addMember: async (tripId: string, email: string, role: TripRole = 'EDITOR'): Promise<TripMember> => ({
    id: 'demo-member-new',
    user: { id: 'demo-invitee', displayName: email.split('@')[0], email },
    role,
    joinedAt: new Date().toISOString(),
  }),
  removeMember: async () => {},
  tips: async (tripId: string): Promise<TripTips> =>
    demoTipsFor(tripId, demoStore.listBookings(tripId)),

  copy: async (tripId: string): Promise<Trip> => {
    try {
      return demoStore.copyTrip(tripId);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Could not save trip';
      if (message.includes('already')) {
        fail(409, message);
      }
      fail(404, message);
    }
  },
};

export const profileApi = {
  stats: async (): Promise<ProfileStats> => DEMO_PROFILE_STATS,
};

export const bookingsApi = {
  get: async (bookingId: string) =>
    demoStore.findBooking(bookingId) ?? fail(404, 'Booking not found'),
  forTrip: async (tripId: string) => demoStore.listBookings(tripId),
  create: async (tripId: string, input: CreateBookingInput) =>
    demoStore.createBooking(tripId, input),
  inbox: async () => demoStore.listInbox(),
  update: async (bookingId: string, input: Partial<CreateBookingInput>) => {
    const booking = demoStore.findBooking(bookingId);
    if (!booking) fail(404, 'Booking not found');
    Object.assign(booking, input);
    return booking;
  },
  assignToTrip: async (bookingId: string, tripId: string) =>
    demoStore.assignInboxToTrip(bookingId, tripId),
  remove: async (bookingId: string) => {
    demoStore.removeBooking(bookingId);
  },
};

export const importsApi = {
  uploadFile: async (): Promise<ImportResponse> => fail(501, 'File upload is disabled in demo mode'),
  pasteText: async (text: string): Promise<ImportResponse> => {
    const booking: Booking = {
      id: `demo-import-${Date.now()}`,
      type: 'OTHER',
      title: text.trim().slice(0, 40) || 'Pasted confirmation',
      source: 'IMPORT_TEXT',
      createdAt: new Date().toISOString(),
    };
    demoStore.addInboxBooking(booking);
    return {
      parseStatus: 'NEEDS_REVIEW',
      message: 'Demo import added to your inbox (not sent to a server).',
      bookings: [
        {
          booking,
          confidence: 45,
          warnings: ['Demo mode cannot parse text — adjust fields by hand if you add an editor.'],
          suggestions: demoSuggestionsForInbox(),
        },
      ],
    };
  },
  suggestionsFor: async (bookingId: string): Promise<TripSuggestion[]> => {
    if (!demoStore.findBooking(bookingId)) {
      fail(404, 'Booking not found');
    }
    return demoSuggestionsForInbox();
  },
};

export const placesApi = {
  search: async (query: string): Promise<Place[]> => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) {
      return [];
    }
    const local = PLACE_CATALOG.filter(
      (p) =>
        p.city?.toLowerCase().includes(q) ||
        p.iataCode?.toLowerCase().startsWith(q) ||
        p.name?.toLowerCase().includes(q),
    );
    const remote = await searchPlacesOnline(query).catch(() => [] as Place[]);
    return mergePlaces(local, remote);
  },
};