import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { bookingsApi, tripsApi } from '../api/endpoints';
import { CalmHero } from '../components/CalmHero';
import { TripCard } from '../components/TripCard';
import { Button, Card, EmptyState, ErrorNotice, Loading, Screen } from '../components/ui';
import type { TripsStackParams } from '../navigation/types';
import { colors, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<TripsStackParams, 'MyTrips'>;

export function MyTripsScreen({ navigation }: Props) {
  const trips = useQuery({ queryKey: ['trips', 'mine'], queryFn: tripsApi.mine });
  const inbox = useQuery({ queryKey: ['bookings', 'inbox'], queryFn: bookingsApi.inbox });

  const waiting = inbox.data?.length ?? 0;

  return (
    <Screen style={styles.screen}>
      <FlatList
        data={trips.data ?? []}
        keyExtractor={(trip) => trip.id}
        contentContainerStyle={styles.list}
        refreshing={trips.isRefetching}
        onRefresh={() => {
          trips.refetch();
          inbox.refetch();
        }}
        ListHeaderComponent={
          <View style={styles.header}>
            <CalmHero
              eyebrow="Your journeys"
              title="Where will you drift next?"
              subtitle="Every flight, stay, and plan — gently in one place."
            />

            <View style={styles.actions}>
              <Button
                title="New trip"
                onPress={() => navigation.navigate('CreateTrip')}
                style={styles.action}
              />
              <Button
                title="Import a ticket"
                variant="secondary"
                onPress={() => navigation.navigate('ImportTicket')}
                style={styles.action}
              />
            </View>

            {waiting > 0 && (
              <Card onPress={() => navigation.navigate('ImportTicket')} style={styles.inboxCard}>
                <Text style={typography.subheading}>
                  {waiting} imported {waiting === 1 ? 'booking' : 'bookings'} to file
                </Text>
                <Text style={typography.caption}>
                  Tap to see which trip each one belongs to.
                </Text>
              </Card>
            )}

            {trips.isError && (
              <ErrorNotice
                message={(trips.error as Error).message}
                onRetry={() => trips.refetch()}
              />
            )}
          </View>
        }
        ListEmptyComponent={
          trips.isLoading ? (
            <Loading label="Loading your trips" />
          ) : trips.isError ? undefined : (
            <EmptyState
              title="No trips yet"
              message="Create a trip, then import your flight and hotel confirmations into it."
            />
          )
        }
        renderItem={({ item }) => (
          <TripCard
            trip={item}
            onPress={() => navigation.navigate('TripDetail', { tripId: item.id })}
          />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 0 },
  list: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  header: { gap: spacing.md, marginBottom: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
  inboxCard: {
    backgroundColor: colors.primarySoft,
    borderColor: 'rgba(242, 163, 94, 0.45)',
  },
});
