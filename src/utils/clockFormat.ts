import type { ClockFormat, ClockSnapshot } from '@/types/clock';

export interface FormattedClockParts {
  hours: string;
  minutes: string;
  seconds: string;
  period: 'AM' | 'PM' | null;
}

function pad2(value: number): string {
  const safe = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  return String(safe).padStart(2, '0');
}

/**
 * Formats a ClockSnapshot's hours, minutes, and seconds into padded strings
 * for 12-hour or 24-hour display. Reusable by both ClockDisplay and PiP rendering.
 */
export function formatClockParts(
  snapshot: Pick<ClockSnapshot, 'hours' | 'minutes' | 'seconds'>,
  format: ClockFormat,
): FormattedClockParts {
  const normalizedHour = Number.isFinite(snapshot.hours)
    ? ((Math.floor(snapshot.hours) % 24) + 24) % 24
    : 0;
  const normalizedMinute = Number.isFinite(snapshot.minutes)
    ? ((Math.floor(snapshot.minutes) % 60) + 60) % 60
    : 0;
  const normalizedSecond = Number.isFinite(snapshot.seconds)
    ? ((Math.floor(snapshot.seconds) % 60) + 60) % 60
    : 0;

  if (format === '12h') {
    const period: 'AM' | 'PM' = normalizedHour >= 12 ? 'PM' : 'AM';
    const hour12 = normalizedHour % 12 === 0 ? 12 : normalizedHour % 12;

    return {
      hours: pad2(hour12),
      minutes: pad2(normalizedMinute),
      seconds: pad2(normalizedSecond),
      period,
    };
  }

  return {
    hours: pad2(normalizedHour),
    minutes: pad2(normalizedMinute),
    seconds: pad2(normalizedSecond),
    period: null,
  };
}

/**
 * Formats a Date into a clean localized human-readable date string
 * (e.g., "Monday, December 21, 2026") with safe fallback for invalid dates/locales.
 */
export function formatClockDate(date: Date, locale?: string): string {
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  try {
    return new Intl.DateTimeFormat(locale, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}
