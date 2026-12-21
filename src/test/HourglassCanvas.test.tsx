import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HourglassCanvas } from '@/components/HourglassCanvas';
import { ThemeProvider } from '@/themes/ThemeProvider';

function createMockCanvasContext(): CanvasRenderingContext2D {
  const gradientStub = { addColorStop: vi.fn() };
  return {
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    rotate: vi.fn(),
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    clip: vi.fn(),
    createLinearGradient: vi.fn(() => gradientStub),
    createRadialGradient: vi.fn(() => gradientStub),
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
  } as unknown as CanvasRenderingContext2D;
}

function mockReducedMotion(enabled: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn(() => ({
      matches: enabled,
      media: '(prefers-reduced-motion: reduce)',
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe('HourglassCanvas', () => {
  const originalMatchMedia = window.matchMedia;
  const originalGetContext = HTMLCanvasElement.prototype.getContext;
  const originalVisibilityDescriptor = Object.getOwnPropertyDescriptor(
    document,
    'visibilityState',
  );

  afterEach(() => {
    vi.restoreAllMocks();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    if (originalVisibilityDescriptor) {
      Object.defineProperty(
        document,
        'visibilityState',
        originalVisibilityDescriptor,
      );
    }
  });

  it('renders an accessible canvas reflecting wall-clock progress and invokes onFlipStart on rollover', () => {
    mockReducedMotion(false);
    const mockCtx = createMockCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      mockCtx as unknown as RenderingContext,
    );

    const onFlipStart = vi.fn();
    const { rerender } = render(
      <ThemeProvider
        hour={14}
        themeOverride="auto"
        setThemeOverride={vi.fn()}
      >
        <HourglassCanvas
          hourlyProgress={0.42}
          rolloverCount={0}
          onFlipStart={onFlipStart}
        />
      </ThemeProvider>,
    );

    const canvas = screen.getByTestId('hourglass-canvas');
    expect(canvas).toHaveAttribute('role', 'img');
    expect(canvas).toHaveAttribute(
      'aria-label',
      'Animated hourly hourglass: 42% of the current hour elapsed',
    );
    expect(mockCtx.clearRect).toHaveBeenCalled();
    expect(onFlipStart).not.toHaveBeenCalled();

    rerender(
      <ThemeProvider
        hour={15}
        themeOverride="auto"
        setThemeOverride={vi.fn()}
      >
        <HourglassCanvas
          hourlyProgress={0.01}
          rolloverCount={1}
          onFlipStart={onFlipStart}
        />
      </ThemeProvider>,
    );

    expect(onFlipStart).toHaveBeenCalledTimes(1);
    expect(canvas).toHaveAttribute(
      'aria-label',
      'Animated hourly hourglass: 1% of the current hour elapsed',
    );
  });

  it('pauses animation when document becomes hidden and resumes when visible again', () => {
    mockReducedMotion(false);
    const mockCtx = createMockCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      mockCtx as unknown as RenderingContext,
    );

    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockReturnValue(101);
    const cancelSpy = vi
      .spyOn(window, 'cancelAnimationFrame')
      .mockImplementation(() => {});

    render(
      <ThemeProvider
        hour={12}
        themeOverride="auto"
        setThemeOverride={vi.fn()}
      >
        <HourglassCanvas hourlyProgress={0.5} rolloverCount={0} />
      </ThemeProvider>,
    );

    expect(rafSpy).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden',
    });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(cancelSpy).toHaveBeenCalledWith(101);

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'visible',
    });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(rafSpy).toHaveBeenCalledTimes(2);
  });

  it('draws a static frame with zero requestAnimationFrame loop when prefers-reduced-motion is enabled', () => {
    mockReducedMotion(true);
    const mockCtx = createMockCanvasContext();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      mockCtx as unknown as RenderingContext,
    );
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame');

    render(
      <ThemeProvider
        hour={22}
        themeOverride="auto"
        setThemeOverride={vi.fn()}
      >
        <HourglassCanvas hourlyProgress={0.75} rolloverCount={0} />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('hourglass-canvas')).toHaveAttribute(
      'data-reduced-motion',
      'true',
    );
    expect(mockCtx.clearRect).toHaveBeenCalledTimes(1);
    expect(rafSpy).not.toHaveBeenCalled();
  });
});
