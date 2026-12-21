import {
  createContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  type ReactNode,
} from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { ThemeOverride } from '@/types/preferences';
import type { ThemeContextValue } from '@/types/theme';
import {
  applyThemeToDocument,
  getThemeDefinition,
  resolveActiveThemePeriod,
  resolveThemePeriod,
} from './resolver';

export const ThemeContext = createContext<ThemeContextValue | null>(null);

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export interface ThemeProviderProps {
  /** Current local hour (0..23) used when themeOverride is 'auto'. */
  hour: number;
  /** User preference ('auto' or a manually locked ThemePeriod). */
  themeOverride: ThemeOverride;
  /** Setter wired to persisted user preferences. */
  setThemeOverride: (override: ThemeOverride) => void;
  /** Optional target element for CSS custom properties (defaults to document.documentElement). */
  targetElement?: HTMLElement | null;
  children: ReactNode;
}

/**
 * Resolves the active time-of-day theme (auto or manual override), synchronizes
 * `--ht-*` CSS custom properties and root `data-*` attributes, and exposes
 * theme state to all descendant components.
 */
export function ThemeProvider({
  hour,
  themeOverride,
  setThemeOverride,
  targetElement,
  children,
}: ThemeProviderProps) {
  const reducedMotion = useReducedMotion();

  const autoPeriod = resolveThemePeriod(hour);
  const period = resolveActiveThemePeriod(hour, themeOverride);
  const theme = getThemeDefinition(period);
  const isManualOverride = themeOverride !== 'auto';

  useIsomorphicLayoutEffect(() => {
    applyThemeToDocument(theme, reducedMotion, targetElement);
  }, [theme, reducedMotion, targetElement]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      period,
      autoPeriod,
      override: themeOverride,
      isManualOverride,
      reducedMotion,
      setThemeOverride,
    }),
    [
      theme,
      period,
      autoPeriod,
      themeOverride,
      isManualOverride,
      reducedMotion,
      setThemeOverride,
    ],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}
