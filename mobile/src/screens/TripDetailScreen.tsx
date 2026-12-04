import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { bookingsApi, tripsApi } from '../api/endpoints';
import type { Booking, Place } from '../api/types';
import { BookingRow } from '../components/BookingRow';
import { LeafletMap, MapLine, MapMarker } from '../components/LeafletMap';
import { Badge, Button, EmptyState, ErrorNotice, Loading, Screen } from '../components/ui';
import type { TripScreensParams } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';
import { bookingLabels, iconMuted } from '../theme/icons';
import { countryFlag, dayKey, formatDateRange, formatDay } from '../utils/format';

type Props = NativeStackScreenProps<TripScreensParams, 'TripDetail'>;
type Tab = 'itinerary' | 'map' | 'tips';

const TAB_LABELS: Record<Tab, string> = {
  itinerary: 'Itinerary',
  map: 'Map',
  tips: 'Tips',
};

export function TripDetailScreen({ route, navigation }: Props) {
  const { tripId } = route.params;
  const [tab, setTab] = useState<Tab>('itinerary');
  const queryClient = useQueryClient();

  const trip = useQuery({ queryKey: ['trip', tripId], queryFn: () => tripsApi.get(tripId) });
  const bookings = useQuery({
    queryKey: ['bookings', tripId],
    queryFn: () => bookingsApi.forTrip(tripId),
  });
  const tips = useQuery({
    queryKey: ['tips', tripId],
    queryFn: () => tripsApi.tips(tripId),
    enabled: tab === 'tips',
  });

  const canEdit = trip.data?.myRole === 'OWNER' || trip.data?.myRole === 'EDITOR';
  const canSaveCopy =
    !!trip.data && !canEdit && trip.data.visibility === 'PUBLIC' && trip.data.myRole == null;

  const saveCopy = useMutation({
    mutationFn: () => tripsApi.copy(tripId),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      queryClient.setQueryData(['trip', saved.id], saved);
      Alert.alert('Saved', 'This trip is now in My trips — you can edit your copy.', [
        {
          text: 'Open copy',
          onPress: () => {
            const parent = navigation.getParent();
            parent?.navigate('TripsTab', {
              screen: 'TripDetail',
              params: { tripId: saved.id },
            });
          },
        },
        { text: 'Stay here', style: 'cancel' },
      ]);
    },
    onError: (err) => {
      Alert.alert('Could not save', (err as Error).message);
    },
  });
  const days = useMemo(() => groupByDay(bookings.data ?? []), [bookings.data]);
  const { markers, lines } = useMemo(() => toMapData(bookings.data ?? []), [bookings.data]);

  if (trip.isLoading) {
    return (
      <Screen>
        <Loading label="Loading trip" />
      </Screen>
    );
  }

  if (trip.isError || !trip.data) {
    return (
      <Screen>
        <ErrorNotice
          message={(trip.error as Error)?.message ?? 'Trip not found'}
          onRetry={() => trip.refetch()}
        />
      </Screen>
    );
  }

  return (
    <Screen style={styles.screen}>
      <LinearGradient
        colors={[colors.sky, '#D4E4EE', colors.peach, colors.paper]}
        locations={[0, 0.35, 0.7, 1]}
        style={styles.header}
      >
        <Text style={typography.title}>{trip.data.title}</Text>
        <Text style={typography.caption}>
          {formatDateRange(trip.data.startDate, trip.data.endDate)}
        </Text>

        {!!trip.data.summary && (
          <Text style={styles.tripSummary}>{trip.data.summary}</Text>
        )}

        <View style={styles.badges}>
          <Badge label={`${trip.data.memberCount} travelling`} />
          {!canEdit && (
            <Badge label="Read only" color={colors.textMuted} background={colors.surfaceMuted} />
          )}
        </View>

        {canEdit && (
          <View style={styles.actions}>
            <Button
              title="Add activity"
              variant="secondary"
              onPress={() => navigation.navigate('AddBooking', { tripId })}
              style={styles.action}
            />
            <Button
              title="Share"
              variant="secondary"
              onPress={() => navigation.navigate('ShareTrip', { tripId })}
              style={styles.action}
            />
          </View>
        )}

        {canSaveCopy && (
          <Button
            title="Save to my trips"
            onPress={() => saveCopy.mutate()}
            loading={saveCopy.isPending}
          />
        )}

        <View style={styles.tabs}>
          {(Object.keys(TAB_LABELS) as Tab[]).map((value) => (
            <Pressable
              key={value}
              onPress={() => setTab(value)}
              style={[styles.tab, tab === value && styles.tabActive]}
            >
              <Text style={[styles.tabLabel, tab === value && styles.tabLabelActive]}>
                {TAB_LABELS[value]}
              </Text>
            </Pressable>
          ))}
        </View>
      </LinearGradient>

      {tab === 'tips' ? (
        <ScrollView contentContainerStyle={styles.itinerary}>
          {tips.isLoading && <Loading label="Working out what to watch for" />}

          {tips.data?.reminders.map((reminder) => (
            <View key={reminder} style={styles.reminder}>
              <Text style={styles.reminderIcon}>{'\u{1F4A1}'}</Text>
              <Text style={[typography.body, styles.reminderText]}>{reminder}</Text>
            </View>
          ))}

          {tips.data?.countries.map((country) => (
            <View key={country.countryCode} style={styles.tipCard}>
              <Text style={typography.heading}>
                {countryFlag(country.countryCode)} {country.countryName}
              </Text>

              {!!country.tipping && <TipLine label="Tipping" value={country.tipping} />}
              {!!country.currency && <TipLine label="Currency" value={country.currency} />}
              {!!country.plugs && <TipLine label="Plugs" value={country.plugs} />}
              {!!country.drivingSide && (
                <TipLine label="Driving" value={`on the ${country.drivingSide}`} />
              )}
              {!!country.emergencyNumber && (
                <TipLine label="Emergency" value={country.emergencyNumber} />
              )}

              {country.tips.map((tip) => (
                <Text key={tip} style={[typography.body, styles.tipBullet]}>
                  {'\u00b7 '}
                  {tip}
                </Text>
              ))}
            </View>
          ))}
        </ScrollView>
      ) : tab === 'map' ? (
        <View style={styles.mapWrapper}>
          {markers.length === 0 ? (
            <EmptyState
              icon={'\u{1F5FA}'}
              title="Nothing to map yet"
              message="Bookings show up here as soon as they have a location."
            />
          ) : (
            <LeafletMap markers={markers} lines={lines} style={styles.map} />
          )}
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.itinerary}>
          {bookings.isLoading && <Loading />}

          {!bookings.isLoading && days.length === 0 && (
            <EmptyState
              icon={'\u{1F4C5}'}
              title="The itinerary is empty"
              message={
                canEdit
                  ? 'Import a ticket or add a booking by hand to get started.'
                  : 'Nothing has been added to this trip yet.'
              }
            />
          )}

          {days.map((day) => (
            <View key={day.key} style={styles.day}>
              <Text style={styles.dayHeading}>{day.label}</Text>
              {day.bookings.map((booking) => (
                <BookingRow
                  key={booking.id}
                  booking={booking}
                  onEdit={
                    canEdit
                      ? () =>
                          navigation.navigate('EditBooking', {
                            tripId,
                            bookingId: booking.id,
                          })
                      : undefined
                  }
                />
              ))}
            </View>
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}

function TipLine({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.tipLine}>
      <Text style={styles.tipLabel}>{label}</Text>
      <Text style={[typography.body, styles.tipValue]}>{value}</Text>
    </View>
  );
}

function groupByDay(bookings: Booking[]) {
  const undated = bookings.filter((booking) => !booking.startsAt);
  const groups = new Map<string, Booking[]>();

  bookings
    .filter((booking) => booking.startsAt)
    .forEach((booking) => {
      const key = dayKey(booking.startsAt!);
      const existing = groups.get(key);
      if (existing) {
        existing.push(booking);
      } else {
        groups.set(key, [booking]);
      }
    });

  const days = [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, items]) => ({
      key,
      label: formatDay(items[0].startsAt!),
      bookings: items,
    }));

  if (undated.length) {
    days.push({ key: 'undated', label: 'No date yet', bookings: undated });
  }
  return days;
}

function toMapData(bookings: Booking[]): { markers: MapMarker[]; lines: MapLine[] } {
  const markers: MapMarker[] = [];
  const lines: MapLine[] = [];
  let stop = 0;

  const ordered = [...bookings].sort((a, b) =>
    (a.startsAt ?? '').localeCompare(b.startsAt ?? ''),
  );

  ordered.forEach((booking) => {
    const label = bookingLabels[booking.type];
    const destination = booking.place;
    const origin = booking.origin;

    if (hasCoordinates(origin)) {
      stop += 1;
      markers.push({
        id: `${booking.id}-from`,
        latitude: origin.latitude!,
        longitude: origin.longitude!,
        title: origin.name ?? origin.city ?? 'Departure',
        subtitle: `Departure \u00b7 ${booking.title}`,
        glyph: String(stop),
        color: iconMuted,
      });
    }

    if (hasCoordinates(destination)) {
      stop += 1;
      markers.push({
        id: booking.id,
        latitude: destination.latitude!,
        longitude: destination.longitude!,
        title: booking.title,
        subtitle: [label, destination.city].filter(Boolean).join(' \u00b7 '),
        glyph: String(stop),
        color: iconMuted,
      });
    }

    if (hasCoordinates(origin) && hasCoordinates(destination)) {
      lines.push({
        from: { latitude: origin.latitude!, longitude: origin.longitude! },
        to: { latitude: destination.latitude!, longitude: destination.longitude! },
        color: iconMuted,
      });
    }
  });

  return { markers, lines };
}

function hasCoordinates(place?: Place): place is Place {
  return !!place && place.latitude !== undefined && place.longitude !== undefined;
}

const styles = StyleSheet.create({
  screen: { padding: 0 },
  header: {
    padding: spacing.lg,
    gap: spacing.sm,
    paddingBottom: spacing.xl,
    marginBottom: spacing.xs,
  },
  tripSummary: { ...typography.body, color: colors.textMuted },
  badges: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: 'rgba(242, 163, 94, 0.12)',
    borderRadius: radius.pill,
    padding: 4,
    marginTop: spacing.xs,
  },
  tab: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderRadius: radius.pill },
  tabActive: {
    backgroundColor: colors.surface,
    shadowColor: colors.cardShadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 2,
  },
  tabLabel: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  tabLabelActive: { color: colors.text },
  itinerary: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxl },
  day: { gap: spacing.sm },
  dayHeading: { ...typography.label, color: colors.text, letterSpacing: 0.3 },
  mapWrapper: { flex: 1, padding: spacing.lg },
  map: { flex: 1 },
  reminder: {
    flexDirection: 'row',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.warningSoft,
  },
  reminderIcon: { fontSize: 18 },
  reminderText: { flex: 1 },
  tipCard: {
    gap: spacing.sm,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tipLine: { flexDirection: 'row', gap: spacing.md },
  tipLabel: { ...typography.label, width: 86 },
  tipValue: { flex: 1 },
  tipBullet: { color: colors.textMuted },
});
