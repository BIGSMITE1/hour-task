---
artifact: spec
status: approved
version: 2
updated_at: '2026-12-21T06:49:49Z'
upstream_hashes:
  project_context: c9eea1679bf28fb44dbd1acb7530306f5493df9649b3681c51f5742794af38eb
---

# Specification: P4-S2 — Theme-Adapted Collapsible To-Do Sidebar & Productivity Views

## 1. Traceability
- **Roadmap Phase:** `PHASE-4` (`Built-in To-Do List & Collapsible Sidebar`)
- **Specification ID:** `P4-S2`
- **Depends On:** `P2-S2`, `P4-S1`
- **Project Context References:** Section 4.5 (Built-in To-Do List & Sidebar), Section 4.7 (Reduced Motion & Accessibility), Section 7 (Visual Polish, Mobile Responsiveness, Security), `ADR-002`

## 2. Objective & Scope

### Objective
Build the translucent, theme-adapted collapsible overlay to-do sidebar (`TodoSidebar`) and its modular productivity components—delivering complete task CRUD UI, `Today` / `Upcoming` / `Completed` / `All` views, search/filter/sort controls, priority and overdue indicators, progress tracking, clean empty states, and responsive mobile usability—without shifting or cluttering the full-screen clock and hourglass.

### In Scope
- `TodoSidebar` collapsible overlay shell (`src/components/todo/TodoSidebar.tsx`):
  - Collapsed by default (`isOpen = false`) on initial launch.
  - Smooth right-edge slide-in/out translucent backdrop-blurred overlay (`position: fixed`, `z-30`) rendered via `MainStage`'s `overlay` slot so opening/closing never shifts the centered clock or hourglass.
  - Subtle click-outside backdrop scrim and `Escape` key dismissal.
  - Adapts automatically to all 7 themes using `--ht-*` CSS tokens (`--ht-surface-elevated`, `--ht-surface-border`, `--ht-text-primary`, `--ht-accent`, `--ht-success`, `--ht-warning`, `--ht-danger`).
  - Full-width responsive drawer on small mobile viewports (`w-full sm:w-[400px] sm:max-w-[90vw]`).
- `TaskProgressHeader` (`src/components/todo/TaskProgressHeader.tsx`):
  - Displays pending/completed/overdue counters, a smooth theme-colored completion progress bar (`role="progressbar"`), and an optional "Clear completed" action when completed tasks exist.
- `TaskFilters` (`src/components/todo/TaskFilters.tsx`):
  - Dedicated view tabs (`All`, `Today`, `Upcoming`, `Completed`) with live item counts.
  - Search input (`type="search"`), category filter (`All` / `Work` / `Personal` / `Study` / `Other`), priority filter (`All` / `High` / `Medium` / `Low`), and sort selector (`Newest`, `Priority`, `Due date`).
- `TaskForm` (`src/components/todo/TaskForm.tsx`):
  - Supports both quick-add creation and inline/modal editing of an existing task (title, optional description, priority, category, date-only due date `<input type="date">`).
  - Exposes an optional `titleInputRef` so `P5-S1` global keyboard shortcuts can focus task creation directly.
  - Validates non-empty title with accessible inline error feedback.
- `TaskItem` (`src/components/todo/TaskItem.tsx`):
  - Checkbox/toggle for completing and uncompleting tasks with smooth micro-interaction styling (`line-through`, opacity transition, reduced-motion safe).
  - Visual priority indicator badge (`High` -> `--ht-danger`, `Medium` -> `--ht-warning`, `Low` -> `--ht-success`), category pill, formatted date-only due date badge, and prominent **Overdue** badge when `isTaskOverdue(task, todayKey)` is `true`.
  - Accessible Edit and Delete action buttons.
- `EmptyState` (`src/components/todo/EmptyState.tsx`):
  - Clean, calm theme-aware illustration and contextual message differentiating initial empty launch vs. zero matches in a filtered/search/view state (with a quick "Reset filters" button when filtered).
- Wiring in `src/App.tsx`:
  - Manage `isSidebarOpen` state (default `false`), connect `useTasks()`, pass `onToggleSidebar`, `isSidebarOpen`, and `pendingTaskCount={progress.pending}` into `ControlBar`, and mount `<TodoSidebar>` in `MainStage`'s `overlay` slot.
- React Testing Library component tests verifying collapsed-by-default behavior, overlay toggle, full CRUD UI, views/search/filter/sort, overdue/priority badges, progress counters, and empty states.

### Out of Scope
- Global keyboard shortcuts (`N`, `T`, `P`, etc.) for opening the sidebar or focusing quick-add (implemented in `P5-S1`).
- Web Audio task-completion chime playback (implemented in `P5-S1`, wired into `useTasks({ onTaskCompleted })`).
- Drag-and-drop task reordering or backend synchronization.

## 3. Functional Requirements

### 3.1 Collapsible Overlay Sidebar (`TodoSidebar`)
1. Starts **collapsed (`false`)** on initial application load so the full-screen clock and hourglass remain completely unobstructed.
2. Opens and closes via the `ControlBar` **Tasks** button (which displays a live `pendingTaskCount` badge when `pending > 0` and reflects `aria-expanded={isSidebarOpen}`).
3. Renders as a `position: fixed` right-aligned translucent overlay panel (`role="complementary"` / `<aside aria-label="To-do list">`) with backdrop blur (`backdrop-blur-xl`), subtle border (`--ht-surface-border`), and smooth transform transition (`transition-transform duration-300`, disabled when `prefers-reduced-motion: reduce`), never shifting the underlying `MainStage` layout.
4. Clicking the translucent scrim outside the sidebar or pressing `Escape` (when not editing a form field or after closing the form) closes the sidebar cleanly.
5. Internally uses a flex column layout (`h-dvh flex flex-col`) with a sticky header + progress bar, scrollable task list region, and accessible close button so it stays completely usable on mobile viewports (`320px+`).

