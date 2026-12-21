import { describe, expect, it } from 'vitest';
import {
  advanceHourglassState,
  computeChamberFill,
  createHourglassState,
  HOURGLASS_FLIP_DURATION_MS,
  SAND_PARTICLE_COUNT,
  startHourglassFlip,
} from '@/utils/hourglassState';

describe('hourglassState simulation & flip engine', () => {
  it('maps wall-clock hourly progress to upper depletion and lower accumulation with safe clamping', () => {
    const start = computeChamberFill(0);
    expect(start.upperFillRatio).toBe(1);
    expect(start.lowerFillRatio).toBe(0);

    const mid = computeChamberFill(0.5);
    expect(mid.upperFillRatio).toBeGreaterThan(0.5);
    expect(mid.upperFillRatio).toBeLessThan(0.8);
    expect(mid.lowerFillRatio).toBeGreaterThan(0.4);
    expect(mid.lowerFillRatio).toBeLessThan(0.7);

    const end = computeChamberFill(1);
    expect(end.upperFillRatio).toBe(0);
    expect(end.lowerFillRatio).toBe(1);

    expect(computeChamberFill(-0.5).progress).toBe(0);
    expect(computeChamberFill(2.5).progress).toBe(1);
    expect(computeChamberFill(Number.NaN).progress).toBe(0);
  });

  it('initializes immediately at the exact wall-clock progress with a bounded particle pool', () => {
    const state = createHourglassState(0.42);

    expect(state.progress).toBeCloseTo(0.42, 6);
    expect(state.isFlipping).toBe(false);
    expect(state.flipAngleRad).toBe(0);
    expect(state.particles).toHaveLength(SAND_PARTICLE_COUNT);
  });

  it('advances falling sand particles within bounds under clamped deltaMs', () => {
    const initial = createHourglassState(0.25);
    const next = advanceHourglassState(initial, 500, 0.26, false);

    expect(next.progress).toBeCloseTo(0.26, 6);
    expect(next.particles).toHaveLength(SAND_PARTICLE_COUNT);
    for (const p of next.particles) {
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThan(1);
      expect(p.x).toBeGreaterThanOrEqual(-1);
      expect(p.x).toBeLessThanOrEqual(1);
    }
  });

  it('performs a smooth 0 -> PI hourly flip and resets cleanly upon completion', () => {
    let state = startHourglassFlip(createHourglassState(0.99));
    expect(state.isFlipping).toBe(true);
    expect(state.flipAngleRad).toBe(0);

    // Advance halfway through the flip using clamped 50ms steps
    const halfSteps = Math.floor(HOURGLASS_FLIP_DURATION_MS / 2 / 50);
    for (let i = 0; i < halfSteps; i += 1) {
      state = advanceHourglassState(state, 50, 0.001, false);
    }

    expect(state.isFlipping).toBe(true);
    expect(state.flipAngleRad).toBeGreaterThan(Math.PI * 0.3);
    expect(state.flipAngleRad).toBeLessThan(Math.PI * 0.7);

    // Finish the flip
    for (let i = 0; i < halfSteps + 4; i += 1) {
      state = advanceHourglassState(state, 50, 0.002, false);
    }

    expect(state.isFlipping).toBe(false);
    expect(state.flipAngleRad).toBe(0);
    expect(state.flipElapsedMs).toBe(0);
    expect(state.progress).toBeCloseTo(0.002, 6);
  });

  it('disables flip rotation and particle motion in reduced-motion mode while keeping progress accurate', () => {
    const flipping = startHourglassFlip(createHourglassState(0.3));
    const next = advanceHourglassState(flipping, 32, 0.65, true);

    expect(next.isFlipping).toBe(false);
    expect(next.flipAngleRad).toBe(0);
    expect(next.progress).toBeCloseTo(0.65, 6);
  });
});
