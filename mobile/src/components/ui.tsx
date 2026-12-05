import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { colors, fontFamily, radius, spacing, typography } from '../theme';
import { LullBackground } from './LullBackground';

export function PageTitle({ children }: { children: string }) {
  return <Text style={typography.title}>{children}</Text>;
}

const HEADER_SIDE = 44;

/** Chevron back only — no stack header bar. */
export function ScreenBackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={12}
      style={backOnlyStyles.button}
      accessibilityRole="button"
      accessibilityLabel="Go back"
    >
      <Ionicons name="chevron-back" size={26} color={colors.ink} />
    </Pressable>
  );
}

const backOnlyStyles = StyleSheet.create({
  button: { alignSelf: 'flex-start', marginLeft: -4 },
});

/** Back (left), title (center), optional action (right) — one row under the notch. */
export function ScreenHeaderRow({
  title,
  onBack,
  right,
}: {
  title: string;
  onBack: () => void;
  right?: React.ReactNode;
}) {
  return (
    <View style={headerRowStyles.bar}>
      <Pressable
        onPress={onBack}
        style={headerRowStyles.side}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Go back"
      >
        <Ionicons name="chevron-back" size={26} color={colors.ink} />
      </Pressable>
      <Text style={headerRowStyles.title} numberOfLines={1}>
        {title}
      </Text>
      <View style={headerRowStyles.side}>{right}</View>
    </View>
  );
}

const headerRowStyles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: HEADER_SIDE,
    marginHorizontal: -spacing.xs,
  },
  side: {
    width: HEADER_SIDE,
    height: HEADER_SIDE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontFamily: fontFamily.semibold,
    color: colors.text,
    letterSpacing: -0.2,
  },
});

export function Screen({
  children,
  scroll = false,
  style,
  /** When true, only horizontal safe-area inset (e.g. trip detail under custom header). */
  immersive = false,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  style?: ViewStyle;
  immersive?: boolean;
}) {
  const content = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.screenContent, style]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.screenContent, styles.flex, style]}>{children}</View>
  );
  return (
    <View style={styles.screen}>
      <LullBackground />
      <View style={styles.safe}>{content}</View>
    </View>
  );
}

export function Card({
  children,
  style,
  onPress,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  onPress?: () => void;
}) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed, style]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'ghost' && styles.buttonGhost,
        variant === 'danger' && styles.buttonDanger,
        pressed && !isDisabled && styles.buttonPressed,
        isDisabled && styles.buttonDisabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' ? colors.onPrimary : colors.sun} />
      ) : (
        <Text
          style={[
            styles.buttonLabel,
            variant === 'primary' && styles.buttonLabelPrimary,
            (variant === 'secondary' || variant === 'ghost') && styles.buttonLabelDark,
            variant === 'danger' && styles.buttonLabelOnDanger,
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

export function Field({
  label,
  hint,
  error,
  ...inputProps
}: TextInputProps & { label: string; hint?: string; error?: string }) {
  return (
    <View style={styles.field}>
      <Text style={typography.label}>{label}</Text>
      <TextInput
        placeholderTextColor="rgba(61, 54, 52, 0.4)"
        {...inputProps}
        style={[styles.input, !!error && styles.inputError, inputProps.style]}
      />
      {!!error && <Text style={styles.errorText}>{error}</Text>}
      {!error && !!hint && <Text style={typography.caption}>{hint}</Text>}
    </View>
  );
}

export function Badge({
  label,
  color = colors.ink,
  background = colors.primarySoft,
}: {
  label: string;
  color?: string;
  background?: string;
}) {
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function EmptyState({
  icon,
  title,
  message,
  action,
}: {
  icon?: string;
  title: string;
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <View style={styles.empty}>
      {!!icon && <Text style={styles.emptyIcon}>{icon}</Text>}
      <Text style={[typography.subheading, styles.centerText]}>{title}</Text>
      <Text style={[typography.caption, styles.centerText]}>{message}</Text>
      {action}
    </View>
  );
}

export function Loading({ label }: { label?: string }) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.sun} />
      {!!label && <Text style={typography.caption}>{label}</Text>}
    </View>
  );
}

export function ErrorNotice({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.errorNotice}>
      <Text style={styles.errorNoticeText}>{message}</Text>
      {onRetry && <Button title="Try again" variant="secondary" onPress={onRetry} />}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  safe: { flex: 1 },
  screenContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: 0,
    gap: spacing.md,
    paddingBottom: spacing.md,
  },
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.cardShadow,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 3,
  },
  cardPressed: { backgroundColor: colors.surfaceMuted },
  button: {
    minHeight: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  buttonPrimary: {
    backgroundColor: colors.sun,
    shadowColor: colors.sun,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 2,
  },
  buttonSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonGhost: { backgroundColor: 'transparent' },
  buttonDanger: { backgroundColor: colors.danger },
  buttonPressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  buttonDisabled: { opacity: 0.55 },
  buttonLabel: {
    fontSize: 15,
    fontFamily: fontFamily.bold,
  },
  buttonLabelPrimary: { color: colors.onPrimary },
  buttonLabelDark: { color: colors.text },
  buttonLabelOnDanger: { color: '#FFF8F5' },
  field: { gap: spacing.sm },
  input: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.md,
    fontSize: 16,
    fontFamily: fontFamily.regular,
    color: colors.text,
  },
  inputError: { borderColor: colors.danger },
  errorText: { color: colors.danger, fontSize: 13, fontFamily: fontFamily.regular },
  badge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radius.pill,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 12, fontFamily: fontFamily.semibold },
  empty: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(242, 163, 94, 0.45)',
    backgroundColor: 'rgba(248, 217, 188, 0.22)',
  },
  emptyIcon: { fontSize: 32, marginBottom: spacing.xs },
  centerText: { textAlign: 'center' },
  loading: { padding: spacing.xl, alignItems: 'center', gap: spacing.sm },
  errorNotice: {
    backgroundColor: 'rgba(196, 92, 74, 0.12)',
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(196, 92, 74, 0.25)',
  },
  errorNoticeText: { color: colors.danger, fontSize: 14, fontFamily: fontFamily.regular },
});