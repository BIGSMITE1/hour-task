import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useTheme } from '@/hooks/useTheme';
import { ThemeProvider } from '@/themes/ThemeProvider';
import { THEMES } from '@/themes/themes';

function ThemeInspector() {
  const { theme, period, autoPeriod, override, isManualOverride } = useTheme();
  return (
    <div>
      <span data-testid="period">{period}</span>
      <span data-testid="auto-period">{autoPeriod}</span>
      <span data-testid="override">{override}</span>
      <span data-testid="manual">{String(isManualOverride)}</span>
      <span data-testid="label">{theme.label}</span>
    </div>
  );
}

describe('ThemeProvider & useTheme', () => {
  it('throws a descriptive error when useTheme is called outside ThemeProvider', () => {
    const consoleErrorSpy = vi
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    expect(() => render(<ThemeInspector />)).toThrow(
      'useTheme must be used within a ThemeProvider',
    );

    consoleErrorSpy.mockRestore();
  });

  it('applies CSS custom properties and updates automatically when local hour crosses a boundary', () => {
    const target = document.createElement('div');
    const setThemeOverride = vi.fn();

    const { rerender } = render(
      <ThemeProvider
        hour={6}
        themeOverride="auto"
        setThemeOverride={setThemeOverride}
        targetElement={target}
      >
        <ThemeInspector />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('period')).toHaveTextContent('dawn');
    expect(screen.getByTestId('auto-period')).toHaveTextContent('dawn');
    expect(screen.getByTestId('manual')).toHaveTextContent('false');
    expect(target.dataset.theme).toBe('dawn');
    expect(target.dataset.colorScheme).toBe('dark');
    expect(target.style.getPropertyValue('--ht-bg-start')).toBe(
      THEMES.dawn.tokens.bgStart,
    );

    rerender(
      <ThemeProvider
        hour={7}
        themeOverride="auto"
        setThemeOverride={setThemeOverride}
        targetElement={target}
      >
        <ThemeInspector />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('period')).toHaveTextContent('morning');
    expect(screen.getByTestId('auto-period')).toHaveTextContent('morning');
    expect(target.dataset.theme).toBe('morning');
    expect(target.dataset.colorScheme).toBe('light');
    expect(target.style.getPropertyValue('--ht-bg-start')).toBe(
      THEMES.morning.tokens.bgStart,
    );
  });

  it('locks active theme to manual override while preserving live autoPeriod', () => {
    const target = document.createElement('div');
    const setThemeOverride = vi.fn();

    render(
      <ThemeProvider
        hour={12}
        themeOverride="night"
        setThemeOverride={setThemeOverride}
        targetElement={target}
      >
        <ThemeInspector />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('period')).toHaveTextContent('night');
    expect(screen.getByTestId('auto-period')).toHaveTextContent('noon');
    expect(screen.getByTestId('override')).toHaveTextContent('night');
    expect(screen.getByTestId('manual')).toHaveTextContent('true');
    expect(target.dataset.theme).toBe('night');
    expect(target.dataset.colorScheme).toBe('dark');
  });
});
