# Implementation Tasks: P3-S1 — Borderless Canvas-to-Video PiP & In-Page Floating Fallback

- [x] Task 1: Create `src/types/pip.ts` with `PiPMode` and `PiPState` types
- [x] Task 2: Implement `src/utils/pipCompositor.ts` (`drawPiPFrame`) combining active theme gradient/glow, `drawHourglass`, and `formatClockParts` in a borderless 16:9 composition
- [x] Task 3: Implement `src/hooks/usePictureInPicture.ts` with `isNativePiPSupported`, Canvas-to-Video PiP lifecycle, background-resilient timer loop, `leavepictureinpicture` teardown, and automatic fallback activation
- [x] Task 4: Implement `src/components/FloatingMiniClock.tsx` with pointer-event dragging, viewport boundary clamping, accessible close button, and non-intrusive `role="status"` notice
- [x] Task 5: Wire `usePictureInPicture`, `ControlBar` PiP toggle, and `FloatingMiniClock` in `src/App.tsx`
- [x] Task 6: Add automated tests (`src/test/pipCompositor.test.ts`, `src/test/usePictureInPicture.test.tsx`, `src/test/FloatingMiniClock.test.tsx`, and update `src/test/App.test.tsx`) covering all acceptance criteria
- [x] Task 7: Run `atool verify P3-S1 --json` (`npm test`, `npm run typecheck`, `npm run build`) and resolve any issues
