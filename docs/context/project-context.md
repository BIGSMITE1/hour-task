---
artifact: project-context
status: approved
version: 2
updated_at: '2026-12-17T09:35:12Z'
---

# Project Context

## 1. Vision & Purpose

**HourTask** is a modern, full-screen, web-based dynamic clock and to-do list application designed to feel like a dedicated, visually immersive time-management workspace rather than an ordinary clock website.

Its visual centerpiece is a large digital clock paired with a realistic, continuously animated hourglass that flips every hour, set against dynamic time-of-day themes that evolve smoothly from dawn to midnight. Alongside the distraction-free clock experience, HourTask provides a built-in, collapsible to-do list sidebar and a borderless Picture-in-Picture (PiP) mode so users can keep the live clock and animated hourglass floating on screen while working in other windows.

## 2. Problem Statement & Proposed Solution

### Problem Statement
- Ordinary web clocks are either static and uninspiring or cluttered with extraneous UI elements, failing to provide a calm, atmospheric sense of time passing.
- Users who want to track both time and daily tasks often switch between separate clock/ambient apps and heavyweight to-do tools, losing visual awareness of the current hour when working in other tabs or applications.

### Proposed Solution
- **Full-Screen Clock & Animated Hourglass:** Launch immediately into a minimalist, responsive, full-screen interface anchored by a large digital clock and a centrally positioned, clock-synchronized animated hourglass with flowing sand particles, accumulation, and an hourly flip animation.
- **Dynamic Time-Based Themes:** Automatically adapt colors, backgrounds, lighting effects, and subtle atmospheric animations across seven time-of-day periods with smooth transitions.
- **Integrated To-Do Sidebar:** Provide a modern, theme-aware collapsible sidebar with core and daily productivity features (priorities, descriptions, due dates, categories, search/filter/sort, progress tracking, and task views) without cluttering the main clock canvas.
- **Borderless Picture-in-Picture (PiP) Mode:** Let users float a clean, borderless mini-window displaying the live synchronized clock, animated hourglass, and active theme—modeled after YouTube's floating PiP video player.

## 3. Target Users & Roles

- **Individual Users (Single-User Client Application):** Anyone seeking an atmospheric, full-screen desktop or mobile web clock paired with lightweight daily task management and an always-visible floating PiP clock while multitasking.
- **Roles & Access Levels:** No multi-user roles, authentication, or access control are requested; HourTask operates as a direct-entry, client-side web application.

## 4. Core Features & Business Rules

### 4.1 Full-Screen Main Interface
- Immediately displays the full-screen clock interface upon opening.
- Primary visual elements: a large, clearly visible digital clock and a centrally positioned animated hourglass.
- Clean, minimalist, uncluttered layout with smooth animations, consistent spacing, and responsive behavior across screen sizes.

