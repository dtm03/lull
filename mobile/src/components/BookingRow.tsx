import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Booking } from '../api/types';
import { bookingVisuals, colors, radius, spacing, typography } from '../theme';
import { formatMoney, formatTime } from '../utils/format';

export function BookingRow({
  booking,
  onPress,
}: {
  booking: Booking;
  onPress?: () => void;
}) {
  const visual = bookingVisuals[booking.type];
  const price = formatMoney(booking.priceAmount, booking.priceCurrency);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, pressed && onPress && styles.rowPressed]}
    >
      <View style={styles.timeColumn}>
        <Text style={styles.time}>{booking.startsAt ? formatTime(booking.startsAt) : '--:--'}</Text>
        {!!booking.endsAt && booking.type !== 'HOTEL' && (
          <Text style={typography.caption}>{formatTime(booking.endsAt)}</Text>
        )}
      </View>

      <View style={[styles.marker, { backgroundColor: visual.color }]}>
        <Text style={styles.markerIcon}>{visual.icon}</Text>
      </View>

      <View style={styles.body}>
        <Text style={typography.subheading} numberOfLines={2}>
          {booking.title}
        </Text>
        <Text style={typography.caption} numberOfLines={2}>
          {describe(booking)}
        </Text>
        {!!price && <Text style={styles.price}>{price}</Text>}
      </View>
    </Pressable>
  );
}

function describe(booking: Booking): string {
  const bits: string[] = [];

  if (booking.type === 'FLIGHT' || booking.type === 'TRAIN') {
    if (booking.vehicleNumber) {
      bits.push(booking.vehicleNumber);
    }
    if (booking.provider && booking.provider !== booking.vehicleNumber) {
      bits.push(booking.provider);
    }
    if (booking.seat) {
      bits.push(`seat ${booking.seat}`);
    }
  } else {
    if (booking.place?.city) {
      bits.push(booking.place.city);
    }
    if (booking.provider) {
      bits.push(booking.provider);
    }
  }

  if (booking.confirmationCode) {
    bits.push(booking.confirmationCode);
  }
  return bits.length ? bits.join(' \u00b7 ') : bookingVisuals[booking.type].label;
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
  },
  markerIcon: { fontSize: 16 },
  body: { flex: 1, gap: 2 },
  price: { fontSize: 13, fontWeight: '600', color: colors.primary },
});
