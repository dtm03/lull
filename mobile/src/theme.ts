export const colors = {
  background: '#F6F7F9',
  surface: '#FFFFFF',
  surfaceMuted: '#EFF1F4',
  border: '#E3E6EB',
  text: '#111827',
  textMuted: '#6B7280',
  textInverse: '#FFFFFF',
  primary: '#0F766E',
  primaryDark: '#0B5A54',
  primarySoft: '#E0F2F0',
  accent: '#F97316',
  danger: '#DC2626',
  success: '#15803D',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const typography = {
  title: { fontSize: 28, fontWeight: '700' as const, color: colors.text },
  heading: { fontSize: 20, fontWeight: '700' as const, color: colors.text },
  subheading: { fontSize: 16, fontWeight: '600' as const, color: colors.text },
  body: { fontSize: 15, fontWeight: '400' as const, color: colors.text },
  caption: { fontSize: 13, fontWeight: '400' as const, color: colors.textMuted },
  label: { fontSize: 12, fontWeight: '600' as const, color: colors.textMuted },
} as const;

/** Each booking type gets its own colour and glyph so the itinerary is scannable. */
export const bookingVisuals = {
  FLIGHT: { icon: '\u2708', color: '#2563EB', label: 'Flight' },
  TRAIN: { icon: '\u{1F686}', color: '#7C3AED', label: 'Train' },
  HOTEL: { icon: '\u{1F3E8}', color: '#0F766E', label: 'Stay' },
  ACTIVITY: { icon: '\u{1F3AF}', color: '#F97316', label: 'Activity' },
  RESTAURANT: { icon: '\u{1F37D}', color: '#DB2777', label: 'Restaurant' },
  TRANSPORT: { icon: '\u{1F699}', color: '#0891B2', label: 'Transport' },
  OTHER: { icon: '\u{1F4CC}', color: '#6B7280', label: 'Other' },
} as const;