### 4.2 Automatic Time Synchronization & Digital Clock Display
- Automatically reads the user's system date, time, and local timezone with zero manual configuration required.
- Continuously updates the displayed time with accurate time calculations and synchronization.
- Handles local timezone changes appropriately.
- **Format & Metadata:**
  - Supports a user-configurable **12-hour / 24-hour format toggle** (auto-detected from the user's locale by default).
  - Displays seconds by default with an optional toggle to hide/show seconds.
  - Displays subtle secondary metadata for the current date and detected timezone label.

### 4.3 Animated Hourglass (Core Visual Identity)
- Positioned at the center of the main screen; rendered using **HTML5 Canvas 2D** for smooth, lightweight sand particle physics and direct reuse in Picture-in-Picture rendering.
- **Wall-Clock Hourly Synchronization:** The 1-hour sand depletion cycle is strictly aligned to the wall-clock hour (`:00:00` to `:59:59`). On page load, the upper and lower chambers immediately reflect the exact fraction of the current hour elapsed/remaining.
- Continuously animates sand falling from the upper chamber to the lower chamber with realistic sand particle animations and sand accumulation in the lower chamber.
- Automatically performs a smooth, visually impressive flip animation at the top of every hour (`:00`), then resets and restarts the sand animation for the new hourly cycle.
- Optimized to remain lightweight and avoid unnecessary CPU/GPU usage.

### 4.4 Dynamic Time-Based Themes
- Automatically determines and activates the theme corresponding to the user's current local time using the following **7-period local-time schedule**:
  1. **Early Morning – Dawn (`05:00–06:59`):** Soft pastel colors, gentle sunrise lighting, subtle glow, calm/refreshing atmosphere, smooth start-of-day feel.
  2. **Morning (`07:00–10:59`):** Bright, refreshing colors, warm natural lighting, soft sunlight effects, clean and energetic atmosphere.
  3. **Noon (`11:00–13:59`):** Bright, vibrant colors, stronger sunlight effects, clean minimal elements, lively daytime atmosphere.
  4. **Afternoon (`14:00–16:59`):** Warm orange and golden tones, soft sunlight and shadows, subtle atmospheric animations, relaxing atmosphere.
  5. **Evening – Sunset (`17:00–19:59`):** Orange, pink, purple, and golden gradients, sunset-inspired lighting, smooth warm-to-dark transitions, peaceful atmosphere.
  6. **Night (`20:00–22:59`):** Deep blue, navy, and dark purple tones, subtle stars and glowing elements, gentle ambient lighting, calm nighttime atmosphere.
  7. **Late Night – Midnight (`23:00–04:59`):** Dark, minimal colors, subtle moonlight effects, very gentle background animations, quiet and immersive atmosphere.
- **Auto / Manual Override:** Defaults to automatic local-time switching, with a subtle Auto/Manual theme preview switcher allowing users to inspect or lock a specific theme and easily return to Auto mode.
- **Transition Rules:** Automatically switch themes when each time period begins using smooth animated transitions across background gradients, lighting, and atmospheric elements—avoiding abrupt color/UI jumps and avoiding excessive effects that hurt performance.

### 4.5 Built-in To-Do List & Sidebar
- **Core Task Operations:**
  - Create, edit, and delete tasks.
  - Mark tasks as completed and unmark completed tasks.
  - Display pending and completed tasks.
  - **Priorities:** Three priority levels (`Low`, `Medium`, `High`) with clear visual priority indicators.
  - **Categories:** Four predefined categories (`Work`, `Personal`, `Study`, `Other`) for simple, consistent grouping without extra category-management overhead.
  - **Descriptions & Due Dates:** Optional task descriptions and **date-only** due dates/deadlines (with overdue indicators when a pending task's due date is before today's local date).
  - Search and filter tasks (e.g., by status, priority, category, or search text); sort by priority, deadline, or creation date.
- **Productivity Enhancements:**
  - Task priority indicators and overdue task indicators.
  - Dedicated sections/views: Today's tasks, Upcoming tasks, Completed tasks, and daily task organization.
  - Task progress tracking and task counters.
  - Empty states with appropriate illustrations or messages (initial launch starts empty with a clean empty state).
  - Smooth micro-interactions for creating, completing, and deleting tasks.
- **Sidebar Behavior:**
  - **Collapsed by default** on initial load to preserve the distraction-free, full-screen clock and hourglass experience.
  - Slides open smoothly as a **translucent, theme-adapted overlay** without shifting or interfering with the main clock and hourglass.
  - Clean, organized layout that adapts visually to the active time-based theme and remains fully usable on smaller mobile/tablet screens.
- **Persistence:**
  - Tasks and user preferences (clock format, seconds visibility, theme mode/override, audio toggle) persist locally in **`localStorage`** using a versioned schema with safe fallback parsing. No backend or database is used.

### 4.6 Borderless Picture-in-Picture (PiP) Mode
- **Functional Requirements:**
  - Displays the actual HourTask digital clock and animated hourglass (preserving sand animations) inside the PiP window.
  - Keeps displayed time synchronized with the main application and maintains the active time-based theme where supported.
  - Operates independently of the main application view so users can multitask in other tabs or windows.
- **Borderless Design Requirements:**
  - Modeled after YouTube's floating PiP video player: no visible borders, no unnecessary window frames, no decorative container surrounding the clock, no excessive padding, and no unnecessary UI chrome.
  - Prioritize visibility of the actual clock and animated hourglass.
- **Implementation Strategy & Browser Fallback:**
  - **Primary:** **Canvas-to-Video PiP** (`HTMLCanvasElement.captureStream()` piped into an `HTMLVideoElement` using native Video Picture-in-Picture), which produces a truly borderless, YouTube-like floating window across Chromium, Edge, Safari, and Firefox.
  - **Fallback:** If native Video PiP is unsupported or blocked by the browser, provide an **in-page draggable/floating mini-clock widget** fallback with a brief non-intrusive status notice.

### 4.7 Accessibility, Keyboard Shortcuts & Optional Audio
- **Reduced Motion:** Respects the OS/browser `prefers-reduced-motion` media query by softening or pausing non-essential particle/ambient animations while keeping time and hourglass progress accurate.
- **Keyboard Shortcuts:** Lightweight, non-intrusive shortcuts (ignored when typing in inputs) for toggling the to-do sidebar, toggling Picture-in-Picture mode, and focusing quick-add task creation.
- **Optional Audio Cues:** Includes optional, **muted-by-default** subtle sound effects (synthesized cleanly via Web Audio API with zero heavy media assets) for the hourly hourglass flip chime and task completion, controlled by a subtle toggle persisted in `localStorage`.

## 5. Technology Stack & Architectural Constraints

- **Frontend Framework:** React JS + Vite
- **Programming Language:** TypeScript (strict, meaningful interfaces, types, and reusable definitions)
- **Styling:** Tailwind CSS
- **Data Storage / Backend:** Static frontend application; **database-free** (`workflow.database.enabled: false` in `.agentic/config.yaml`). All tasks and user preferences persist in browser `localStorage` under a versioned JSON schema; no backend server is used.
- **Deployment & Browser Targets:** Standard Vite static production build compatible with static hosts (Vercel, Netlify, GitHub Pages). Targets latest evergreen browsers (Chrome, Edge, Firefox, Safari) across desktop and mobile viewports.
- **Third-Party Libraries:** Lightweight libraries may be selected where they meaningfully simplify clock/time handling, hourglass rendering/animation, smooth transitions, icons, or date/timezone handling. Avoid heavy packages when native browser APIs or simple implementations suffice.
- **Engineering Principles:**
  - Apply KISS, DRY, SOLID, and strict Separation of Concerns (isolating UI components, application state, time calculations, hourglass/theme animations, and task management).
  - Avoid monolithic components, unnecessary abstractions, unused code/dependencies, and scattered hardcoded values where reusable configuration is more appropriate.
  - Structure the codebase cleanly for future extensibility.
- **Testing & QA Tooling:**
  - Production build verification (`vite build`) with zero errors/warnings.
  - TypeScript type checking (`tsc --noEmit`) with zero errors.
  - Functional verification covering clock sync, automatic theme switching, hourglass sand and hourly flip animations, to-do CRUD/completion/filtering/organization, sidebar interactions, and PiP mode.
  - Lightweight automated testing tools (e.g., Vitest and React Testing Library) may be added without introducing unnecessary complexity.

## 6. External Integrations & Interfaces

- **External APIs / Services:** None required (fully client-side static web application).
- **Browser / Platform APIs:**
  - System clock & Internationalization/Timezone APIs (`Date`, `Intl.DateTimeFormat`, `requestAnimationFrame` / timers) for automatic local time and timezone synchronization.
  - Picture-in-Picture Web APIs (e.g., Video PiP via `HTMLCanvasElement.captureStream()` + `HTMLVideoElement.requestPictureInPicture()`, and/or Document Picture-in-Picture API `window.documentPictureInPicture`, subject to browser support).
  - Client-side persistence API (`localStorage` with a versioned schema and graceful fallback when storage is unavailable or corrupted).
  - Web Audio API for optional, muted-by-default subtle chimes (hourly flip and task completion).
- **UI Boundaries:**
  - Main full-screen clock & hourglass viewport.
  - Collapsible to-do list sidebar.
  - Floating PiP window.

## 7. Non-Functional Requirements

- **Performance & Resource Efficiency:**
  - Lightweight animations for the hourglass sand particles, flip transition, and theme atmospheres; avoid unnecessary re-renders, excessive GPU/CPU load, and heavy dependencies.
  - Smooth animations and state transitions across viewports and theme changes.
- **Usability & Visual Polish:**
  - Full-screen, minimalist, high-craft UI with strong typography, balanced spacing, subtle lighting/shadows, and cohesive design across all seven themes.
  - Responsive across desktop, tablet, and mobile screen sizes, including sidebar usability on smaller screens.
- **Reliability & Time Accuracy:**
  - Continuous, drift-resistant synchronization with the user's local system clock and automatic adaptation to timezone/clock changes.
  - Hourglass state and PiP clock must stay synchronized with the primary clock.
- **Maintainability & Code Quality:**
  - Clean modular TypeScript architecture, passing typechecks, clean production builds, and focused functional tests.
- **Security & Privacy:**
  - Fully client-side execution; no user data leaves the browser. Standard frontend hygiene (safe rendering, no unsafe HTML injection for user-authored task text).

## 8. Open Questions & Ambiguities

None — all ambiguities resolved.
