import { useEffect, useRef, useState } from 'react';
import type { ClockSnapshot, UseClockOptions } from '@/types/clock';
import { createClockSnapshot, didHourRollOver } from '@/utils/time';

const MIN_TICK_DELAY_MS = 16;

/**
 * Drift-resistant React clock hook synchronized to the user's local system
 * clock and timezone. Aligns ticks to wall-clock second boundaries, resyncs
 * immediately on tab visibility/focus changes, and emits top-of-hour rollovers.
 */
export function useClock(options: UseClockOptions = {}): ClockSnapshot {
  const [snapshot, setSnapshot] = useState<ClockSnapshot>(() =>
    createClockSnapshot(new Date(), 0),
  );

  const lastDateRef = useRef<Date>(snapshot.now);
  const rolloverCountRef = useRef<number>(snapshot.rolloverCount);
  const onHourRolloverRef = useRef<UseClockOptions['onHourRollover']>(
    options.onHourRollover,
  );

  useEffect(() => {
    onHourRolloverRef.current = options.onHourRollover;
  }, [options.onHourRollover]);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const scheduleNext = (reference: Date) => {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
      const delay = Math.max(
        MIN_TICK_DELAY_MS,
        1_000 - reference.getMilliseconds(),
      );
      timeoutId = setTimeout(syncNow, delay);
    };

    const syncNow = () => {
      const current = new Date();
      const rolledOver = didHourRollOver(lastDateRef.current, current);
      lastDateRef.current = current;

      if (rolledOver) {
        rolloverCountRef.current += 1;
      }

      const nextSnapshot = createClockSnapshot(
        current,
        rolloverCountRef.current,
      );
      setSnapshot(nextSnapshot);

      if (rolledOver) {
        onHourRolloverRef.current?.(nextSnapshot);
      }

      scheduleNext(current);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncNow();
      }
    };

    const handleWindowFocus = () => {
      syncNow();
    };

    scheduleNext(lastDateRef.current);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  return snapshot;
}
