---
artifact: spec
status: approved
version: 2
updated_at: '2026-12-21T06:37:39Z'
upstream_hashes:
  project_context: c9eea1679bf28fb44dbd1acb7530306f5493df9649b3681c51f5742794af38eb
---

# Specification: P4-S1 — To-Do Data Model, Versioned Persistence & Core Task CRUD

## 1. Traceability
- **Roadmap Phase:** `PHASE-4` (`Built-in To-Do List & Collapsible Sidebar`)
- **Specification ID:** `P4-S1`
- **Depends On:** `P1-S2`
- **Project Context References:** Section 4.5 (Built-in To-Do List & Sidebar), Section 6 (Browser / Platform APIs), Section 7 (Reliability, Maintainability, Security), `ADR-002`

## 2. Objective & Scope

### Objective
Implement the complete client-side task domain model, date-only validation, versioned `localStorage` persistence (starting cleanly empty), reactive `useTasks` CRUD hook, and pure selectors for views (`All`, `Today`, `Upcoming`, `Completed`), search/filter, deterministic sorting, overdue detection, and progress counters—providing a rock-solid foundation for `P4-S2`'s collapsible sidebar UI.

### In Scope
- Strict TypeScript task domain types (`src/types/task.ts`): 3 priorities (`low`, `medium`, `high`), 4 predefined categories (`work`, `personal`, `study`, `other`), optional description, and date-only `YYYY-MM-DD` due date.
- Pure validation, local date-key formatting, overdue boundary detection, and storage sanitization utilities (`src/utils/taskValidation.ts`).
- Pure task selectors (`src/utils/taskSelectors.ts`) for `All` / `Today` / `Upcoming` / `Completed` views, search, status/priority/category filters, deterministic sorting (by priority, due date, or creation date), and progress/counter statistics.
- `useTasks` React hook (`src/hooks/useTasks.ts`) backed by `src/services/storage.ts` (`hourtask:tasks`, schema version `1`) supporting create, edit, toggle complete/uncomplete (with optional `onTaskCompleted` callback for `P5-S1`), delete, clear completed, and cross-tab `storage` synchronization.
- Comprehensive unit tests covering CRUD, persistence round-trip, empty/corrupted/unavailable storage fallback, overdue local-date boundary logic, view partitioning, filtering, sorting, and progress counters.

### Out of Scope
- Sidebar UI components, task forms, and visual rendering (implemented in `P4-S2`).
- Wiring `useTasks` into `App.tsx` / `ControlBar` pending badge (implemented in `P4-S2`).
- Web Audio chime playback on task completion (implemented in `P5-S1`, though `useTasks` exposes an optional `onTaskCompleted` callback hook).
- Custom user-defined categories, subtasks, recurring tasks, or backend/cloud sync (excluded per Project Context §4.5 and `ADR-002`).

## 3. Functional Requirements

### 3.1 Task Domain Model & Validation (`src/types/task.ts`, `src/utils/taskValidation.ts`)
1. **Priorities:** Exactly three levels: `'low'`, `'medium'`, `'high'` (default `'medium'`).
2. **Categories:** Exactly four predefined categories: `'work'`, `'personal'`, `'study'`, `'other'` (default `'other'`).
3. **Title & Description:**
   - `title` is required, trimmed of leading/trailing whitespace, non-empty, and bounded to at most 200 characters. Attempting to create or update a task with a blank title fails validation cleanly without mutating state.
   - `description` is optional, stored as a trimmed string (`''` when omitted), and bounded to at most 1000 characters.
4. **Date-Only Due Dates & Overdue Logic:**
   - `dueDate` is either `null` or a validated local calendar date string in `YYYY-MM-DD` format.
   - Validation MUST verify real calendar dates (e.g., reject `'2026-02-30'`, `'2026-13-01'`, or non-ISO strings).
   - `formatLocalDateKey(date)` formats a `Date` using local calendar fields (`getFullYear`, `getMonth + 1`, `getDate`)—never UTC `toISOString().slice(0, 10)`—so timezone offsets never cause off-by-one-day overdue errors.
   - `isTaskOverdue(task, todayKey)` returns `true` if and only if `!task.completed && task.dueDate !== null && task.dueDate < todayKey`. Tasks due today (`dueDate === todayKey`) or already completed are **not** overdue.

### 3.2 Versioned Persistence (`useTasks` + `src/services/storage.ts`)
1. Persist the task array in `localStorage` under key `hourtask:tasks` with schema version `1` using `readVersionedStorage` and `writeVersionedStorage`.
2. **Empty Initial State:** On first launch with no stored data, initialize cleanly to `[]` with zero errors.
3. **Corrupt / Unavailable Storage Recovery:**
   - If `localStorage` is unavailable, throws, contains invalid JSON, or has an unrecognized envelope, fall back cleanly to `[]`.
   - If the stored array contains a mix of valid and malformed task entries, `sanitizeTaskList` preserves every valid task, repairs invalid optional fields (`priority` -> `'medium'`, `category` -> `'other'`, invalid `dueDate` -> `null`), deduplicates duplicate `id`s, and discards only irreparably corrupt items (e.g., missing `id` or blank `title`).
4. **Cross-Tab Sync:** Listen to the `window` `storage` event for key `hourtask:tasks` (or `null` on `localStorage.clear()`) and reload sanitized tasks automatically.

