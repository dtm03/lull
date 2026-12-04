import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import React, { useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, typography } from '../theme';
import { formatDateOnly, formatTime } from '../utils/format';

function utcWallDate(iso?: string): Date {
  if (!iso) {
    return new Date();
  }
  const d = new Date(iso);
  return new Date(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    d.getUTCHours(),
    d.getUTCMinutes(),
  );
}

function toWallIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00Z`;
}

function dateOnlyIso(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

interface Props {
  startsAt?: string;
  endsAt?: string;
  showEndDate?: boolean;
  onChange: (next: { startsAt?: string; endsAt?: string }) => void;
}

export function DateTimeFields({ startsAt, endsAt, showEndDate, onChange }: Props) {
  const [mode, setMode] = useState<'date' | 'time' | 'endDate' | null>(null);
  const startDate = utcWallDate(startsAt);
  const endDate = endsAt ? utcWallDate(endsAt) : new Date(startDate);

  const open = (next: typeof mode) => {
    Keyboard.dismiss();
    setMode(next);
  };
  const close = () => setMode(null);

  function onPicker(event: DateTimePickerEvent, value?: Date) {
    if (Platform.OS === 'android') {
      close();
    }
    if (event.type === 'dismissed' || !value) {
      return;
    }
    if (mode === 'date') {
      const merged = new Date(
        value.getFullYear(),
        value.getMonth(),
        value.getDate(),
        startDate.getHours(),
        startDate.getMinutes(),
      );
      onChange({ startsAt: toWallIso(merged), endsAt });
    } else if (mode === 'time') {
      const merged = new Date(
        startDate.getFullYear(),
        startDate.getMonth(),
        startDate.getDate(),
        value.getHours(),
        value.getMinutes(),
      );
      onChange({ startsAt: toWallIso(merged), endsAt });
    } else if (mode === 'endDate') {
      const merged = new Date(value.getFullYear(), value.getMonth(), value.getDate(), 11, 0);
      onChange({ startsAt, endsAt: toWallIso(merged) });
    }
    if (Platform.OS === 'ios') {
      // iOS keeps picker open until backdrop tap; user closes via second tap on field.
    }
  }

  const displayDate = startsAt ? formatDateOnly(dateOnlyIso(startDate)) : 'Pick a date';
  const displayTime = startsAt ? formatTime(startsAt) : 'Pick a time';
  const displayEnd = endsAt ? formatDateOnly(dateOnlyIso(endDate)) : 'Pick check-out';

  return (
    <View style={styles.root}>
      <View style={styles.row}>
        <Pressable style={styles.cell} onPress={() => open('date')}>
          <Text style={typography.label}>DATE</Text>
          <Text style={styles.value}>{displayDate}</Text>
        </Pressable>
        <Pressable style={styles.cell} onPress={() => open('time')}>
          <Text style={typography.label}>TIME</Text>
          <Text style={styles.value}>{displayTime}</Text>
        </Pressable>
      </View>

      {showEndDate && (
        <Pressable style={styles.cellFull} onPress={() => open('endDate')}>
          <Text style={typography.label}>CHECK OUT</Text>
          <Text style={styles.value}>{displayEnd}</Text>
        </Pressable>
      )}

      {mode != null && (
        <View style={Platform.OS === 'ios' ? styles.iosPicker : undefined}>
          <DateTimePicker
            value={
              mode === 'endDate' ? endDate : mode === 'time' ? startDate : startDate
            }
            mode={mode === 'time' ? 'time' : 'date'}
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={onPicker}
          />
          {Platform.OS === 'ios' && (
            <Pressable onPress={close} style={styles.done}>
              <Text style={styles.doneLabel}>Done</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  cell: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  cellFull: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  value: { fontSize: 15, fontWeight: '600', color: colors.text },
  iosPicker: {
    marginTop: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
  },
  done: {
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  doneLabel: { fontSize: 15, fontWeight: '600', color: colors.primary },
});