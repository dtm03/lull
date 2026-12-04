import { mergePlaces, searchPlacesOnline } from './placeSearch';
import { api, apiUpload } from './client';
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
} from './types';

export const authApi = {
  register: (input: {
    email: string;
    password: string;
    displayName: string;
    homeCountryCode?: string;
  }) => api<AuthResponse>('/api/auth/register', { method: 'POST', body: input, anonymous: true }),

  login: (input: { email: string; password: string }) =>
    api<AuthResponse>('/api/auth/login', { method: 'POST', body: input, anonymous: true }),

  me: () => api<User>('/api/auth/me'),

  logout: () => api<void>('/api/auth/logout', { method: 'POST' }),
};

export const tripsApi = {
  mine: () => api<Trip[]>('/api/trips'),

  discover: () => api<Trip[]>('/api/trips/discover'),

  get: (tripId: string) => api<Trip>(`/api/trips/${tripId}`),

  create: (input: CreateTripInput) => api<Trip>('/api/trips', { method: 'POST', body: input }),

  update: (tripId: string, input: Partial<CreateTripInput>) =>
    api<Trip>(`/api/trips/${tripId}`, { method: 'PATCH', body: input }),

  remove: (tripId: string) => api<void>(`/api/trips/${tripId}`, { method: 'DELETE' }),

  members: (tripId: string) => api<TripMember[]>(`/api/trips/${tripId}/members`),

  addMember: (tripId: string, email: string, role: TripRole = 'EDITOR') =>
    api<TripMember>(`/api/trips/${tripId}/members`, { method: 'POST', body: { email, role } }),

  removeMember: (tripId: string, userId: string) =>
    api<void>(`/api/trips/${tripId}/members/${userId}`, { method: 'DELETE' }),

  tips: (tripId: string) => api<TripTips>(`/api/trips/${tripId}/tips`),

  copy: (tripId: string) => api<Trip>(`/api/trips/${tripId}/copy`, { method: 'POST' }),
};

export const profileApi = {
  stats: () => api<ProfileStats>('/api/profile/stats'),
};

export const bookingsApi = {
  get: (bookingId: string) => api<Booking>(`/api/bookings/${bookingId}`),

  forTrip: (tripId: string) => api<Booking[]>(`/api/trips/${tripId}/bookings`),

  create: (tripId: string, input: CreateBookingInput) =>
    api<Booking>(`/api/trips/${tripId}/bookings`, { method: 'POST', body: input }),

  inbox: () => api<Booking[]>('/api/bookings/inbox'),

  update: (bookingId: string, input: Partial<CreateBookingInput>) =>
    api<Booking>(`/api/bookings/${bookingId}`, { method: 'PATCH', body: input }),

  assignToTrip: (bookingId: string, tripId: string) =>
    api<Booking>(`/api/bookings/${bookingId}/trip`, { method: 'POST', body: { tripId } }),

  remove: (bookingId: string) => api<void>(`/api/bookings/${bookingId}`, { method: 'DELETE' }),
};

export const importsApi = {
  uploadFile: (file: { uri: string; name: string; mimeType?: string }) => {
    const form = new FormData();
    form.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.mimeType ?? 'application/octet-stream',
    } as unknown as Blob);
    return apiUpload<ImportResponse>('/api/imports/file', form);
  },

  pasteText: (text: string) =>
    api<ImportResponse>('/api/imports/text', { method: 'POST', body: { text } }),

  suggestionsFor: (bookingId: string) =>
    api<TripSuggestion[]>(`/api/imports/suggestions/${bookingId}`),
};

export const placesApi = {
  search: async (query: string) => {
    const q = query.trim();
    if (q.length < 2) {
      return [] as Place[];
    }
    const [airports, online] = await Promise.all([
      api<Place[]>(`/api/geo/places?q=${encodeURIComponent(q)}`),
      searchPlacesOnline(q).catch(() => [] as Place[]),
    ]);
    return mergePlaces(airports, online);
  },
};