import React from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Booking } from '../api/types';
import { BookingTypeIcon } from './BookingTypeIcon';
import { bookingLabels } from '../theme/icons';
import { colors, radius, spacing, typography } from '../theme';
import { formatTime } from '../utils/format';
import { openBookingInMaps } from '../utils/openMaps';

export function BookingRow({
  booking,
  onEdit,
}: {
  booking: Booking;
  /** Long-press opens the editor when the user can change the trip. */
  onEdit?: () => void;
}) {
  async function handlePress() {
    const opened = await openBookingInMaps(booking);
    if (!opened) {
      Alert.alert(
        'No location',
        'Add a place to this booking so it can open in Google Maps.',
      );
    }
  }

  return (
    <Pressable
      onPress={handlePress}
      onLongPress={onEdit}
      delayLongPress={400}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.timeColumn}>
        <Text style={styles.time}>{booking.startsAt ? formatTime(booking.startsAt) : '--:--'}</Text>
        {!!booking.endsAt && booking.type !== 'HOTEL' && (
          <Text style={typography.caption}>{formatTime(booking.endsAt)}</Text>
        )}
      </View>

      <View style={styles.dotColumn}>
        <View style={styles.timelineDot} />
      </View>

      <BookingTypeIcon type={booking.type} size={20} />

      <View style={styles.body}>
        <Text style={typography.subheading} numberOfLines={2}>
          {booking.title}
        </Text>
        <Text style={typography.caption} numberOfLines={2}>
          {subtitle(booking)}
        </Text>
        {!!onEdit && (
          <Text style={styles.hint}>Tap for Maps · hold to edit</Text>
        )}
      </View>
    </Pressable>
  );
}

function subtitle(booking: Booking): string {
  const bits: string[] = [];
  if (booking.type === 'FLIGHT' || booking.type === 'TRAIN') {
    if (booking.vehicleNumber) {
      bits.push(booking.vehicleNumber);
    }
    if (booking.provider) {
      bits.push(booking.provider);
    }
  } else if (booking.place?.city) {
    bits.push(booking.place.city);
  }
  return bits.length ? bits.join(' · ') : bookingLabels[booking.type];
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    shadowColor: colors.cardShadow,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.85,
    shadowRadius: 18,
    elevation: 2,
  },
  rowPressed: { backgroundColor: colors.surfaceMuted },
  timeColumn: { width: 44, gap: 2 },
  time: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  dotColumn: { width: 12, alignItems: 'center', justifyContent: 'center' },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.sun,
  },
  body: { flex: 1, gap: 2 },
  hint: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
});