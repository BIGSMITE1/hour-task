---
artifact: spec
status: approved
version: 2
updated_at: '2026-12-21T06:14:04Z'
upstream_hashes:
  project_context: c9eea1679bf28fb44dbd1acb7530306f5493df9649b3681c51f5742794af38eb
---

# Specification: P2-S3 — HTML5 Canvas 2D Wall-Clock Animated Hourglass

## 1. Traceability
- **Roadmap Phase:** `PHASE-2` — Dynamic Themes, Full-Screen Clock & Animated Hourglass
- **Specification ID:** `P2-S3`
- **Depends On:** `P2-S2` (`IMPLEMENTED` — provides `MainStage` with `hourglassSlot`, `ClockSnapshot` with `hourlyProgress` and `rolloverCount`, and `ThemeCanvasPalette` from `P2-S1`)
- **Project Context References:**
  - Section 4.3 — Animated Hourglass (Core Visual Identity)
  - Section 4.7 — Accessibility & `prefers-reduced-motion`
  - Section 7 — Non-Functional Requirements (Performance & Resource Efficiency, Visual Polish, Reliability & Time Accuracy)
  - `ADR-001` — HTML5 Canvas 2D Wall-Clock Hourglass & Canvas-to-Video Borderless PiP

## 2. Objective & Scope

### Objective
Deliver HourTask's visual centerpiece: a smooth, lightweight, theme-adaptive **HTML5 Canvas 2D animated hourglass** strictly synchronized to the wall-clock hour (`:00:00` to `:59:59`), featuring continuous falling sand particles, realistic upper-chamber depletion and lower-chamber mound accumulation, a smooth 180-degree hourly flip animation at `:00`, visibility-aware pause/resume, and a reusable renderer module ready for direct reuse in `P3-S1`'s Picture-in-Picture compositor.

### In Scope
- **Pure Hourglass Simulation & Flip State Machine (`src/utils/hourglassState.ts`):**
  - Data types and pure update helpers for the hourglass simulation (`HourglassSimulationState`, `SandParticle`, `HourglassFlipState`).
  - Realistic chamber fill geometry mapping (`computeChamberFill(progress)`) converting linear wall-clock progress `p ∈ [0, 1)` into visually accurate upper-chamber fill level and lower-chamber mound height.
  - Smooth hourly flip state machine (`startHourglassFlip`, `advanceHourglassState`) managing a `1100ms` ease-in-out `0 -> π` rotation triggered at top-of-hour (`:00`), pausing falling sand during rotation, and resetting cleanly to `angle = 0` for the new hour.
  - Bounded, lightweight falling-sand particle pool (deterministic initialization + gravity step with clamped `dt <= 50ms` and splash/settle recycling).
- **Reusable Canvas 2D Renderer (`src/utils/hourglassRenderer.ts`):**
  - Framework-agnostic `drawHourglass(ctx, options)` rendering function accepting any `CanvasRenderingContext2D`, bounding box (`x`, `y`, `width`, `height`), `HourglassSimulationState`, `ThemeCanvasPalette`, and `reducedMotion` flag — designed for direct reuse by `P3-S1`'s `pipCompositor`.
  - Draws soft ambient aura glow, polished hourglass top/bottom end-caps and glass frame, curved glass bulb geometry with specular highlight, depleting upper sand with subtle funnel dimple, active falling stream + grain particles, and accumulating lower conical sand mound with light/main/shadow shading.
- **`HourglassCanvas` React Component (`src/components/HourglassCanvas.tsx`):**
  - Mounts an accessible `<canvas>` (`role="img"`, dynamic `aria-label` reflecting remaining minutes/hourly progress) sized responsively inside `MainStage`'s `hourglassSlot`.
  - Applies `window.devicePixelRatio` scaling for sharp Retina/HiDPI rendering.
  - Runs a `requestAnimationFrame` loop synchronized to real wall-clock progress (`getHourlyProgress(new Date())`), triggering the hourly flip whenever `rolloverCount` increments.
  - Automatically pauses animation while `document.visibilityState === 'hidden'` and resyncs immediately to exact wall-clock progress on return (`visibilitychange`).
  - In `prefers-reduced-motion: reduce` mode: skips the continuous 60fps particle loop and 180° flip rotation, rendering crisp static wall-clock sand levels on clock updates.
