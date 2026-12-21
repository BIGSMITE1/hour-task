---
artifact: spec
status: approved
version: 2
updated_at: '2026-12-21T07:05:53Z'
upstream_hashes:
  project_context: c9eea1679bf28fb44dbd1acb7530306f5493df9649b3681c51f5742794af38eb
---

# Specification: P5-S1 — Web Audio Cues, Keyboard Shortcuts, Accessibility & Final QA

## 1. Traceability
- **Roadmap Phase:** `PHASE-5` (`Audio Cues, Keyboard Shortcuts & Final QA`)
- **Specification ID:** `P5-S1`
- **Depends On:** `P3-S1`, `P4-S2`
- **Project Context References:** Section 4.7 (Accessibility, Keyboard Shortcuts & Optional Audio), Section 5 (Testing & QA Tooling), Section 6 (Browser / Platform APIs), Section 7 (Performance, Usability, Reliability, Maintainability), `ADR-002`

## 2. Objective & Scope

### Objective
Complete HourTask with muted-by-default synthesized Web Audio chimes (hourly hourglass flip and task completion), safe global keyboard shortcuts (toggle sidebar, toggle PiP, quick-add task focus), subtle shortcut discoverability, and a final accessibility/reduced-motion/build QA pass.

### In Scope
- Synthesized Web Audio cue service (`src/services/audio.ts`) with zero external audio assets:
  - `playHourlyFlipChime(enabled)` — subtle harmonic two-tone chime for the top-of-hour hourglass flip.
  - `playTaskCompleteChime(enabled)` — crisp, soft two-note chime when a task is marked completed.
  - Strictly muted when `enabled === false` (default preference `audioEnabled: false`), safe lazy `AudioContext` creation/resume, automatic node cleanup, and silent no-op when Web Audio API is unavailable or blocked.
- Global keyboard shortcuts hook (`src/hooks/useKeyboardShortcuts.ts`):
  - `T` — Toggle the collapsible to-do sidebar.
  - `P` — Toggle Picture-in-Picture mode.
  - `N` — Open the to-do sidebar (if closed) and focus the quick-add task title input (`quickAddInputRef`).
  - Pure `isEditableEventTarget(target)` guard ensuring shortcuts are **never** triggered while typing in `<input>`, `<textarea>`, `<select>`, or `contenteditable` elements, or when `Ctrl`/`Meta`/`Alt` modifiers are held.
- Workspace wiring in `src/App.tsx` and subtle discoverability hints in `src/components/ControlBar.tsx`:
  - Wire `playHourlyFlipChime(audioEnabled)` to `HourglassCanvas`'s `onFlipStart` prop.
  - Wire `playTaskCompleteChime(audioEnabled)` to `useTasks({ onTaskCompleted })`.
  - Wire `useKeyboardShortcuts` (`T`, `P`, `N`) and `quickAddInputRef` into `TodoSidebar` (focusing the title input cleanly even when opening from collapsed state).
  - Add unobtrusive shortcut hints in `ControlBar` tooltips (`(P)`, `(T)`) and a compact shortcuts hint row inside the Display/Settings popover.
- Automated unit & integration tests (`src/test/audio.test.ts`, `src/test/useKeyboardShortcuts.test.ts`, and updated `src/test/App.test.tsx`) plus full regression verification (`npm test`, `npm run typecheck`, `npm run build`).

### Out of Scope
- External audio file assets (MP3/WAV/OGG) or audio volume sliders.
- Customizable user-remappable keybindings.
- Backend telemetry or analytics.

## 3. Functional Requirements

### 3.1 Synthesized Web Audio Cues (`src/services/audio.ts`)
1. **Muted by Default:** Both `playHourlyFlipChime(enabled)` and `playTaskCompleteChime(enabled)` return immediately (`false`) without creating or touching an `AudioContext` when `enabled === false`.
2. **Zero External Assets:** Synthesize tones purely with `AudioContext` oscillators (`sine` / `triangle`) and `GainNode` exponential attack/release envelopes at low, calm volume (`<= 0.08`).
3. **Graceful Degradation:**
   - Lazily instantiate `AudioContext` (or `webkitAudioContext`) only when `enabled === true` and a chime is triggered.
   - If `AudioContext` is unavailable (e.g., JSDOM or legacy browser) or throws/fails to resume due to browser autoplay policy, catch silently and return `false` without unhandled rejections or console errors.
   - Disconnect oscillators and gain nodes on `ended` to prevent audio graph memory leaks.

