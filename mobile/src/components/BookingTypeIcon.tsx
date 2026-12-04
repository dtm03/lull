import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import type { BookingType } from '../api/types';
import { bookingIconNames, iconMuted } from '../theme/icons';

export function BookingTypeIcon({
  type,
  size = 20,
  style,
}: {
  type: BookingType;
  size?: number;
  style?: ViewStyle;
}) {
  return (
    <View style={[styles.wrap, style]}>
      <Ionicons name={bookingIconNames[type]} size={size} color={iconMuted} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
});