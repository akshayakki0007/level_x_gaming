/** Colours, radii and fonts from the admin app spec (Section 4). */
export const colors = {
  bg: '#070a14',
  bg2: '#0d1324',
  card: '#111830',
  card2: '#162040',
  line: 'rgba(255,255,255,0.10)',
  primary: '#2563eb',
  primaryLight: '#60a5fa',
  gold: '#fbbf24',
  green: '#4ade80',
  greenDark: '#16a34a',
  amber: '#fbbf24',
  red: '#ef4444',
  text: '#ffffff',
  muted: '#aab3c9',
  dim: '#7d87a3',
} as const;

export const radius = { card: 16, input: 10 } as const;

export const fonts = {
  heading: 'ChakraPetch_600SemiBold',
  headingBold: 'ChakraPetch_700Bold',
  body: 'Exo2_400Regular',
  bodyMedium: 'Exo2_500Medium',
  bodyBold: 'Exo2_700Bold',
} as const;

/** Numbers and timers: tabular figures so they don't jump as they tick. */
export const tabular = { fontVariant: ['tabular-nums' as const] };

export const TOUCH = 44;
