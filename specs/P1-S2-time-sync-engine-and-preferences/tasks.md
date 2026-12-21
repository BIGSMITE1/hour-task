# Implementation Tasks: P1-S2 — Automatic Time Sync Engine & Versioned localStorage Preferences

- [x] Task 1: Create shared domain types in `src/types/clock.ts` and `src/types/preferences.ts` (and remove `src/types/.gitkeep`).
- [x] Task 2: Implement pure time calculation, rollover detection, timezone formatting, and locale 12h/24h detection utilities in `src/utils/time.ts` (and remove `src/utils/.gitkeep`).
- [x] Task 3: Implement the generic versioned `localStorage` persistence service in `src/services/storage.ts` (and remove `src/services/.gitkeep`).
- [x] Task 4: Implement the drift-resistant `useClock` hook in `src/hooks/useClock.ts` and the `usePreferences` hook in `src/hooks/usePreferences.ts` (and remove `src/hooks/.gitkeep`).
- [x] Task 5: Add unit and hook tests in `src/test/time.test.ts`, `src/test/useClock.test.ts`, `src/test/storage.test.ts`, and `src/test/usePreferences.test.ts` covering all acceptance criteria and edge cases.
- [x] Task 6: Run `npm test`, `npm run typecheck`, and `npm run build` (and verify cleanly with zero errors).
