import type { ClockFormat, ClockSnapshot, TimezoneInfo } from '@/types/clock';

const MS_PER_SECOND = 1_000;
const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MAX_HOURLY_PROGRESS = (MS_PER_HOUR - 1) / MS_PER_HOUR;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Maps elapsed time within the current wall-clock hour (:00:00.000..:59:59.999)
 * to a normalized fraction in [0, 1).
 */
export function getHourlyProgress(date: Date): number {
  if (Number.isNaN(date.getTime())) {
    return 0;
  }

  const elapsedMs =
    date.getMinutes() * MS_PER_MINUTE +
    date.getSeconds() * MS_PER_SECOND +
    date.getMilliseconds();

  const rawProgress = elapsedMs / MS_PER_HOUR;
  if (rawProgress <= 0) {
    return 0;
  }
  if (rawProgress >= 1) {
    return MAX_HOURLY_PROGRESS;
  }
  return rawProgress;
}

/**
 * Formats a deterministic local hour key (YYYY-MM-DDTHH) for rollover identity.
 */
export function getLocalHourKey(date: Date): string {
  if (Number.isNaN(date.getTime())) {
    return 'invalid';
  }

  const year = String(date.getFullYear()).padStart(4, '0');
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hour = pad2(date.getHours());

  return `${year}-${month}-${day}T${hour}`;
}

/**
 * Returns true when wall-clock time moves forward across a local hour boundary.
 * Backward clock adjustments do not emit a forward rollover signal.
 */
export function didHourRollOver(previous: Date, current: Date): boolean {
  if (Number.isNaN(previous.getTime()) || Number.isNaN(current.getTime())) {
    return false;
  }

  return (
    current.getTime() >= previous.getTime() &&
    getLocalHourKey(previous) !== getLocalHourKey(current)
  );
}

/**
 * Formats a concise UTC offset string such as "UTC", "UTC+8", or "UTC-5:30".
 */
export function formatUtcOffset(date: Date): string {
  if (Number.isNaN(date.getTime())) {
    return 'UTC';
  }

  const offsetMinutes = -date.getTimezoneOffset();
  if (offsetMinutes === 0) {
    return 'UTC';
  }

  const sign = offsetMinutes > 0 ? '+' : '-';
  const absMinutes = Math.abs(offsetMinutes);
  const hours = Math.floor(absMinutes / 60);
  const minutes = absMinutes % 60;

  return minutes === 0
    ? `UTC${sign}${hours}`
    : `UTC${sign}${hours}:${pad2(minutes)}`;
}

/**
 * Resolves the browser's IANA timezone ID and a concise human-readable label.
 */
export function getTimezoneInfo(date: Date = new Date()): TimezoneInfo {
  let timezoneId = 'Local';
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (resolved && resolved.trim().length > 0) {
      timezoneId = resolved;
    }
  } catch {
    timezoneId = 'Local';
  }

  const utcOffset = formatUtcOffset(date);
  let shortName: string | undefined;

  try {
    const parts = new Intl.DateTimeFormat(undefined, {
      timeZoneName: 'short',
    }).formatToParts(date);
    shortName = parts.find((part) => part.type === 'timeZoneName')?.value.trim();
  } catch {
    shortName = undefined;
  }

  const isOffsetOnlyName =
    !shortName || /^(GMT|UTC)([+-]\d{1,2}(:\d{2})?)?$/i.test(shortName);

  const timezoneLabel = isOffsetOnlyName
    ? utcOffset
    : `${shortName} (${utcOffset})`;

  return {
    timezoneId,
    timezoneLabel,
  };
}

/**
 * Auto-detects 12-hour vs 24-hour clock format from the user's locale.
 * Falls back safely to '24h' if Intl metadata is unavailable.
 */
export function detectDefaultClockFormat(locale?: string): ClockFormat {
  try {
    const resolved = new Intl.DateTimeFormat(locale, {
      hour: 'numeric',
    }).resolvedOptions();

    if (typeof resolved.hour12 === 'boolean') {
      return resolved.hour12 ? '12h' : '24h';
    }

    if (resolved.hourCycle === 'h11' || resolved.hourCycle === 'h12') {
      return '12h';
    }

    if (resolved.hourCycle === 'h23' || resolved.hourCycle === 'h24') {
      return '24h';
    }
  } catch {
    return '24h';
  }

  return '24h';
}

/**
 * Builds an immutable ClockSnapshot from a given Date instance.
 */
export function createClockSnapshot(
  date: Date,
  rolloverCount = 0,
): ClockSnapshot {
  const { timezoneId, timezoneLabel } = getTimezoneInfo(date);

  return {
    now: date,
    timestamp: date.getTime(),
    hours: date.getHours(),
    minutes: date.getMinutes(),
    seconds: date.getSeconds(),
    milliseconds: date.getMilliseconds(),
    hourlyProgress: getHourlyProgress(date),
    hourKey: getLocalHourKey(date),
    timezoneId,
    timezoneLabel,
    rolloverCount,
  };
}
