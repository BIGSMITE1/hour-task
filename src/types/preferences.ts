import type { ClockFormat } from './clock';

export const THEME_PERIODS = [
  'dawn',
  'morning',
  'noon',
  'afternoon',
  'sunset',
  'night',
  'midnight',
] as const;

export type ThemePeriod = (typeof THEME_PERIODS)[number];

export type ThemeOverride = 'auto' | ThemePeriod;

export interface UserPreferences {
  clockFormat: ClockFormat;
  showSeconds: boolean;
  themeOverride: ThemeOverride;
  audioEnabled: boolean;
}
