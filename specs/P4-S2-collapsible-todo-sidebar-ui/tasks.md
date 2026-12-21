# Implementation Tasks: P4-S2 — Theme-Adapted Collapsible To-Do Sidebar & Productivity Views

- [x] Task 1: Create `src/components/todo/EmptyState.tsx` and `src/components/todo/TaskProgressHeader.tsx`
- [x] Task 2: Create `src/components/todo/TaskFilters.tsx` (view tabs, search, category/priority filters, sort)
- [x] Task 3: Create `src/components/todo/TaskForm.tsx` (create/edit form with validation and optional `titleInputRef`) and `src/components/todo/TaskItem.tsx` (completion toggle, priority/category/overdue badges, edit/delete)
- [x] Task 4: Create `src/components/todo/TodoSidebar.tsx` translucent collapsible overlay drawer composing all to-do subcomponents
- [x] Task 5: Wire `useTasks`, `isSidebarOpen` (default `false`), `ControlBar` Tasks trigger/badge, and `MainStage` `overlay` in `src/App.tsx`
- [x] Task 6: Add automated component tests (`src/test/TodoSidebar.test.tsx` and update `src/test/App.test.tsx`) covering all acceptance criteria
- [x] Task 7: Run `atool verify P4-S2 --json` (`npm test`, `npm run typecheck`, `npm run build`) and resolve any issues
