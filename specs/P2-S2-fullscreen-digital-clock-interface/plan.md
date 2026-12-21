# Implementation Plan: P2-S2 — Full-Screen Digital Clock & Minimalist Layout Shell

## 1. Technical Approach

### Architectural Design & Module Boundaries
- **Pure Clock Formatting Utilities (`src/utils/clockFormat.ts`):**
  - Isolates 12h/24h time decomposition (`formatClockParts`) and localized date formatting (`formatClockDate`) as pure functions with zero React dependencies so both `ClockDisplay` (`P2-S2`) and `pipCompositor` (`P3-S1`) produce identical formatted time output.
  - Handles edge cases deterministically: `00:xx` -> `12:xx AM`, `12:xx` -> `12:xx PM`, zero-padded two-digit hours/minutes/seconds (`01`–`12` in 12h mode, `00`–`23` in 24h mode) for rock-steady `tabular-nums` rendering, and safe fallback on invalid `Date` or locale errors.

- **Digital Clock Display (`src/components/ClockDisplay.tsx`):**
  - Renders a centered, high-contrast `<section aria-label="Digital clock">` featuring a semantic `<time dateTime={...}>` element styled with `tabular-nums` and responsive fluid typography (`text-[clamp(3.25rem,11vw,7.5rem)]`).
  - Displays hours and minutes prominently, conditionally renders `:ss` seconds in a slightly softer visual weight when `showSeconds` is `true`, and renders a subtle `AM`/`PM` meridiem indicator when `clockFormat === '12h'`.
  - Displays subtle secondary metadata below the clock: localized date (`formatClockDate(snapshot.now, locale)`) separated by a soft dot from the detected `snapshot.timezoneLabel` (with `title={snapshot.timezoneId}` when informative).

- **Full-Screen Layout Shell (`src/components/MainStage.tsx`):**
  - Full-viewport (`min-h-dvh`) flex column layered at `z-10` above `AtmosphericBackground`.
  - Top bar slot (`<header>`) keeps floating controls anchored unobtrusively at the top edge with safe responsive padding.
  - Centered `<main>` landmark arranges the primary digital clock and the dedicated hourglass centerpiece slot (`data-testid="hourglass-stage"`) with balanced vertical rhythm across mobile, tablet, and desktop viewports.
  - When `hourglassSlot` is omitted (until `P2-S3` mounts `HourglassCanvas`), renders a subtle, minimal translucent hourglass silhouette/frame placeholder so the stage composition feels intentional and balanced.
  - Exposes an optional `overlay` slot so `P4-S2`'s translucent collapsible `TodoSidebar` can slide over the viewport without shifting the clock or hourglass.

