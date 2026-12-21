import type { ReactNode } from 'react';

export interface MainStageProps {
  topBar: ReactNode;
  clock: ReactNode;
  hourglassSlot?: ReactNode;
  overlay?: ReactNode;
}

function HourglassStagePlaceholder() {
  return (
    <div
      aria-label="Hourglass stage"
      className="ht-theme-surface flex h-44 w-44 items-center justify-center rounded-full border backdrop-blur-xs sm:h-52 sm:w-52"
      style={{
        backgroundColor: 'var(--ht-surface)',
        borderColor: 'var(--ht-surface-border)',
        boxShadow: '0 0 48px var(--ht-glow-primary)',
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 64 80"
        className="h-24 w-20 opacity-75 sm:h-28 sm:w-24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ color: 'var(--ht-text-secondary)' }}
      >
        <line x1="14" y1="8" x2="50" y2="8" />
        <line x1="14" y1="72" x2="50" y2="72" />
        <path d="M18 8v12c0 9 14 14 14 20s-14 11-14 20v12" />
        <path d="M46 8v12c0 9-14 14-14 20s14 11 14 20v12" />
      </svg>
    </div>
  );
}

/**
 * Full-screen minimalist layout shell anchoring the top control bar, centered
 * digital clock, dedicated hourglass centerpiece slot, and optional overlay
 * layer (for the collapsible to-do sidebar).
 */
export function MainStage({
  topBar,
  clock,
  hourglassSlot,
  overlay,
}: MainStageProps) {
  return (
    <div className="relative z-10 flex min-h-dvh w-full flex-col overflow-x-hidden">
      <header className="w-full shrink-0 px-4 pt-4 sm:px-6 sm:pt-5">
        {topBar}
      </header>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-8 px-4 py-8 sm:gap-10 sm:px-6">
        <div
          data-testid="hourglass-stage"
          className="flex items-center justify-center"
        >
          {hourglassSlot ?? <HourglassStagePlaceholder />}
        </div>

        <div className="w-full">{clock}</div>
      </main>

      {overlay}
    </div>
  );
}
