import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { DEMO_MODE } from '../config';
import { colors, spacing, typography } from '../theme';

/** Small reminder that the app is using local fixtures, not the real API. */
export function DemoModeBanner() {
  if (!DEMO_MODE) {
    return null;
  }
  return (
    <View style={styles.banner} accessibilityRole="text">
      <Text style={styles.text}>Demo data — backend off</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.warningSoft,
    borderBottomWidth: 1,
    borderBottomColor: colors.warning,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  text: {
    ...typography.caption,
    color: colors.warning,
    fontWeight: '600',
  },
});