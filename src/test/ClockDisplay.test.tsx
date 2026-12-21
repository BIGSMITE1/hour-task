import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ClockDisplay } from '@/components/ClockDisplay';
import type { ClockSnapshot } from '@/types/clock';

function buildSnapshot(overrides: Partial<ClockSnapshot> = {}): ClockSnapshot {
  const now = new Date(2026, 11, 21, 14, 5, 9);
  return {
    now,
    timestamp: now.getTime(),
    hours: 14,
    minutes: 5,
    seconds: 9,
    milliseconds: 0,
    hourlyProgress: 5 / 60,
    hourKey: '2026-12-21T14',
    timezoneId: 'Asia/Singapore',
    timezoneLabel: 'SGT (UTC+8)',
    rolloverCount: 0,
    ...overrides,
  };
}

describe('ClockDisplay', () => {
  it('renders 24-hour time with tabular-nums, seconds, date, and timezone label', () => {
    const snapshot = buildSnapshot();
    render(
      <ClockDisplay
        snapshot={snapshot}
        clockFormat="24h"
        showSeconds={true}
        locale="en-US"
      />,
    );

    const timeEl = screen.getByTestId('clock-time');
    expect(timeEl).toHaveClass('tabular-nums');
    expect(timeEl).toHaveTextContent('14:05:09');
    expect(screen.getByTestId('clock-seconds')).toHaveTextContent(':09');
    expect(screen.queryByTestId('clock-period')).not.toBeInTheDocument();

    expect(screen.getByTestId('clock-date')).toHaveTextContent(/December 21, 2026/i);
    expect(screen.getByTestId('clock-timezone')).toHaveTextContent('SGT (UTC+8)');
  });

  it('renders 12-hour time with AM/PM badge and hides seconds cleanly when showSeconds is false', () => {
    const snapshot = buildSnapshot();
    render(
      <ClockDisplay
        snapshot={snapshot}
        clockFormat="12h"
        showSeconds={false}
        locale="en-US"
      />,
    );

    const timeEl = screen.getByTestId('clock-time');
    expect(timeEl).toHaveTextContent('02:05PM');
    expect(screen.queryByTestId('clock-seconds')).not.toBeInTheDocument();
    expect(screen.getByTestId('clock-period')).toHaveTextContent('PM');
  });
});
