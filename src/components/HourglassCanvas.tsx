import { useEffect, useRef } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { drawHourglass } from '@/utils/hourglassRenderer';
import {
  advanceHourglassState,
  createHourglassState,
  startHourglassFlip,
  type HourglassSimulationState,
} from '@/utils/hourglassState';
import { getHourlyProgress } from '@/utils/time';

export interface HourglassCanvasProps {
  hourlyProgress: number;
  rolloverCount: number;
  size?: number;
  onFlipStart?: () => void;
}

/**
 * Centerpiece HTML5 Canvas 2D animated hourglass synchronized strictly to the
 * wall-clock hour (:00:00..:59:59), with HiDPI scaling, visibility pause/resync,
 * hourly 180-degree flip animation, and prefers-reduced-motion support.
 */
export function HourglassCanvas({
  hourlyProgress,
  rolloverCount,
  size = 220,
  onFlipStart,
}: HourglassCanvasProps) {
  const { theme, reducedMotion } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<HourglassSimulationState>(
    createHourglassState(hourlyProgress),
  );
  const prevRolloverRef = useRef<number>(rolloverCount);
  const paletteRef = useRef(theme.canvas);
  const reducedMotionRef = useRef(reducedMotion);
  const hourlyProgressRef = useRef(hourlyProgress);

  paletteRef.current = theme.canvas;
  reducedMotionRef.current = reducedMotion;
  hourlyProgressRef.current = hourlyProgress;

  // Trigger hourly 180-degree flip when rolloverCount increments
  useEffect(() => {
    if (rolloverCount > prevRolloverRef.current) {
      prevRolloverRef.current = rolloverCount;
      onFlipStart?.();
      if (!reducedMotionRef.current) {
        stateRef.current = startHourglassFlip(stateRef.current);
      }
    } else {
      prevRolloverRef.current = rolloverCount;
    }
  }, [rolloverCount, onFlipStart]);

  // Main Canvas 2D render & animation lifecycle
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const dpr =
      typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
        ? Math.max(1, Math.min(3, window.devicePixelRatio))
        : 1;

    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const renderCurrentFrame = () => {
      ctx.clearRect(0, 0, size, size);
      drawHourglass(ctx, {
        x: 0,
        y: 0,
        width: size,
        height: size,
        state: stateRef.current,
        palette: paletteRef.current,
        reducedMotion: reducedMotionRef.current,
      });
    };

    // Reduced-motion mode: static rendering is handled by the dedicated effect below
    if (reducedMotion) {
      return;
    }

    let rafId: number | null = null;
    let lastTimestamp: number | null = null;

    const stopLoop = () => {
      if (rafId !== null && typeof window !== 'undefined') {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTimestamp = null;
    };

    const tick = (timestamp: number) => {
      const deltaMs = lastTimestamp === null ? 16 : timestamp - lastTimestamp;
      lastTimestamp = timestamp;

      const liveProgress = getHourlyProgress(new Date());
      stateRef.current = advanceHourglassState(
        stateRef.current,
        deltaMs,
        liveProgress,
        false,
      );
      renderCurrentFrame();

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (
        rafId !== null ||
        (typeof document !== 'undefined' &&
          document.visibilityState === 'hidden')
      ) {
        return;
      }

      // Immediately resync to live wall-clock progress before scheduling next frame
      const liveProgress = getHourlyProgress(new Date());
      stateRef.current = advanceHourglassState(
        stateRef.current,
        0,
        liveProgress,
        false,
      );
      renderCurrentFrame();

      if (
        typeof window !== 'undefined' &&
        typeof window.requestAnimationFrame === 'function'
      ) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        stopLoop();
      } else {
        startLoop();
      }
    };

    startLoop();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopLoop();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [size, reducedMotion]);

  // Redraw static frame on progress or theme changes when reducedMotion is enabled
  useEffect(() => {
    if (!reducedMotion) {
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) {
      return;
    }

    stateRef.current = advanceHourglassState(
      stateRef.current,
      0,
      hourlyProgress,
      true,
    );
    ctx.clearRect(0, 0, size, size);
    drawHourglass(ctx, {
      x: 0,
      y: 0,
      width: size,
      height: size,
      state: stateRef.current,
      palette: theme.canvas,
      reducedMotion: true,
    });
  }, [hourlyProgress, theme.canvas, size, reducedMotion]);

  const percentElapsed = Math.round(
    Math.max(0, Math.min(1, hourlyProgress)) * 100,
  );

  return (
    <canvas
      ref={canvasRef}
      role="img"
      data-testid="hourglass-canvas"
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      aria-label={`Animated hourly hourglass: ${percentElapsed}% of the current hour elapsed`}
      style={{ width: `${size}px`, height: `${size}px` }}
      className="block select-none"
    />
  );
}
