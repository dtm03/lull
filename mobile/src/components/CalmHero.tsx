import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, radius, spacing, typography } from '../theme';
import { BrandMark } from './BrandMark';
import { LullOrb } from './LullOrb';

export function CalmHero({
  eyebrow,
  title,
  subtitle,
  style,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  style?: ViewStyle;
}) {
  return (
    <View style={[styles.shell, style]}>
      <LinearGradient
        colors={[colors.sky, '#C8DBE8', colors.peach, '#F4C99A']}
        locations={[0, 0.45, 0.82, 1]}
        style={styles.gradient}
      >
        <View style={styles.orbDecor} pointerEvents="none">
          <LullOrb size={112} glow />
        </View>
        <View style={styles.copy}>
          <BrandMark size="sm" />
          {!!eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
          <Text style={styles.title}>{title}</Text>
          {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    marginHorizontal: -spacing.lg,
    marginBottom: spacing.md,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    overflow: 'hidden',
  },
  gradient: {
    minHeight: 200,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl + 8,
    justifyContent: 'flex-end',
  },
  orbDecor: {
    position: 'absolute',
    right: '6%',
    bottom: -28,
  },
  copy: { gap: 8, maxWidth: '78%', zIndex: 1 },
  eyebrow: {
    marginTop: spacing.sm,
    fontSize: 13,
    fontFamily: typography.label.fontFamily,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: 'rgba(61, 54, 52, 0.6)',
  },
  title: {
    fontSize: 30,
    fontFamily: typography.heading.fontFamily,
    fontWeight: '600',
    letterSpacing: -0.8,
    lineHeight: 34,
    color: colors.ink,
  },
  subtitle: {
    ...typography.body,
    color: 'rgba(61, 54, 52, 0.74)',
  },
});