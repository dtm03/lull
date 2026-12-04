import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { typography } from '../theme';
import { LullOrb } from './LullOrb';

export function BrandMark({
  size = 'md',
  showName = true,
  style,
}: {
  size?: 'sm' | 'md' | 'lg';
  showName?: boolean;
  style?: ViewStyle;
}) {
  const orbSize = size === 'sm' ? 12 : size === 'lg' ? 18 : 14;
  const nameStyle = size === 'lg' ? styles.nameLg : styles.name;

  return (
    <View style={[styles.row, style]} accessibilityRole="header">
      <LullOrb size={orbSize} glow={size !== 'sm'} />
      {showName && <Text style={nameStyle}>lull</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { ...typography.brand },
  nameLg: { ...typography.brand, fontSize: 26 },
});