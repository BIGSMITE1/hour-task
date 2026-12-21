import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  playHourlyFlipChime,
  playTaskCompleteChime,
  resetAudioContextForTests,
} from '@/services/audio';

describe('audio service', () => {
  const originalAudioContext = globalThis.AudioContext;

  beforeEach(() => {
    resetAudioContextForTests();
  });

  afterEach(() => {
    resetAudioContextForTests();
    if (originalAudioContext) {
      globalThis.AudioContext = originalAudioContext;
    } else {
      delete (globalThis as unknown as Record<string, unknown>).AudioContext;
    }
    vi.restoreAllMocks();
  });

  it('stays strictly silent without allocating AudioContext when muted (enabled = false)', () => {
    const audioContextCtor = vi.fn();
    globalThis.AudioContext = audioContextCtor as unknown as typeof AudioContext;

    expect(playHourlyFlipChime(false)).toBe(false);
    expect(playTaskCompleteChime(false)).toBe(false);
    expect(audioContextCtor).not.toHaveBeenCalled();
  });

  it('synthesizes subtle oscillators and disconnects nodes cleanly when enabled', () => {
    const oscillators: Array<{
      type: OscillatorType;
      frequency: { setValueAtTime: ReturnType<typeof vi.fn> };
      connect: ReturnType<typeof vi.fn>;
      disconnect: ReturnType<typeof vi.fn>;
      start: ReturnType<typeof vi.fn>;
      stop: ReturnType<typeof vi.fn>;
      onended: (() => void) | null;
    }> = [];

    const gains: Array<{
      gain: {
        setValueAtTime: ReturnType<typeof vi.fn>;
        exponentialRampToValueAtTime: ReturnType<typeof vi.fn>;
      };
      connect: ReturnType<typeof vi.fn>;
      disconnect: ReturnType<typeof vi.fn>;
    }> = [];

    const resume = vi.fn(async () => undefined);

    class MockAudioContext {
      state = 'suspended';
      currentTime = 1.5;
      destination = {};
      resume = resume;

      createOscillator() {
        const osc = {
          type: 'sine' as OscillatorType,
          frequency: { setValueAtTime: vi.fn() },
          connect: vi.fn(),
          disconnect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
          onended: null as (() => void) | null,
        };
        oscillators.push(osc);
        return osc;
      }

      createGain() {
        const gain = {
          gain: {
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
          },
          connect: vi.fn(),
          disconnect: vi.fn(),
        };
        gains.push(gain);
        return gain;
      }
    }

    globalThis.AudioContext =
      MockAudioContext as unknown as typeof AudioContext;

    expect(playHourlyFlipChime(true)).toBe(true);
    expect(resume).toHaveBeenCalledTimes(1);
    expect(oscillators).toHaveLength(2);
    expect(oscillators[0]?.start).toHaveBeenCalledTimes(1);
    expect(oscillators[0]?.stop).toHaveBeenCalledTimes(1);

    // Trigger onended cleanup
    oscillators[0]?.onended?.();
    expect(oscillators[0]?.disconnect).toHaveBeenCalledTimes(1);
    expect(gains[0]?.disconnect).toHaveBeenCalledTimes(1);

    expect(playTaskCompleteChime(true)).toBe(true);
    expect(oscillators).toHaveLength(4);
  });

  it('degrades gracefully without throwing when AudioContext is unavailable', () => {
    delete (globalThis as unknown as Record<string, unknown>).AudioContext;

    expect(playHourlyFlipChime(true)).toBe(false);
    expect(playTaskCompleteChime(true)).toBe(false);
  });
});
