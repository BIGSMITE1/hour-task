<!-- Generated from docs/roadmap/roadmap.yaml by 'atool roadmap render'. Do not hand-edit statuses. -->

# Development Roadmap

- **Roadmap Status:** `approved` (v2)
- **Progress:** 2/9 specifications implemented (22%)

| Status | Count |
|---|---:|
| IMPLEMENTED | 2 |
| IN PROGRESS | 0 |
| PLANNED | 7 |
| BLOCKED | 0 |
| SUPERSEDED | 0 |

## Overview

```text
PHASE-1 — Foundation, Time Engine & Client Persistence  [STATUS: IMPLEMENTED]
    [IMPLEMENTED] P1-S1 — Project Scaffold, TypeScript, Tailwind CSS & Test Harness
    [IMPLEMENTED] P1-S2 — Automatic Time Sync Engine & Versioned localStorage Preferences

PHASE-2 — Dynamic Themes, Full-Screen Clock & Animated Hourglass  [STATUS: PLANNED]
    [PLANNED    ] P2-S1 — 7-Period Dynamic Theme System & Atmospheric Backgrounds
    [PLANNED    ] P2-S2 — Full-Screen Digital Clock & Minimalist Layout Shell
    [PLANNED    ] P2-S3 — HTML5 Canvas 2D Wall-Clock Animated Hourglass

PHASE-3 — Borderless Picture-in-Picture (PiP) Mode  [STATUS: PLANNED]
    [PLANNED    ] P3-S1 — Borderless Canvas-to-Video PiP & In-Page Floating Fallback

PHASE-4 — Built-in To-Do List & Collapsible Sidebar  [STATUS: PLANNED]
    [PLANNED    ] P4-S1 — To-Do Data Model, Versioned Persistence & Core Task CRUD
    [PLANNED    ] P4-S2 — Theme-Adapted Collapsible To-Do Sidebar & Productivity Views

PHASE-5 — Audio Cues, Keyboard Shortcuts & Final QA  [STATUS: PLANNED]
    [PLANNED    ] P5-S1 — Web Audio Cues, Keyboard Shortcuts, Accessibility & Final QA

```

## Phase Details

### PHASE-1 — Foundation, Time Engine & Client Persistence (`IMPLEMENTED`)
**Milestone:** React + Vite + TypeScript + Tailwind scaffold, drift-resistant clock engine, and versioned localStorage ready

#### `[IMPLEMENTED]` P1-S1: Project Scaffold, TypeScript, Tailwind CSS & Test Harness
- **Objective:** Initialize the React + Vite + TypeScript + Tailwind CSS application with strict typing, modular architecture, Vitest + React Testing Library setup, and atool verification commands.
- **Depends on:** None
- **Completed at:** `2026-12-17T09:50:31Z`
- **Acceptance Criteria:**
  - [x] Fresh install and dev server startup succeed cleanly
  - [x] TypeScript strict check (tsc --noEmit) passes with zero errors
  - [x] Production build (vite build) succeeds with zero errors or warnings
  - [x] Baseline Vitest test suite executes and passes

#### `[IMPLEMENTED]` P1-S2: Automatic Time Sync Engine & Versioned localStorage Preferences
- **Objective:** Implement drift-resistant local system time and timezone synchronization plus versioned client-side persistence for user preferences.
- **Depends on:** P1-S1
- **Completed at:** `2026-12-21T05:44:21Z`
- **Acceptance Criteria:**
  - [x] Clock automatically detects system date, time, and local timezone with zero manual configuration
  - [x] Hourly progress fraction accurately maps :00:00..:59:59 to 0..1 and emits a rollover signal at :00
  - [x] Preferences persist across page reloads in localStorage and gracefully fall back to defaults if storage is corrupt or unavailable
  - [x] Automated unit tests pass for time sync, rollover, and storage fallback

### PHASE-2 — Dynamic Themes, Full-Screen Clock & Animated Hourglass (`PLANNED`)
**Milestone:** Visually immersive full-screen clock with 7 smooth time-of-day themes and wall-clock-synchronized Canvas 2D hourglass

#### `[PLANNED]` P2-S1: 7-Period Dynamic Theme System & Atmospheric Backgrounds
- **Objective:** Implement all 7 time-of-day visual themes with smooth animated transitions, lightweight atmospheric accents, prefers-reduced-motion support, and a subtle Auto/Manual theme override.
- **Depends on:** P1-S2
- **Acceptance Criteria:**
  - [ ] Each of the 7 time periods resolves accurately from local hour and applies distinct colors, lighting, and atmosphere
  - [ ] Switching themes transitions smoothly without jarring color jumps
  - [ ] Users can manually preview/lock any theme and return to Auto mode with preference persisted
  - [ ] Ambient background animations soften or pause when prefers-reduced-motion is enabled

