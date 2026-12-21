# Implementation Plan: P5-S1 — Web Audio Cues, Keyboard Shortcuts, Accessibility & Final QA

## 1. Technical Approach
- **Synthesized Web Audio Service (`src/services/audio.ts`):**
  - Lazily instantiate a singleton `AudioContext` (with `webkitAudioContext` fallback) only when `enabled === true`.
  - Short-circuit immediately (`return false`) when `enabled === false` so muted-by-default mode never allocates audio hardware.
  - Synthesize two calm, zero-asset tones using `OscillatorNode` + `GainNode` exponential attack/release ramps (`<= 0.08` peak gain), disconnecting nodes on `ended`:
    - `playHourlyFlipChime(enabled)`: gentle harmonic two-tone bell (`523.25 Hz` C5 -> `659.25 Hz` E5).
    - `playTaskCompleteChime(enabled)`: subtle ascending confirmation ping (`587.33 Hz` D5 -> `880 Hz` A5).
  - Gracefully catch unavailable `AudioContext`, suspended autoplay rejections, or node exceptions without throwing.
- **Global Keyboard Shortcuts Hook (`src/hooks/useKeyboardShortcuts.ts`):**
  - Export pure `isEditableEventTarget(target)` guard returning `true` for `INPUT`, `TEXTAREA`, `SELECT`, or `isContentEditable` / `[contenteditable="true"]` ancestors.
  - Attach a single `window` `keydown` listener ignoring `defaultPrevented`, `repeat`, modifier keys (`ctrlKey`, `metaKey`, `altKey`), and editable targets.
  - Dispatch case-insensitive `t` (`onToggleSidebar`), `p` (`onTogglePiP`), and `n` (`onQuickAddTask`).
- **Workspace Wiring & Discoverability (`src/App.tsx`, `src/components/ControlBar.tsx`):**
  - In `src/App.tsx`:
    - Wire `onFlipStart={() => playHourlyFlipChime(audioEnabled)}` on `HourglassCanvas`.
    - Wire `useTasks({ onTaskCompleted: () => playTaskCompleteChime(audioEnabled) })`.
    - Wire `useKeyboardShortcuts` (`T`, `P`, `N`) and `quickAddInputRef` + `pendingQuickAddFocusRef` so pressing `N` focuses `TaskForm`'s title input both when the sidebar is already open and right after opening from collapsed state.
  - In `src/components/ControlBar.tsx`:
    - Append `(P)` and `(T)` shortcut hints to the PiP and Tasks button `title` tooltips.
    - Add a compact, unobtrusive shortcut legend footer inside the Settings popover (`T Tasks · P PiP · N New task`).
- **Accessibility & Final QA Audit:**
  - Verify focus outlines, ARIA attributes, reduced-motion compliance, and zero console errors across the full test suite, TypeScript strict check, and Vite production build.

## 2. Planned File Changes
### Create
- `src/services/audio.ts` — Zero-asset Web Audio API synthesizer (`playHourlyFlipChime`, `playTaskCompleteChime`, `resetAudioContextForTests`).
- `src/hooks/useKeyboardShortcuts.ts` — Safe global keyboard shortcut listener (`T`, `P`, `N`) and `isEditableEventTarget` guard.
- `src/test/audio.test.ts` — Unit tests for muted no-op, Web Audio synthesis scheduling & node cleanup, and unavailable/failing `AudioContext` graceful degradation.
- `src/test/useKeyboardShortcuts.test.ts` — Unit tests for `T`/`P`/`N` dispatch, modifier key exclusion, and input/textarea/select/contenteditable safety.

### Modify
- `src/App.tsx` — Wire `playHourlyFlipChime`, `playTaskCompleteChime`, `useKeyboardShortcuts`, and `quickAddInputRef` focus flow.
- `src/components/ControlBar.tsx` — Add `(P)` / `(T)` tooltip hints and subtle shortcut legend inside the Settings popover.
- `src/test/App.test.tsx` — Add end-to-end keyboard shortcut tests (`T` toggles sidebar, `P` toggles PiP fallback, `N` opens sidebar & focuses quick-add input, typing inside task input does not trigger shortcuts).

## 3. Data & Migration Plan
None — reuses existing `preferences.audioEnabled` (`false` by default) in `hourtask:preferences`.

## 4. Verification & Test Strategy
- **AC 1 (Muted-by-Default Web Audio Chimes):** `src/test/audio.test.ts` verifies zero `AudioContext` creation when `enabled === false`, oscillator/gain synthesis & disconnect when `enabled === true`, and safe no-throw fallback when `AudioContext` is absent or throws.
- **AC 2 (Safe Global Keyboard Shortcuts):** `src/test/useKeyboardShortcuts.test.ts` and `src/test/App.test.tsx` verify `T`, `P`, and `N` triggers, focus placement on `quickAddInputRef`, and complete suppression inside form inputs and modifier combos.
- **AC 3 (Accessibility, Shortcut Discoverability & Reduced Motion):** Verified across `ControlBar`, `TodoSidebar`, `HourglassCanvas`, `FloatingMiniClock`, and `App.test.tsx`.
- **AC 4 (Full Regression Suite, Typecheck & Build):** Execute `atool verify P5-S1 --json` (`npm test`, `npm run typecheck`, `npm run build`).
