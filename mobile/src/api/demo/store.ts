import { Booking, CreateBookingInput, CreateTripInput, Trip, TripRole, User } from '../types';
import {
  DEMO_IDS,
  DEMO_USER,
  seedBookingsByTrip,
  seedInbox,
  seedTrips,
} from './fixtures';

/** In-memory copy of demo data; resets when Metro reloads the bundle. */
class DemoStore {
  private trips: Trip[];
  private bookingsByTrip: Map<string, Booking[]>;
  private inbox: Booking[];
  private currentUser: User;

  constructor() {
    this.trips = seedTrips();
    this.bookingsByTrip = seedBookingsByTrip();
    this.inbox = seedInbox();
    this.currentUser = { ...DEMO_USER };
  }

  getUser(): User {
    return this.currentUser;
  }

  setUser(user: User): void {
    this.currentUser = user;
  }

  listMyTrips(): Trip[] {
    return this.trips.filter((t) => t.myRole != null);
  }

  listDiscover(): Trip[] {
    return this.trips.filter((t) => t.visibility === 'PUBLIC');
  }

  getTrip(tripId: string): Trip | undefined {
    return this.trips.find((t) => t.id === tripId);
  }

  createTrip(input: CreateTripInput): Trip {
    const trip: Trip = {
      id: cryptoRandomId(),
      title: input.title,
      summary: input.summary,
      startDate: input.startDate,
      endDate: input.endDate,
      visibility: input.visibility ?? 'PRIVATE',
      baseCurrency: input.baseCurrency ?? 'EUR',
      owner: this.currentUser,
      memberCount: 1,
      myRole: 'OWNER',
      createdAt: new Date().toISOString(),
    };
    this.trips.unshift(trip);
    this.bookingsByTrip.set(trip.id, []);
    return trip;
  }

  updateTrip(tripId: string, input: Partial<CreateTripInput>): Trip {
    const trip = this.requireTrip(tripId);
    if (input.title != null) trip.title = input.title;
    if (input.summary != null) trip.summary = input.summary;
    if (input.startDate != null) trip.startDate = input.startDate;
    if (input.endDate != null) trip.endDate = input.endDate;
    if (input.visibility != null) trip.visibility = input.visibility;
    if (input.baseCurrency != null) trip.baseCurrency = input.baseCurrency;
    return trip;
  }

  deleteTrip(tripId: string): void {
    this.trips = this.trips.filter((t) => t.id !== tripId);
    this.bookingsByTrip.delete(tripId);
  }

  listBookings(tripId: string): Booking[] {
    return [...(this.bookingsByTrip.get(tripId) ?? [])];
  }

  listInbox(): Booking[] {
    return [...this.inbox];
  }

  assignInboxToTrip(bookingId: string, tripId: string): Booking {
    const index = this.inbox.findIndex((b) => b.id === bookingId);
    if (index < 0) {
      throw new Error('Booking not in inbox');
    }
    const [booking] = this.inbox.splice(index, 1);
    booking.tripId = tripId;
    const list = this.bookingsByTrip.get(tripId);
    if (list) {
      list.push(booking);
    } else {
      this.bookingsByTrip.set(tripId, [booking]);
    }
    return booking;
  }

  removeBooking(bookingId: string): void {
    for (const list of this.bookingsByTrip.values()) {
      const i = list.findIndex((b) => b.id === bookingId);
      if (i >= 0) {
        list.splice(i, 1);
        return;
      }
    }
    this.inbox = this.inbox.filter((b) => b.id !== bookingId);
  }

  copyTrip(sourceTripId: string): Trip {
    const source = this.getTrip(sourceTripId);
    if (!source) {
      throw new Error('Trip not found');
    }
    const isPublic = source.visibility === 'PUBLIC';
    const isMine = source.myRole != null;
    if (!isPublic && !isMine) {
      throw new Error('Trip not found');
    }
    if (source.myRole === 'OWNER') {
      throw new Error('This trip is already in your list');
    }

    const copy: Trip = {
      ...source,
      id: cryptoRandomId(),
      visibility: 'PRIVATE',
      owner: this.currentUser,
      memberCount: 1,
      myRole: 'OWNER',
      createdAt: new Date().toISOString(),
      title: source.title.endsWith(' (copy)') ? source.title : `${source.title} (copy)`,
    };
    this.trips.unshift(copy);

    const sourceBookings = this.listBookings(sourceTripId);
    this.bookingsByTrip.set(
      copy.id,
      sourceBookings.map((b) => ({
        ...b,
        id: cryptoRandomId(),
        tripId: copy.id,
        createdAt: new Date().toISOString(),
      })),
    );
    return copy;
  }

  createBooking(tripId: string, input: CreateBookingInput): Booking {
    const booking: Booking = {
      id: cryptoRandomId(),
      tripId,
      type: input.type,
      title: input.title,
      notes: input.notes,
      provider: input.provider,
      confirmationCode: input.confirmationCode,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      address: input.address,
      place: input.place,
      origin: input.origin,
      priceAmount: input.priceAmount,
      priceCurrency: input.priceCurrency,
      source: 'MANUAL',
      createdAt: new Date().toISOString(),
    };
    const list = this.bookingsByTrip.get(tripId) ?? [];
    list.push(booking);
    this.bookingsByTrip.set(tripId, list);
    return booking;
  }

  findBooking(bookingId: string): Booking | undefined {
    for (const list of this.bookingsByTrip.values()) {
      const found = list.find((b) => b.id === bookingId);
      if (found) return found;
    }
    return this.inbox.find((b) => b.id === bookingId);
  }

  addInboxBooking(booking: Booking): void {
    this.inbox.unshift(booking);
  }

  private requireTrip(tripId: string): Trip {
    const trip = this.getTrip(tripId);
    if (!trip) {
      throw new Error('Trip not found');
    }
    return trip;
  }
}

/** RN may lack `crypto.randomUUID` on older runtimes; this is enough for demo IDs. */
function cryptoRandomId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const demoStore = new DemoStore();

export function demoSuggestionsForInbox(): { tripId: string; tripTitle: string; score: number; reason: string }[] {
  return [
    {
      tripId: DEMO_IDS.tripBarcelona,
      tripTitle: 'Barcelona spring break',
      score: 82,
      reason: 'falls inside 10 Apr – 20 Apr, same country as the rest of the trip',
    },
    {
      tripId: DEMO_IDS.tripJapan,
      tripTitle: 'Japan in autumn',
      score: 12,
      reason: 'dates are far from this trip',
    },
  ];
}
