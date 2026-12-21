# Implementation Plan: P2-S3 — HTML5 Canvas 2D Wall-Clock Animated Hourglass

## 1. Technical Approach

### Architectural Design & Module Boundaries
- **Pure Simulation & Flip State Machine (`src/utils/hourglassState.ts`):**
  - Zero DOM or React dependencies so it can be unit-tested deterministically and reused identically by both `HourglassCanvas` (`P2-S3`) and `pipCompositor` (`P3-S1`).
  - `computeChamberFill(progress)`:
    - Clamps `progress` into `[0, 1]` (non-finite -> `0`).
    - Models conical-bulb volume-to-height visually: `upperFillRatio = Math.pow(1 - p, 0.72)` and `lowerFillRatio = Math.pow(p, 0.78)` so sand depletes smoothly in the upper bulb and accumulates naturally as a rising mound in the lower bulb.
  - `createHourglassState(initialProgress)` initializes a fixed-size bounded pool of 28 lightweight `SandParticle` grains deterministically (seeded golden-ratio distribution, zero `Math.random()`).
  - `startHourglassFlip(state)` transitions `isFlipping = true`, `flipElapsedMs = 0`, `flipAngleRad = 0`.
  - `advanceHourglassState(state, deltaMs, liveProgress, reducedMotion)`:
    - Clamps `deltaMs` into `[0, 50]` ms.
    - When `reducedMotion` is `true`, snaps `isFlipping = false`, `flipAngleRad = 0`, and updates `progress = clamped(liveProgress)` with zero particle motion.
    - When `isFlipping` is `true`, advances `flipElapsedMs`, applies cubic ease-in-out `easeInOutCubic(t)` across `HOURGLASS_FLIP_DURATION_MS` (`1100ms`) to compute `flipAngleRad ∈ [0, Math.PI]`, and upon reaching `>= HOURGLASS_FLIP_DURATION_MS` completes the flip (`isFlipping = false`, `flipElapsedMs = 0`, `flipAngleRad = 0`, fresh particle pool, `progress = clamped(liveProgress)`).
    - When not flipping, updates `progress = clamped(liveProgress)` and integrates particle gravity (`y += vy * dtSec`, `vy += gravity * dtSec`), recycling grains cleanly back to the neck (`y = 0`) when they reach the lower mound apex (`y >= 1`).

- **Reusable Canvas 2D Renderer (`src/utils/hourglassRenderer.ts`):**
  - Exports `drawHourglass(ctx, options)` completely decoupled from React so `P3-S1`'s `pipCompositor` can render the exact same animated hourglass directly onto its offscreen PiP canvas.
  - Rendering pipeline inside `ctx.save() ... ctx.restore()`:
    1. Translate to center of `(x, y, width, height)` and apply subtle scale + `ctx.rotate(state.flipAngleRad)` during hourly flip.
    2. Draw soft radial ambient glow behind the glass using `palette.accentGlow`.
    3. Define reusable upper and lower curved-bulb clip paths (using symmetric cubic Bézier curves tapering smoothly to a narrow neck).
    4. **Upper chamber sand** (clipped to upper bulb): linear gradient (`sandLight` -> `sandMain` -> `sandShadow`) with subtle concave funnel dip at the center when draining (`!isFlipping && progress < 0.999`). During a flip, displays the empty/full pre-flip orientation naturally so the 180° rotation feels physically coherent.
    5. **Lower chamber sand** (clipped to lower bulb): smooth conical mound curve rising to `lowerFillRatio` with `sandLight` highlight on the apex and `sandShadow` depth along the base.
    6. **Falling sand stream & particles** (when `!isFlipping && !reducedMotion && progress < 0.9995`): delicate glowing center stream from neck to mound apex plus individual grain dots with subtle horizontal scatter near impact.
    7. **Glass silhouette & specular reflection**: translucent `glassFill`, crisp `glassStroke` outline, curved left-side specular highlight, and rounded metallic/themed top & bottom end-caps (`frameColor`) with slim side struts or clean floating minimalist caps.

