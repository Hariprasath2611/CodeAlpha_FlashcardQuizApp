import { Colors, type ColorSchemeName, type ThemePalette } from '@/constants';

import { useColorScheme } from './useColorScheme';

export interface ThemeContextValue {
  readonly scheme: ColorSchemeName;
  readonly isDark: boolean;
  readonly colors: ThemePalette;
}

export function useTheme(): ThemeContextValue {
  const rawScheme = useColorScheme();
  const scheme: ColorSchemeName = rawScheme === 'dark' ? 'dark' : 'light';

  return {
    scheme,
    isDark: scheme === 'dark',
    colors: Colors[scheme],
  };
}
