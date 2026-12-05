import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { colors, spacing } from '../theme';
import { LullBackground } from './LullBackground';
import { ScreenBackButton } from './ui';

const BACK_ROW_HEIGHT = 40;

/** Full-bleed gradient, floating back chevron, scrollable body below the notch. */
export function FormScreenShell({
  topInset,
  onBack,
  children,
}: {
  topInset: number;
  onBack: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.root}>
      <LullBackground />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topInset + BACK_ROW_HEIGHT },
        ]}
      >
        {children}
      </ScrollView>
      <View style={[styles.backOverlay, { top: topInset }]} pointerEvents="box-none">
        <ScreenBackButton onPress={onBack} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  backOverlay: {
    position: 'absolute',
    left: spacing.lg - 4,
    zIndex: 10,
  },
});