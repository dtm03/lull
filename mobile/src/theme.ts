/** Calm “lull” palette — warm paper, soft sky, peach wash, orange sun accent. */
export const colors = {
  paper: '#FBF3E7',
  sky: '#A9CCDD',
  sun: '#F2A35E',
  peach: '#F8D9BC',
  ink: '#3D3634',

  /** Solid fill behind the gradient (warm peach / paper). */
  background: '#FBF3E7',
  /** Eggshell cards and inputs (former page background). */
  surface: '#FBF3E7',
  surfaceMuted: '#F5EBDF',
  border: 'rgba(61, 54, 52, 0.11)',
  text: '#3D3634',
  textMuted: 'rgba(61, 54, 52, 0.64)',
  /** Warm gray on orange (sun) buttons — softer than ink, still readable. */
  onPrimary: '#6E6764',
  textInverse: '#6E6764',

  primary: '#F2A35E',
  primaryDark: '#D98B45',
  primarySoft: 'rgba(242, 163, 94, 0.22)',
  accent: '#A9CCDD',
  accentSoft: 'rgba(169, 204, 221, 0.45)',

  danger: '#C45C4A',
  success: '#5A8F6E',
  warning: '#B87A3D',
  warningSoft: 'rgba(248, 217, 188, 0.65)',

  sunGlow: 'rgba(242, 163, 94, 0.18)',
  sunGlowOuter: 'rgba(242, 163, 94, 0.1)',
  cardShadow: 'rgba(176, 110, 60, 0.12)',
} as const;

export const fontFamily = {
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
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
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

export const typography = {
  title: {
    fontSize: 28,
    fontFamily: fontFamily.bold,
    color: colors.text,
    letterSpacing: -0.5,
  },
  heading: {
    fontSize: 20,
    fontFamily: fontFamily.bold,
    color: colors.text,
    letterSpacing: -0.3,
  },
  subheading: {
    fontSize: 16,
    fontFamily: fontFamily.semibold,
    color: colors.text,
  },
  body: {
    fontSize: 15,
    fontFamily: fontFamily.regular,
    color: colors.text,
    lineHeight: 22,
  },
  caption: {
    fontSize: 13,
    fontFamily: fontFamily.regular,
    color: colors.textMuted,
    lineHeight: 20,
  },
  label: {
    fontSize: 13,
    fontFamily: fontFamily.semibold,
    color: colors.textMuted,
  },
  brand: {
    fontSize: 20,
    fontFamily: fontFamily.bold,
    color: colors.text,
    letterSpacing: -0.4,
  },
} as const;

/** Booking types use sky vs peach tones so the day reads at a glance. */
export const bookingVisuals = {
  FLIGHT: { icon: '\u2708', color: colors.ink, fill: '#B8D4E4', label: 'Flight' },
  TRAIN: { icon: '\u{1F686}', color: colors.ink, fill: '#B8D4E4', label: 'Train' },
  HOTEL: { icon: '\u{1F3E8}', color: colors.ink, fill: colors.peach, label: 'Stay' },
  ACTIVITY: { icon: '\u{1F3AF}', color: colors.ink, fill: '#F5C99A', label: 'Activity' },
  RESTAURANT: { icon: '\u{1F37D}', color: colors.ink, fill: colors.peach, label: 'Restaurant' },
  TRANSPORT: { icon: '\u{1F699}', color: colors.ink, fill: '#C5DCE8', label: 'Transport' },
  OTHER: { icon: '\u{1F4CC}', color: colors.textMuted, fill: colors.surfaceMuted, label: 'Other' },
} as const;