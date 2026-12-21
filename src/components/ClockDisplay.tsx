import type { ClockFormat, ClockSnapshot } from '@/types/clock';
import { formatClockDate, formatClockParts } from '@/utils/clockFormat';

export interface ClockDisplayProps {
  snapshot: ClockSnapshot;
  clockFormat: ClockFormat;
  showSeconds: boolean;
  locale?: string;
}

/**
 * Large, distraction-free digital clock rendered with tabular numerals,
 * optional seconds, 12h/24h support, and subtle date & timezone metadata.
 */
export function ClockDisplay({
  snapshot,
  clockFormat,
  showSeconds,
  locale,
}: ClockDisplayProps) {
  const parts = formatClockParts(snapshot, clockFormat);
  const formattedDate = formatClockDate(snapshot.now, locale);
  const isoDateTime = Number.isNaN(snapshot.now.getTime())
    ? undefined
    : snapshot.now.toISOString();

  return (
    <section
      aria-label="Digital clock"
      className="flex flex-col items-center text-center select-none"
    >
      <time
        dateTime={isoDateTime}
        data-testid="clock-time"
        className="inline-flex items-baseline justify-center font-light tracking-[-0.04em] tabular-nums leading-none"
        style={{
          color: 'var(--ht-text-primary)',
          fontSize: 'clamp(3.25rem, 11vw, 7.5rem)',
          textShadow: '0 6px 32px var(--ht-glow-primary)',
        }}
      >
        <span>{parts.hours}</span>
        <span
          aria-hidden="true"
          className="mx-[0.04em] opacity-75"
        >
          :
        </span>
        <span>{parts.minutes}</span>
        {showSeconds ? (
          <span
            data-testid="clock-seconds"
            className="inline-flex items-baseline"
            style={{ color: 'var(--ht-text-secondary)' }}
          >
            <span aria-hidden="true" className="mx-[0.04em] opacity-65">
              :
            </span>
            <span className="text-[0.58em] font-normal tracking-[-0.02em]">
              {parts.seconds}
            </span>
          </span>
        ) : null}
        {parts.period ? (
          <span
            data-testid="clock-period"
            className="ml-2.5 self-start pt-[0.22em] text-[0.24em] font-semibold tracking-[0.18em] uppercase sm:ml-3.5"
            style={{ color: 'var(--ht-text-secondary)' }}
          >
            {parts.period}
          </span>
        ) : null}
      </time>

      <div
        data-testid="clock-metadata"
        className="mt-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-medium tracking-wide sm:mt-4 sm:text-sm"
        style={{ color: 'var(--ht-text-secondary)' }}
      >
        {formattedDate ? (
          <span data-testid="clock-date">{formattedDate}</span>
        ) : null}
        {formattedDate && snapshot.timezoneLabel ? (
          <span
            aria-hidden="true"
            style={{ color: 'var(--ht-text-muted)' }}
          >
            •
          </span>
        ) : null}
        {snapshot.timezoneLabel ? (
          <span
            data-testid="clock-timezone"
            title={snapshot.timezoneId}
            style={{ color: 'var(--ht-text-muted)' }}
          >
            {snapshot.timezoneLabel}
          </span>
        ) : null}
      </div>
    </section>
  );
}
