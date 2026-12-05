import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import React, { useLayoutEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from '../api/client';
import { tripsApi } from '../api/endpoints';
import type { TripVisibility } from '../api/types';
import { FormScreenShell } from '../components/FormScreenShell';
import { Button, Field } from '../components/ui';
import { contentTopInset } from '../layout';
import type { TripsStackParams } from '../navigation/types';
import { colors, radius, spacing, typography } from '../theme';

type Props = NativeStackScreenProps<TripsStackParams, 'CreateTrip'>;

const VISIBILITY_OPTIONS: { value: TripVisibility; label: string; hint: string }[] = [
  { value: 'PRIVATE', label: 'Private', hint: 'Only people you invite' },
  { value: 'UNLISTED', label: 'By link', hint: 'Anyone with the link' },
  { value: 'PUBLIC', label: 'Public', hint: 'Shown in Discover' },
];

export function CreateTripScreen({ navigation }: Props) {
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const topInset = contentTopInset(insets.top);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerShown: false,
      headerBackVisible: false,
    });
  }, [navigation]);

  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [currency, setCurrency] = useState('EUR');
  const [visibility, setVisibility] = useState<TripVisibility>('PRIVATE');
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const create = useMutation({
    mutationFn: () =>
      tripsApi.create({
        title: title.trim(),
        summary: summary.trim() || undefined,
        startDate: startDate.trim() || undefined,
        endDate: endDate.trim() || undefined,
        baseCurrency: currency.trim().toUpperCase() || undefined,
        visibility,
      }),
    onSuccess: (trip) => {
      queryClient.invalidateQueries({ queryKey: ['trips'] });
      navigation.replace('TripDetail', { tripId: trip.id });
    },
    onError: (caught) => {
      if (caught instanceof ApiError) {
        setError(caught.message);
        setFieldErrors(caught.fieldErrors ?? {});
      } else {
        setError('Could not create the trip');
      }
    },
  });

  return (
    <FormScreenShell topInset={topInset} onBack={() => navigation.goBack()}>
      <Field
        label="Where are you going?"
        value={title}
        onChangeText={setTitle}
        placeholder="Barcelona spring break"
        error={fieldErrors.title}
      />

      <Field
        label="Notes"
        value={summary}
        onChangeText={setSummary}
        placeholder="Anything worth remembering about this trip"
        multiline
        numberOfLines={3}
        style={styles.multiline}
        error={fieldErrors.summary}
      />

      <View style={styles.dateRow}>
        <Field
          label="Start"
          value={startDate}
          onChangeText={setStartDate}
          placeholder="2026-04-10"
          autoCapitalize="none"
          style={styles.flex}
          error={fieldErrors.startDate}
        />
        <Field
          label="End"
          value={endDate}
          onChangeText={setEndDate}
          placeholder="2026-04-20"
          autoCapitalize="none"
          style={styles.flex}
          error={fieldErrors.endDate}
        />
      </View>
      <Text style={typography.caption}>
        Dates use the YYYY-MM-DD format. They are what lets imported tickets find this trip
        on their own, so they are worth filling in.
      </Text>

      <Field
        label="Currency"
        value={currency}
        onChangeText={setCurrency}
        placeholder="EUR"
        autoCapitalize="characters"
        maxLength={3}
        hint="Everything you spend is totalled in this currency."
        error={fieldErrors.baseCurrency}
      />

      <View style={styles.visibility}>
        <Text style={typography.label}>Who can see it</Text>
        <View style={styles.optionRow}>
          {VISIBILITY_OPTIONS.map((option) => {
            const selected = option.value === visibility;
            return (
              <Pressable
                key={option.value}
                onPress={() => setVisibility(option.value)}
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
      </View>

      {!!error && <Text style={styles.error}>{error}</Text>}

      <Button
        title="Create trip"
        onPress={() => {
          setError(null);
          setFieldErrors({});
          create.mutate();
        }}
        loading={create.isPending}
        disabled={!title.trim()}
      />
    </FormScreenShell>
  );
}

const styles = StyleSheet.create({
  multiline: { minHeight: 80, textAlignVertical: 'top' },
  dateRow: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  visibility: { gap: spacing.xs },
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
  optionSelected: {
    borderColor: 'rgba(242, 163, 94, 0.65)',
    backgroundColor: colors.primarySoft,
  },
  optionLabel: { fontSize: 14, fontWeight: '600', color: colors.text },
  optionLabelSelected: { color: colors.ink },
  error: { color: colors.danger, fontSize: 14 },
});