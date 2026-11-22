import type { NavigatorScreenParams } from '@react-navigation/native';

export type TripsStackParams = {
  MyTrips: undefined;
  TripDetail: { tripId: string };
  CreateTrip: undefined;
  ImportTicket: undefined;
  AddBooking: { tripId: string };
  ShareTrip: { tripId: string };
};

export type DiscoverStackParams = {
  Discover: undefined;
  TripDetail: { tripId: string };
};

export type TabParams = {
  TripsTab: NavigatorScreenParams<TripsStackParams>;
  DiscoverTab: NavigatorScreenParams<DiscoverStackParams>;
  ProfileTab: undefined;
};
