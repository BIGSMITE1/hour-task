import type { ThemeCanvasPalette } from '@/types/theme';
import {
  computeChamberFill,
  type HourglassSimulationState,
} from './hourglassState';

export interface DrawHourglassOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  state: HourglassSimulationState;
  palette: ThemeCanvasPalette;
  reducedMotion?: boolean;
}

interface HourglassGeometry {
  bulbHalfW: number;
  neckHalfW: number;
  bulbTopY: number;
  bulbBottomY: number;
  capHalfW: number;
  capHeight: number;
}

function traceUpperBulbPath(
  ctx: CanvasRenderingContext2D,
  g: HourglassGeometry,
): void {
  const { bulbHalfW, neckHalfW, bulbTopY } = g;
  ctx.beginPath();
  ctx.moveTo(-bulbHalfW, bulbTopY);
  ctx.lineTo(bulbHalfW, bulbTopY);
  ctx.bezierCurveTo(
    bulbHalfW,
    bulbTopY * 0.36,
    neckHalfW * 2.1,
    bulbTopY * 0.14,
    neckHalfW,
    0,
  );
  ctx.lineTo(-neckHalfW, 0);
  ctx.bezierCurveTo(
    -neckHalfW * 2.1,
    bulbTopY * 0.14,
    -bulbHalfW,
    bulbTopY * 0.36,
    -bulbHalfW,
    bulbTopY,
  );
  ctx.closePath();
}

