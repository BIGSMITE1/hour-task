# Implementation Tasks: P4-S1 — To-Do Data Model, Versioned Persistence & Core Task CRUD

- [x] Task 1: Create `src/types/task.ts` with task domain types, priority/category constants, and label maps
- [x] Task 2: Implement `src/utils/taskValidation.ts` with `formatLocalDateKey`, `isValidDateKey`, `isTaskOverdue`, input validation, and `sanitizeTaskList`
- [x] Task 3: Implement `src/utils/taskSelectors.ts` with `selectTasksByView`, `filterTasks`, `sortTasks`, and `computeTaskProgress`
- [x] Task 4: Implement `src/hooks/useTasks.ts` backed by `src/services/storage.ts` (`hourtask:tasks`, v1) with full CRUD and cross-tab sync
- [x] Task 5: Add unit tests (`src/test/taskValidation.test.ts`, `src/test/taskSelectors.test.ts`, `src/test/useTasks.test.ts`) covering all acceptance criteria
- [x] Task 6: Run `atool verify P4-S1 --json` (`npm test`, `npm run typecheck`, `npm run build`) and resolve any issues
