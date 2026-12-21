export const HOURGLASS_FLIP_DURATION_MS = 1100;
export const MAX_SIMULATION_DELTA_MS = 50;
export const SAND_PARTICLE_COUNT = 28;

export interface SandParticle {
  /** Normalized horizontal offset from neck center (-1..1). */
  x: number;
  /** Normalized vertical fall progress from neck (0) to mound apex (1). */
  y: number;
  /** Normalized vertical velocity (units per second). */
  vy: number;
  /** Subtle normalized horizontal drift (units per second). */
  vx: number;
  /** Normalized grain radius multiplier. */
  size: number;
  /** Particle opacity (0..1). */
  alpha: number;
}

export interface ChamberFillMetrics {
  progress: number;
  upperFillRatio: number;
  lowerFillRatio: number;
}

export interface HourglassSimulationState {
  progress: number;
  isFlipping: boolean;
  flipElapsedMs: number;
  flipAngleRad: number;
  particles: SandParticle[];
}

function clampProgress(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  if (value <= 0) {
    return 0;
  }
  if (value >= 1) {
    return 1;
  }
  return value;
}

function easeInOutCubic(t: number): number {
  if (t <= 0) {
    return 0;
  }
  if (t >= 1) {
    return 1;
  }
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function createInitialParticles(count: number): SandParticle[] {
  const particles: SandParticle[] = [];
  for (let i = 0; i < count; i += 1) {
    const phase = (i * 0.61803398875) % 1;
    const spread = ((i * 7) % 11) / 10 - 0.5;
    particles.push({
      x: spread * 0.22,
      y: phase,
      vy: 0.75 + ((i * 3) % 7) * 0.08,
      vx: spread * 0.14,
      size: 0.65 + ((i * 5) % 4) * 0.2,
      alpha: 0.55 + ((i * 3) % 5) * 0.1,
    });
  }
  return particles;
}

/**
 * Converts linear wall-clock hourly progress [0, 1] into visually plausible
 * upper-chamber depletion and lower-chamber mound height ratios.
 */
export function computeChamberFill(progress: number): ChamberFillMetrics {
  const clamped = clampProgress(progress);
  const remaining = 1 - clamped;

  return {
    progress: clamped,
    upperFillRatio: remaining <= 0 ? 0 : Math.pow(remaining, 0.72),
    lowerFillRatio: clamped <= 0 ? 0 : Math.pow(clamped, 0.78),
  };
}

/**
 * Creates an initial hourglass simulation state synchronized immediately
 * to the given wall-clock hourly progress fraction.
 */
export function createHourglassState(
  initialProgress: number,
): HourglassSimulationState {
  return {
    progress: clampProgress(initialProgress),
    isFlipping: false,
    flipElapsedMs: 0,
    flipAngleRad: 0,
    particles: createInitialParticles(SAND_PARTICLE_COUNT),
  };
}

/**
 * Transitions the hourglass into the top-of-hour 180-degree flip animation.
 */
export function startHourglassFlip(
  state: HourglassSimulationState,
): HourglassSimulationState {
  return {
    ...state,
    isFlipping: true,
    flipElapsedMs: 0,
    flipAngleRad: 0,
  };
}

/**
 * Advances particle physics, hourly flip rotation, and wall-clock progress
 * by deltaMs (clamped to <= 50ms to guard against tab-sleep jumps).
 */
export function advanceHourglassState(
  state: HourglassSimulationState,
  deltaMs: number,
  liveProgress: number,
  reducedMotion: boolean,
): HourglassSimulationState {
  const clampedProgress = clampProgress(liveProgress);

  if (reducedMotion) {
    return {
      ...state,
      progress: clampedProgress,
      isFlipping: false,
      flipElapsedMs: 0,
      flipAngleRad: 0,
    };
  }

  const clampedDeltaMs = Number.isFinite(deltaMs)
    ? Math.max(0, Math.min(MAX_SIMULATION_DELTA_MS, deltaMs))
    : 0;

  if (state.isFlipping) {
    const nextElapsed = state.flipElapsedMs + clampedDeltaMs;
    if (nextElapsed >= HOURGLASS_FLIP_DURATION_MS) {
      return {
        progress: clampedProgress,
        isFlipping: false,
        flipElapsedMs: 0,
        flipAngleRad: 0,
        particles: createInitialParticles(state.particles.length),
      };
    }

    const t = nextElapsed / HOURGLASS_FLIP_DURATION_MS;
    return {
      ...state,
      flipElapsedMs: nextElapsed,
      flipAngleRad: easeInOutCubic(t) * Math.PI,
    };
  }

  const dtSec = clampedDeltaMs / 1000;
  const gravity = 2.4;

  const nextParticles = state.particles.map((particle, index) => {
    let nextVy = particle.vy + gravity * dtSec;
    let nextY = particle.y + nextVy * dtSec;
    let nextX = particle.x + particle.vx * dtSec;

    if (nextY >= 1) {
      const spread = ((index * 7 + Math.floor(clampedProgress * 1000)) % 11) / 10 - 0.5;
      nextY = nextY % 1;
      nextVy = 0.72 + ((index * 3) % 7) * 0.08;
      nextX = spread * 0.16;
    }

    return {
      ...particle,
      x: Math.max(-1, Math.min(1, nextX)),
      y: nextY,
      vy: nextVy,
    };
  });

  return {
    ...state,
    progress: clampedProgress,
    particles: nextParticles,
  };
}