- **Minimalist Floating Control Bar (`src/components/ControlBar.tsx`):**
  - Translucent pill-styled top bar (`--ht-surface`, `--ht-surface-border`, `--ht-text-primary`, `backdrop-blur-md`) with crisp inline SVG icons (zero icon-pack bloat):
    - Subtle brand mark (`HourTask` heading/wordmark on the left, keeping `App.test.tsx`'s heading accessible without competing with the clock).
    - Action cluster on the right:
      - `ThemeSwitcher` (reused directly from `P2-S1`)
      - **Settings Popover** button (`aria-haspopup="true"`, `aria-expanded`, `Escape` + outside-click dismissal returning focus to trigger) containing:
        - `12h` / `24h` segmented toggle (`aria-pressed`)
        - `Show seconds` switch (`role="switch"`, `aria-checked`)
        - `Sound cues` switch (`role="switch"`, `aria-checked`)
      - **Picture-in-Picture** trigger (`onTogglePiP`, `isPiPActive`; gracefully disabled with descriptive `title` until `P3-S1` wires it)
      - **Tasks / Sidebar** trigger (`onToggleSidebar`, `isSidebarOpen`, optional `pendingTaskCount` badge; gracefully disabled with descriptive `title` until `P4-S2` wires it)

- **App Integration (`src/App.tsx`):**
  - Connects `useClock()` and `usePreferences()` to `ThemeProvider`, `AtmosphericBackground`, `MainStage`, `ClockDisplay`, and `ControlBar` so launching the app immediately renders the live full-screen dynamic clock workspace.

## 2. Planned File Changes

### Create
- `src/utils/clockFormat.ts` — Pure `formatClockParts` and `formatClockDate` helpers.
- `src/components/ClockDisplay.tsx` — Responsive `tabular-nums` digital clock with 12h/24h, seconds toggle, and subtle date/timezone metadata.
- `src/components/MainStage.tsx` — Full-screen responsive layout shell with top bar, centered clock + hourglass stage slot, and overlay slot.
- `src/components/ControlBar.tsx` — Minimalist floating control bar with brand wordmark, `ThemeSwitcher`, Settings popover (`12h/24h`, `Show seconds`, `Sound cues`), PiP trigger, and Tasks sidebar trigger.
- `src/test/clockFormat.test.ts` — Unit tests for 12h/24h formatting boundaries (`00:00`, `12:00`, `13:05`, `23:59`) and date formatting / invalid date fallback.
- `src/test/ClockDisplay.test.tsx` — Component tests for 12h/24h rendering, seconds on/off, `tabular-nums`, semantic `<time>`, and date/timezone metadata.
- `src/test/ControlBar.test.tsx` — Component tests for settings popover toggles + `localStorage` persistence via `usePreferences`, `Escape`/outside-click dismissal, and PiP/Sidebar triggers.

### Modify
- `src/App.tsx` — Replace placeholder shell with `MainStage`, `ClockDisplay`, and `ControlBar` wired to `useClock` and `usePreferences`.
- `src/test/App.test.tsx` — Keep existing landmark/heading smoke test and verify the live digital clock and hourglass stage render immediately on mount.

## 3. Data & Migration Plan
- **None.** Reuses `clockFormat`, `showSeconds`, `themeOverride`, and `audioEnabled` from `hourtask:preferences` (schema v1, `P1-S2`).

## 4. Verification & Test Strategy

| Acceptance Criterion (`spec.md`) | Automated Verification |
|---|---|
| 1. App launches immediately into uncluttered full-screen themed clock viewport (`MainStage`) with clock, hourglass slot, and `ControlBar` | `src/test/App.test.tsx` — verifies `<main>`, `HourTask` heading, digital clock `<time>`, `hourglass-stage`, and `ControlBar` render on initial mount |
| 2. `ClockDisplay` renders live time with `tabular-nums`, accurate 12h (`12 AM`/`12 PM`) & 24h modes, and toggles seconds cleanly | `src/test/clockFormat.test.ts` & `src/test/ClockDisplay.test.tsx` — asserts exact 12h/24h outputs, `tabular-nums` class, and presence/absence of seconds without dangling colons |
| 3. Localized date and detected `timezoneLabel` render subtly alongside the digital clock | `src/test/ClockDisplay.test.tsx` — asserts formatted date string and `timezoneLabel` render inside clock metadata |
| 4. Users toggle `12h/24h`, `Show seconds`, and `Sound cues` in `ControlBar` settings popover (with `Escape`/outside-click close) and changes persist in `localStorage` | `src/test/ControlBar.test.tsx` — tests popover toggle, switching all 3 preferences, remount persistence from `localStorage`, and `Escape` focus return |
| 5. `ControlBar` integrates `ThemeSwitcher` alongside accessible PiP and Tasks sidebar triggers | `src/test/ControlBar.test.tsx` — verifies `ThemeSwitcher` presence, callback invocations when wired, and safe disabled state when omitted |
| 6. Responsive typography, accessible labels, semantic landmarks, and focus states | `src/test/ClockDisplay.test.tsx`, `src/test/ControlBar.test.tsx`, `src/test/App.test.tsx` — verifies ARIA roles (`main`, `switch`, `button`), `aria-checked`, `aria-pressed`, `aria-expanded`, and `<time dateTime>` |
| 7. Full test suite, strict typecheck, and production build pass cleanly | `atool verify P2-S2 --json` (`npm test`, `npm run typecheck`, `npm run build`) |
