import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { tripsApi } from '../api/endpoints';
import { TripCard } from '../components/TripCard';
import { Button, EmptyState, ErrorNotice, Loading, PageTitle, Screen } from '../components/ui';
import type { TripsStackParams } from '../navigation/types';
import { usePageInsets } from '../layout';
import { spacing } from '../theme';

type Props = NativeStackScreenProps<TripsStackParams, 'MyTrips'>;

export function MyTripsScreen({ navigation }: Props) {
  const pageInsets = usePageInsets();
  const trips = useQuery({ queryKey: ['trips', 'mine'], queryFn: tripsApi.mine });

  return (
    <Screen style={styles.screen}>
      <FlatList
        data={trips.data ?? []}
        keyExtractor={(trip) => trip.id}
        contentContainerStyle={[styles.list, pageInsets]}
        refreshing={trips.isRefetching}
        onRefresh={() => trips.refetch()}
        ListHeaderComponent={
          <View style={styles.header}>
            <PageTitle>Your journeys</PageTitle>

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
  list: { paddingHorizontal: spacing.lg, gap: spacing.md },
  header: { gap: spacing.md, marginBottom: 0 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1 },
});
