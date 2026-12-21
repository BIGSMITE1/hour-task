# Implementation Tasks: P2-S3 — HTML5 Canvas 2D Wall-Clock Animated Hourglass

- [x] Task 1: Implement pure hourglass simulation, wall-clock chamber fill geometry, bounded particle physics, and hourly flip state machine (`src/utils/hourglassState.ts`)
- [x] Task 2: Implement reusable, theme-adaptive HTML5 Canvas 2D hourglass renderer (`src/utils/hourglassRenderer.ts`)
- [x] Task 3: Implement `HourglassCanvas` component (`src/components/HourglassCanvas.tsx`) with HiDPI scaling, live rAF loop, visibility pause/resync, rollover flip trigger, and reduced-motion support
- [x] Task 4: Wire `HourglassCanvas` into `MainStage`'s `hourglassSlot` in `src/App.tsx`
- [x] Task 5: Add comprehensive unit and component tests (`src/test/hourglassState.test.ts`, `src/test/HourglassCanvas.test.tsx`) covering all acceptance criteria
- [x] Task 6: Run configured verification checks (`atool verify P2-S3 --json`) and resolve any test, typecheck, or build issues
