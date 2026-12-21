# Implementation Plan: P3-S1 — Borderless Canvas-to-Video PiP & In-Page Floating Fallback

## 1. Technical Approach
- **Strict Separation of Concerns:**
  1. **Domain Types (`src/types/pip.ts`):** Define `PiPMode` (`'idle' | 'native' | 'fallback'`), `PiPState`, and compositor/hook option interfaces.
  2. **Pure PiP Compositor (`src/utils/pipCompositor.ts`):** Framework-agnostic Canvas 2D renderer (`drawPiPFrame(ctx, options)`) at `640 × 360` (16:9 widescreen) that draws an edge-to-edge themed gradient (`palette.bgStops`), subtle ambient radial glow (`palette.accentGlow`), the animated hourglass on the left by directly reusing `drawHourglass` (`src/utils/hourglassRenderer.ts`), and the live tabular digital clock on the right by directly reusing `formatClockParts` (`src/utils/clockFormat.ts`). Zero borders, frames, or window chrome.
  3. **PiP Lifecycle Hook (`src/hooks/usePictureInPicture.ts`):**
     - Exports pure `isNativePiPSupported()` capability check (`document.pictureInPictureEnabled`, `HTMLCanvasElement.prototype.captureStream`, `HTMLVideoElement.prototype.requestPictureInPicture`).
     - Maintains latest `clockFormat`, `showSeconds`, `theme`, and `reducedMotion` in refs so live preference or theme changes update the next PiP frame immediately without restarting the stream.
     - Drives compositor frames via a background-resilient `setInterval` (`~30 fps` normal, `~1 fps` when `reducedMotion === true`), computing wall-clock time (`new Date()`) and `getHourlyProgress(now)` directly each tick and triggering `startHourglassFlip` on top-of-hour rollovers so native PiP keeps animating accurately even when the main tab is hidden.
     - Guards concurrent transitions via a ref, cleans up intervals / `MediaStreamTrack`s / `leavepictureinpicture` listeners on native close, manual exit, error, and unmount, and automatically falls back to `mode: 'fallback'` with a brief status notice whenever native PiP is unsupported or throws/blocks.
  4. **In-Page Draggable Fallback (`src/components/FloatingMiniClock.tsx`):**
     - Compact, borderless-feeling `position: fixed` widget (`z-40`) styled edge-to-edge with the active theme gradient, displaying a compact `HourglassCanvas` alongside the live formatted digital time (`formatClockParts`) with `tabular-nums`.
     - Pointer-event drag handling (`pointerdown`, `pointermove`, `pointerup`) with viewport clamping (`clampFloatingPosition` pure helper) on drag and window resize, ignoring drags initiated on the accessible close button.
     - Includes a brief, non-intrusive `role="status"` / `aria-live="polite"` notice pill when fallback activates (auto-dismisses after 4 seconds and supports manual dismiss).
  5. **Workspace Integration (`src/App.tsx`):**
     - Introduce a lightweight `HourTaskWorkspace` child inside `ThemeProvider` so it reads `useTheme()` (`theme`, `reducedMotion`), invokes `usePictureInPicture(...)`, wires `onTogglePiP` and `isPiPActive` into `ControlBar`, and mounts `FloatingMiniClock` + status notice when active.

## 2. Planned File Changes
### Create
- `src/types/pip.ts` — `PiPMode` and `PiPState` TypeScript types.
- `src/utils/pipCompositor.ts` — Pure borderless 16:9 Canvas 2D PiP frame compositor reusing `drawHourglass` and `formatClockParts`.
- `src/hooks/usePictureInPicture.ts` — Native Canvas-to-Video PiP capability detection, stream/timer lifecycle, `leavepictureinpicture` sync, cleanup, and automatic fallback state machine.
- `src/components/FloatingMiniClock.tsx` — Draggable, viewport-clamped in-page fallback mini-clock widget and non-intrusive `role="status"` notice.
- `src/test/pipCompositor.test.ts` — Unit tests for `drawPiPFrame` (12h/24h, seconds on/off, theme palette gradient, hourglass invocation, reduced-motion mode).
- `src/test/usePictureInPicture.test.tsx` — Hook tests for capability detection, native PiP enter/exit, `leavepictureinpicture` teardown, live config updates, error-triggered fallback, and unmount cleanup.
- `src/test/FloatingMiniClock.test.tsx` — Component tests for fallback rendering, pointer dragging + viewport clamping, close button dismissal, and status notice behavior.

### Modify
- `src/App.tsx` — Wire `usePictureInPicture` inside `ThemeProvider` via `HourTaskWorkspace`, pass `onTogglePiP` / `isPiPActive` to `ControlBar`, and render `FloatingMiniClock` and fallback notice.
- `src/test/App.test.tsx` — Verify PiP button in `ControlBar` is enabled and toggles fallback cleanly in JSDOM (where native Video PiP is unsupported).

## 3. Data & Migration Plan
None — PiP state and fallback coordinates are ephemeral session state; `hourtask_preferences_v1` in `localStorage` is unchanged.

## 4. Verification & Test Strategy
- **AC 1 (Borderless 16:9 Canvas-to-Video PiP):** `src/test/pipCompositor.test.ts` verifies full-bleed theme gradient fill, `drawHourglass` call, and clock text rendering; `src/test/usePictureInPicture.test.tsx` verifies `captureStream`, `video.play()`, and `requestPictureInPicture()` on supported browsers.
- **AC 2 (Live Preference & Theme Sync):** `src/test/usePictureInPicture.test.tsx` updates `clockFormat`, `showSeconds`, and `theme` while `mode === 'native'` and verifies subsequent frames reflect the updated values without exiting PiP.
- **AC 3 (Wall-Clock Sync, Hourly Flip & Reduced Motion):** `src/test/pipCompositor.test.ts` and `src/test/usePictureInPicture.test.tsx` verify interval-driven ticking (`~30 fps` normal, `~1 fps` reduced motion) and hour rollover flip triggering.
- **AC 4 (Clean Exit & Resource Teardown):** `src/test/usePictureInPicture.test.tsx` tests both `leavepictureinpicture` event dispatch and `togglePiP()` / unmount, asserting `track.stop()`, `clearInterval`, `video.srcObject = null`, and `mode === 'idle'`.
- **AC 5 (Automatic Fallback, Dragging & Status Notice):** `src/test/usePictureInPicture.test.tsx`, `src/test/FloatingMiniClock.test.tsx`, and `src/test/App.test.tsx` verify automatic fallback when unsupported or rejected, pointer drag with viewport clamping, close dismissal, and `role="status"` notice rendering/auto-dismiss.
- **AC 6 (Full Suite, Typecheck & Build):** Execute `atool verify P3-S1 --json` (`npm test`, `npm run typecheck`, `npm run build`).
