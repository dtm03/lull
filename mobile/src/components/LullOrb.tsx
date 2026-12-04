import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../theme';

/** Soft orange orb with optional glow rings — matches the lull brand mark. */
export function LullOrb({
  size = 14,
  glow = false,
  style,
}: {
  size?: number;
  glow?: boolean;
  style?: ViewStyle;
}) {
  const ring = (scale: number, opacity: number) => ({
    width: size * scale,
    height: size * scale,
    borderRadius: (size * scale) / 2,
    backgroundColor: colors.sun,
    opacity,
    position: 'absolute' as const,
  });

  return (
    <View style={[styles.wrap, { width: size, height: size }, style]}>
      {glow && (
        <>
          <View style={ring(2.9, 0.1)} />
          <View style={ring(2.15, 0.18)} />
        </>
      )}
      <LinearGradient
        colors={['#FCE2BF', colors.sun]}
        start={{ x: 0.5, y: 0.15 }}
        end={{ x: 0.5, y: 1 }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center' },
});