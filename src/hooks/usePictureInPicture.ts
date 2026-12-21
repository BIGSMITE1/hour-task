import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClockFormat } from '@/types/clock';
import type { PiPMode, PiPState } from '@/types/pip';
import type { ThemeDefinition } from '@/types/theme';
import {
  advanceHourglassState,
  createHourglassState,
  startHourglassFlip,
  type HourglassSimulationState,
} from '@/utils/hourglassState';
import {
  drawPiPFrame,
  PIP_CANVAS_HEIGHT,
  PIP_CANVAS_WIDTH,
} from '@/utils/pipCompositor';
import { didHourRollOver, getHourlyProgress } from '@/utils/time';

export const PIP_ACTIVE_FPS = 30;
export const PIP_REDUCED_MOTION_FPS = 1;
export const FALLBACK_NOTICE_DURATION_MS = 4000;
export const FALLBACK_NOTICE_MESSAGE =
  'Native Picture-in-Picture is unavailable in this browser. Using floating mini-clock instead.';

export interface UsePictureInPictureOptions {
  clockFormat: ClockFormat;
  showSeconds: boolean;
  theme: ThemeDefinition;
  reducedMotion: boolean;
}

export interface UsePictureInPictureResult extends PiPState {
  enterPiP: () => Promise<void>;
  exitPiP: () => Promise<void>;
  togglePiP: () => Promise<void>;
  dismissNotice: () => void;
}

/**
 * Checks whether the current browser environment supports Canvas-to-Video
 * Picture-in-Picture (pictureInPictureEnabled + captureStream + requestPictureInPicture).
 */
export function isNativePiPSupported(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }

  const hasPiPEnabled =
    'pictureInPictureEnabled' in document &&
    Boolean(document.pictureInPictureEnabled);

  const hasCaptureStream =
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function';

  const hasRequestPiP =
    typeof HTMLVideoElement !== 'undefined' &&
    typeof HTMLVideoElement.prototype.requestPictureInPicture === 'function';

  return hasPiPEnabled && hasCaptureStream && hasRequestPiP;
}

/**
 * Manages borderless Canvas-to-Video Picture-in-Picture lifecycle with
 * background-tab-resilient rendering, live preference/theme sync, full resource
 * teardown, and automatic in-page fallback activation.
 */
