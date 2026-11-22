export type BookingType =
  | 'FLIGHT'
  | 'TRAIN'
  | 'HOTEL'
  | 'ACTIVITY'
  | 'RESTAURANT'
  | 'TRANSPORT'
  | 'OTHER';

export type BookingSource =
  | 'MANUAL'
  | 'IMPORT_PDF'
  | 'IMPORT_ICS'
  | 'IMPORT_TEXT'
  | 'IMPORT_IMAGE';

export type TripVisibility = 'PRIVATE' | 'UNLISTED' | 'PUBLIC';
export type TripRole = 'VIEWER' | 'EDITOR' | 'OWNER';
export type ParseStatus = 'PENDING' | 'PARSED' | 'NEEDS_REVIEW' | 'FAILED';

export interface User {
  id: string;
  email?: string;
  displayName: string;
  avatarUrl?: string;
  homeCountryCode?: string;
  bio?: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  user: User;
}

export interface Trip {
  id: string;
  title: string;
  summary?: string;
  startDate?: string;
  endDate?: string;
  coverImageUrl?: string;
  visibility: TripVisibility;
  baseCurrency: string;
  owner: User;
  memberCount: number;
  myRole?: TripRole;
  createdAt: string;
}

export interface TripMember {
  id: string;
  user: User;
  role: TripRole;
  joinedAt: string;
}

export interface Place {
  name?: string;
  city?: string;
  countryCode?: string;
  latitude?: number;
  longitude?: number;
  iataCode?: string;
}

export interface Booking {
  id: string;
  tripId?: string;
  type: BookingType;
  title: string;
  notes?: string;
  provider?: string;
  confirmationCode?: string;
  startsAt?: string;
  endsAt?: string;
  timeZone?: string;
  address?: string;
  place?: Place;
  origin?: Place;
  carrierCode?: string;
  vehicleNumber?: string;
  seat?: string;
  bookingClass?: string;
  priceAmount?: number;
  priceCurrency?: string;
  source: BookingSource;
  documentId?: string;
  createdAt: string;
}

export interface TripSuggestion {
  tripId: string;
  tripTitle: string;
  score: number;
  reason: string;
}

export interface ImportedBooking {
  booking: Booking;
  confidence: number;
  warnings: string[];
  suggestions: TripSuggestion[];
}

export interface ImportResponse {
  documentId?: string;
  parseStatus: ParseStatus;
  message: string;
  bookings: ImportedBooking[];
}

export interface VisitedCountry {
  code: string;
  name: string;
  cityCount: number;
  bookingCount: number;
  firstVisit?: string;
}

export interface VisitedCity {
  city: string;
  countryCode?: string;
  countryName?: string;
  latitude?: number;
  longitude?: number;
  visits: number;
  firstVisit?: string;
}

export interface ProfileStats {
  tripCount: number;
  bookingCount: number;
  countryCount: number;
  cityCount: number;
  countries: VisitedCountry[];
  cities: VisitedCity[];
  spendByCurrency: Record<string, number>;
}

export interface CountryTips {
  countryCode: string;
  countryName: string;
  currency?: string;
  tipping?: string;
  plugs?: string;
  drivingSide?: string;
  emergencyNumber?: string;
  tips: string[];
}

export interface TripTips {
  reminders: string[];
  countries: CountryTips[];
}

export interface CreateTripInput {
  title: string;
  summary?: string;
  startDate?: string;
  endDate?: string;
  visibility?: TripVisibility;
  baseCurrency?: string;
}

export interface CreateBookingInput {
  type: BookingType;
  title: string;
  notes?: string;
  provider?: string;
  confirmationCode?: string;
  startsAt?: string;
  endsAt?: string;
  address?: string;
  place?: Place;
  origin?: Place;
  priceAmount?: number;
  priceCurrency?: string;
}
