---
artifact: spec
status: approved
version: 2
updated_at: '2026-12-21T06:26:51Z'
upstream_hashes:
  project_context: c9eea1679bf28fb44dbd1acb7530306f5493df9649b3681c51f5742794af38eb
---

# Specification: P3-S1 — Borderless Canvas-to-Video PiP & In-Page Floating Fallback

## 1. Traceability
- **Roadmap Phase:** `PHASE-3` (`Borderless Picture-in-Picture (PiP) Mode`)
- **Specification ID:** `P3-S1`
- **Depends On:** `P2-S3`
- **Project Context References:** Section 4.6 (Borderless Picture-in-Picture Mode), Section 4.7 (Reduced Motion), Section 6 (Browser / Platform APIs), Section 7 (Performance, Visual Polish, Reliability, Security), `ADR-001`

## 2. Objective & Scope

### Objective
Deliver a YouTube-like borderless floating Picture-in-Picture (PiP) window displaying the live synchronized digital clock, animated hourglass, and active time-of-day theme via Canvas-to-Video PiP (`HTMLCanvasElement.captureStream()` + native `HTMLVideoElement.requestPictureInPicture()`), with an automatic draggable in-page `FloatingMiniClock` fallback and brief non-intrusive status notice when native Video PiP is unsupported or blocked.

### In Scope
- Pure Canvas 2D PiP frame compositor (`src/utils/pipCompositor.ts`) rendering borderless 16:9 frames combining the active `ThemeCanvasPalette` background gradient + ambient glow, the reusable `drawHourglass` animation, and the live formatted digital clock (`formatClockParts`).
- Native Video PiP capability detection and lifecycle hook (`src/hooks/usePictureInPicture.ts`) managing offscreen `<canvas>` stream creation, hidden muted `<video>` playback, `requestPictureInPicture()` / `exitPictureInPicture()`, `leavepictureinpicture` synchronization, stream/timer cleanup, and automatic fallback activation.
- Background-tab resilient frame ticking so the PiP clock and hourglass remain synchronized and animate smoothly even when the main HourTask tab is hidden or inactive.
- Draggable in-page fallback widget (`src/components/FloatingMiniClock.tsx`) clamped within viewport bounds, styled cleanly with the active theme, with a subtle close control and brief `aria-live="polite"` status notice when fallback activates.
- Integration into `src/App.tsx` wiring `ControlBar`'s existing `onTogglePiP` and `isPiPActive` props.
- Automated unit and component tests covering capability detection, PiP state transitions, compositor rendering, stream cleanup on native close, and fallback activation/dragging/dismissal.

### Out of Scope
- Global keyboard shortcut binding for toggling PiP (deferred to `P5-S1`).
- Web Audio hourly flip chime playback inside PiP (deferred to `P5-S1`).
- Document Picture-in-Picture API (`window.documentPictureInPicture`) interactive task editing inside PiP (per `ADR-001`, Video PiP is the primary borderless clock + hourglass experience).
- Persisting PiP open/closed state or fallback widget coordinates across page reloads (browsers require a fresh user gesture to enter PiP).

## 3. Functional Requirements

### 3.1 Borderless PiP Frame Compositor (`pipCompositor`)
1. Render frames at a crisp 16:9 widescreen canvas resolution (`640 × 360` default, configurable via options) so native video PiP windows display cleanly without letterboxing or black bars.
2. **Borderless Visual Design:**
   - Fill 100% edge-to-edge with the active theme's `ThemeCanvasPalette.bgStops` gradient and a subtle radial `accentGlow` behind the composition.
   - Render **no** borders, card containers, header bars, window chrome, or decorative frames.
   - Arrange the animated hourglass (left side, reusing `drawHourglass` from `src/utils/hourglassRenderer.ts`) and the live digital clock (right side, using `formatClockParts` from `src/utils/clockFormat.ts`) with generous legibility and balanced proportions.
3. **Live Clock & Theme Synchronization:**
   - Honor the user's current `clockFormat` (`12h` with compact `AM`/`PM` indicator, or `24h`), `showSeconds` toggle, and active `ThemeDefinition` (`theme.canvas` palette) on every rendered frame—reflecting live changes immediately while PiP is open.
   - Compute wall-clock time and hourly progress directly from `new Date()` (via `getHourlyProgress`) during each compositor tick so time and sand levels remain drift-free even when React renders are throttled in a background tab.
   - Detect top-of-hour rollovers (`hours` change to a new hour) inside the compositor loop and trigger the smooth 180-degree hourglass flip animation (`startHourglassFlip`) automatically.
