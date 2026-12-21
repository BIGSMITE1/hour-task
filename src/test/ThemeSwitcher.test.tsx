import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import {
  PREFERENCES_STORAGE_KEY,
  usePreferences,
} from '@/hooks/usePreferences';
import { ThemeProvider } from '@/themes/ThemeProvider';

function PersistedThemeHarness({ hour = 12 }: { hour?: number }) {
  const { preferences, setThemeOverride } = usePreferences();
  return (
    <ThemeProvider
      hour={hour}
      themeOverride={preferences.themeOverride}
      setThemeOverride={setThemeOverride}
    >
      <ThemeSwitcher />
    </ThemeProvider>
  );
}

describe('ThemeSwitcher', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('allows manually locking a theme, persists across reload, and returns to Auto mode', () => {
    const { unmount } = render(<PersistedThemeHarness hour={12} />);

    const trigger = screen.getByRole('button', { name: /theme switcher/i });
    expect(trigger).toHaveTextContent('Auto · Noon');

    fireEvent.click(trigger);

    const sunsetButton = screen.getByRole('button', { name: /sunset/i });
    fireEvent.click(sunsetButton);

    expect(trigger).toHaveTextContent('Sunset');
    expect(document.documentElement.dataset.theme).toBe('sunset');

    const storedRaw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    expect(storedRaw).toContain('"themeOverride":"sunset"');

    // Simulate reload by unmounting and remounting
    unmount();
    render(<PersistedThemeHarness hour={12} />);

    const reloadedTrigger = screen.getByRole('button', {
      name: /theme switcher/i,
    });
    expect(reloadedTrigger).toHaveTextContent('Sunset');
    expect(document.documentElement.dataset.theme).toBe('sunset');

    // Return to Auto mode
    fireEvent.click(reloadedTrigger);
    fireEvent.click(screen.getByRole('button', { name: /^auto/i }));

    expect(reloadedTrigger).toHaveTextContent('Auto · Noon');
    expect(document.documentElement.dataset.theme).toBe('noon');
  });

  it('closes the theme menu when pressing Escape', () => {
    render(<PersistedThemeHarness hour={9} />);

    const trigger = screen.getByRole('button', { name: /theme switcher/i });
    fireEvent.click(trigger);

    expect(
      screen.getByRole('region', { name: /theme options/i }),
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(
      screen.queryByRole('region', { name: /theme options/i }),
    ).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
