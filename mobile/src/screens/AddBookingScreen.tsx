import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ApiError } from '../api/client';
import { bookingsApi, placesApi } from '../api/endpoints';
import type { BookingType, Place } from '../api/types';
import { BookingTypeIcon } from '../components/BookingTypeIcon';
import { DateTimeFields } from '../components/DateTimeFields';
import { Button, Card, Field, Loading, Screen } from '../components/ui';
import type { TripScreensParams } from '../navigation/types';
import { bookingLabels, iconMuted } from '../theme/icons';
import { colors, radius, spacing, typography } from '../theme';
import { countryFlag } from '../utils/format';

type AddProps = NativeStackScreenProps<TripScreensParams, 'AddBooking'>;
type EditProps = NativeStackScreenProps<TripScreensParams, 'EditBooking'>;
type Props = AddProps | EditProps;

const TYPES: BookingType[] = [
  'FLIGHT',
  'HOTEL',
  'ACTIVITY',
  'RESTAURANT',
  'TRAIN',
  'TRANSPORT',
  'OTHER',
];

export function AddBookingScreen(props: AddProps) {
  return <BookingEditor {...props} />;
}

export function EditBookingScreen(props: EditProps) {
  return <BookingEditor {...props} />;
}

function BookingEditor({ route, navigation }: Props) {
  const { tripId } = route.params;
  const bookingId = 'bookingId' in route.params ? route.params.bookingId : undefined;
  const isEdit = !!bookingId;
  const queryClient = useQueryClient();

  const existing = useQuery({
    queryKey: ['booking', bookingId],
    queryFn: () => bookingsApi.get(bookingId!),
    enabled: isEdit,
  });

  const [type, setType] = useState<BookingType>('ACTIVITY');
  const [title, setTitle] = useState('');
  const [startsAt, setStartsAt] = useState<string | undefined>();
  const [endsAt, setEndsAt] = useState<string | undefined>();
  const [placeQuery, setPlaceQuery] = useState('');
  const [place, setPlace] = useState<Place | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(!isEdit);

  useEffect(() => {
    if (!existing.data || hydrated) {
      return;
    }
    const b = existing.data;
    setType(b.type);
    setTitle(b.title);
    setStartsAt(b.startsAt);
    setEndsAt(b.endsAt);
    setPlace(b.place ?? null);
    setHydrated(true);
  }, [existing.data, hydrated]);

  const places = useQuery({
    queryKey: ['places', placeQuery],
    queryFn: () => placesApi.search(placeQuery),
    enabled: placeQuery.trim().length >= 2 && !place,
  });

  const save = useMutation({
    mutationFn: () => {
      const payload = {
        type,
        title: title.trim(),
        startsAt,
        endsAt: type === 'HOTEL' ? endsAt : undefined,
        place: place ?? undefined,
      };
      return isEdit
        ? bookingsApi.update(bookingId!, payload)
        : bookingsApi.create(tripId, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      navigation.goBack();
    },
    onError: (caught) =>
      setError(caught instanceof ApiError ? caught.message : 'Could not save'),
  });

  if (isEdit && existing.isLoading) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <View style={styles.typeRow}>
        {TYPES.map((candidate) => {
          const selected = candidate === type;
          return (
            <Pressable
              key={candidate}
              onPress={() => setType(candidate)}
              style={[styles.typeChip, selected && styles.typeChipSelected]}
            >
              <BookingTypeIcon type={candidate} size={18} />
              <Text style={[styles.typeLabel, selected && styles.typeLabelSelected]}>
                {bookingLabels[candidate]}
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

      <DateTimeFields
        startsAt={startsAt}
        endsAt={endsAt}
        showEndDate={type === 'HOTEL'}
        onChange={({ startsAt: start, endsAt: end }) => {
          if (start != null) {
            setStartsAt(start);
          }
          if (end !== undefined) {
            setEndsAt(end);
          }
        }}
      />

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
            hint="Search cities and venues (OpenStreetMap — free, opens in Google Maps)."
          />
          {places.isFetching && (
            <Text style={typography.caption}>Looking up places…</Text>
          )}
          {places.data?.map((candidate) => (
            <Pressable
              key={`${candidate.latitude}-${candidate.longitude}-${candidate.name}`}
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

      {!!error && <Text style={styles.error}>{error}</Text>}

      <Button
        title={isEdit ? 'Save changes' : 'Add to trip'}
        onPress={() => {
          setError(null);
          save.mutate();
        }}
        loading={save.isPending}
        disabled={!title.trim() || !startsAt}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  typeChipSelected: {
    borderColor: iconMuted,
    backgroundColor: colors.surfaceMuted,
  },
  typeLabel: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  typeLabelSelected: { color: colors.text },
  placeSearch: { gap: spacing.sm },
  placeOption: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  placeOptionPressed: { backgroundColor: colors.surfaceMuted },
  selectedPlace: { borderColor: colors.border },
  error: { color: colors.danger, fontSize: 14 },
});