4. **Reduced Motion Support:**
   - When `reducedMotion` is `true`, pause continuous sand-grain motion and flip animations inside the PiP compositor while continuing to update the displayed digital time and static wall-clock sand levels accurately (at a lightweight ~1 fps cadence).

### 3.2 Native Canvas-to-Video PiP Lifecycle (`usePictureInPicture`)
1. **Capability Detection (`isNativePiPSupported`):**
   - Deterministically verify:
     - `typeof document !== 'undefined'` and `document.pictureInPictureEnabled === true`
     - `HTMLCanvasElement.prototype.captureStream` is a function
     - `HTMLVideoElement.prototype.requestPictureInPicture` is a function
2. **Entering Native PiP (`enterPiP`):**
   - Create (or reuse) an offscreen `HTMLCanvasElement` (`640 × 360`) and a hidden `HTMLVideoElement` (`muted = true`, `playsInline = true`).
   - Initialize the hourglass simulation state to current `getHourlyProgress(new Date())` and draw an initial frame immediately before calling `canvas.captureStream(fps)` so the media stream has valid dimensions immediately.
   - Start a background-resilient timer loop (`setInterval`: ~30 fps when motion is enabled, ~1 fps when `reducedMotion` is `true`) that advances the hourglass state and redraws the compositor canvas.
   - Attach the `MediaStream` to `video.srcObject`, await `video.play()`, and await `video.requestPictureInPicture()`.
   - Set PiP state to `mode: 'native'` (`isActive: true`).
3. **Exiting & Cleanup (`exitPiP`):**
   - Attach a `leavepictureinpicture` event listener on the video element so closing the floating PiP window via the OS/browser control immediately triggers full teardown and transitions state back to `mode: 'idle'` (`isActive: false`).
   - Calling `exitPiP` (or toggling while `mode === 'native'`) calls `document.exitPictureInPicture()` when `document.pictureInPictureElement` is present, and always performs cleanup even if `exitPictureInPicture()` rejects.
   - Teardown MUST: clear the compositor interval timer, stop every track in the `MediaStream` (`track.stop()`), detach `video.srcObject = null`, remove the `leavepictureinpicture` listener, and remove any temporary hidden video element if appended.
   - Unmounting the hook cleans up all active timers, streams, listeners, and exits native PiP if still active.
4. **Automatic Fallback Activation:**
   - If `isNativePiPSupported()` is `false`, or if `captureStream`, `video.play()`, or `video.requestPictureInPicture()` throws/rejects (e.g., unsupported browser, permission/policy block), clean up any partially initialized native resources, transition immediately to `mode: 'fallback'` (`isActive: true`), and emit a brief, non-intrusive fallback notice message.
   - Calling `togglePiP()` while `mode === 'fallback'` cleanly closes the fallback widget and returns to `mode: 'idle'`.

### 3.3 In-Page Draggable Fallback Widget (`FloatingMiniClock`)
1. Renders only when `mode === 'fallback'` as a compact, fixed-position floating overlay (`z-40`) styled edge-to-edge with the active theme's gradient (`--ht-bg-start` / `--ht-bg-mid` / `--ht-bg-end` or `theme.canvas.bgStops`), subtle shadow, and zero unnecessary window chrome.
2. Displays a live compact animated hourglass (`HourglassCanvas` or shared compositor canvas) alongside the live synchronized digital time honoring `clockFormat`, `showSeconds`, `theme`, and `reducedMotion`.
3. **Dragging & Viewport Clamping:**
   - Users can drag the floating widget smoothly anywhere within the viewport using Pointer Events (`pointerdown`, `pointermove`, `pointerup`).
   - Position is clamped within visible viewport bounds (with a small safety margin, e.g., `12px`) during dragging and on window resize so the widget cannot become unreachable off-screen.
   - Interactive controls inside the widget (such as the close button) do not initiate a drag.
4. **Dismissal & Status Notice:**
   - Includes a subtle, accessible close button (`aria-label="Close floating mini-clock"`) visible on hover/focus (and touch-accessible).
   - Displays a brief, non-intrusive status notice (`role="status"`, `aria-live="polite"`) when fallback activates (e.g., *"Native Picture-in-Picture is unavailable in this browser. Using floating mini-clock instead."*), which auto-dismisses after ~4 seconds and can also be dismissed manually.

