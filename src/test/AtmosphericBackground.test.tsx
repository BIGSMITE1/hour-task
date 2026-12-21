import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AtmosphericBackground } from '@/components/AtmosphericBackground';
import { ThemeProvider } from '@/themes/ThemeProvider';
import type { ThemeOverride } from '@/types/preferences';

function mockReducedMotion(enabled: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn(() => ({
      matches: enabled,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('AtmosphericBackground', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    vi.useRealTimers();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it('renders active theme gradient and cross-fades smoothly when the theme changes', () => {
    vi.useFakeTimers();
    mockReducedMotion(false);

    const setThemeOverride = vi.fn();
    const { rerender } = render(
      <ThemeProvider
        hour={12}
        themeOverride="auto"
        setThemeOverride={setThemeOverride}
      >
        <AtmosphericBackground />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('atmospheric-background')).toHaveAttribute(
      'data-active-theme',
      'noon',
    );
    expect(
      screen.queryByTestId('background-previous-layer'),
    ).not.toBeInTheDocument();

    rerender(
      <ThemeProvider
        hour={21}
        themeOverride="auto"
        setThemeOverride={setThemeOverride}
      >
        <AtmosphericBackground />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('atmospheric-background')).toHaveAttribute(
      'data-active-theme',
      'night',
    );
    expect(screen.getByTestId('background-previous-layer')).toHaveAttribute(
      'data-theme-layer',
      'noon',
    );
    expect(
      document.querySelectorAll('[data-star="night"]').length,
    ).toBeGreaterThan(0);

    act(() => {
      vi.advanceTimersByTime(1100);
    });

    expect(
      screen.queryByTestId('background-previous-layer'),
    ).not.toBeInTheDocument();
  });

  it('disables ambient animations and skips cross-fade motion when prefers-reduced-motion is enabled', () => {
    mockReducedMotion(true);
    const setThemeOverride = vi.fn();

    const renderWithOverride = (override: ThemeOverride) => (
      <ThemeProvider
        hour={12}
        themeOverride={override}
        setThemeOverride={setThemeOverride}
      >
        <AtmosphericBackground />
      </ThemeProvider>
    );

    const { rerender, container } = render(renderWithOverride('night'));

    expect(screen.getByTestId('atmospheric-background')).toHaveAttribute(
      'data-reduced-motion',
      'true',
    );
    expect(
      container.querySelectorAll(
        '.ht-animate-glow, .ht-animate-horizon, .ht-animate-twinkle',
      ),
    ).toHaveLength(0);

    rerender(renderWithOverride('midnight'));

    expect(screen.getByTestId('atmospheric-background')).toHaveAttribute(
      'data-active-theme',
      'midnight',
    );
    expect(
      screen.queryByTestId('background-previous-layer'),
    ).not.toBeInTheDocument();
    expect(container.querySelector('[data-moonlight="true"]')).toBeTruthy();
  });
});
