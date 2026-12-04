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

      <View style={styles.marker}>
        <BookingTypeIcon type={booking.type} size={22} />
      </View>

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
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  rowPressed: { backgroundColor: colors.surfaceMuted },
  timeColumn: { width: 46, gap: 2 },
  time: { fontSize: 15, fontWeight: '700', color: colors.text },
  marker: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceMuted,
  },
  body: { flex: 1, gap: 2 },
  hint: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
});