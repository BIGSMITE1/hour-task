# Implementation Tasks: P5-S1 — Web Audio Cues, Keyboard Shortcuts, Accessibility & Final QA

- [x] Task 1: Implement `src/services/audio.ts` (`playHourlyFlipChime`, `playTaskCompleteChime`, `resetAudioContextForTests`) with muted-by-default guard and safe degradation
- [x] Task 2: Implement `src/hooks/useKeyboardShortcuts.ts` (`isEditableEventTarget`, `useKeyboardShortcuts` for `T`, `P`, `N`)
- [x] Task 3: Wire audio cues, global keyboard shortcuts, and `quickAddInputRef` focus flow in `src/App.tsx`, plus subtle shortcut hints in `src/components/ControlBar.tsx`
- [x] Task 4: Add unit and integration tests (`src/test/audio.test.ts`, `src/test/useKeyboardShortcuts.test.ts`, and update `src/test/App.test.tsx`) covering all acceptance criteria
- [x] Task 5: Run `atool verify P5-S1 --json` (`npm test`, `npm run typecheck`, `npm run build`) and resolve any issues
