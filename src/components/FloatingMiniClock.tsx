import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { HourglassCanvas } from '@/components/HourglassCanvas';
import { useTheme } from '@/hooks/useTheme';
import type { ClockFormat, ClockSnapshot } from '@/types/clock';
import { formatClockParts } from '@/utils/clockFormat';

const DEFAULT_WIDGET_WIDTH = 248;
const DEFAULT_WIDGET_HEIGHT = 96;
const VIEWPORT_MARGIN = 16;

export interface FloatingPosition {
  x: number;
  y: number;
}

/**
 * Clamps floating widget coordinates strictly inside the visible viewport
 * with a safety margin so the widget can never be dragged off-screen.
 */
export function clampFloatingPosition(
  x: number,
  y: number,
  widgetWidth: number,
  widgetHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  margin: number = VIEWPORT_MARGIN,
): FloatingPosition {
  const maxX = Math.max(margin, viewportWidth - widgetWidth - margin);
  const maxY = Math.max(margin, viewportHeight - widgetHeight - margin);

  return {
    x: Math.min(Math.max(margin, Math.round(x)), Math.round(maxX)),
    y: Math.min(Math.max(margin, Math.round(y)), Math.round(maxY)),
  };
}

function getInitialPosition(): FloatingPosition {
  if (typeof window === 'undefined') {
    return { x: VIEWPORT_MARGIN, y: VIEWPORT_MARGIN };
  }

  return clampFloatingPosition(
    window.innerWidth - DEFAULT_WIDGET_WIDTH - VIEWPORT_MARGIN,
    window.innerHeight - DEFAULT_WIDGET_HEIGHT - VIEWPORT_MARGIN,
    DEFAULT_WIDGET_WIDTH,
    DEFAULT_WIDGET_HEIGHT,
    window.innerWidth,
    window.innerHeight,
  );
}

export interface FloatingMiniClockProps {
  snapshot: ClockSnapshot;
  clockFormat: ClockFormat;
  showSeconds: boolean;
  onClose: () => void;
}

/**
 * Borderless-feeling draggable in-page mini-clock fallback widget shown when
 * native Canvas-to-Video Picture-in-Picture is unsupported or blocked.
 */
export function FloatingMiniClock({
  snapshot,
  clockFormat,
  showSeconds,
  onClose,
}: FloatingMiniClockProps) {
  const { theme } = useTheme();
  const widgetRef = useRef<HTMLDivElement>(null);
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);
  const [position, setPosition] = useState<FloatingPosition>(getInitialPosition);
  const [isDragging, setIsDragging] = useState(false);

  const parts = formatClockParts(snapshot, clockFormat);

  const getWidgetSize = useCallback(() => {
    const rect = widgetRef.current?.getBoundingClientRect();
    return {
      width: rect && rect.width > 0 ? rect.width : DEFAULT_WIDGET_WIDTH,
      height: rect && rect.height > 0 ? rect.height : DEFAULT_WIDGET_HEIGHT,
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      const { width, height } = getWidgetSize();
      setPosition((prev) =>
        clampFloatingPosition(
          prev.x,
          prev.y,
          width,
          height,
          window.innerWidth,
          window.innerHeight,
        ),
      );
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
    };
  }, [getWidgetSize]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (typeof event.button === 'number' && event.button !== 0) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (target?.closest('[data-pip-no-drag="true"]')) {
      return;
    }

    dragOffsetRef.current = {
      dx: event.clientX - position.x,
      dy: event.clientY - position.y,
    };
    setIsDragging(true);

    if (typeof event.currentTarget.setPointerCapture === 'function') {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore capture errors in synthetic test environments
      }
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragOffsetRef.current) {
      return;
    }

    const { width, height } = getWidgetSize();
    const nextX = event.clientX - dragOffsetRef.current.dx;
    const nextY = event.clientY - dragOffsetRef.current.dy;

    setPosition(
      clampFloatingPosition(
        nextX,
        nextY,
        width,
        height,
        window.innerWidth,
        window.innerHeight,
      ),
    );
  };

  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!dragOffsetRef.current) {
      return;
    }

    dragOffsetRef.current = null;
    setIsDragging(false);

    if (typeof event.currentTarget.releasePointerCapture === 'function') {
      try {
        event.currentTarget.releasePointerCapture(event.pointerId);
      } catch {
        // Ignore release errors when capture was not active
      }
    }
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
    }
  };

  return (
    <div
      ref={widgetRef}
      role="region"
      aria-label="Floating mini-clock"
      data-testid="floating-mini-clock"
      tabIndex={-1}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      className={`group fixed z-40 flex select-none items-center gap-3 overflow-hidden rounded-2xl px-4 py-2.5 shadow-2xl touch-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        backgroundImage: `linear-gradient(145deg, ${theme.canvas.bgStops[0]} 0%, ${theme.canvas.bgStops[1]} 55%, ${theme.canvas.bgStops[2]} 100%)`,
        color: theme.canvas.textPrimary,
        boxShadow: '0 18px 40px rgba(0, 0, 0, 0.32)',
      }}
    >
      <div className="pointer-events-none shrink-0">
        <HourglassCanvas
          hourlyProgress={snapshot.hourlyProgress}
          rolloverCount={snapshot.rolloverCount}
          size={64}
        />
      </div>

      <div
        className="pointer-events-none flex items-baseline tabular-nums"
        data-testid="floating-mini-clock-time"
      >
        <span className="text-3xl font-semibold tracking-tight leading-none">
          {parts.hours}:{parts.minutes}
        </span>
        {showSeconds ? (
          <span
            className="ml-0.5 text-lg font-medium leading-none"
            style={{ color: theme.canvas.textSecondary }}
          >
            :{parts.seconds}
          </span>
        ) : null}
        {parts.period ? (
          <span
            className="ml-1.5 self-start pt-0.5 text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: theme.canvas.textSecondary }}
          >
            {parts.period}
          </span>
        ) : null}
      </div>

      <button
        type="button"
        data-pip-no-drag="true"
        aria-label="Close floating mini-clock"
        onClick={onClose}
        className="absolute right-1.5 top-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full opacity-75 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 sm:opacity-0 sm:group-hover:opacity-100"
        style={{
          backgroundColor: 'rgba(0, 0, 0, 0.22)',
          color: theme.canvas.textPrimary,
          outlineColor: 'var(--ht-accent)',
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-3.5 w-3.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
}

export interface PiPStatusNoticeProps {
  message: string;
  onDismiss: () => void;
}

/**
 * Brief, non-intrusive status notice informing the user when fallback mode is active.
 */
export function PiPStatusNotice({ message, onDismiss }: PiPStatusNoticeProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="pip-status-notice"
      className="ht-theme-surface fixed bottom-5 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-medium shadow-lg backdrop-blur-xl"
      style={{
        backgroundColor: 'var(--ht-surface-elevated)',
        borderColor: 'var(--ht-surface-border)',
        color: 'var(--ht-text-primary)',
      }}
    >
      <span>{message}</span>
      <button
        type="button"
        aria-label="Dismiss notice"
        onClick={onDismiss}
        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full opacity-75 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1"
        style={{
          color: 'var(--ht-text-secondary)',
          outlineColor: 'var(--ht-accent)',
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-3 w-3"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
  );
}
