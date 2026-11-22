import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { tripsApi } from '../api/endpoints';
import { TripCard } from '../components/TripCard';
import { EmptyState, ErrorNotice, Loading, Screen } from '../components/ui';
import type { DiscoverStackParams } from '../navigation/types';
import { spacing, typography } from '../theme';

type Props = NativeStackScreenProps<DiscoverStackParams, 'Discover'>;

export function DiscoverScreen({ navigation }: Props) {
  const feed = useQuery({ queryKey: ['trips', 'discover'], queryFn: tripsApi.discover });

  return (
    <Screen style={styles.screen}>
      <FlatList
        data={feed.data ?? []}
        keyExtractor={(trip) => trip.id}
        contentContainerStyle={styles.list}
        refreshing={feed.isRefetching}
        onRefresh={() => feed.refetch()}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={typography.title}>Discover</Text>
            <Text style={typography.caption}>
              Trips other travellers have made public. Open one to see the itinerary they
              actually followed.
            </Text>
            {feed.isError && (
              <ErrorNotice
                message={(feed.error as Error).message}
                onRetry={() => feed.refetch()}
              />
            )}
          </View>
        }
        ListEmptyComponent={
          feed.isLoading ? (
            <Loading label="Looking for public trips" />
          ) : feed.isError ? undefined : (
            <EmptyState
              icon={'\u{1F9ED}'}
              title="No public trips yet"
              message="Set one of your own trips to public and it will show up here."
            />
          )
        }
        renderItem={({ item }) => (
          <TripCard
            trip={item}
            showOwner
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
  header: { gap: spacing.sm, marginBottom: spacing.xs },
});
