import { useContext } from 'react';
import { ThemeContext } from '@/themes/ThemeProvider';
import type { ThemeContextValue } from '@/types/theme';

/**
 * Accesses the active dynamic theme definition, auto/manual override state,
 * and reduced-motion preference from the nearest ThemeProvider.
 */
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