function traceLowerBulbPath(
  ctx: CanvasRenderingContext2D,
  g: HourglassGeometry,
): void {
  const { bulbHalfW, neckHalfW, bulbBottomY } = g;
  ctx.beginPath();
  ctx.moveTo(-neckHalfW, 0);
  ctx.lineTo(neckHalfW, 0);
  ctx.bezierCurveTo(
    neckHalfW * 2.1,
    bulbBottomY * 0.14,
    bulbHalfW,
    bulbBottomY * 0.36,
    bulbHalfW,
    bulbBottomY,
  );
  ctx.lineTo(-bulbHalfW, bulbBottomY);
  ctx.bezierCurveTo(
    -bulbHalfW,
    bulbBottomY * 0.36,
    -neckHalfW * 2.1,
    bulbBottomY * 0.14,
    -neckHalfW,
    0,
  );
  ctx.closePath();
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

/**
 * Pure, framework-agnostic HTML5 Canvas 2D hourglass renderer.
 * Designed for direct reuse in both HourglassCanvas (P2-S3) and pipCompositor (P3-S1).
 */
export function drawHourglass(
  ctx: CanvasRenderingContext2D,
  options: DrawHourglassOptions,
): void {
  const { x, y, width, height, state, palette, reducedMotion = false } = options;
  if (width <= 0 || height <= 0) {
    return;
  }

  const centerX = x + width / 2;
  const centerY = y + height / 2;
  const unit = Math.min(width, height);

  const g: HourglassGeometry = {
    bulbHalfW: unit * 0.27,
    neckHalfW: Math.max(2, unit * 0.028),
    bulbTopY: -unit * 0.37,
    bulbBottomY: unit * 0.37,
    capHalfW: unit * 0.33,
    capHeight: Math.max(4, unit * 0.048),
  };

  // During a flip, hold the full-lower / empty-upper pre-flip silhouette so the
  // 180-degree rotation physically carries the full sand chamber to the top.
  const visualProgress = state.isFlipping ? 1 : state.progress;
  const fill = computeChamberFill(visualProgress);

  ctx.save();
  ctx.translate(centerX, centerY);

  // Subtle ambient glow behind the hourglass
  const glowRadius = unit * 0.48;
  const auraGradient = ctx.createRadialGradient(0, 0, unit * 0.05, 0, 0, glowRadius);
  auraGradient.addColorStop(0, palette.accentGlow);
  auraGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = auraGradient;
  ctx.beginPath();
  ctx.arc(0, 0, glowRadius, 0, Math.PI * 2);
  ctx.fill();

  // Apply smooth 180-degree rotation and gentle lift during hourly flip
  if (state.isFlipping && !reducedMotion) {
    const liftScale = 1 + Math.sin(state.flipAngleRad) * 0.05;
    ctx.scale(liftScale, liftScale);
    ctx.rotate(state.flipAngleRad);
  }

  // Translucent glass interior fill
  ctx.fillStyle = palette.glassFill;
  traceUpperBulbPath(ctx, g);
  ctx.fill();
  traceLowerBulbPath(ctx, g);
  ctx.fill();

  const chamberHeight = Math.abs(g.bulbTopY);

  // Upper chamber sand
  if (fill.upperFillRatio > 0.002) {
    ctx.save();
    traceUpperBulbPath(ctx, g);
    ctx.clip();

    const sandSurfaceY = -chamberHeight * fill.upperFillRatio;
    const funnelDepth =
      !state.isFlipping && fill.progress < 0.995
        ? Math.min(unit * 0.045, chamberHeight * fill.upperFillRatio * 0.32)
        : 0;

    const upperGrad = ctx.createLinearGradient(0, sandSurfaceY, 0, 0);
    upperGrad.addColorStop(0, palette.sandLight);
    upperGrad.addColorStop(0.55, palette.sandMain);
    upperGrad.addColorStop(1, palette.sandShadow);

    ctx.fillStyle = upperGrad;
    ctx.beginPath();
    ctx.moveTo(-g.bulbHalfW - 4, sandSurfaceY);
    ctx.quadraticCurveTo(0, sandSurfaceY + funnelDepth, g.bulbHalfW + 4, sandSurfaceY);
    ctx.lineTo(g.bulbHalfW + 4, 2);
    ctx.lineTo(-g.bulbHalfW - 4, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Lower chamber sand mound
  const moundPeakY =
    g.bulbBottomY - chamberHeight * fill.lowerFillRatio * 0.94;

  if (fill.lowerFillRatio > 0.002) {
    ctx.save();
    traceLowerBulbPath(ctx, g);
    ctx.clip();

    const moundEdgeY = Math.min(
      g.bulbBottomY,
      moundPeakY + chamberHeight * (0.14 + 0.14 * (1 - fill.lowerFillRatio)),
    );

    const lowerGrad = ctx.createLinearGradient(0, moundPeakY, 0, g.bulbBottomY);
    lowerGrad.addColorStop(0, palette.sandLight);
    lowerGrad.addColorStop(0.45, palette.sandMain);
    lowerGrad.addColorStop(1, palette.sandShadow);

    ctx.fillStyle = lowerGrad;
    ctx.beginPath();
    ctx.moveTo(-g.bulbHalfW - 4, g.bulbBottomY + 2);
    ctx.lineTo(-g.bulbHalfW - 4, moundEdgeY);
    ctx.quadraticCurveTo(0, moundPeakY - unit * 0.03, g.bulbHalfW + 4, moundEdgeY);
    ctx.lineTo(g.bulbHalfW + 4, g.bulbBottomY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Falling sand stream & particles
  const isActivelyFlowing =
    !state.isFlipping && !reducedMotion && fill.progress < 0.9995;

  if (isActivelyFlowing) {
    const streamEndY = Math.max(unit * 0.04, moundPeakY + unit * 0.01);

    ctx.save();
    const streamGrad = ctx.createLinearGradient(0, 0, 0, streamEndY);
    streamGrad.addColorStop(0, palette.sandLight);
    streamGrad.addColorStop(0.65, palette.sandMain);
    streamGrad.addColorStop(1, palette.sandLight);

    ctx.strokeStyle = streamGrad;
    ctx.lineWidth = Math.max(1.2, unit * 0.011);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, streamEndY);
    ctx.stroke();

    // Falling grain particles
    for (const particle of state.particles) {
      const py = particle.y * streamEndY;
      const spreadScale = unit * (0.018 + particle.y * 0.045);
      const px = particle.x * spreadScale;
      const radius = Math.max(0.8, unit * 0.0075 * particle.size);

      ctx.globalAlpha = particle.alpha;
      ctx.fillStyle = particle.y < 0.5 ? palette.sandLight : palette.sandMain;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Glass outline
  ctx.strokeStyle = palette.glassStroke;
  ctx.lineWidth = Math.max(1.5, unit * 0.012);
  ctx.lineJoin = 'round';
  traceUpperBulbPath(ctx, g);
  ctx.stroke();
  traceLowerBulbPath(ctx, g);
  ctx.stroke();

  // Subtle specular glass highlights
  ctx.save();
  ctx.strokeStyle = palette.glassStroke;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = Math.max(1, unit * 0.009);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-g.bulbHalfW * 0.72, g.bulbTopY * 0.84);
  ctx.quadraticCurveTo(
    -g.bulbHalfW * 0.68,
    g.bulbTopY * 0.44,
    -g.neckHalfW * 2.5,
    g.bulbTopY * 0.22,
  );
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-g.neckHalfW * 2.5, g.bulbBottomY * 0.24);
  ctx.quadraticCurveTo(
    -g.bulbHalfW * 0.68,
    g.bulbBottomY * 0.48,
    -g.bulbHalfW * 0.72,
    g.bulbBottomY * 0.84,
  );
  ctx.stroke();
  ctx.restore();

  // Top & bottom minimalist end-caps
  ctx.fillStyle = palette.frameColor;
  const capRadius = g.capHeight / 2;
  drawRoundedRect(
    ctx,
    -g.capHalfW,
    g.bulbTopY - g.capHeight,
    g.capHalfW * 2,
    g.capHeight,
    capRadius,
  );
  ctx.fill();

  drawRoundedRect(
    ctx,
    -g.capHalfW,
    g.bulbBottomY,
    g.capHalfW * 2,
    g.capHeight,
    capRadius,
  );
  ctx.fill();

  ctx.restore();
}
