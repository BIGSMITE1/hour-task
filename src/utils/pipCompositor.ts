import type { ClockFormat } from '@/types/clock';
import type { ThemeCanvasPalette } from '@/types/theme';
import { formatClockParts } from '@/utils/clockFormat';
import { drawHourglass } from '@/utils/hourglassRenderer';
import type { HourglassSimulationState } from '@/utils/hourglassState';

export const PIP_CANVAS_WIDTH = 640;
export const PIP_CANVAS_HEIGHT = 360;

export interface PiPFrameOptions {
  width: number;
  height: number;
  now: Date;
  clockFormat: ClockFormat;
  showSeconds: boolean;
  palette: ThemeCanvasPalette;
  hourglassState: HourglassSimulationState;
  reducedMotion?: boolean;
}

/**
 * Renders a single borderless 16:9 Picture-in-Picture frame combining the
 * active theme background gradient, subtle ambient glow, live animated
 * hourglass, and synchronized digital clock.
 */
export function drawPiPFrame(
  ctx: CanvasRenderingContext2D,
  options: PiPFrameOptions,
): void {
  const {
    width,
    height,
    now,
    clockFormat,
    showSeconds,
    palette,
    hourglassState,
    reducedMotion = false,
  } = options;

  if (width <= 0 || height <= 0) {
    return;
  }

  ctx.save();

  // 1. Full-bleed edge-to-edge themed background gradient (zero borders/chrome)
  const bgGradient = ctx.createLinearGradient(0, 0, width * 0.45, height);
  bgGradient.addColorStop(0, palette.bgStops[0]);
  bgGradient.addColorStop(0.55, palette.bgStops[1]);
  bgGradient.addColorStop(1, palette.bgStops[2]);
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, width, height);

  // 2. Subtle atmospheric radial glow behind composition
  const glowCenterX = width * 0.34;
  const glowCenterY = height * 0.5;
  const glowRadius = Math.max(width, height) * 0.52;
  const glow = ctx.createRadialGradient(
    glowCenterX,
    glowCenterY,
    0,
    glowCenterX,
    glowCenterY,
    glowRadius,
  );
  glow.addColorStop(0, palette.accentGlow);
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // 3. Animated hourglass on the left side (reusing P2-S3 renderer)
  const hourglassHeight = height * 0.72;
  const hourglassWidth = hourglassHeight * 0.76;
  const hourglassX = width * 0.08;
  const hourglassY = (height - hourglassHeight) / 2;

  drawHourglass(ctx, {
    x: hourglassX,
    y: hourglassY,
    width: hourglassWidth,
    height: hourglassHeight,
    state: hourglassState,
    palette,
    reducedMotion,
  });

  // 4. Live synchronized digital clock on the right side
  const parts = formatClockParts(
    {
      hours: now.getHours(),
      minutes: now.getMinutes(),
      seconds: now.getSeconds(),
    },
    clockFormat,
  );

  const primaryTime = `${parts.hours}:${parts.minutes}`;
  const clockCenterX = width * 0.64;
  const clockCenterY = height * 0.52;
  const mainFontSize = Math.round(height * (showSeconds ? 0.255 : 0.315));
  const secondsFontSize = Math.round(mainFontSize * 0.56);
  const periodFontSize = Math.round(mainFontSize * 0.28);
  const fontFamily =
    "'Inter', 'SF Pro Display', ui-sans-serif, system-ui, -apple-system, sans-serif";

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  // Measure segments so the composite time string sits balanced around clockCenterX
  ctx.font = `600 ${mainFontSize}px ${fontFamily}`;
  const mainWidth = ctx.measureText(primaryTime).width;

  let secondsWidth = 0;
  const secondsText = showSeconds ? `:${parts.seconds}` : '';
  if (showSeconds) {
    ctx.font = `500 ${secondsFontSize}px ${fontFamily}`;
    secondsWidth = ctx.measureText(secondsText).width;
  }

  let periodWidth = 0;
  const periodGap = parts.period ? Math.round(mainFontSize * 0.14) : 0;
  if (parts.period) {
    ctx.font = `600 ${periodFontSize}px ${fontFamily}`;
    periodWidth = ctx.measureText(parts.period).width + periodGap;
  }

  const totalTextWidth = mainWidth + secondsWidth + periodWidth;
  const startX = Math.max(
    hourglassX + hourglassWidth + width * 0.04,
    clockCenterX - totalTextWidth / 2,
  );

  // Draw HH:MM
  ctx.font = `600 ${mainFontSize}px ${fontFamily}`;
  ctx.fillStyle = palette.textPrimary;
  ctx.fillText(primaryTime, startX, clockCenterY);

  let cursorX = startX + mainWidth;

  // Draw :SS if enabled
  if (showSeconds) {
    ctx.font = `500 ${secondsFontSize}px ${fontFamily}`;
    ctx.fillStyle = palette.textSecondary;
    ctx.fillText(
      secondsText,
      cursorX,
      clockCenterY + mainFontSize * 0.08,
    );
    cursorX += secondsWidth;
  }

  // Draw AM/PM indicator for 12h format
  if (parts.period) {
    ctx.font = `600 ${periodFontSize}px ${fontFamily}`;
    ctx.fillStyle = palette.textSecondary;
    ctx.fillText(
      parts.period,
      cursorX + periodGap,
      clockCenterY - mainFontSize * 0.22,
    );
  }

  ctx.restore();
}