### 3.3 Core CRUD Operations (`useTasks`)
1. `createTask(input)` — Validates `input`, generates a unique `id` (`crypto.randomUUID()` with deterministic fallback), sets `completed: false`, `completedAt: null`, `createdAt` and `updatedAt` ISO timestamps, prepends/adds the task, persists to `localStorage`, and returns the created `Task` (or `null` if validation fails).
2. `updateTask(id, patch)` — Validates non-blank title when `title` is present, validates `dueDate` when provided, updates `updatedAt`, persists, and returns the updated `Task` (or `null` if not found or invalid).
3. `toggleTaskCompletion(id)` — Flips `completed`, sets `completedAt` to current ISO timestamp when marking complete (or `null` when unmarking), updates `updatedAt`, persists, and invokes optional `onTaskCompleted(task)` callback when transitioning `false -> true`.
4. `deleteTask(id)` — Removes the matching task by `id`, persists, and returns `true` if removed (or `false` if not found).
5. `clearCompleted()` — Removes all tasks with `completed === true`, persists, and returns the number of removed tasks.

### 3.4 Pure Selectors (`src/utils/taskSelectors.ts`)
1. **View Partitioning (`selectTasksByView`):**
   - `'all'`: all tasks.
   - `'today'`: pending tasks (`!completed`) with `dueDate === todayKey` **or** overdue (`dueDate !== null && dueDate < todayKey`) so overdue items remain visible in daily focus.
   - `'upcoming'`: pending tasks (`!completed`) with `dueDate !== null && dueDate > todayKey`.
   - `'completed'`: tasks with `completed === true`.
2. **Filtering (`filterTasks`):**
   - Applies `view`, optional `status` (`'all' | 'pending' | 'completed'`), `priority` (`'all' | TaskPriority`), `category` (`'all' | TaskCategory`), and trimmed case-insensitive `search` matching either `title` or `description`.
3. **Deterministic Sorting (`sortTasks`):**
   - Does not mutate the input array.
   - `'priority'`: ranks `high (3) > medium (2) > low (1)` (`'desc'` = High first, `'asc'` = Low first), tie-breaking by earliest `dueDate` (undated last) then newest `createdAt`, then `id`.
   - `'dueDate'`: sorts dated tasks by `dueDate` (`'asc'` = earliest first, `'desc'` = latest first) while **always** placing tasks with `dueDate === null` after dated tasks, tie-breaking by priority (`high -> low`), `createdAt`, then `id`.
   - `'createdAt'`: sorts by `createdAt` timestamp (`'desc'` = newest first, `'asc'` = oldest first), tie-breaking by `id`.
4. **Progress & Counters (`computeTaskProgress`):**
   - Computes `total`, `completed`, `pending`, `overdue`, `todayCount`, `upcomingCount`, and `completionPercent` (integer `0..100`, `0` when `total === 0`).

## 4. Data & Interface Contracts

```ts
// src/types/task.ts
export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_CATEGORIES = ['work', 'personal', 'study', 'other'] as const;
export type TaskCategory = (typeof TASK_CATEGORIES)[number];

export type TaskView = 'all' | 'today' | 'upcoming' | 'completed';
export type TaskStatusFilter = 'all' | 'pending' | 'completed';
export type TaskSortBy = 'createdAt' | 'priority' | 'dueDate';
export type TaskSortDirection = 'asc' | 'desc';

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  category: TaskCategory;
  dueDate: string | null;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  dueDate?: string | null;
}

export interface UpdateTaskPatch {
  title?: string;
  description?: string;
  priority?: TaskPriority;
  category?: TaskCategory;
  dueDate?: string | null;
}

export interface TaskFilterCriteria {
  view?: TaskView;
  status?: TaskStatusFilter;
  priority?: 'all' | TaskPriority;
  category?: 'all' | TaskCategory;
  search?: string;
}

export interface TaskProgressStats {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  todayCount: number;
  upcomingCount: number;
  completionPercent: number;
}
```

## 5. Edge Cases, Error Handling & Security
- **Leap Years & Invalid Dates:** `'2024-02-29'` is valid; `'2026-02-29'` and `'2026-04-31'` are rejected.
- **Timezone Safety:** Local date keys (`formatLocalDateKey`) guarantee consistent overdue/today/upcoming classification even near midnight in non-UTC timezones.
- **QuotaExceededError / Private Browsing:** `writeVersionedStorage` catches storage exceptions silently so in-memory task operations continue working without crashing the UI.
- **Immutable State Updates:** All reducers/selectors return new arrays/objects without mutating existing task references.
- **Security:** Task titles and descriptions are stored as plain text strings only; no HTML parsing or script evaluation occurs in the data layer.

## 6. Acceptance Criteria
- [ ] Tasks can be created, edited, completed/uncompleted (tracking `completedAt` and optional `onTaskCompleted` callback), and deleted with changes persisted in `localStorage` under versioned key `hourtask:tasks`
- [ ] Initial app launch with empty storage starts with zero tasks (`[]`) and no errors, and corrupted or unavailable storage falls back safely without losing valid records
- [ ] Priority (`low`/`medium`/`high`), predefined categories (`work`/`personal`/`study`/`other`), and date-only `YYYY-MM-DD` due dates validate strictly (including leap-year/calendar checks) and sort deterministically
- [ ] Overdue status accurately flags pending tasks whose `dueDate` is strictly before today's local date (`YYYY-MM-DD`) and never flags completed tasks or tasks due today
- [ ] Pure selectors accurately partition `All`, `Today` (including overdue), `Upcoming`, and `Completed` views, filter by search/status/priority/category, and compute progress counters
- [ ] Automated unit tests pass (`npm test`), TypeScript strict check passes (`npm run typecheck`), and production build succeeds cleanly (`npm run build`)

## 7. Open Questions & Ambiguities
None — all ambiguities resolved.
