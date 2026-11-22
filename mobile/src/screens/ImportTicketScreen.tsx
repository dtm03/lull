import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as DocumentPicker from 'expo-document-picker';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ApiError } from '../api/client';
import { bookingsApi, importsApi, tripsApi } from '../api/endpoints';
import type { Booking, ImportResponse, Trip, TripSuggestion } from '../api/types';
import { BookingRow } from '../components/BookingRow';
import { Badge, Button, Card, EmptyState, Field, Loading, Screen } from '../components/ui';
import type { TripsStackParams } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<TripsStackParams, 'ImportTicket'>;

export function ImportTicketScreen({ navigation }: Props) {
  const queryClient = useQueryClient();
  const [pasted, setPasted] = useState('');
  const [lastImport, setLastImport] = useState<ImportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inbox = useQuery({ queryKey: ['bookings', 'inbox'], queryFn: bookingsApi.inbox });
  const trips = useQuery({ queryKey: ['trips', 'mine'], queryFn: tripsApi.mine });

  function afterImport(response: ImportResponse) {
    setLastImport(response);
    setError(null);
    setPasted('');
    queryClient.invalidateQueries({ queryKey: ['bookings'] });
  }

  function handleFailure(caught: unknown) {
    setError(
      caught instanceof ApiError ? caught.message : 'The import failed. Is the backend running?',
    );
  }

  const uploadFile = useMutation({
    mutationFn: async () => {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'text/calendar', 'text/plain', 'message/rfc822', 'image/*'],
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets?.length) {
        return null;
      }
      const asset = picked.assets[0];
      return importsApi.uploadFile({
        uri: asset.uri,
        name: asset.name ?? 'ticket',
        mimeType: asset.mimeType,
      });
    },
    onSuccess: (response) => {
      if (response) {
        afterImport(response);
      }
    },
    onError: handleFailure,
  });

  const importText = useMutation({
    mutationFn: () => importsApi.pasteText(pasted),
    onSuccess: afterImport,
    onError: handleFailure,
  });

  return (
    <Screen style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={typography.title}>Import a ticket</Text>
        <Text style={typography.caption}>
          Drop in a flight PDF, a hotel confirmation, a calendar invite or just paste the text of
          the email. The date and place decide which trip it is offered to.
        </Text>

        <Button
          title="Choose a file"
          onPress={() => uploadFile.mutate()}
          loading={uploadFile.isPending}
        />

        <Field
          label="Or paste the confirmation"
          value={pasted}
          onChangeText={setPasted}
          placeholder={'Flight LH 1130  Frankfurt (FRA) -> Barcelona (BCN)\n12 Apr 2026  14:35'}
          multiline
          numberOfLines={5}
          style={styles.multiline}
        />
        <Button
          title="Read this text"
          variant="secondary"
          onPress={() => importText.mutate()}
          loading={importText.isPending}
          disabled={pasted.trim().length < 10}
        />

        {!!error && <Text style={styles.error}>{error}</Text>}

        {lastImport && (
          <Card style={styles.resultCard}>
            <Text style={typography.subheading}>{lastImport.message}</Text>
            {lastImport.parseStatus === 'NEEDS_REVIEW' && (
              <Text style={typography.caption}>
                Some details were not clear. Check them, then file it onto a trip.
              </Text>
            )}
          </Card>
        )}

        <View style={styles.inboxSection}>
          <Text style={typography.heading}>Waiting to be filed</Text>

          {inbox.isLoading && <Loading />}

          {!inbox.isLoading && (inbox.data?.length ?? 0) === 0 && (
            <EmptyState
              icon={'\u2705'}
              title="Nothing waiting"
              message="Everything you have imported is already on a trip."
            />
          )}

          {inbox.data?.map((booking) => (
            <InboxItem
              key={booking.id}
              booking={booking}
              trips={trips.data ?? []}
              importedSuggestions={
                lastImport?.bookings.find((item) => item.booking.id === booking.id)?.suggestions
              }
              warnings={
                lastImport?.bookings.find((item) => item.booking.id === booking.id)?.warnings
              }
              confidence={
                lastImport?.bookings.find((item) => item.booking.id === booking.id)?.confidence
              }
              onFiled={(tripId) => navigation.navigate('TripDetail', { tripId })}
            />
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

function InboxItem({
  booking,
  trips,
  importedSuggestions,
  warnings,
  confidence,
  onFiled,
}: {
  booking: Booking;
  trips: Trip[];
  importedSuggestions?: TripSuggestion[];
  warnings?: string[];
  confidence?: number;
  onFiled: (tripId: string) => void;
}) {
  const queryClient = useQueryClient();
  const [showAllTrips, setShowAllTrips] = useState(false);

  // Suggestions arrive with a fresh import; for older inbox items they are fetched on demand.
  const fetched = useQuery({
    queryKey: ['suggestions', booking.id],
    queryFn: () => importsApi.suggestionsFor(booking.id),
    enabled: !importedSuggestions,
  });
  const suggestions = importedSuggestions ?? fetched.data ?? [];

  const fileIt = useMutation({
    mutationFn: (tripId: string) => bookingsApi.assignToTrip(booking.id, tripId),
    onSuccess: (_updated, tripId) => {
      queryClient.invalidateQueries({ queryKey: ['bookings'] });
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      onFiled(tripId);
    },
  });

  const discard = useMutation({
    mutationFn: () => bookingsApi.remove(booking.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['bookings'] }),
  });

  return (
    <Card style={styles.inboxItem}>
      <BookingRow booking={booking} />

      {confidence !== undefined && (
        <Badge
          label={`${confidence}% sure`}
          color={confidence >= 70 ? colors.success : colors.warning}
          background={confidence >= 70 ? '#DCFCE7' : colors.warningSoft}
        />
      )}

      {warnings?.map((warning) => (
        <Text key={warning} style={styles.warning}>
          {'\u26A0 '}
          {warning}
        </Text>
      ))}

      {suggestions.length > 0 && (
        <View style={styles.suggestions}>
          <Text style={typography.label}>SUGGESTED TRIP</Text>
          {suggestions.map((suggestion) => (
            <Pressable
              key={suggestion.tripId}
              onPress={() => fileIt.mutate(suggestion.tripId)}
              style={({ pressed }) => [styles.suggestion, pressed && styles.suggestionPressed]}
            >
              <View style={styles.suggestionText}>
                <Text style={typography.subheading}>{suggestion.tripTitle}</Text>
                <Text style={typography.caption}>{suggestion.reason}</Text>
              </View>
              <Text style={styles.score}>{suggestion.score}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {suggestions.length === 0 && !fetched.isLoading && (
        <Text style={typography.caption}>
          No trip matched this one. Pick one yourself, or add the date first.
        </Text>
      )}

      <Button
        title={showAllTrips ? 'Hide other trips' : 'File into another trip'}
        variant="ghost"
        onPress={() => setShowAllTrips((value) => !value)}
      />

      {showAllTrips && (
        <View style={styles.allTrips}>
          {trips.length === 0 && (
            <Text style={typography.caption}>You have no trips yet. Create one first.</Text>
          )}
          {trips.map((trip) => (
            <Button
              key={trip.id}
              title={trip.title}
              variant="secondary"
              onPress={() => fileIt.mutate(trip.id)}
            />
          ))}
        </View>
      )}

      <Button
        title="Discard this import"
        variant="ghost"
        onPress={() => discard.mutate()}
        loading={discard.isPending}
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 0 },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xxl },
  multiline: { minHeight: 110, textAlignVertical: 'top' },
  error: { color: colors.danger, fontSize: 14 },
  resultCard: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  inboxSection: { gap: spacing.md, marginTop: spacing.lg },
  inboxItem: { gap: spacing.sm },
  warning: { color: colors.warning, fontSize: 13 },
  suggestions: { gap: spacing.sm },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  suggestionPressed: { opacity: 0.75 },
  suggestionText: { flex: 1, gap: 2 },
  score: { fontSize: 18, fontWeight: '700', color: colors.primaryDark },
  allTrips: { gap: spacing.sm },
});
