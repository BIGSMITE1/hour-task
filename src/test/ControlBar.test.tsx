import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ControlBar } from '@/components/ControlBar';
import {
  PREFERENCES_STORAGE_KEY,
  usePreferences,
} from '@/hooks/usePreferences';
import { ThemeProvider } from '@/themes/ThemeProvider';

function ControlBarHarness({
  onTogglePiP,
  onToggleSidebar,
  pendingTaskCount,
}: {
  onTogglePiP?: () => void;
  onToggleSidebar?: () => void;
  pendingTaskCount?: number;
}) {
  const {
    preferences,
    setClockFormat,
    setShowSeconds,
    setThemeOverride,
    setAudioEnabled,
  } = usePreferences();

  return (
    <ThemeProvider
      hour={14}
      themeOverride={preferences.themeOverride}
      setThemeOverride={setThemeOverride}
    >
      <ControlBar
        clockFormat={preferences.clockFormat}
        showSeconds={preferences.showSeconds}
        audioEnabled={preferences.audioEnabled}
        onClockFormatChange={setClockFormat}
        onShowSecondsChange={setShowSeconds}
        onAudioEnabledChange={setAudioEnabled}
        onTogglePiP={onTogglePiP}
        onToggleSidebar={onToggleSidebar}
        pendingTaskCount={pendingTaskCount}
      />
    </ThemeProvider>
  );
}

describe('ControlBar', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('toggles 12h/24h, seconds, and sound cues in the settings popover and persists to localStorage', () => {
    const { unmount } = render(<ControlBarHarness />);

    const settingsButton = screen.getByRole('button', {
      name: /clock and audio settings/i,
    });
    fireEvent.click(settingsButton);

    expect(
      screen.getByRole('region', { name: /clock settings/i }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '12-hour' }));
    fireEvent.click(screen.getByRole('switch', { name: /show seconds/i }));
    fireEvent.click(screen.getByRole('switch', { name: /sound cues/i }));

    const stored = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    expect(stored).toContain('"clockFormat":"12h"');
    expect(stored).toContain('"showSeconds":false');
    expect(stored).toContain('"audioEnabled":true');

    // Escape closes settings popover and returns focus to trigger
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(
      screen.queryByRole('region', { name: /clock settings/i }),
    ).not.toBeInTheDocument();
    expect(settingsButton).toHaveFocus();

    // Remount to confirm persisted settings restore
    unmount();
    render(<ControlBarHarness />);
    fireEvent.click(
      screen.getByRole('button', { name: /clock and audio settings/i }),
    );
    expect(screen.getByRole('button', { name: '12-hour' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(
      screen.getByRole('switch', { name: /show seconds/i }),
    ).toHaveAttribute('aria-checked', 'false');
    expect(
      screen.getByRole('switch', { name: /sound cues/i }),
    ).toHaveAttribute('aria-checked', 'true');
  });

  it('integrates ThemeSwitcher and wires PiP & Tasks triggers cleanly', () => {
    const onTogglePiP = vi.fn();
    const onToggleSidebar = vi.fn();

    render(
      <ControlBarHarness
        onTogglePiP={onTogglePiP}
        onToggleSidebar={onToggleSidebar}
        pendingTaskCount={3}
      />,
    );

    expect(
      screen.getByRole('button', { name: /theme switcher/i }),
    ).toBeInTheDocument();

    const pipButton = screen.getByRole('button', {
      name: /toggle picture-in-picture/i,
    });
    const tasksButton = screen.getByRole('button', {
      name: /toggle tasks sidebar/i,
    });

    expect(pipButton).toBeEnabled();
    expect(tasksButton).toBeEnabled();
    expect(screen.getByTestId('pending-task-badge')).toHaveTextContent('3');

    fireEvent.click(pipButton);
    fireEvent.click(tasksButton);

    expect(onTogglePiP).toHaveBeenCalledTimes(1);
    expect(onToggleSidebar).toHaveBeenCalledTimes(1);
  });

  it('renders PiP and Tasks triggers disabled when handlers are not yet wired', () => {
    render(<ControlBarHarness />);

    expect(
      screen.getByRole('button', { name: /toggle picture-in-picture/i }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: /toggle tasks sidebar/i }),
    ).toBeDisabled();
  });
});