- **App Integration (`src/App.tsx`):**
  - Mounts `HourglassCanvas` into `MainStage`'s `hourglassSlot`, replacing the `P2-S2` placeholder silhouette.
- **Automated Tests (`src/test/`):**
  - Unit tests (`src/test/hourglassState.test.ts`) verifying wall-clock progress mapping (`0`, `0.25`, `0.5`, `0.99`, out-of-range clamping), flip trigger/easing/completion/reset, particle pool bounds & gravity step, and reduced-motion static state.
  - Component tests (`src/test/HourglassCanvas.test.tsx`) verifying canvas rendering, accessible progress label, flip trigger on `rolloverCount` increment, visibility pause/resume, and reduced-motion behavior (no continuous rAF loop).

### Out of Scope
- Picture-in-Picture canvas compositor (`pipCompositor`), `captureStream()`, Video PiP lifecycle, and floating mini-clock fallback (`P3-S1`).
- To-do list store and collapsible sidebar (`P4-S1`, `P4-S2`).
- Web Audio API hourly flip chime synthesis and keyboard shortcuts (`P5-S1`).

## 3. Functional Requirements

1. **Strict Wall-Clock Hourly Synchronization:**
   - The hourglass represents the exact current wall-clock hour (`:00:00.000` to `:59:59.999`).
   - On initial page load, upper-chamber sand immediately reflects remaining time (`1 - progress`) and lower-chamber sand immediately reflects elapsed time (`progress`) — never starting arbitrarily full at `0%` unless the local clock is at `:00:00`.
   - During normal motion, progress updates smoothly per frame from live wall-clock time (`getHourlyProgress(new Date())`) so sand depletion is continuous and drift-free.

2. **Realistic Sand Flow & Accumulation:**
   - When not flipping and `progress < 0.9995`, a delicate central sand stream and bounded pool of lightweight falling particles flow from the glass neck down to the apex of the lower sand mound.
   - Upper sand surface exhibits a subtle inward funnel dip toward the neck while draining; lower chamber accumulates a smooth conical sand pile that grows proportionally with `progress` and reflects theme-matched `sandLight`, `sandMain`, and `sandShadow` tones.

3. **Hourly Flip Animation (`:00`):**
   - Whenever `rolloverCount` increments (top-of-hour `:00` rollover from `useClock`), the hourglass enters the flip state:
     - Rotates smoothly through `180°` (`0` to `Math.PI` radians) over `1100ms` using a smooth cubic ease-in-out curve.
     - Pauses the falling sand stream and holds the pre-flip full-lower / empty-upper visual silhouette during rotation so the physical flip looks natural.
     - Upon reaching `180°`, completes the flip, resets `flipAngle = 0`, resets particles cleanly, and resumes draining from the top chamber synchronized to the new hour's live progress.
   - Supports an optional `onFlipStart?: () => void` prop so `P5-S1` can trigger the optional hourly chime cleanly.

4. **Theme-Adaptive Canvas Rendering (Shared with PiP):**
   - `drawHourglass(ctx, options)` consumes `ThemeCanvasPalette` directly (`glassStroke`, `glassFill`, `frameColor`, `sandLight`, `sandMain`, `sandShadow`, `accentGlow`) so the hourglass adapts seamlessly to all 7 time-of-day themes without parsing DOM CSS variables on every frame.
   - `drawHourglass` is completely decoupled from React DOM APIs so `P3-S1` can call it directly inside `pipCompositor`.

5. **Performance, Visibility Pause & `prefers-reduced-motion`:**
   - Clamps per-frame `deltaMs` to `[0, 50]` ms so returning from a throttled frame never causes particle teleportation.
   - Listens to `document.visibilitychange`: cancels `requestAnimationFrame` while `document.visibilityState === 'hidden'` and resumes + immediately resyncs progress when visible again.
   - When `reducedMotion` is `true`:
     - Does **not** run a continuous `requestAnimationFrame` loop.
     - Does **not** run the 180° flip rotation or falling particle animation.
     - Draws crisp static hourglass frames reflecting the exact live wall-clock `progress` whenever `snapshot` or `theme` updates.

6. **Accessibility:**
   - Canvas renders with `role="img"` and a clear `aria-label` (e.g., `"Animated hourly hourglass: 42% of the current hour elapsed"`).

## 4. Data & Interface Contracts

