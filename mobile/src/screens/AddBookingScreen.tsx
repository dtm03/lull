import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ApiError } from '../api/client';
import { api } from '../api/client';
import { bookingsApi } from '../api/endpoints';
import type { BookingType, Place } from '../api/types';
import { Button, Card, Field, Screen } from '../components/ui';
import type { TripsStackParams } from '../navigation/types';
import { bookingVisuals, colors, radius, spacing, typography } from '../theme';
import { countryFlag } from '../utils/format';

type Props = NativeStackScreenProps<TripsStackParams, 'AddBooking'>;

const TYPES: BookingType[] = [
  'FLIGHT',
  'HOTEL',
  'ACTIVITY',
  'RESTAURANT',
  'TRAIN',
  'TRANSPORT',
  'OTHER',
];

export function AddBookingScreen({ route, navigation }: Props) {
  const { tripId } = route.params;
  const queryClient = useQueryClient();

  const [type, setType] = useState<BookingType>('ACTIVITY');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [endDate, setEndDate] = useState('');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [notes, setNotes] = useState('');
  const [placeQuery, setPlaceQuery] = useState('');
  const [place, setPlace] = useState<Place | null>(null);
  const [error, setError] = useState<string | null>(null);

  const places = useQuery({
    queryKey: ['places', placeQuery],
    queryFn: () => api<Place[]>(`/api/geo/places?q=${encodeURIComponent(placeQuery)}`),
    enabled: placeQuery.trim().length >= 2 && !place,
  });

  const create = useMutation({
    mutationFn: () =>
      bookingsApi.create(tripId, {
        type,
        title: title.trim(),
        notes: notes.trim() || undefined,
        startsAt: toInstant(date, time || defaultTimeFor(type)),
        endsAt: endDate ? toInstant(endDate, '11:00') : undefined,
        place: place ?? undefined,
        priceAmount: price ? Number(price.replace(',', '.')) : undefined,
        priceCurrency: price ? currency.toUpperCase() : undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      navigation.goBack();
    },
    onError: (caught) =>
      setError(caught instanceof ApiError ? caught.message : 'Could not save the booking'),
  });

  return (
    <Screen scroll>
      <View style={styles.typeRow}>
        {TYPES.map((candidate) => {
          const visual = bookingVisuals[candidate];
          const selected = candidate === type;
          return (
            <Pressable
              key={candidate}
              onPress={() => setType(candidate)}
              style={[
                styles.typeChip,
                selected && { backgroundColor: visual.color, borderColor: visual.color },
              ]}
            >
              <Text style={[styles.typeLabel, selected && styles.typeLabelSelected]}>
                {visual.icon} {visual.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Field
        label="What is it?"
        value={title}
        onChangeText={setTitle}
        placeholder={type === 'RESTAURANT' ? 'Dinner at Tickets' : 'Sagrada Familia tour'}
      />

      <View style={styles.row}>
        <Field
          label="Date"
          value={date}
          onChangeText={setDate}
          placeholder="2026-04-13"
          autoCapitalize="none"
          style={styles.flex}
        />
        <Field
          label="Time"
          value={time}
          onChangeText={setTime}
          placeholder={defaultTimeFor(type)}
          autoCapitalize="none"
          style={styles.flex}
        />
      </View>

      {type === 'HOTEL' && (
        <Field
          label="Check out"
          value={endDate}
          onChangeText={setEndDate}
          placeholder="2026-04-19"
          autoCapitalize="none"
        />
      )}

      {place ? (
        <Card style={styles.selectedPlace}>
          <Text style={typography.subheading}>
            {countryFlag(place.countryCode)} {place.city}
          </Text>
          <Text style={typography.caption}>{place.name}</Text>
          <Button
            title="Change place"
            variant="ghost"
            onPress={() => {
              setPlace(null);
              setPlaceQuery('');
            }}
          />
        </Card>
      ) : (
        <View style={styles.placeSearch}>
          <Field
            label="Where?"
            value={placeQuery}
            onChangeText={setPlaceQuery}
            placeholder="Barcelona, or BCN"
            hint="Pick a place so it shows up on the trip map."
          />
          {places.data?.map((candidate) => (
            <Pressable
              key={`${candidate.iataCode}-${candidate.city}`}
              onPress={() => setPlace(candidate)}
              style={({ pressed }) => [styles.placeOption, pressed && styles.placeOptionPressed]}
            >
              <Text style={typography.body}>
                {countryFlag(candidate.countryCode)} {candidate.city}
              </Text>
              <Text style={typography.caption}>{candidate.name}</Text>
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.row}>
        <Field
          label="Price"
          value={price}
          onChangeText={setPrice}
          placeholder="42.50"
          keyboardType="decimal-pad"
          style={styles.flex}
        />
        <Field
          label="Currency"
          value={currency}
          onChangeText={setCurrency}
          placeholder="EUR"
          autoCapitalize="characters"
          maxLength={3}
          style={styles.flex}
        />
      </View>

      <Field
        label="Notes"
        value={notes}
        onChangeText={setNotes}
        placeholder="Meeting point, dress code, anything else"
        multiline
        numberOfLines={3}
        style={styles.multiline}
      />

      {!!error && <Text style={styles.error}>{error}</Text>}

      <Button
        title="Add to trip"
        onPress={() => {
          setError(null);
          create.mutate();
        }}
        loading={create.isPending}
        disabled={!title.trim()}
      />
    </Screen>
  );
}

/**
 * Builds the instant the API expects. Times entered here are treated the same way as times read
 * off a ticket: wall-clock at the destination, carried as UTC so they display unchanged.
 */
function toInstant(date: string, time: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
    return undefined;
  }
  const normalizedTime = /^\d{1,2}:\d{2}$/.test(time.trim()) ? time.trim() : '12:00';
  const [hours, minutes] = normalizedTime.split(':');
  return `${date.trim()}T${hours.padStart(2, '0')}:${minutes}:00Z`;
}

function defaultTimeFor(type: BookingType): string {
  switch (type) {
    case 'HOTEL':
      return '15:00';
    case 'RESTAURANT':
      return '19:30';
    default:
      return '10:00';
  }
}

const styles = StyleSheet.create({
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  typeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  typeLabel: { fontSize: 13, fontWeight: '600', color: colors.text },
  typeLabelSelected: { color: colors.textInverse },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  multiline: { minHeight: 76, textAlignVertical: 'top' },
  placeSearch: { gap: spacing.sm },
  placeOption: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  placeOptionPressed: { backgroundColor: colors.surfaceMuted },
  selectedPlace: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  error: { color: colors.danger, fontSize: 14 },
});
