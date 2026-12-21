import { describe, expect, it, vi } from 'vitest';
import { THEMES } from '@/themes/themes';
import { createHourglassState } from '@/utils/hourglassState';
import {
  drawPiPFrame,
  PIP_CANVAS_HEIGHT,
  PIP_CANVAS_WIDTH,
} from '@/utils/pipCompositor';

function createMockCanvasContext() {
  const gradientMock = { addColorStop: vi.fn() };
  return {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    scale: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    rect: vi.fn(),
    roundRect: vi.fn(),
    clip: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    clearRect: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((text: string) => ({ width: text.length * 40 })),
    createLinearGradient: vi.fn(() => gradientMock),
    createRadialGradient: vi.fn(() => gradientMock),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    font: '',
    textBaseline: 'alphabetic',
    textAlign: 'start',
  } as unknown as CanvasRenderingContext2D;
}

describe('drawPiPFrame', () => {
  it('renders full-bleed themed background, hourglass, and 24h digital clock with seconds', () => {
    const ctx = createMockCanvasContext();
    const state = createHourglassState(0.5);

    drawPiPFrame(ctx, {
      width: PIP_CANVAS_WIDTH,
      height: PIP_CANVAS_HEIGHT,
      now: new Date(2026, 11, 21, 14, 5, 9),
      clockFormat: '24h',
      showSeconds: true,
      palette: THEMES.afternoon.canvas,
      hourglassState: state,
    });

    expect(ctx.createLinearGradient).toHaveBeenCalled();
    expect(ctx.createRadialGradient).toHaveBeenCalled();
    expect(ctx.fillRect).toHaveBeenCalledWith(
      0,
      0,
      PIP_CANVAS_WIDTH,
      PIP_CANVAS_HEIGHT,
    );
    expect(ctx.fillText).toHaveBeenCalledWith(
      '14:05',
      expect.any(Number),
      expect.any(Number),
    );
    expect(ctx.fillText).toHaveBeenCalledWith(
      ':09',
      expect.any(Number),
      expect.any(Number),
    );
    // 24h mode should not render AM/PM
    expect(ctx.fillText).not.toHaveBeenCalledWith(
      'PM',
      expect.any(Number),
      expect.any(Number),
    );
  });

  it('renders 12h clock with AM/PM indicator and omits seconds when showSeconds is false', () => {
    const ctx = createMockCanvasContext();
    const state = createHourglassState(0.25);

    drawPiPFrame(ctx, {
      width: PIP_CANVAS_WIDTH,
      height: PIP_CANVAS_HEIGHT,
      now: new Date(2026, 11, 21, 9, 30, 45),
      clockFormat: '12h',
      showSeconds: false,
      palette: THEMES.morning.canvas,
      hourglassState: state,
      reducedMotion: true,
    });

    expect(ctx.fillText).toHaveBeenCalledWith(
      '09:30',
      expect.any(Number),
      expect.any(Number),
    );
    expect(ctx.fillText).toHaveBeenCalledWith(
      'AM',
      expect.any(Number),
      expect.any(Number),
    );
    expect(ctx.fillText).not.toHaveBeenCalledWith(
      ':45',
      expect.any(Number),
      expect.any(Number),
    );
  });

  it('exits safely without drawing when dimensions are non-positive', () => {
    const ctx = createMockCanvasContext();
    drawPiPFrame(ctx, {
      width: 0,
      height: 360,
      now: new Date(2026, 11, 21, 12, 0, 0),
      clockFormat: '24h',
      showSeconds: true,
      palette: THEMES.noon.canvas,
      hourglassState: createHourglassState(0),
    });

    expect(ctx.fillRect).not.toHaveBeenCalled();
    expect(ctx.fillText).not.toHaveBeenCalled();
  });
});