### `src/utils/hourglassState.ts`
```ts
export const HOURGLASS_FLIP_DURATION_MS = 1100;

export interface SandParticle {
  x: number; // normalized offset from center (-1..1)
  y: number; // normalized fall progress from neck (0) to mound apex (1)
  vy: number; // normalized vertical velocity
  vx: number; // subtle horizontal drift
  size: number; // normalized grain radius
  alpha: number;
}

export interface ChamberFillMetrics {
  progress: number; // clamped [0, 1]
  upperFillRatio: number; // visual height ratio in upper bulb [0, 1]
  lowerFillRatio: number; // visual height ratio in lower bulb [0, 1]
}

export interface HourglassSimulationState {
  progress: number;
  isFlipping: boolean;
  flipElapsedMs: number;
  flipAngleRad: number; // 0..Math.PI
  particles: SandParticle[];
}

export function computeChamberFill(progress: number): ChamberFillMetrics;
export function createHourglassState(initialProgress: number): HourglassSimulationState;
export function startHourglassFlip(state: HourglassSimulationState): HourglassSimulationState;
export function advanceHourglassState(
  state: HourglassSimulationState,
  deltaMs: number,
  liveProgress: number,
  reducedMotion: boolean,
): HourglassSimulationState;
```

### `src/utils/hourglassRenderer.ts`
```ts
import type { ThemeCanvasPalette } from '@/types/theme';
import type { HourglassSimulationState } from './hourglassState';

export interface DrawHourglassOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  state: HourglassSimulationState;
  palette: ThemeCanvasPalette;
  reducedMotion?: boolean;
}

export function drawHourglass(
  ctx: CanvasRenderingContext2D,
  options: DrawHourglassOptions,
): void;
```

### `src/components/HourglassCanvas.tsx`
```ts
export interface HourglassCanvasProps {
  hourlyProgress: number;
  rolloverCount: number;
  size?: number;
  onFlipStart?: () => void;
}
```

## 5. Edge Cases, Error Handling & Security
- **Missing Canvas 2D Context (e.g., JSDOM without canvas package):** `HourglassCanvas` MUST safely guard `const ctx = canvas.getContext('2d'); if (!ctx) return;` without throwing runtime errors in headless/test environments.
- **Out-of-Range / NaN Progress:** `computeChamberFill` and `advanceHourglassState` MUST clamp progress into `[0, 1]` and treat non-finite values as `0`.
- **Tab Hidden Across Hour Boundary:** If the tab is hidden at `:59:50` and reopened at `:02:15`, `visibilitychange` + `useClock` resyncs immediately to the new hour's live progress without getting stuck in a half-flipped state.
- **Rapid Double Rollover:** Calling `startHourglassFlip` while already flipping safely restarts or preserves clean bounded flip state without NaN angles or unbounded timers.
- **Unmount Cleanup:** `HourglassCanvas` cancels any active `requestAnimationFrame` and removes `visibilitychange` listeners on unmount.

## 6. Acceptance Criteria
- [ ] `HourglassCanvas` mounts centered inside `MainStage`'s `hourglassSlot` with crisp Canvas 2D rendering adapted to all 7 `ThemeCanvasPalette` definitions.
- [ ] On initial load, upper and lower sand levels immediately reflect the exact elapsed fraction of the current wall-clock hour (`computeChamberFill` + live `getHourlyProgress`).
- [ ] Falling sand stream, bounded gravity particles, and lower-chamber mound accumulation animate smoothly during the hour without excessive CPU/GPU usage.
- [ ] At the top of every hour (`rolloverCount` increment), the hourglass performs a smooth 180-degree flip animation (`0 -> π`) and resets cleanly for the new hourly cycle.
- [ ] Animation pauses cleanly when `document.visibilityState === 'hidden'` and resyncs accurately to live wall-clock progress when returning to the tab.
- [ ] When `prefers-reduced-motion: reduce` is enabled, continuous particle/flip animations pause while static wall-clock sand levels remain accurate.
- [ ] `drawHourglass` is exported as a pure, framework-agnostic Canvas 2D module ready for reuse in `P3-S1` Picture-in-Picture compositing.
- [ ] Automated unit and component tests pass (`npm test`), TypeScript strict check passes (`npm run typecheck`), and production build succeeds cleanly (`npm run build`).

## 7. Open Questions & Ambiguities
None — all ambiguities resolved.
