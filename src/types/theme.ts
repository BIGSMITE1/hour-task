import type { ThemeOverride, ThemePeriod } from './preferences';

export type ThemeColorScheme = 'light' | 'dark';

export type ThemeAtmosphereKind =
  | 'sunrise'
  | 'morning-sun'
  | 'noon-sun'
  | 'afternoon-glow'
  | 'sunset-horizon'
  | 'starry-night'
  | 'moonlit-midnight';

export interface ThemeCssTokens {
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  surface: string;
  surfaceElevated: string;
  surfaceBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  glowPrimary: string;
  glowSecondary: string;
  success: string;
  warning: string;
  danger: string;
}

export interface ThemeCanvasPalette {
  bgStops: readonly [string, string, string];
  textPrimary: string;
  textSecondary: string;
  glassStroke: string;
  glassFill: string;
  frameColor: string;
  sandLight: string;
  sandMain: string;
  sandShadow: string;
  accentGlow: string;
}

export interface ThemeDefinition {
  id: ThemePeriod;
  label: string;
  timeRangeLabel: string;
  colorScheme: ThemeColorScheme;
  atmosphere: ThemeAtmosphereKind;
  swatch: readonly [string, string];
  tokens: ThemeCssTokens;
  canvas: ThemeCanvasPalette;
}

export interface ThemeContextValue {
  theme: ThemeDefinition;
  period: ThemePeriod;
  autoPeriod: ThemePeriod;
  override: ThemeOverride;
  isManualOverride: boolean;
  reducedMotion: boolean;
  setThemeOverride: (override: ThemeOverride) => void;
}
