import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clampFloatingPosition,
  FloatingMiniClock,
  PiPStatusNotice,
} from '@/components/FloatingMiniClock';
import { ThemeProvider } from '@/themes/ThemeProvider';
import type { ClockSnapshot } from '@/types/clock';

const SAMPLE_DATE = new Date(2026, 11, 21, 15, 42, 7);

const SAMPLE_SNAPSHOT: ClockSnapshot = {
  now: SAMPLE_DATE,
  timestamp: SAMPLE_DATE.getTime(),
  hours: 15,
  minutes: 42,
  seconds: 7,
  milliseconds: 0,
  hourlyProgress: 0.7,
  hourKey: '2026-12-21T15',
  timezoneId: 'UTC',
  timezoneLabel: 'UTC',
  rolloverCount: 0,
};

function renderWithTheme(ui: React.ReactElement) {
  return render(
    <ThemeProvider hour={15} themeOverride="auto" setThemeOverride={vi.fn()}>
      {ui}
    </ThemeProvider>,
  );
}

describe('clampFloatingPosition', () => {
  it('clamps coordinates strictly within viewport bounds with margin', () => {
    expect(clampFloatingPosition(-100, -50, 248, 96, 1024, 768, 16)).toEqual({
      x: 16,
      y: 16,
    });

    expect(clampFloatingPosition(2000, 2000, 248, 96, 1024, 768, 16)).toEqual({
      x: 760,
      y: 656,
    });
  });
});

describe('FloatingMiniClock & PiPStatusNotice', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders live formatted time, hourglass, and supports pointer dragging with clamping', () => {
    const onClose = vi.fn();
    renderWithTheme(
      <FloatingMiniClock
        snapshot={SAMPLE_SNAPSHOT}
        clockFormat="12h"
        showSeconds
        onClose={onClose}
      />,
    );

    const widget = screen.getByTestId('floating-mini-clock');
    expect(screen.getByTestId('floating-mini-clock-time')).toHaveTextContent(
      '03:42:07PM',
    );
    expect(screen.getByTestId('hourglass-canvas')).toBeInTheDocument();

    const initialLeft = parseInt(widget.style.left, 10);
    const initialTop = parseInt(widget.style.top, 10);

    fireEvent(
      widget,
      new MouseEvent('pointerdown', {
        bubbles: true,
        button: 0,
        clientX: initialLeft + 20,
        clientY: initialTop + 20,
      }),
    );
    fireEvent(
      widget,
      new MouseEvent('pointermove', {
        bubbles: true,
        clientX: 40,
        clientY: 50,
      }),
    );
    fireEvent(widget, new MouseEvent('pointerup', { bubbles: true }));

    expect(parseInt(widget.style.left, 10)).toBe(20);
    expect(parseInt(widget.style.top, 10)).toBe(30);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes via close button click or Escape key without initiating drag', () => {
    const onClose = vi.fn();
    renderWithTheme(
      <FloatingMiniClock
        snapshot={SAMPLE_SNAPSHOT}
        clockFormat="24h"
        showSeconds={false}
        onClose={onClose}
      />,
    );

    expect(screen.getByTestId('floating-mini-clock-time')).toHaveTextContent(
      '15:42',
    );

    fireEvent.click(
      screen.getByRole('button', { name: /close floating mini-clock/i }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(screen.getByTestId('floating-mini-clock'), {
      key: 'Escape',
    });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('renders a polite status notice with manual dismiss button', () => {
    const onDismiss = vi.fn();
    render(
      <PiPStatusNotice
        message="Using floating mini-clock instead."
        onDismiss={onDismiss}
      />,
    );

    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent('Using floating mini-clock instead.');

    fireEvent.click(screen.getByRole('button', { name: /dismiss notice/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});
