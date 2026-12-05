import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import React, { useLayoutEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from '../api/client';
import { tripsApi } from '../api/endpoints';
import type { TripRole, TripVisibility } from '../api/types';
import { FormScreenShell } from '../components/FormScreenShell';
import { Badge, Button, Card, Field, Loading } from '../components/ui';
import { contentTopInset } from '../layout';
import type { TripsStackParams } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<TripsStackParams, 'ShareTrip'>;

const VISIBILITIES: { value: TripVisibility; label: string; hint: string }[] = [
  { value: 'PRIVATE', label: 'Private', hint: 'Only the travellers below' },
  { value: 'UNLISTED', label: 'By link', hint: 'Anyone given the trip link' },
  { value: 'PUBLIC', label: 'Public', hint: 'Listed in Discover for everyone' },
];

export function ShareTripScreen({ route, navigation }: Props) {
  const { tripId } = route.params;
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const topInset = contentTopInset(insets.top);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TripRole>('EDITOR');
  const [error, setError] = useState<string | null>(null);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: false,
      headerBackVisible: false,
    });
  }, [navigation]);

  const trip = useQuery({ queryKey: ['trip', tripId], queryFn: () => tripsApi.get(tripId) });
  const members = useQuery({
    queryKey: ['members', tripId],
    queryFn: () => tripsApi.members(tripId),
  });

  const invite = useMutation({
    mutationFn: () => tripsApi.addMember(tripId, email.trim(), role),
    onSuccess: () => {
      setEmail('');
      setError(null);
      queryClient.invalidateQueries({ queryKey: ['members', tripId] });
      queryClient.invalidateQueries({ queryKey: ['trip', tripId] });
    },
    onError: (caught) =>
      setError(caught instanceof ApiError ? caught.message : 'Could not add that person'),
  });

  const changeVisibility = useMutation({
    mutationFn: (visibility: TripVisibility) => tripsApi.update(tripId, { visibility }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trip', tripId] });
      queryClient.invalidateQueries({ queryKey: ['trips'] });
    },
  });

  const removeMember = useMutation({
    mutationFn: (userId: string) => tripsApi.removeMember(tripId, userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['members', tripId] }),
  });

  return (
    <FormScreenShell topInset={topInset} onBack={() => navigation.goBack()}>
      <Text style={typography.heading}>Who can see this trip</Text>
      <View style={styles.optionRow}>
        {VISIBILITIES.map((option) => {
          const selected = trip.data?.visibility === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => changeVisibility.mutate(option.value)}
              style={[styles.option, selected && styles.optionSelected]}
            >
              <Text style={[styles.optionLabel, selected && styles.optionLabelSelected]}>
                {option.label}
              </Text>
              <Text style={typography.caption}>{option.hint}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[typography.heading, styles.sectionSpacing]}>Invite a friend</Text>
      <Text style={typography.caption}>
        They need an account already, so they can see the trip the moment you add them.
      </Text>

      <Field
        label="Their email"
        value={email}
        onChangeText={setEmail}
        placeholder="friend@example.com"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
      />

      <View style={styles.optionRow}>
        {(['EDITOR', 'VIEWER'] as TripRole[]).map((candidate) => (
          <Pressable
            key={candidate}
            onPress={() => setRole(candidate)}
            style={[styles.option, role === candidate && styles.optionSelected]}
          >
            <Text style={[styles.optionLabel, role === candidate && styles.optionLabelSelected]}>
              {candidate === 'EDITOR' ? 'Can edit' : 'Can view'}
            </Text>
            <Text style={typography.caption}>
              {candidate === 'EDITOR' ? 'Add and change bookings' : 'Look but not touch'}
            </Text>
          </Pressable>
        ))}
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}

      <Button
        title="Add to trip"
        onPress={() => invite.mutate()}
        loading={invite.isPending}
        disabled={!email.includes('@')}
      />

      <Text style={[typography.heading, styles.sectionSpacing]}>Travellers</Text>
      {members.isLoading && <Loading />}
      {members.data?.map((member) => (
        <Card key={member.id} style={styles.member}>
          <View style={styles.memberText}>
            <Text style={typography.subheading}>{member.user.displayName}</Text>
            <Badge label={member.role} />
          </View>
          {member.role !== 'OWNER' && (
            <Button
              title="Remove"
              variant="ghost"
              onPress={() =>
                Alert.alert(
                  'Remove traveller',
                  `Take ${member.user.displayName} off this trip?`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    {
                      text: 'Remove',
                      style: 'destructive',
                      onPress: () => removeMember.mutate(member.user.id),
                    },
                  ],
                )
              }
            />
          )}
        </Card>
      ))}
    </FormScreenShell>
  );
}

const styles = StyleSheet.create({
  optionRow: { flexDirection: 'row', gap: spacing.sm },
  option: {
    flex: 1,
    padding: spacing.md,
    gap: 2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  optionSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  optionLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  optionLabelSelected: { color: colors.primaryDark },
  sectionSpacing: { marginTop: spacing.lg },
  member: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  memberText: { gap: spacing.xs },
  error: { color: colors.danger, fontSize: 14 },
});