### 3.2 Global Keyboard Shortcuts (`src/hooks/useKeyboardShortcuts.ts`)
1. Listen on `window` `keydown` (cleaned up on unmount).
2. Ignore events when:
   - `event.defaultPrevented` is `true`
   - `event.ctrlKey || event.metaKey || event.altKey` is `true`
   - `event.repeat` is `true`
   - `isEditableEventTarget(event.target)` is `true` (`INPUT`, `TEXTAREA`, `SELECT`, or `isContentEditable` / closest `[contenteditable="true"]`)
3. Map case-insensitive keys:
   - `'t'` -> `event.preventDefault(); onToggleSidebar();`
   - `'p'` -> `event.preventDefault(); onTogglePiP();`
   - `'n'` -> `event.preventDefault(); onQuickAddTask();`
4. **Quick-Add Focus Behavior:** Pressing `N` when the sidebar is already open immediately focuses `quickAddInputRef.current`; pressing `N` when the sidebar is collapsed opens the sidebar and focuses `quickAddInputRef.current` as soon as `TodoSidebar` mounts.

### 3.3 Integration, Discoverability & Accessibility Polish
1. In `src/App.tsx`:
   - Pass `onFlipStart={() => playHourlyFlipChime(audioEnabled)}` to `HourglassCanvas`.
   - Pass `{ onTaskCompleted: () => playTaskCompleteChime(audioEnabled) }` to `useTasks`.
   - Wire `useKeyboardShortcuts` and `quickAddInputRef` to `TodoSidebar`.
2. In `src/components/ControlBar.tsx`:
   - Include `(P)` and `(T)` in the PiP and Tasks button `title` tooltips.
   - Add a subtle, unobtrusive `Shortcuts: T Tasks · P PiP · N New task` footer line inside the Settings popover so shortcuts are discoverable without adding any chrome to the main stage.
3. Verify keyboard focus visibility (`focus-visible:outline-2`), accessible labels, and `prefers-reduced-motion` behavior across all controls.

## 4. Data & Interface Contracts

```ts
// src/services/audio.ts
export function playHourlyFlipChime(enabled: boolean): boolean;
export function playTaskCompleteChime(enabled: boolean): boolean;
export function resetAudioContextForTests(): void;

// src/hooks/useKeyboardShortcuts.ts
export interface UseKeyboardShortcutsOptions {
  onToggleSidebar: () => void;
  onTogglePiP: () => void;
  onQuickAddTask: () => void;
  enabled?: boolean;
}

export function isEditableEventTarget(target: EventTarget | null): boolean;
export function useKeyboardShortcuts(options: UseKeyboardShortcutsOptions): void;
```

- Uses existing `preferences.audioEnabled` (`false` by default) in `hourtask:preferences` (`P1-S2`) with zero schema changes.

## 5. Edge Cases, Error Handling & Security
- **Suspended AudioContext:** If `ctx.state === 'suspended'`, call `ctx.resume().catch(() => {})` before scheduling tones so autoplay-gated browsers never emit unhandled promise rejections.
- **Typing Inside TaskForm / Search Input / Date Picker:** Pressing `T`, `P`, or `N` inside any form control types normally and never toggles the sidebar, toggles PiP, or steals focus.
- **Browser Shortcuts Preserved:** Holding `Ctrl`/`Cmd`/`Alt` (e.g., `Ctrl+T` new tab, `Ctrl+P` print, `Ctrl+N` new window) is always ignored by `useKeyboardShortcuts`.
- **Security:** 100% client-side Web Audio synthesis and standard DOM keyboard events; zero external resources or network requests.

## 6. Acceptance Criteria
- [ ] Audio cues default to muted (`audioEnabled: false` makes zero `AudioContext` calls); when unmuted, `playHourlyFlipChime` (hourly hourglass flip) and `playTaskCompleteChime` (task completion) synthesize subtle Web Audio tones cleanly and degrade safely when Web Audio is unavailable
- [ ] Global keyboard shortcuts `T` (toggle sidebar), `P` (toggle PiP), and `N` (open sidebar & focus quick-add task input) work reliably while strictly ignoring keystrokes inside `<input>`, `<textarea>`, `<select>`, `contenteditable`, or when `Ctrl`/`Meta`/`Alt` modifiers are pressed
- [ ] All interactive controls have accessible labels, keyboard focus states, subtle shortcut discoverability, and respect `prefers-reduced-motion`
- [ ] Full automated test suite (`npm test`), TypeScript strict check (`npm run typecheck`), and production build (`npm run build`) pass cleanly with zero errors

## 7. Open Questions & Ambiguities
None — all ambiguities resolved.
