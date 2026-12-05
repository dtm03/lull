import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../theme';

/** Sky blue at the top, warm peach wash at the bottom — orange stays for buttons. */
export const LULL_GRADIENT = [colors.sky, colors.peach, colors.paper] as const;

export function LullBackground({ style }: { style?: ViewStyle }) {
  return (
    <View style={[styles.base, style]}>
      <LinearGradient
        colors={[...LULL_GRADIENT]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.paper,
  },
});