# Implementation Plan: P4-S2 — Theme-Adapted Collapsible To-Do Sidebar & Productivity Views

## 1. Technical Approach
- **Modular Component Architecture (`src/components/todo/`):**
  1. **`TaskProgressHeader.tsx`:** Pure presentational header displaying `completed / total` counters, pending/overdue badges (`--ht-danger` for overdue), an accessible completion progress bar (`role="progressbar"` with `--ht-accent` fill), and a "Clear completed" action button when `completed > 0`.
  2. **`TaskFilters.tsx`:** Houses the 4 view tabs (`All`, `Today`, `Upcoming`, `Completed`) with `role="tablist"` / `role="tab"` / `aria-selected` and live view counts, plus a compact search input (`type="search"`) and Category / Priority / Sort `<select>` controls.
  3. **`TaskForm.tsx`:** Reusable create/edit form supporting required `title` (with optional `titleInputRef` for `P5-S1` quick-add shortcut), optional `description`, `priority` (`Low`/`Medium`/`High`), `category` (`Work`/`Personal`/`Study`/`Other`), and date-only `dueDate` (`<input type="date">`). Displays an inline `role="alert"` validation error on blank title submission and resets cleanly after creating a task.
  4. **`TaskItem.tsx`:** Compact theme-aware task card with accessible completion checkbox/toggle, micro-interaction styling (`line-through`, subtle opacity transition), priority indicator pill (`--ht-danger` / `--ht-warning` / `--ht-success`), category pill, formatted date-only due date badge, prominent **Overdue** badge when `isTaskOverdue(task, todayKey)` is `true`, and Edit / Delete buttons.
  5. **`EmptyState.tsx`:** Minimalist SVG illustration and contextual copy differentiating initial empty launch (`totalTasks === 0`) from empty filtered/view states, with a "Reset filters" button when search/category/priority filters are active.
  6. **`TodoSidebar.tsx`:** Translucent, backdrop-blurred right-aligned overlay drawer (`position: fixed`, `z-30`, `w-full sm:w-[400px] sm:max-w-[90vw]`, `h-dvh flex flex-col`) rendered through `MainStage`'s `overlay` slot. Starts collapsed (`isOpen = false`), translates smoothly on open/close (respecting `reducedMotion`), closes on backdrop scrim click or `Escape` key, and delegates all filtering, sorting, and progress math directly to `P4-S1`'s `filterTasks`, `sortTasks`, and `computeTaskProgress`.
- **Workspace Integration (`src/App.tsx`):**
  - Connect `useTasks()` inside `HourTaskWorkspace`, derive live `todayKey = formatLocalDateKey(clock.now)` and `progress = computeTaskProgress(tasks, todayKey)`.
  - Maintain `isSidebarOpen` state (default `false`), pass `onToggleSidebar`, `isSidebarOpen`, and `pendingTaskCount={progress.pending}` to `ControlBar`, and mount `<TodoSidebar>` in `MainStage`'s `overlay` slot.
- **Theme & Reduced-Motion Hygiene:**
  - Style all surfaces, borders, text hierarchy, focus outlines, and status pills exclusively with `--ht-*` CSS custom properties so the sidebar adapts automatically across all 7 time-of-day themes.

## 2. Planned File Changes
### Create
- `src/components/todo/TaskProgressHeader.tsx` — Progress counters, accessible progress bar, overdue pill, and Clear completed button.
- `src/components/todo/TaskFilters.tsx` — View tabs (`All`, `Today`, `Upcoming`, `Completed`), search input, category/priority filters, and sort selector.
- `src/components/todo/TaskForm.tsx` — Create & edit task form with inline validation and optional `titleInputRef`.
- `src/components/todo/TaskItem.tsx` — Task row with completion toggle, priority/category/due-date/overdue indicators, and edit/delete actions.
- `src/components/todo/EmptyState.tsx` — Calm initial and filtered empty states with optional filter reset action.
- `src/components/todo/TodoSidebar.tsx` — Collapsible translucent overlay drawer composing all to-do subcomponents.
- `src/test/TodoSidebar.test.tsx` — React Testing Library tests covering CRUD UI, view tabs, search/filter/sort, overdue & priority badges, progress bar, empty states, and Escape/scrim dismissal.

### Modify
- `src/App.tsx` — Wire `useTasks()`, `isSidebarOpen` (default `false`), `ControlBar` (`onToggleSidebar`, `isSidebarOpen`, `pendingTaskCount`), and `MainStage` `overlay` (`<TodoSidebar />`).
- `src/test/App.test.tsx` — Verify sidebar starts collapsed on initial load, opens/closes via `ControlBar`'s Tasks button, and updates the pending task badge when a task is created.

## 3. Data & Migration Plan
None — consumes `P4-S1`'s `useTasks` (`hourtask:tasks`, v1) directly with no schema changes.

## 4. Verification & Test Strategy
- **AC 1 (Collapsed by Default & Overlay Toggle):** `src/test/App.test.tsx` verifies sidebar is closed on initial mount, `ControlBar`'s Tasks button is enabled with `aria-expanded="false"`, toggles open/closed cleanly, and displays live `pendingTaskCount` badge.
- **AC 2 (Full CRUD UI & Persistence):** `src/test/TodoSidebar.test.tsx` tests creating a task (and blank-title validation), editing an existing task, completing/uncompleting a task, deleting a task, and clearing completed tasks.
- **AC 3 (Views, Search, Filter & Sort):** `src/test/TodoSidebar.test.tsx` tests switching `All` / `Today` / `Upcoming` / `Completed` tabs, searching by title/description, filtering by priority/category, and sorting by priority/due date.
- **AC 4 (Indicators, Progress & Empty States):** `src/test/TodoSidebar.test.tsx` asserts priority badges, category pills, overdue badges, `role="progressbar"` values, and both initial and filtered empty states (plus "Reset filters").
- **AC 5 (Theme Adaptation, Keyboard & Responsive Hygiene):** `src/test/TodoSidebar.test.tsx` verifies `Escape` key & backdrop scrim dismissal and theme token classes/styles.
- **AC 6 (Full Suite, Typecheck & Build):** Execute `atool verify P4-S2 --json` (`npm test`, `npm run typecheck`, `npm run build`).