### 3.2 Productivity Views, Search, Filter & Sort (`TaskFilters` + `TaskProgressHeader`)
1. **Progress Header:** Shows `completed / total` tasks, `pending` count, `overdue` badge count (when `overdue > 0`), completion percentage progress bar (`aria-valuenow`, `aria-valuemin="0"`, `aria-valuemax="100"`), and a "Clear completed" button when `completed > 0`.
2. **View Tabs:** Four tabs (`All`, `Today`, `Upcoming`, `Completed`) with `role="tablist"` / `role="tab"` / `aria-selected`, displaying counts for `All`, `Today` (including overdue), `Upcoming`, and `Completed`.
3. **Search, Filter & Sort:**
   - Instant case-insensitive search input filtering title and description.
   - Category selector (`All`, `Work`, `Personal`, `Study`, `Other`) and Priority selector (`All`, `High`, `Medium`, `Low`).
   - Sort selector (`Newest`, `Priority`, `Due date`), delegating all filtering and sorting to `P4-S1`'s pure `filterTasks` and `sortTasks` selectors.

### 3.3 Task Creation, Editing, Completion & Deletion (`TaskForm`, `TaskItem`)
1. **Create:** Users can add a task via `TaskForm` with required title, optional description, priority (defaults to `Medium`), category (defaults to `Other`), and optional date-only due date (`YYYY-MM-DD`). Submitting trims and creates the task via `useTasks().createTask`, resets the form, and shows the new task immediately.
2. **Edit:** Clicking a task's Edit button opens `TaskForm` pre-populated with that task's current fields; saving calls `updateTask` and exits edit mode; canceling discards unsaved edits.
3. **Complete / Uncomplete:** Clicking a task's completion checkbox calls `toggleTaskCompletion`, visibly styling completed tasks (strikethrough title, muted opacity, checked indicator).
4. **Delete:** Clicking a task's Delete button calls `deleteTask` and removes the task cleanly.
5. **Indicators:** Each `TaskItem` renders:
   - Priority pill (`High`, `Medium`, `Low`)
   - Category pill (`Work`, `Personal`, `Study`, `Other`)
   - Due date label when set, plus a distinct **Overdue** badge when `isTaskOverdue(task, todayKey)` is `true`
6. **Empty States (`EmptyState`):**
   - When `tasks.length === 0`, renders a calm empty state encouraging the user to add their first task.
   - When `tasks.length > 0` but the active view/search/filter matches zero tasks, renders a contextual empty state with a "Clear filters" button (when search/category/priority filters are active).

## 4. Data & Interface Contracts

```ts
// src/components/todo/TodoSidebar.tsx
export interface TodoSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: readonly Task[];
  todayKey: string;
  onCreateTask: (input: CreateTaskInput) => Task | null;
  onUpdateTask: (id: string, patch: UpdateTaskPatch) => Task | null;
  onToggleTask: (id: string) => Task | null;
  onDeleteTask: (id: string) => boolean;
  onClearCompleted: () => number;
  quickAddInputRef?: RefObject<HTMLInputElement | null>;
}
```

- Consumes `P4-S1` contracts (`Task`, `CreateTaskInput`, `UpdateTaskPatch`, `filterTasks`, `sortTasks`, `computeTaskProgress`, `isTaskOverdue`, `formatLocalDateKey`) directly with zero duplicated business logic.
- Consumes `ControlBar`'s existing `onToggleSidebar`, `isSidebarOpen`, and `pendingTaskCount` props and `MainStage`'s existing `overlay` prop.

## 5. Edge Cases, Error Handling & Security
- **Blank Title Submission:** Submitting whitespace-only title displays an accessible `role="alert"` inline validation message and keeps focus on the title input without creating a task.
- **Long Titles / Descriptions:** Wrap cleanly (`break-words`) inside `TaskItem` without causing horizontal overflow on narrow mobile screens.
- **Midnight Date Rollover:** `todayKey` is derived from the live `clock.now` via `formatLocalDateKey(clock.now)` in `App.tsx`, so overdue badges and `Today`/`Upcoming` views automatically update if the clock crosses midnight.
- **Reduced Motion:** Sidebar slide transitions and task completion micro-interactions respect `prefers-reduced-motion: reduce`.
- **Security (XSS Prevention):** All user-authored task titles and descriptions are rendered strictly as React text nodes (never `dangerouslySetInnerHTML`).

## 6. Acceptance Criteria
- [ ] Sidebar starts collapsed on initial load and opens/closes smoothly as a translucent overlay via `ControlBar`'s Tasks button (with live `pendingTaskCount` badge) without shifting the clock or hourglass
- [ ] Users can create, edit, complete/uncomplete, delete, and clear completed tasks directly in the sidebar with changes persisted via `useTasks`
- [ ] `All`, `Today`, `Upcoming`, and `Completed` view tabs, search input, priority/category filters, and sort selector accurately update the displayed task list
- [ ] Priority indicators, category pills, overdue badges, completion progress bar/counters, and empty states (initial and filtered) render accurately
- [ ] Sidebar adapts visually to all 7 themes using `--ht-*` tokens, supports keyboard dismissal (`Escape`), and remains usable on mobile viewports
- [ ] Automated unit and component tests pass (`npm test`), TypeScript strict check passes (`npm run typecheck`), and production build succeeds cleanly (`npm run build`)

## 7. Open Questions & Ambiguities
None — all ambiguities resolved.
