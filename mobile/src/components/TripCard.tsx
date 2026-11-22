import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Trip } from '../api/types';
import { colors, spacing, typography } from '../theme';
import { formatDateRange } from '../utils/format';
import { Badge, Card } from './ui';

const VISIBILITY_LABELS = {
  PRIVATE: { label: 'Private', color: colors.textMuted, background: colors.surfaceMuted },
  UNLISTED: { label: 'Shared by link', color: colors.warning, background: colors.warningSoft },
  PUBLIC: { label: 'Public', color: colors.primary, background: colors.primarySoft },
} as const;

export function TripCard({
  trip,
  onPress,
  showOwner = false,
}: {
  trip: Trip;
  onPress: () => void;
  showOwner?: boolean;
}) {
  const visibility = VISIBILITY_LABELS[trip.visibility];

  return (
    <Card onPress={onPress}>
      <View style={styles.titleRow}>
        <Text style={[typography.subheading, styles.title]} numberOfLines={2}>
          {trip.title}
        </Text>
        <Badge
          label={visibility.label}
          color={visibility.color}
          background={visibility.background}
        />
      </View>

      <Text style={typography.caption}>{formatDateRange(trip.startDate, trip.endDate)}</Text>

      {!!trip.summary && (
        <Text style={typography.body} numberOfLines={2}>
          {trip.summary}
        </Text>
      )}

      <View style={styles.metaRow}>
        {showOwner && <Text style={typography.caption}>by {trip.owner.displayName}</Text>}
        <Text style={typography.caption}>
          {trip.memberCount === 1 ? 'Just you' : `${trip.memberCount} travellers`}
        </Text>
        {trip.myRole === 'VIEWER' && <Text style={typography.caption}>Read only</Text>}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  title: { flex: 1 },
  metaRow: { flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap' },
});
