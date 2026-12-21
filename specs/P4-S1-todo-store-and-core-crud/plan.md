# Implementation Plan: P4-S1 — To-Do Data Model, Versioned Persistence & Core Task CRUD

## 1. Technical Approach
- **Strict Separation of Concerns (Zero UI Coupling):**
  1. **Domain Types (`src/types/task.ts`):** Export `TASK_PRIORITIES`, `TASK_CATEGORIES`, `TaskPriority`, `TaskCategory`, `TaskView`, `TaskStatusFilter`, `TaskSortBy`, `TaskSortDirection`, `Task`, `CreateTaskInput`, `UpdateTaskPatch`, `TaskFilterCriteria`, and `TaskProgressStats` (plus human-readable label maps `TASK_PRIORITY_LABELS` and `TASK_CATEGORY_LABELS` for direct reuse in `P4-S2`).
  2. **Validation, Date-Only & Sanitization (`src/utils/taskValidation.ts`):**
     - `formatLocalDateKey(date: Date)` producing `YYYY-MM-DD` strictly from local calendar fields (`getFullYear`, `getMonth + 1`, `getDate`).
     - `isValidDateKey(value)` checking strict `/^\d{4}-\d{2}-\d{2}$/` format plus round-trip `new Date(year, month - 1, day)` calendar verification (correctly handling leap years and rejecting invalid dates like `2026-02-29` or `2026-04-31`).
     - `isTaskOverdue(task, todayKey)` returning `!task.completed && task.dueDate !== null && task.dueDate < todayKey`.
     - `normalizeTaskTitle`, `normalizeTaskDescription`, `validateCreateTaskInput`, `validateUpdateTaskPatch`, and `sanitizeTask` / `sanitizeTaskList` (field-level recovery + ID deduplication).
  3. **Pure Selectors (`src/utils/taskSelectors.ts`):**
     - `selectTasksByView(tasks, view, todayKey)`: `'all'`, `'today'` (pending due today OR overdue), `'upcoming'` (pending with `dueDate > todayKey`), and `'completed'`.
     - `filterTasks(tasks, criteria, todayKey)`: composable view + status + priority + category + case-insensitive `title`/`description` search filter.
     - `sortTasks(tasks, sortBy, direction)`: non-mutating deterministic comparator supporting `'priority'`, `'dueDate'` (undated tasks always after dated tasks), and `'createdAt'`, with deterministic tie-breakers.
     - `computeTaskProgress(tasks, todayKey)`: returns `total`, `completed`, `pending`, `overdue`, `todayCount`, `upcomingCount`, and integer `completionPercent` (`0..100`).
  4. **Reactive Persistence & CRUD Hook (`src/hooks/useTasks.ts`):**
     - Reuses `readVersionedStorage` and `writeVersionedStorage` from `src/services/storage.ts` under key `hourtask:tasks` and schema version `1`, mirroring `src/hooks/usePreferences.ts`.
     - Initializes to `[]` when storage is empty/unavailable/corrupt.
     - Exposes `tasks`, `createTask`, `updateTask`, `toggleTaskCompletion` (accepting optional `onTaskCompleted` hook option for `P5-S1`), `deleteTask`, and `clearCompleted`, plus cross-tab `storage` event synchronization.

## 2. Planned File Changes
### Create
- `src/types/task.ts` — Task domain types, constants, and display label maps.
- `src/utils/taskValidation.ts` — Local date-key formatter, strict calendar date validator, overdue boundary helper, input validation, and storage sanitization.
- `src/utils/taskSelectors.ts` — Pure view partitioning, filtering, deterministic sorting, and progress counter selectors.
- `src/hooks/useTasks.ts` — Versioned `localStorage`-backed task CRUD hook with cross-tab synchronization.
- `src/test/taskValidation.test.ts` — Unit tests for date validation (leap years/invalid dates), local date key formatting, overdue boundary rules, and storage sanitization.
- `src/test/taskSelectors.test.ts` — Unit tests for view partitioning (`all`, `today` + overdue, `upcoming`, `completed`), multi-criteria filtering, deterministic sorting (including undated-last rule), and progress stats.
- `src/test/useTasks.test.ts` — Hook tests for empty initial state, full CRUD round-trip, `localStorage` persistence & corrupt-storage recovery, `onTaskCompleted` callback, `clearCompleted`, and cross-tab sync.

### Modify
- None — `App.tsx` and sidebar UI wiring are scoped to `P4-S2`.

## 3. Data & Migration Plan
- New client-side `localStorage` key: `hourtask:tasks` using `VersionedStorageEnvelope<Task[]>` (`version: 1`, `updatedAt`, `data: Task[]`) via existing `src/services/storage.ts`.
- Starts empty (`[]`) on first launch; existing `hourtask:preferences` key is untouched.

## 4. Verification & Test Strategy
- **AC 1 (Full CRUD & Persistence):** `src/test/useTasks.test.ts` verifies `createTask`, `updateTask`, `toggleTaskCompletion` (including `completedAt` and `onTaskCompleted`), `deleteTask`, `clearCompleted`, and reload round-trip in `localStorage`.
- **AC 2 (Empty Launch & Corrupt/Unavailable Fallback):** `src/test/useTasks.test.ts` and `src/test/taskValidation.test.ts` verify clean `[]` initial launch, invalid JSON fallback, partial record sanitization, and duplicate-ID deduplication.
- **AC 3 (Priority, Category, Date Validation & Deterministic Sort):** `src/test/taskValidation.test.ts` and `src/test/taskSelectors.test.ts` verify strict calendar/leap-year date validation, blank-title rejection, and deterministic sorting by `priority`, `dueDate` (undated last), and `createdAt`.
- **AC 4 (Overdue Local-Date Boundary):** `src/test/taskValidation.test.ts` verifies yesterday is overdue, today is not overdue, tomorrow is not overdue, undated is not overdue, and completed past-due tasks are not overdue.
- **AC 5 (Views, Filters & Progress Counters):** `src/test/taskSelectors.test.ts` verifies `All`, `Today` (including overdue), `Upcoming`, `Completed`, search/priority/category/status filtering, and `computeTaskProgress`.
- **AC 6 (Suite, Typecheck & Build):** Run `atool verify P4-S1 --json` (`npm test`, `npm run typecheck`, `npm run build`).
