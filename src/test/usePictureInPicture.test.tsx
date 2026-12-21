import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FALLBACK_NOTICE_DURATION_MS,
  FALLBACK_NOTICE_MESSAGE,
  isNativePiPSupported,
  usePictureInPicture,
} from '@/hooks/usePictureInPicture';
import { THEMES } from '@/themes/themes';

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
    measureText: vi.fn((text: string) => ({ width: text.length * 36 })),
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

describe('usePictureInPicture', () => {
  const originalPiPEnabledDesc = Object.getOwnPropertyDescriptor(
    document,
    'pictureInPictureEnabled',
  );
  const originalPiPElementDesc = Object.getOwnPropertyDescriptor(
    document,
    'pictureInPictureElement',
  );
  const originalExitPiP = (
    document as unknown as { exitPictureInPicture?: unknown }
  ).exitPictureInPicture;
  const originalCaptureStream = HTMLCanvasElement.prototype.captureStream;
  const originalRequestPiP = HTMLVideoElement.prototype.requestPictureInPicture;
  const originalVideoPlay = HTMLVideoElement.prototype.play;
  const originalVideoPause = HTMLVideoElement.prototype.pause;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 21, 14, 15, 0));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();

    if (originalPiPEnabledDesc) {
      Object.defineProperty(
        document,
        'pictureInPictureEnabled',
        originalPiPEnabledDesc,
      );
    } else {
      delete (document as unknown as Record<string, unknown>)
        .pictureInPictureEnabled;
    }

    if (originalPiPElementDesc) {
      Object.defineProperty(
        document,
        'pictureInPictureElement',
        originalPiPElementDesc,
      );
    } else {
      delete (document as unknown as Record<string, unknown>)
        .pictureInPictureElement;
    }

    if (originalExitPiP !== undefined) {
      Object.defineProperty(document, 'exitPictureInPicture', {
        value: originalExitPiP,
        configurable: true,
        writable: true,
      });
    } else {
      delete (document as unknown as Record<string, unknown>)
        .exitPictureInPicture;
    }

    HTMLCanvasElement.prototype.captureStream = originalCaptureStream;
    HTMLVideoElement.prototype.requestPictureInPicture = originalRequestPiP;
    HTMLVideoElement.prototype.play = originalVideoPlay;
    HTMLVideoElement.prototype.pause = originalVideoPause;
  });

  function installNativePiPMocks(options?: {
    requestReject?: Error;
    onVideoCreated?: (video: HTMLVideoElement) => void;
  }) {
    const ctx = createMockCanvasContext();
    const stopTrack = vi.fn();
    const mockStream = {
      getTracks: () => [{ stop: stopTrack }],
    } as unknown as MediaStream;

    let activePiPElement: Element | null = null;

    Object.defineProperty(document, 'pictureInPictureEnabled', {
      value: true,
      configurable: true,
    });
    Object.defineProperty(document, 'pictureInPictureElement', {
      get: () => activePiPElement,
      configurable: true,
    });

    const exitPiP = vi.fn(async () => {
      activePiPElement = null;
    });
    Object.defineProperty(document, 'exitPictureInPicture', {
      value: exitPiP,
      configurable: true,
      writable: true,
    });

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx);
    const captureStream = vi.fn(() => mockStream);
    HTMLCanvasElement.prototype.captureStream =
      captureStream as unknown as typeof HTMLCanvasElement.prototype.captureStream;

    const play = vi.fn(async () => undefined);
    const pause = vi.fn();
    HTMLVideoElement.prototype.play = play;
    HTMLVideoElement.prototype.pause = pause;

    const requestPiP = vi.fn(async function (this: HTMLVideoElement) {
      options?.onVideoCreated?.(this);
      if (options?.requestReject) {
        throw options.requestReject;
      }
      activePiPElement = this;
      return {} as PictureInPictureWindow;
    });
    HTMLVideoElement.prototype.requestPictureInPicture = requestPiP;

    return { ctx, stopTrack, captureStream, play, pause, requestPiP, exitPiP };
  }

  it('detects native PiP capability accurately', () => {
    expect(isNativePiPSupported()).toBe(false);
    installNativePiPMocks();
    expect(isNativePiPSupported()).toBe(true);
  });

  it('enters native Canvas-to-Video PiP, syncs live preference updates, and cleans up on leavepictureinpicture', async () => {
    let capturedVideo: HTMLVideoElement | null = null;
    const mocks = installNativePiPMocks({
      onVideoCreated: (video) => {
        capturedVideo = video;
      },
    });

    const { result, rerender } = renderHook(
      ({ clockFormat, showSeconds, theme, reducedMotion }) =>
        usePictureInPicture({ clockFormat, showSeconds, theme, reducedMotion }),
      {
        initialProps: {
          clockFormat: '24h' as '12h' | '24h',
          showSeconds: true,
          theme: THEMES.afternoon,
          reducedMotion: false,
        },
      },
    );

    await act(async () => {
      await result.current.togglePiP();
    });

    expect(result.current.mode).toBe('native');
    expect(result.current.isActive).toBe(true);
    expect(mocks.captureStream).toHaveBeenCalledWith(30);
    expect(mocks.play).toHaveBeenCalledTimes(1);
    expect(mocks.requestPiP).toHaveBeenCalledTimes(1);
    expect(mocks.ctx.fillText).toHaveBeenCalledWith(
      '14:15',
      expect.any(Number),
      expect.any(Number),
    );

    // Update preferences live while native PiP stays active
    rerender({
      clockFormat: '12h',
      showSeconds: false,
      theme: THEMES.night,
      reducedMotion: false,
    });

    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(result.current.mode).toBe('native');
    expect(mocks.ctx.fillText).toHaveBeenCalledWith(
      '02:15',
      expect.any(Number),
      expect.any(Number),
    );
    expect(mocks.ctx.fillText).toHaveBeenCalledWith(
      'PM',
      expect.any(Number),
      expect.any(Number),
    );

    // Simulate user closing the floating native PiP window
    expect(capturedVideo).not.toBeNull();
    act(() => {
      capturedVideo!.dispatchEvent(new Event('leavepictureinpicture'));
    });

    expect(result.current.mode).toBe('idle');
    expect(result.current.isActive).toBe(false);
    expect(mocks.stopTrack).toHaveBeenCalledTimes(1);
    expect(capturedVideo!.srcObject).toBeNull();
  });

  it('exits native PiP cleanly via togglePiP and stops stream tracks on unmount', async () => {
    const mocks = installNativePiPMocks();

    const { result, unmount } = renderHook(() =>
      usePictureInPicture({
        clockFormat: '24h',
        showSeconds: true,
        theme: THEMES.noon,
        reducedMotion: true,
      }),
    );

    await act(async () => {
      await result.current.enterPiP();
    });

    expect(result.current.mode).toBe('native');
    expect(mocks.captureStream).toHaveBeenCalledWith(1);

    await act(async () => {
      await result.current.togglePiP();
    });

    expect(mocks.exitPiP).toHaveBeenCalledTimes(1);
    expect(mocks.stopTrack).toHaveBeenCalledTimes(1);
    expect(result.current.mode).toBe('idle');

    // Re-enter then unmount to verify unmount teardown
    await act(async () => {
      await result.current.enterPiP();
    });
    expect(result.current.mode).toBe('native');

    unmount();
    expect(mocks.stopTrack).toHaveBeenCalledTimes(2);
    expect(mocks.exitPiP).toHaveBeenCalledTimes(2);
  });

  it('activates fallback mode with auto-dismissing status notice when native PiP is unsupported', async () => {
    const { result } = renderHook(() =>
      usePictureInPicture({
        clockFormat: '24h',
        showSeconds: true,
        theme: THEMES.sunset,
        reducedMotion: false,
      }),
    );

    await act(async () => {
      await result.current.togglePiP();
    });

    expect(result.current.mode).toBe('fallback');
    expect(result.current.isActive).toBe(true);
    expect(result.current.notice).toBe(FALLBACK_NOTICE_MESSAGE);

    act(() => {
      vi.advanceTimersByTime(FALLBACK_NOTICE_DURATION_MS + 10);
    });

    expect(result.current.notice).toBeNull();
    expect(result.current.mode).toBe('fallback');

    await act(async () => {
      await result.current.togglePiP();
    });

    expect(result.current.mode).toBe('idle');
    expect(result.current.isActive).toBe(false);
  });

  it('falls back cleanly and tears down partial resources when requestPictureInPicture rejects', async () => {
    const mocks = installNativePiPMocks({
      requestReject: new DOMException('Blocked by policy', 'NotAllowedError'),
    });

    const { result } = renderHook(() =>
      usePictureInPicture({
        clockFormat: '24h',
        showSeconds: true,
        theme: THEMES.midnight,
        reducedMotion: false,
      }),
    );

    await act(async () => {
      await result.current.enterPiP();
    });

    expect(mocks.stopTrack).toHaveBeenCalledTimes(1);
    expect(result.current.mode).toBe('fallback');
    expect(result.current.isActive).toBe(true);
    expect(result.current.notice).toBe(FALLBACK_NOTICE_MESSAGE);
  });
});
