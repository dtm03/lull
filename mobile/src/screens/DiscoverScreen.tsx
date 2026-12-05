import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { tripsApi } from '../api/endpoints';
import { TripCard } from '../components/TripCard';
import { EmptyState, ErrorNotice, Loading, PageTitle, Screen } from '../components/ui';
import type { DiscoverStackParams } from '../navigation/types';
import { usePageInsets } from '../layout';
import { spacing } from '../theme';

type Props = NativeStackScreenProps<DiscoverStackParams, 'Discover'>;

export function DiscoverScreen({ navigation }: Props) {
  const pageInsets = usePageInsets();
  const feed = useQuery({ queryKey: ['trips', 'discover'], queryFn: tripsApi.discover });

  return (
    <Screen style={styles.screen}>
      <FlatList
        data={feed.data ?? []}
        keyExtractor={(trip) => trip.id}
        contentContainerStyle={[styles.list, pageInsets]}
        refreshing={feed.isRefetching}
        onRefresh={() => feed.refetch()}
        ListHeaderComponent={
          <View style={styles.header}>
            <PageTitle>Discover journeys</PageTitle>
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
  list: { paddingHorizontal: spacing.lg, gap: spacing.md },
  header: { gap: spacing.sm, marginBottom: 0 },
});