#### `[PLANNED]` P2-S2: Full-Screen Digital Clock & Minimalist Layout Shell
- **Objective:** Build the responsive full-screen clock viewport featuring the large digital clock, subtle date/timezone metadata, central hourglass stage, and unobtrusive floating controls.
- **Depends on:** P2-S1
- **Acceptance Criteria:**
  - [ ] Application launches immediately into a clean, uncluttered full-screen clock interface
  - [ ] Digital clock updates continuously and toggles cleanly between 12h/24h and seconds on/off
  - [ ] Current date and detected timezone display subtly without crowding the primary clock
  - [ ] Layout adapts cleanly across desktop, tablet, and mobile viewports

#### `[PLANNED]` P2-S3: HTML5 Canvas 2D Wall-Clock Animated Hourglass
- **Objective:** Create the centerpiece HTML5 Canvas 2D animated hourglass with realistic falling sand particles, lower-chamber accumulation, strict wall-clock hourly sync, and a smooth hourly flip animation.
- **Depends on:** P2-S2
- **Acceptance Criteria:**
  - [ ] Hourglass renders centered on screen with continuous falling sand particles and visible accumulation in the lower chamber
  - [ ] On initial load, sand levels immediately reflect the exact elapsed fraction of the current wall-clock hour
  - [ ] At the top of every hour (:00), the hourglass performs a smooth flip animation and resets for the new hourly cycle
  - [ ] Animation pauses cleanly when hidden and resyncs accurately when returning to the tab without excessive CPU/GPU usage

### PHASE-3 — Borderless Picture-in-Picture (PiP) Mode (`PLANNED`)
**Milestone:** YouTube-style borderless floating PiP clock and hourglass with graceful in-page fallback

#### `[PLANNED]` P3-S1: Borderless Canvas-to-Video PiP & In-Page Floating Fallback
- **Objective:** Deliver a YouTube-like borderless floating Picture-in-Picture window displaying the live synchronized clock, animated hourglass, and active theme, with an in-page draggable mini-clock fallback when native PiP is unavailable.
- **Depends on:** P2-S3
- **Acceptance Criteria:**
  - [ ] Activating PiP on supported browsers opens a borderless floating video PiP window showing the live synchronized clock, animated hourglass, and active theme
  - [ ] PiP clock and hourglass stay synchronized with the main app and continue animating independently
  - [ ] Closing PiP from either the floating window or the main UI cleanly stops the compositor stream and restores idle state
  - [ ] When native PiP is unsupported or blocked, the in-page draggable floating mini-clock activates smoothly with a brief notice

### PHASE-4 — Built-in To-Do List & Collapsible Sidebar (`PLANNED`)
**Milestone:** Complete local-first to-do list accessible via a translucent theme-adapted collapsible overlay sidebar

#### `[PLANNED]` P4-S1: To-Do Data Model, Versioned Persistence & Core Task CRUD
- **Objective:** Implement the task domain model, versioned localStorage persistence, and pure filtering, sorting, grouping, and overdue calculation logic.
- **Depends on:** P1-S2
- **Acceptance Criteria:**
  - [ ] Tasks can be created, edited, completed/uncompleted, and deleted with changes persisted in localStorage
  - [ ] Initial app launch with empty storage starts with zero tasks and no errors
  - [ ] Priority (Low/Medium/High), predefined categories (Work/Personal/Study/Other), and date-only due dates validate and sort deterministically
  - [ ] Overdue status accurately flags pending tasks whose due date is before today's local date

#### `[PLANNED]` P4-S2: Theme-Adapted Collapsible To-Do Sidebar & Productivity Views
- **Objective:** Build the translucent, theme-adapted collapsible overlay sidebar with complete task management UI, productivity views, progress indicators, and mobile responsiveness.
- **Depends on:** P2-S2, P4-S1
- **Acceptance Criteria:**
  - [ ] Sidebar starts collapsed on initial load and opens/closes smoothly as a translucent overlay without shifting the clock or hourglass
  - [ ] Users can create, edit, complete/uncomplete, delete, search, filter, and sort tasks directly in the sidebar
  - [ ] Today, Upcoming, and Completed sections, overdue badges, priority indicators, progress bar, and empty states render accurately
  - [ ] Sidebar adapts visually to the active time-based theme and remains fully usable on mobile viewports

### PHASE-5 — Audio Cues, Keyboard Shortcuts & Final QA (`PLANNED`)
**Milestone:** Polished, accessible, keyboard-friendly HourTask verified end-to-end with clean build and tests

#### `[PLANNED]` P5-S1: Web Audio Cues, Keyboard Shortcuts, Accessibility & Final QA
- **Objective:** Add muted-by-default Web Audio chimes, global keyboard shortcuts, accessibility/reduced-motion verification, and full production QA.
- **Depends on:** P3-S1, P4-S2
- **Acceptance Criteria:**
  - [ ] Audio cues default to muted; when unmuted, hourly flip and task completion trigger subtle synthesized Web Audio chimes without errors
  - [ ] Keyboard shortcuts toggle the sidebar, toggle PiP, and focus quick-add task creation while never hijacking typing inside inputs/textareas
  - [ ] All interactive controls have accessible labels, keyboard focus states, and respect prefers-reduced-motion
  - [ ] Full test suite, TypeScript typecheck, and production build pass cleanly with zero errors
