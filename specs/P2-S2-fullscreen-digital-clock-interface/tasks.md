# Implementation Tasks: P2-S2 — Full-Screen Digital Clock & Minimalist Layout Shell

- [x] Task 1: Create pure clock formatting utilities (`src/utils/clockFormat.ts`) for 12h/24h parts and localized date strings
- [x] Task 2: Implement `ClockDisplay` (`src/components/ClockDisplay.tsx`) with responsive `tabular-nums` typography, optional seconds, 12h meridiem badge, and subtle date/timezone metadata
- [x] Task 3: Implement `MainStage` (`src/components/MainStage.tsx`) full-screen responsive layout shell with top bar, centered clock + hourglass stage slot, and overlay slot
- [x] Task 4: Implement minimalist `ControlBar` (`src/components/ControlBar.tsx`) integrating `ThemeSwitcher`, keyboard-accessible Settings popover (`12h/24h`, `Show seconds`, `Sound cues`), PiP trigger, and Tasks sidebar trigger
- [x] Task 5: Wire `MainStage`, `ClockDisplay`, and `ControlBar` into `src/App.tsx` backed by `useClock` and `usePreferences`
- [x] Task 6: Add unit and component tests (`clockFormat.test.ts`, `ClockDisplay.test.tsx`, `ControlBar.test.tsx`, and updated `App.test.tsx`) covering all acceptance criteria
- [x] Task 7: Run configured verification checks (`atool verify P2-S2 --json`) and resolve any test, typecheck, or build issues
