---
artifact: spec
status: approved
version: 2
updated_at: '2026-12-21T06:03:06Z'
upstream_hashes:
  project_context: c9eea1679bf28fb44dbd1acb7530306f5493df9649b3681c51f5742794af38eb
---

# Specification: P2-S2 — Full-Screen Digital Clock & Minimalist Layout Shell

## 1. Traceability
- **Roadmap Phase:** `PHASE-2` — Dynamic Themes, Full-Screen Clock & Animated Hourglass
- **Specification ID:** `P2-S2`
- **Depends On:** `P2-S1` (`IMPLEMENTED` — provides `ThemeProvider`, `useTheme`, `AtmosphericBackground`, `ThemeSwitcher`, and `--ht-*` design tokens)
- **Project Context References:**
  - Section 4.1 — Full-Screen Main Interface
  - Section 4.2 — Automatic Time Synchronization & Digital Clock Display
  - Section 7 — Non-Functional Requirements (Usability, Visual Polish, Responsiveness, Maintainability)

## 2. Objective & Scope

### Objective
Build HourTask's distraction-free, responsive full-screen clock interface and minimalist layout shell: a large, crisp, tabular-numeral digital clock with subtle date and detected timezone metadata, a dedicated central stage slot for the animated hourglass (`P2-S3`), and an unobtrusive, theme-adapted floating control bar for clock/audio/theme settings plus future Sidebar (`P4-S2`) and Picture-in-Picture (`P3-S1`) triggers.