- **`HourglassCanvas` React Component (`src/components/HourglassCanvas.tsx`):**
  - Consumes `useTheme()` (`theme.canvas`, `reducedMotion`) and receives `hourlyProgress`, `rolloverCount`, optional `size` (default `220`), and optional `onFlipStart`.
  - Maintains `stateRef` (`HourglassSimulationState`) initialized immediately from `hourlyProgress` so the very first rendered frame reflects the exact elapsed fraction of the current wall-clock hour.
  - Tracks `prevRolloverRef`: when `rolloverCount > prevRolloverRef.current`, calls `onFlipStart?.()` and starts the flip (unless `reducedMotion` is `true`, in which case it snaps cleanly to the new hour's progress).
  - Configures HiDPI canvas scaling (`canvas.width = size * dpr`, `canvas.height = size * dpr`, `ctx.setTransform(dpr, 0, 0, dpr, 0, 0)`), guarding `if (!ctx) return;` for headless/JSDOM environments.
  - Runs `requestAnimationFrame` only when `!reducedMotion && document.visibilityState !== 'hidden'`, pausing cleanly on `visibilitychange` when hidden and resyncing immediately to `getHourlyProgress(new Date())` upon returning.
  - Renders accessible `<canvas role="img" aria-label={...} />` reporting the elapsed percentage of the current hour.

- **App Integration (`src/App.tsx`):**
  - Mounts `<HourglassCanvas hourlyProgress={clock.hourlyProgress} rolloverCount={clock.rolloverCount} />` into `MainStage`'s `hourglassSlot`.

## 2. Planned File Changes

### Create
- `src/utils/hourglassState.ts` — Pure wall-clock fill geometry, bounded particle physics, and hourly 180° flip state machine.
- `src/utils/hourglassRenderer.ts` — Framework-agnostic Canvas 2D hourglass renderer (`drawHourglass`) shared with `P3-S1` PiP.
- `src/components/HourglassCanvas.tsx` — HiDPI React canvas component with rAF loop, visibility pause/resync, rollover flip trigger, and reduced-motion support.
- `src/test/hourglassState.test.ts` — Unit tests for wall-clock progress mapping, flip lifecycle, particle bounds, and reduced-motion behavior.
- `src/test/HourglassCanvas.test.tsx` — Component tests for canvas rendering, accessible progress label, rollover flip trigger, visibility pause/resume, and reduced-motion static rendering.

### Modify
- `src/App.tsx` — Pass `<HourglassCanvas />` to `MainStage`'s `hourglassSlot`.

## 3. Data & Migration Plan
- **None.** Stateless visual simulation driven purely by `ClockSnapshot` (`hourlyProgress`, `rolloverCount`) and `ThemeCanvasPalette`.

## 4. Verification & Test Strategy

| Acceptance Criterion (`spec.md`) | Automated Verification |
|---|---|
| 1. `HourglassCanvas` mounts centered in `MainStage` with theme-adaptive Canvas 2D rendering | `src/test/HourglassCanvas.test.tsx` & `src/test/App.test.tsx` — verifies `<canvas role="img">` mounts inside `hourglass-stage` and invokes Canvas 2D drawing with active `theme.canvas` |
| 2. Initial load immediately reflects exact elapsed wall-clock hour fraction | `src/test/hourglassState.test.ts` & `src/test/HourglassCanvas.test.tsx` — asserts `computeChamberFill` and `createHourglassState(0.45)` initialize upper/lower ratios immediately and `aria-label` reflects elapsed % |
| 3. Falling sand stream, bounded particles, and lower mound animate smoothly | `src/test/hourglassState.test.ts` — asserts particle pool remains bounded, advances with gravity under clamped `dt <= 50ms`, and recycles cleanly at mound apex |
| 4. Top-of-hour `:00` (`rolloverCount`) triggers smooth `0 -> π` flip and resets cleanly | `src/test/hourglassState.test.ts` & `src/test/HourglassCanvas.test.tsx` — verifies `startHourglassFlip`, mid-flip angle progression, completion reset (`flipAngleRad === 0`, `isFlipping === false`), and `onFlipStart` invocation on `rolloverCount` increment |
| 5. Pauses when `document.visibilityState === 'hidden'` and resyncs on return | `src/test/HourglassCanvas.test.tsx` — dispatches `visibilitychange` (`hidden` -> `visible`) and asserts `cancelAnimationFrame` is called while hidden and rAF resumes on visible |
| 6. `prefers-reduced-motion: reduce` pauses continuous particle/flip animations while keeping static wall-clock levels accurate | `src/test/hourglassState.test.ts` & `src/test/HourglassCanvas.test.tsx` — mocks `matchMedia` reduced motion, verifies zero continuous rAF loop and accurate static `progress` updates |
| 7. `drawHourglass` is framework-agnostic and reusable by `P3-S1` PiP | `src/utils/hourglassRenderer.ts` — pure function accepting `(ctx, DrawHourglassOptions)` with zero React/DOM imports; exercised directly in `HourglassCanvas.test.tsx` |
| 8. Full test suite, strict typecheck, and production build pass cleanly | `atool verify P2-S3 --json` (`npm test`, `npm run typecheck`, `npm run build`) |
