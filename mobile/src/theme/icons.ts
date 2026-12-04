import type { BookingType } from '../api/types';
import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

import { colors } from '../theme';

export const iconMuted = colors.sun;

type IonName = ComponentProps<typeof Ionicons>['name'];

export const bookingIconNames: Record<BookingType, IonName> = {
  FLIGHT: 'airplane-outline',
  TRAIN: 'train-outline',
  HOTEL: 'bed-outline',
  ACTIVITY: 'ticket-outline',
  RESTAURANT: 'restaurant-outline',
  TRANSPORT: 'car-outline',
  OTHER: 'ellipse-outline',
};

export const bookingLabels: Record<BookingType, string> = {
  FLIGHT: 'Flight',
  TRAIN: 'Train',
  HOTEL: 'Stay',
  ACTIVITY: 'Activity',
  RESTAURANT: 'Restaurant',
  TRANSPORT: 'Transport',
  OTHER: 'Other',
};

export const tabIconNames = {
  trips: 'briefcase-outline' as IonName,
  discover: 'compass-outline' as IonName,
  profile: 'person-outline' as IonName,
};