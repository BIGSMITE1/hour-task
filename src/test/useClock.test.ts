import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useClock } from '@/hooks/useClock';

describe('useClock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('initializes synchronously from the system clock and aligns ticks to second boundaries', () => {
    vi.setSystemTime(new Date(2026, 11, 21, 13, 29, 58, 350));

    const { result } = renderHook(() => useClock());
    expect(result.current.hours).toBe(13);
    expect(result.current.minutes).toBe(29);
    expect(result.current.seconds).toBe(58);
    expect(result.current.rolloverCount).toBe(0);

    // 650ms reaches :59.000
    act(() => {
      vi.advanceTimersByTime(650);
    });

    expect(result.current.seconds).toBe(59);
    expect(result.current.milliseconds).toBe(0);
  });

  it('increments rolloverCount and invokes onHourRollover at the top of the hour', () => {
    vi.setSystemTime(new Date(2026, 11, 21, 13, 59, 59, 0));
    const onHourRollover = vi.fn();

    const { result } = renderHook(() => useClock({ onHourRollover }));
    expect(result.current.rolloverCount).toBe(0);
    expect(onHourRollover).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1_000);
    });

    expect(result.current.hours).toBe(14);
    expect(result.current.minutes).toBe(0);
    expect(result.current.seconds).toBe(0);
    expect(result.current.hourlyProgress).toBe(0);
    expect(result.current.rolloverCount).toBe(1);
    expect(onHourRollover).toHaveBeenCalledTimes(1);
    expect(onHourRollover).toHaveBeenCalledWith(
      expect.objectContaining({
        hours: 14,
        minutes: 0,
        seconds: 0,
        rolloverCount: 1,
      }),
    );
  });

  it('resyncs immediately on visibilitychange and focus after a background jump', () => {
    vi.setSystemTime(new Date(2026, 11, 21, 10, 45, 0, 0));
    const onHourRollover = vi.fn();

    const { result } = renderHook(() => useClock({ onHourRollover }));
    expect(result.current.hours).toBe(10);

    // Simulate OS sleep / background tab jump without advancing timers
    vi.setSystemTime(new Date(2026, 11, 21, 12, 15, 0, 0));

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(result.current.hours).toBe(12);
    expect(result.current.minutes).toBe(15);
    expect(result.current.hourlyProgress).toBeCloseTo(0.25, 10);
    expect(result.current.rolloverCount).toBe(1);
    expect(onHourRollover).toHaveBeenCalledTimes(1);

    // Simulate focus event after another hour jump
    vi.setSystemTime(new Date(2026, 11, 21, 13, 0, 0, 0));
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });

    expect(result.current.hours).toBe(13);
    expect(result.current.rolloverCount).toBe(2);
    expect(onHourRollover).toHaveBeenCalledTimes(2);
  });

  it('does not emit a spurious rollover when the system clock moves backward', () => {
    vi.setSystemTime(new Date(2026, 11, 21, 14, 0, 5, 0));
    const onHourRollover = vi.fn();

    const { result } = renderHook(() => useClock({ onHourRollover }));

    vi.setSystemTime(new Date(2026, 11, 21, 13, 59, 55, 0));
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });

    expect(result.current.hours).toBe(13);
    expect(result.current.minutes).toBe(59);
    expect(result.current.rolloverCount).toBe(0);
    expect(onHourRollover).not.toHaveBeenCalled();
  });

  it('cleans up timers and event listeners on unmount', () => {
    vi.setSystemTime(new Date(2026, 11, 21, 13, 59, 59, 0));
    const onHourRollover = vi.fn();

    const { unmount } = renderHook(() => useClock({ onHourRollover }));
    unmount();

    act(() => {
      vi.advanceTimersByTime(5_000);
      window.dispatchEvent(new Event('focus'));
    });

    expect(onHourRollover).not.toHaveBeenCalled();
  });
});
