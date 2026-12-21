export const Colors = {
  light: {
    background: '#F7F8FC',
    surface: '#FFFFFF',
    surfaceMuted: '#EEF1F8',
    border: '#DFE4F0',
    text: '#111827',
    textSecondary: '#4B5563',
    textMuted: '#6B7280',
    primary: '#3B5BDB',
    primaryPressed: '#2F4AC0',
    primaryText: '#FFFFFF',
    primarySoft: '#EBF0FF',
    primarySoftText: '#2A43A6',
    danger: '#C92A2A',
    dangerPressed: '#A61E1E',
    dangerSoft: '#FFF0F0',
    dangerSoftText: '#A61E1E',
    successSoft: '#EBFBEE',
    successSoftText: '#2B8A3E',
    warningSoft: '#FFF4E6',
    warningSoftText: '#C25E00',
  },
  dark: {
    background: '#0E1117',
    surface: '#161B24',
    surfaceMuted: '#1E2532',
    border: '#2B3445',
    text: '#F3F4F6',
    textSecondary: '#CBD5E1',
    textMuted: '#94A3B8',
    primary: '#6384FF',
    primaryPressed: '#4E70F0',
    primaryText: '#0B1020',
    primarySoft: '#1D2742',
    primarySoftText: '#AFC2FF',
    danger: '#FF6B6B',
    dangerPressed: '#FA5252',
    dangerSoft: '#351B20',
    dangerSoftText: '#FFA8A8',
    successSoft: '#14291C',
    successSoftText: '#8CE99A',
    warningSoft: '#332414',
    warningSoftText: '#FFD8A8',
  },
} as const;

export type ColorSchemeName = keyof typeof Colors;
export type ThemePalette = (typeof Colors)[ColorSchemeName];

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

export const Typography = {
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600' as const,
    letterSpacing: 0.6,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '400' as const,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400' as const,
  },
  bodyStrong: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '600' as const,
  },
  subtitle: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600' as const,
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
  },
} as const;