### 3.4 ControlBar & App Integration
1. Wire `usePictureInPicture` in `src/App.tsx` and pass `onTogglePiP={pip.togglePiP}` and `isPiPActive={pip.isActive}` to `ControlBar`.
2. Ensure the `ControlBar` PiP button is enabled, reflects active state via `aria-pressed={pip.isActive}` and updated tooltip (`Open Picture-in-Picture` / `Exit Picture-in-Picture`), and operates cleanly alongside the main clock and hourglass.

## 4. Data & Interface Contracts

```ts
// src/types/pip.ts
export type PiPMode = 'idle' | 'native' | 'fallback';

export interface PiPState {
  mode: PiPMode;
  isActive: boolean;
  isNativeSupported: boolean;
  notice: string | null;
}

// src/utils/pipCompositor.ts
export interface PiPFrameOptions {
  width: number;
  height: number;
  now: Date;
  clockFormat: ClockFormat;
  showSeconds: boolean;
  palette: ThemeCanvasPalette;
  hourglassState: HourglassSimulationState;
  reducedMotion?: boolean;
}

export function drawPiPFrame(
  ctx: CanvasRenderingContext2D,
  options: PiPFrameOptions,
): void;

// src/hooks/usePictureInPicture.ts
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
```

- **State & Props Boundary:** `usePictureInPicture` reads the latest `clockFormat`, `showSeconds`, `theme`, and `reducedMotion` via refs inside the compositor loop so changing display preferences or themes while native PiP is active updates the video stream immediately without restarting PiP.
- **No `localStorage` Schema Changes:** PiP state is ephemeral session state; existing `hourtask_preferences_v1` schema remains unchanged.

## 5. Edge Cases, Error Handling & Security
- **Rapid Double-Click / Concurrent Toggle:** Guard `enterPiP` / `exitPiP` against re-entrant invocations (`isTransitioning` ref) so rapid clicks cannot orphan media streams or leave duplicate timers running.
- **Native PiP Rejected or Blocked:** If `requestPictureInPicture()` throws `NotAllowedError`, `NotSupportedError`, or `InvalidStateError` (or `video.play()` rejects), catch the error cleanly without unhandled promise rejections, tear down any created stream/timer, and fall back seamlessly to `FloatingMiniClock`.
- **Null Canvas 2D Context (e.g., JSDOM or GPU context loss):** If `canvas.getContext('2d')` returns `null`, gracefully fall back to `FloatingMiniClock` without throwing.
- **Small Mobile Viewports:** `FloatingMiniClock` uses compact responsive sizing and clamps its `(x, y)` coordinates within `window.innerWidth` / `window.innerHeight` so it never overflows narrow viewports.
- **Resource Hygiene:** Always stop `MediaStreamTrack`s and clear intervals on `leavepictureinpicture`, manual exit, error fallback, and component unmount to prevent memory or CPU leaks.
- **Security:** Purely client-side Canvas 2D and standard Web Media/PiP APIs; no external URLs, no `dangerouslySetInnerHTML`, no user-supplied HTML strings.

## 6. Acceptance Criteria
- [ ] Activating PiP on supported browsers creates a Canvas-to-Video stream (`captureStream` + `requestPictureInPicture`) rendering a borderless 16:9 composition with the active theme gradient, animated hourglass (`drawHourglass`), and live synchronized digital clock (`formatClockParts`)
- [ ] Changing clock format (`12h`/`24h`), seconds visibility, or theme while PiP is open updates the PiP output live without interrupting the session
- [ ] PiP clock and hourglass remain synchronized with wall-clock time (including top-of-hour flip and `prefers-reduced-motion` support) and continue updating independently via a background-resilient timer loop
- [ ] Closing PiP from either the native floating window (`leavepictureinpicture`) or the `ControlBar` PiP button cleanly stops the compositor timer, stops all `MediaStreamTrack`s, detaches the video stream, and restores `idle` state
- [ ] When native Video PiP is unsupported or throws/blocks, the draggable in-page `FloatingMiniClock` fallback activates automatically with viewport boundary clamping and a brief non-intrusive `role="status"` notice
- [ ] Automated unit and component tests pass (`npm test`), TypeScript strict check passes (`npm run typecheck`), and production build succeeds cleanly (`npm run build`)

## 7. Open Questions & Ambiguities
None — all ambiguities resolved.
