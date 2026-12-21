import { describe, expect, it } from 'vitest';
import {
  applyThemeToDocument,
  getThemeDefinition,
  resolveActiveThemePeriod,
  resolveThemePeriod,
} from '@/themes/resolver';
import { THEME_LIST, THEMES } from '@/themes/themes';
import { THEME_PERIODS, type ThemePeriod } from '@/types/preferences';

describe('theme resolver & registry', () => {
  it('maps every local hour 0..23 to the exact 7-period schedule including midnight wrap-around', () => {
    const expectedByHour: Record<number, ThemePeriod> = {
      0: 'midnight',
      1: 'midnight',
      2: 'midnight',
      3: 'midnight',
      4: 'midnight',
      5: 'dawn',
      6: 'dawn',
      7: 'morning',
      8: 'morning',
      9: 'morning',
      10: 'morning',
      11: 'noon',
      12: 'noon',
      13: 'noon',
      14: 'afternoon',
      15: 'afternoon',
      16: 'afternoon',
      17: 'sunset',
      18: 'sunset',
      19: 'sunset',
      20: 'night',
      21: 'night',
      22: 'night',
      23: 'midnight',
    };

    for (let hour = 0; hour < 24; hour += 1) {
      expect(resolveThemePeriod(hour)).toBe(expectedByHour[hour]);
    }
  });

  it('normalizes fractional, negative, overflow, and non-finite hour inputs safely', () => {
    expect(resolveThemePeriod(5.9)).toBe('dawn');
    expect(resolveThemePeriod(23.7)).toBe('midnight');
    expect(resolveThemePeriod(24)).toBe('midnight');
    expect(resolveThemePeriod(29)).toBe('dawn');
    expect(resolveThemePeriod(-1)).toBe('midnight');
    expect(resolveThemePeriod(-7)).toBe('sunset');
    expect(resolveThemePeriod(Number.NaN)).toBe('midnight');
    expect(resolveThemePeriod(Number.POSITIVE_INFINITY)).toBe('midnight');
  });

  it('resolves active theme period from local hour in auto mode and honors manual override', () => {
    expect(resolveActiveThemePeriod(12, 'auto')).toBe('noon');
    expect(resolveActiveThemePeriod(12, 'night')).toBe('night');
    expect(resolveActiveThemePeriod(2, 'sunset')).toBe('sunset');
  });

  it('defines distinct, complete CSS and Canvas 2D palettes for all 7 periods', () => {
    expect(THEME_LIST).toHaveLength(7);
    expect(THEME_LIST.map((t) => t.id)).toEqual([...THEME_PERIODS]);

    const seenGradients = new Set<string>();
    const seenSwatches = new Set<string>();

    for (const period of THEME_PERIODS) {
      const theme = getThemeDefinition(period);
      expect(theme).toBe(THEMES[period]);
      expect(theme.label.length).toBeGreaterThan(0);
      expect(theme.timeRangeLabel.length).toBeGreaterThan(0);
      expect(theme.canvas.bgStops).toHaveLength(3);
      expect(theme.canvas.sandMain).toBeTruthy();
      expect(theme.canvas.glassStroke).toBeTruthy();

      const gradientKey = theme.canvas.bgStops.join('|');
      expect(seenGradients.has(gradientKey)).toBe(false);
      seenGradients.add(gradientKey);

      const swatchKey = theme.swatch.join('|');
      expect(seenSwatches.has(swatchKey)).toBe(false);
      seenSwatches.add(swatchKey);
    }
  });

  it('applies CSS custom properties and data attributes to a target element', () => {
    const el = document.createElement('div');
    const sunset = getThemeDefinition('sunset');

    applyThemeToDocument(sunset, true, el);

    expect(el.dataset.theme).toBe('sunset');
    expect(el.dataset.colorScheme).toBe('dark');
    expect(el.dataset.reducedMotion).toBe('true');
    expect(el.style.getPropertyValue('--ht-bg-start')).toBe(
      sunset.tokens.bgStart,
    );
    expect(el.style.getPropertyValue('--ht-text-primary')).toBe(
      sunset.tokens.textPrimary,
    );
    expect(el.style.getPropertyValue('--ht-accent')).toBe(sunset.tokens.accent);
  });
});
