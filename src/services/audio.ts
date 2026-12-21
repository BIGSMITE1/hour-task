interface ToneStep {
  frequencyHz: number;
  offsetSec: number;
  durationSec: number;
  peakGain: number;
  waveType: OscillatorType;
}

type AudioContextCtor = typeof AudioContext;

let sharedAudioContext: AudioContext | null = null;

function resolveAudioContextConstructor(): AudioContextCtor | null {
  if (typeof globalThis === 'undefined') {
    return null;
  }

  const win = globalThis as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
  };

  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

function getOrCreateAudioContext(): AudioContext | null {
  if (sharedAudioContext && sharedAudioContext.state !== 'closed') {
    return sharedAudioContext;
  }

  const Ctor = resolveAudioContextConstructor();
  if (!Ctor) {
    return null;
  }

  try {
    sharedAudioContext = new Ctor();
    return sharedAudioContext;
  } catch {
    return null;
  }
}

function scheduleChime(steps: readonly ToneStep[]): boolean {
  const ctx = getOrCreateAudioContext();
  if (!ctx) {
    return false;
  }

  try {
    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      void ctx.resume().catch(() => {
        // Ignore browser autoplay policy blocks silently
      });
    }

    const baseTime = ctx.currentTime;

    for (const step of steps) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startTime = baseTime + step.offsetSec;
      const attackEnd = startTime + 0.025;
      const stopTime = startTime + step.durationSec;

      osc.type = step.waveType;
      osc.frequency.setValueAtTime(step.frequencyHz, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(step.peakGain, attackEnd);
      gain.gain.exponentialRampToValueAtTime(0.0001, stopTime);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // Ignore cleanup errors
        }
      };

      osc.start(startTime);
      osc.stop(stopTime + 0.01);
    }

    return true;
  } catch {
    return false;
  }
}

const HOURLY_FLIP_TONES: readonly ToneStep[] = [
  {
    frequencyHz: 523.25, // C5
    offsetSec: 0,
    durationSec: 0.48,
    peakGain: 0.06,
    waveType: 'sine',
  },
  {
    frequencyHz: 659.25, // E5
    offsetSec: 0.16,
    durationSec: 0.62,
    peakGain: 0.055,
    waveType: 'triangle',
  },
];

const TASK_COMPLETE_TONES: readonly ToneStep[] = [
  {
    frequencyHz: 587.33, // D5
    offsetSec: 0,
    durationSec: 0.16,
    peakGain: 0.055,
    waveType: 'sine',
  },
  {
    frequencyHz: 880.0, // A5
    offsetSec: 0.09,
    durationSec: 0.28,
    peakGain: 0.05,
    waveType: 'sine',
  },
];

/**
 * Plays a subtle synthesized two-tone bell chime at the top of the hour when
 * audio cues are enabled. Strictly silent (no AudioContext allocation) when muted.
 */
export function playHourlyFlipChime(enabled: boolean): boolean {
  if (!enabled) {
    return false;
  }
  return scheduleChime(HOURLY_FLIP_TONES);
}

/**
 * Plays a soft, crisp ascending ping when a task is marked complete and audio
 * cues are enabled. Strictly silent when muted.
 */
export function playTaskCompleteChime(enabled: boolean): boolean {
  if (!enabled) {
    return false;
  }
  return scheduleChime(TASK_COMPLETE_TONES);
}

/**
 * Resets the lazily cached AudioContext singleton (for isolated unit tests).
 */
export function resetAudioContextForTests(): void {
  sharedAudioContext = null;
}