export function usePictureInPicture({
  clockFormat,
  showSeconds,
  theme,
  reducedMotion,
}: UsePictureInPictureOptions): UsePictureInPictureResult {
  const [mode, setMode] = useState<PiPMode>('idle');
  const [notice, setNotice] = useState<string | null>(null);

  const isNativeSupported = isNativePiPSupported();

  // Keep latest render options in refs so live changes apply immediately without restarting PiP
  const clockFormatRef = useRef(clockFormat);
  const showSecondsRef = useRef(showSeconds);
  const themeRef = useRef(theme);
  const reducedMotionRef = useRef(reducedMotion);
  const modeRef = useRef<PiPMode>(mode);

  clockFormatRef.current = clockFormat;
  showSecondsRef.current = showSeconds;
  themeRef.current = theme;
  reducedMotionRef.current = reducedMotion;
  modeRef.current = mode;

  // Native PiP resource refs
  const isTransitioningRef = useRef(false);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const intervalRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const leaveHandlerRef = useRef<(() => void) | null>(null);
  const hourglassStateRef = useRef<HourglassSimulationState>(
    createHourglassState(getHourlyProgress(new Date())),
  );
  const lastTickDateRef = useRef<Date>(new Date());
  const lastFrameTimeRef = useRef<number>(Date.now());

  const clearNoticeTimer = useCallback(() => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
  }, []);

  const dismissNotice = useCallback(() => {
    clearNoticeTimer();
    setNotice(null);
  }, [clearNoticeTimer]);

  const stopCompositorLoop = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const renderCompositorFrame = useCallback(() => {
    const ctx = ctxRef.current;
    if (!ctx) {
      return;
    }

    const now = new Date();
    const nowMs = now.getTime();
    const deltaMs = Math.max(0, nowMs - lastFrameTimeRef.current);
    lastFrameTimeRef.current = nowMs;

    if (
      didHourRollOver(lastTickDateRef.current, now) &&
      !reducedMotionRef.current
    ) {
      hourglassStateRef.current = startHourglassFlip(hourglassStateRef.current);
    }
    lastTickDateRef.current = now;

    hourglassStateRef.current = advanceHourglassState(
      hourglassStateRef.current,
      deltaMs,
      getHourlyProgress(now),
      reducedMotionRef.current,
    );

    drawPiPFrame(ctx, {
      width: PIP_CANVAS_WIDTH,
      height: PIP_CANVAS_HEIGHT,
      now,
      clockFormat: clockFormatRef.current,
      showSeconds: showSecondsRef.current,
      palette: themeRef.current.canvas,
      hourglassState: hourglassStateRef.current,
      reducedMotion: reducedMotionRef.current,
    });
  }, []);

  const startCompositorLoop = useCallback(
    (isReduced: boolean) => {
      stopCompositorLoop();
      const fps = isReduced ? PIP_REDUCED_MOTION_FPS : PIP_ACTIVE_FPS;
      const intervalMs = Math.round(1000 / fps);
      lastFrameTimeRef.current = Date.now();
      intervalRef.current = window.setInterval(
        renderCompositorFrame,
        intervalMs,
      );
    },
    [renderCompositorFrame, stopCompositorLoop],
  );

  const cleanupNativeResources = useCallback(() => {
    stopCompositorLoop();

    if (videoRef.current && leaveHandlerRef.current) {
      videoRef.current.removeEventListener(
        'leavepictureinpicture',
        leaveHandlerRef.current,
      );
      leaveHandlerRef.current = null;
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }

    if (videoRef.current) {
      try {
        videoRef.current.pause();
      } catch {
        // Ignore pause errors in non-media test environments
      }
      videoRef.current.srcObject = null;
      videoRef.current = null;
    }

    ctxRef.current = null;
  }, [stopCompositorLoop]);

  const activateFallback = useCallback(() => {
    clearNoticeTimer();
    setMode('fallback');
    setNotice(FALLBACK_NOTICE_MESSAGE);
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
      noticeTimerRef.current = null;
    }, FALLBACK_NOTICE_DURATION_MS);
  }, [clearNoticeTimer]);

  const enterPiP = useCallback(async () => {
    if (isTransitioningRef.current || modeRef.current !== 'idle') {
      return;
    }

    if (!isNativePiPSupported()) {
      activateFallback();
      return;
    }

    isTransitioningRef.current = true;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = PIP_CANVAS_WIDTH;
      canvas.height = PIP_CANVAS_HEIGHT;

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        activateFallback();
        return;
      }

      ctxRef.current = ctx;

      const initialNow = new Date();
      lastTickDateRef.current = initialNow;
      lastFrameTimeRef.current = initialNow.getTime();
      hourglassStateRef.current = createHourglassState(
        getHourlyProgress(initialNow),
      );

      // Draw frame 0 before captureStream so the video has valid dimensions immediately
      drawPiPFrame(ctx, {
        width: PIP_CANVAS_WIDTH,
        height: PIP_CANVAS_HEIGHT,
        now: initialNow,
        clockFormat: clockFormatRef.current,
        showSeconds: showSecondsRef.current,
        palette: themeRef.current.canvas,
        hourglassState: hourglassStateRef.current,
        reducedMotion: reducedMotionRef.current,
      });

      const fps = reducedMotionRef.current
        ? PIP_REDUCED_MOTION_FPS
        : PIP_ACTIVE_FPS;
      const stream = canvas.captureStream(fps);
      streamRef.current = stream;

      const video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      videoRef.current = video;

      startCompositorLoop(reducedMotionRef.current);

      await video.play();
      await video.requestPictureInPicture();

      const handleLeavePiP = () => {
        cleanupNativeResources();
        setMode('idle');
      };

      leaveHandlerRef.current = handleLeavePiP;
      video.addEventListener('leavepictureinpicture', handleLeavePiP);

      clearNoticeTimer();
      setNotice(null);
      setMode('native');
    } catch {
      cleanupNativeResources();
      activateFallback();
    } finally {
      isTransitioningRef.current = false;
    }
  }, [
    activateFallback,
    cleanupNativeResources,
    clearNoticeTimer,
    startCompositorLoop,
  ]);

  const exitPiP = useCallback(async () => {
    if (isTransitioningRef.current || modeRef.current === 'idle') {
      return;
    }

    if (modeRef.current === 'fallback') {
      dismissNotice();
      setMode('idle');
      return;
    }

    isTransitioningRef.current = true;

    try {
      // Detach leave listener first to prevent duplicate teardown
      if (videoRef.current && leaveHandlerRef.current) {
        videoRef.current.removeEventListener(
          'leavepictureinpicture',
          leaveHandlerRef.current,
        );
        leaveHandlerRef.current = null;
      }

      if (
        typeof document !== 'undefined' &&
        document.pictureInPictureElement &&
        typeof document.exitPictureInPicture === 'function'
      ) {
        try {
          await document.exitPictureInPicture();
        } catch {
          // Always proceed with local resource cleanup
        }
      }
    } finally {
      cleanupNativeResources();
      setMode('idle');
      isTransitioningRef.current = false;
    }
  }, [cleanupNativeResources, dismissNotice]);

  const togglePiP = useCallback(async () => {
    if (modeRef.current === 'idle') {
      await enterPiP();
    } else {
      await exitPiP();
    }
  }, [enterPiP, exitPiP]);

  // Adjust compositor cadence dynamically if reducedMotion changes during active native PiP
  useEffect(() => {
    if (mode === 'native' && ctxRef.current) {
      startCompositorLoop(reducedMotion);
    }
  }, [mode, reducedMotion, startCompositorLoop]);

  // Unmount cleanup
  useEffect(() => {
    return () => {
      clearNoticeTimer();
      const activeVideo = videoRef.current;
      cleanupNativeResources();
      if (
        typeof document !== 'undefined' &&
        activeVideo &&
        document.pictureInPictureElement === activeVideo &&
        typeof document.exitPictureInPicture === 'function'
      ) {
        document.exitPictureInPicture().catch(() => {
          // Ignore exit errors during unmount
        });
      }
    };
  }, [cleanupNativeResources, clearNoticeTimer]);

  return {
    mode,
    isActive: mode !== 'idle',
    isNativeSupported,
    notice,
    enterPiP,
    exitPiP,
    togglePiP,
    dismissNotice,
  };
}
