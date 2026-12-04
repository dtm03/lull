import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import type { BookingType } from '../api/types';
import { bookingVisuals } from '../theme';
import { bookingIconNames } from '../theme/icons';

export function BookingTypeIcon({
  type,
  size = 20,
  style,
}: {
  type: BookingType;
  size?: number;
  style?: ViewStyle;
}) {
  const visual = bookingVisuals[type];
  const box = 42;

  return (
    <View style={[styles.wrap, { width: box, height: box, backgroundColor: visual.fill }, style]}>
      <Ionicons name={bookingIconNames[type]} size={size} color={visual.color} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});