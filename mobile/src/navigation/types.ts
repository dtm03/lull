import type { NavigatorScreenParams } from '@react-navigation/native';

/** Screens shared by the trips and discover stacks (trip detail and edits). */
export type TripScreensParams = {
  TripDetail: { tripId: string };
  ImportTicket: undefined;
  AddBooking: { tripId: string };
  EditBooking: { tripId: string; bookingId: string };
  ShareTrip: { tripId: string };
};

export type TripsStackParams = TripScreensParams & {
  MyTrips: undefined;
  CreateTrip: undefined;
};

export type DiscoverStackParams = TripScreensParams & {
  Discover: undefined;
};

export type TabParams = {
  TripsTab: NavigatorScreenParams<TripsStackParams>;
  DiscoverTab: NavigatorScreenParams<DiscoverStackParams>;
  ProfileTab: undefined;
};