### In Scope
- **Shared Clock Formatting Utilities (`src/utils/clockFormat.ts`):**
  - Pure `formatClockParts(snapshot, format)` returning padded `hours`, `minutes`, `seconds`, and optional `period` (`'AM' | 'PM' | null`) for 12h/24h display (reusable by `P3-S1`'s PiP compositor).
  - Pure `formatClockDate(date, locale?)` returning a clean, human-readable localized date string (e.g., `Monday, December 21, 2026`) with safe fallback.
- **Digital Clock Display (`src/components/ClockDisplay.tsx`):**
  - Large, legible digital clock rendered with `tabular-nums` so digits never jitter horizontally as seconds tick.
  - Displays hours and minutes prominently, with optional seconds (shown by default) and a subtle `AM` / `PM` meridiem badge when `clockFormat === '12h'`.
  - Renders subtle secondary metadata directly beneath/above the primary time: formatted local date and detected timezone label (`timezoneLabel`, with `timezoneId` as accessible tooltip/title when distinct).
  - Uses semantic `<time dateTime={...}>` markup and theme-adapted CSS custom properties (`--ht-text-primary`, `--ht-text-secondary`, `--ht-text-muted`).
- **Full-Screen Layout Shell (`src/components/MainStage.tsx`):**
  - Responsive, full-viewport (`min-h-dvh`) minimalist layout layering content above `AtmosphericBackground` with balanced vertical rhythm and generous negative space.
  - Houses the digital clock and a centrally positioned **hourglass stage slot** (`hourglassSlot?: ReactNode`), rendering a subtle, minimalist, theme-adapted placeholder frame/indicator when no custom hourglass node is provided (replaced seamlessly by `HourglassCanvas` in `P2-S3`).
  - Accepts `topBar` / `controls` and optional `overlay` slot (`P4-S2` collapsible sidebar will mount here without shifting the centered stage).
- **Minimalist Floating Control Bar (`src/components/ControlBar.tsx`):**
  - Translucent, theme-adapted top/floating bar keeping the main canvas uncluttered while providing quick access to:
    - **Theme Switcher:** Reuses `ThemeSwitcher` from `P2-S1`.
    - **Settings Popover:** Compact, keyboard-accessible popover containing toggles for:
      - `12h / 24h` clock format (`preferences.clockFormat` -> `setClockFormat`)
      - `Show seconds` (`preferences.showSeconds` -> `setShowSeconds`)
      - `Sound cues` (`preferences.audioEnabled` -> `setAudioEnabled`, muted by default; audio synthesis wired in `P5-S1`)
    - **Picture-in-Picture Trigger:** Icon/label button accepting `onTogglePiP`, `isPiPActive`, and `isPiPAvailable` props (wired to a clean no-op / `disabled` or informative state until `P3-S1` connects `usePictureInPicture`).
    - **Tasks / Sidebar Trigger:** Icon/label button accepting `onToggleSidebar`, `isSidebarOpen`, and optional `pendingTaskCount` badge prop (wired cleanly for `P4-S2`'s collapsible overlay sidebar).
- **App Shell Integration (`src/App.tsx`):**
  - Mounts `MainStage`, `ClockDisplay`, and `ControlBar` inside `ThemeProvider` + `AtmosphericBackground`, driven live by `useClock()` and `usePreferences()`.
  - Maintains a clean `<main>` landmark and accessible `HourTask` brand/title so screen readers and existing smoke tests remain intact.
- **Automated Tests (`src/test/`):**
  - Unit tests for `formatClockParts` (12h midnight `12:00 AM`, noon `12:00 PM`, afternoon `02:05 PM`, 24h `00:00`..`23:59`) and `formatClockDate`.
  - Component tests for `ClockDisplay` (12h/24h rendering, seconds on/off, date & timezone display, semantic `<time>`).
  - Component tests for `ControlBar` (settings popover open/close/Escape, toggling 12h/24h, seconds, and audio with `localStorage` persistence, plus PiP and Sidebar trigger callbacks).
  - Integration check in `App.test.tsx` verifying the full-screen clock shell renders immediately on load.

### Out of Scope
- HTML5 Canvas 2D animated hourglass, sand physics, and hourly flip animation (`P2-S3`).
- Picture-in-Picture canvas compositor, native Video PiP lifecycle, and draggable floating fallback (`P3-S1`).
- To-do list data store, task CRUD, and collapsible sidebar drawer (`P4-S1`, `P4-S2`).
- Web Audio API chime synthesis and global keyboard shortcuts (`P5-S1`).

## 3. Functional Requirements

1. **Immediate Full-Screen Launch:**
   - Opening HourTask immediately displays the full-screen themed clock viewport (`min-h-dvh`) with zero onboarding modals, zero clutter, and balanced spacing across desktop, tablet, and mobile viewports.

2. **Digital Clock Formatting & Live Updates:**
   - `formatClockParts(snapshot, '24h')` MUST format `hours` as `00`–`23`, `minutes` as `00`–`59`, `seconds` as `00`–`59`, and `period` as `null`.
   - `formatClockParts(snapshot, '12h')` MUST format `hours` as `12` (for `0` and `12`) or `01`–`11` (padded or unpadded — *specify zero-padded 2-digit `01`–`12` for rock-steady horizontal alignment with `tabular-nums`*), `minutes` as `00`–`59`, `seconds` as `00`–`59`, and `period` as `'AM'` (`hours < 12`) or `'PM'` (`hours >= 12`).
   - When `showSeconds` is `true` (default), seconds render visibly alongside hours and minutes (e.g., `14:05:09` or `02:05:09 PM`).
   - When `showSeconds` is `false`, seconds are hidden cleanly (e.g., `14:05` or `02:05 PM`) without leaving dangling colons or broken alignment.
   - All numeric time segments MUST use `tabular-nums` (`font-variant-numeric: tabular-nums`) to prevent horizontal layout jitter.

3. **Subtle Date & Timezone Metadata:**
   - Displays the current localized date (e.g., `Monday, December 21, 2026`) and the detected `timezoneLabel` from `ClockSnapshot` (e.g., `UTC+8` or `PST (UTC-8)`) in a subtle, lower-contrast hierarchy (`--ht-text-secondary` / `--ht-text-muted`) that never crowds the primary digital clock.
   - Automatically updates when the system date or local timezone changes via `useClock()`.

4. **Central Hourglass Stage Slot:**
   - `MainStage` centers the clock and a dedicated hourglass stage container (`data-testid="hourglass-stage"`) so `P2-S3` can drop `HourglassCanvas` directly into the slot without restructuring the layout.
   - When no `hourglassSlot` child is passed yet, renders a subtle, minimal, non-intrusive visual placeholder frame sized proportionally for the hourglass centerpiece.

5. **Unobtrusive Floating Control Bar & Settings Popover:**
   - Positioned cleanly along the top edge (`header`) with subtle translucent pill buttons (`--ht-surface`, `--ht-surface-border`, `backdrop-blur-md`) so the clock and hourglass remain the undisputed focal point.
   - Settings popover opens on click, closes on `Escape` or outside click (returning focus to the settings trigger), and exposes:
     - **Clock Format:** `12h` / `24h` segmented toggle (`aria-pressed`)
     - **Show Seconds:** boolean switch (`role="switch"`, `aria-checked`)
     - **Sound Cues:** boolean switch (`role="switch"`, `aria-checked`)
   - All settings changes persist immediately via `usePreferences` (`hourtask:preferences` in `localStorage`).
   - PiP and Tasks sidebar buttons expose clean accessible labels (`aria-label`), pressed/expanded states (`aria-pressed` / `aria-expanded`), and gracefully reflect unavailable/disabled state when no handler is wired yet.

6. **Responsive & Accessible Behavior:**
   - Responsive typography scales smoothly from small mobile screens (`~320px–640px`, e.g., `text-5xl`/`text-6xl`) up to wide desktop monitors (`text-7xl`/`text-8xl`/`clamp(...)`) with zero horizontal overflow.
   - On compact mobile viewports, `ControlBar` buttons remain touch-friendly (`>= 36px` hit targets) and collapse secondary text labels where appropriate while keeping `aria-label` intact.
   - Every interactive control has a visible `focus-visible` outline styled with `--ht-accent` and respects `prefers-reduced-motion`.

## 4. Data & Interface Contracts

### `src/utils/clockFormat.ts`
```ts
import type { ClockFormat, ClockSnapshot } from '@/types/clock';

export interface FormattedClockParts {
  hours: string;
  minutes: string;
  seconds: string;
  period: 'AM' | 'PM' | null;
}

export function formatClockParts(
  snapshot: Pick<ClockSnapshot, 'hours' | 'minutes' | 'seconds'>,
  format: ClockFormat,
): FormattedClockParts;

export function formatClockDate(date: Date, locale?: string): string;
```

### Component Props Contracts
- **`ClockDisplayProps` (`src/components/ClockDisplay.tsx`):**
  ```ts
  export interface ClockDisplayProps {
    snapshot: ClockSnapshot;
    clockFormat: ClockFormat;
    showSeconds: boolean;
    locale?: string;
  }
  ```
- **`ControlBarProps` (`src/components/ControlBar.tsx`):**
  ```ts
  export interface ControlBarProps {
    clockFormat: ClockFormat;
    showSeconds: boolean;
    audioEnabled: boolean;
    onClockFormatChange: (format: ClockFormat) => void;
    onShowSecondsChange: (showSeconds: boolean) => void;
    onAudioEnabledChange: (audioEnabled: boolean) => void;
    onTogglePiP?: () => void;
    isPiPActive?: boolean;
    onToggleSidebar?: () => void;
    isSidebarOpen?: boolean;
    pendingTaskCount?: number;
  }
  ```
- **`MainStageProps` (`src/components/MainStage.tsx`):**
  ```ts
  export interface MainStageProps {
    topBar: ReactNode;
    clock: ReactNode;
    hourglassSlot?: ReactNode;
    overlay?: ReactNode;
  }
  ```

## 5. Edge Cases, Error Handling & Security
- **12-Hour Midnight & Noon Boundaries:** Hour `0` MUST display as `12` with `AM` (never `00 AM`), and hour `12` MUST display as `12` with `PM` (never `00 PM`).
- **Invalid Date in `formatClockDate`:** If `Number.isNaN(date.getTime())` or `Intl.DateTimeFormat` throws for an invalid locale, fall back safely to an empty string or ISO date string without crashing the UI.
- **Popovers Mutual Exclusion / Outside Click:** Opening `ControlBar`'s settings popover and clicking outside (including clicking `ThemeSwitcher`) MUST cleanly close the settings popover without leaving overlapping open menus.
- **Unwired Future Triggers (`P3-S1` PiP, `P4-S2` Sidebar):** When `onTogglePiP` or `onToggleSidebar` is omitted, the button renders cleanly in a disabled/aria-disabled state with a helpful `title` so clicking never throws or misleads users.
- **Zero Unsafe HTML:** All formatted date, time, and timezone strings render as plain React text nodes.

## 6. Acceptance Criteria
- [ ] Application launches immediately into a clean, uncluttered full-screen themed clock viewport (`MainStage`) with centered digital clock, dedicated hourglass centerpiece slot, and unobtrusive floating `ControlBar`.
- [ ] `ClockDisplay` renders live time with `tabular-nums`, accurately formats both `12h` (including `12 AM` / `12 PM` boundaries) and `24h` modes, and cleanly shows or hides seconds without layout jitter or dangling separators.
- [ ] Current localized date and detected timezone label (`timezoneLabel`) render subtly alongside the digital clock without crowding the primary time display.
- [ ] Users can toggle `12h/24h`, `Show seconds`, and `Sound cues` via the `ControlBar` settings popover (with `Escape` and outside-click dismissal), and all changes persist across reloads in `localStorage`.
- [ ] `ControlBar` integrates `ThemeSwitcher` alongside accessible triggers for PiP and the to-do sidebar, ready for `P3-S1` and `P4-S2` wiring.
- [ ] Layout and typography scale cleanly across desktop, tablet, and mobile viewports with accessible labels, semantic `<main>` / `<time>` landmarks, and visible keyboard focus states.
- [ ] Automated unit and component tests pass (`npm test`), TypeScript strict check passes (`npm run typecheck`), and production build succeeds cleanly (`npm run build`).

## 7. Open Questions & Ambiguities
None — all ambiguities resolved.
