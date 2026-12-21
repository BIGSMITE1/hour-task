import type { ThemeOverride, ThemePeriod } from '@/types/preferences';
import type { ThemeCssTokens, ThemeDefinition } from '@/types/theme';
import { THEMES } from './themes';

const CSS_TOKEN_MAP: ReadonlyArray<readonly [keyof ThemeCssTokens, string]> = [
  ['bgStart', '--ht-bg-start'],
  ['bgMid', '--ht-bg-mid'],
  ['bgEnd', '--ht-bg-end'],
  ['surface', '--ht-surface'],
  ['surfaceElevated', '--ht-surface-elevated'],
  ['surfaceBorder', '--ht-surface-border'],
  ['textPrimary', '--ht-text-primary'],
  ['textSecondary', '--ht-text-secondary'],
  ['textMuted', '--ht-text-muted'],
  ['accent', '--ht-accent'],
  ['accentSoft', '--ht-accent-soft'],
  ['glowPrimary', '--ht-glow-primary'],
  ['glowSecondary', '--ht-glow-secondary'],
  ['success', '--ht-success'],
  ['warning', '--ht-warning'],
  ['danger', '--ht-danger'],
];

/**
 * Normalizes any finite numeric hour into the integer range [0, 23].
 * Non-finite inputs return null so callers can fall back safely.
 */
function normalizeHour(hour: number): number | null {
  if (!Number.isFinite(hour)) {
    return null;
  }
  return ((Math.floor(hour) % 24) + 24) % 24;
}

/**
 * Deterministically maps a local hour (0..23) to one of the 7 time-of-day
 * theme periods defined in Project Context Section 4.4:
 * - Dawn:      05:00–06:59 (5..6)
 * - Morning:   07:00–10:59 (7..10)
 * - Noon:      11:00–13:59 (11..13)
 * - Afternoon: 14:00–16:59 (14..16)
 * - Sunset:    17:00–19:59 (17..19)
 * - Night:     20:00–22:59 (20..22)
 * - Midnight:  23:00–04:59 (23, 0..4)
 */
export function resolveThemePeriod(hour: number): ThemePeriod {
  const normalized = normalizeHour(hour);
  if (normalized === null) {
    return 'midnight';
  }

  if (normalized >= 5 && normalized <= 6) {
    return 'dawn';
  }
  if (normalized >= 7 && normalized <= 10) {
    return 'morning';
  }
  if (normalized >= 11 && normalized <= 13) {
    return 'noon';
  }
  if (normalized >= 14 && normalized <= 16) {
    return 'afternoon';
  }
  if (normalized >= 17 && normalized <= 19) {
    return 'sunset';
  }
  if (normalized >= 20 && normalized <= 22) {
    return 'night';
  }
  return 'midnight';
}

/**
 * Resolves the effective active theme period, respecting a manual override
 * when set or falling back to local-hour resolution in 'auto' mode.
 */
export function resolveActiveThemePeriod(
  hour: number,
  override: ThemeOverride,
): ThemePeriod {
  return override === 'auto' ? resolveThemePeriod(hour) : override;
}

/**
 * Returns the complete ThemeDefinition for a given ThemePeriod.
 */
export function getThemeDefinition(period: ThemePeriod): ThemeDefinition {
  return THEMES[period];
}

/**
 * Applies theme CSS custom properties and root data attributes to the target
 * element (defaults to document.documentElement).
 */
export function applyThemeToDocument(
  theme: ThemeDefinition,
  reducedMotion: boolean,
  target?: HTMLElement | null,
): void {
  const root =
    target ?? (typeof document !== 'undefined' ? document.documentElement : null);
  if (!root) {
    return;
  }

  for (const [tokenKey, cssVar] of CSS_TOKEN_MAP) {
    root.style.setProperty(cssVar, theme.tokens[tokenKey]);
  }

  root.style.colorScheme = theme.colorScheme;
  root.dataset.theme = theme.id;
  root.dataset.colorScheme = theme.colorScheme;
  root.dataset.reducedMotion = reducedMotion ? 'true' : 'false';
}
