import type {
  Task,
  TaskFilterCriteria,
  TaskPriority,
  TaskProgressStats,
  TaskSortBy,
  TaskSortDirection,
  TaskView,
} from '@/types/task';
import { formatLocalDateKey, isTaskOverdue } from '@/utils/taskValidation';

const PRIORITY_WEIGHT: Readonly<Record<TaskPriority, number>> = {
  low: 1,
  medium: 2,
  high: 3,
};

/**
 * Partitions tasks into All, Today (pending due today + overdue), Upcoming
 * (pending with future dueDate), or Completed views.
 */
export function selectTasksByView(
  tasks: readonly Task[],
  view: TaskView,
  todayKey: string = formatLocalDateKey(),
): Task[] {
  switch (view) {
    case 'all':
      return [...tasks];
    case 'today':
      return tasks.filter(
        (task) =>
          !task.completed &&
          task.dueDate !== null &&
          task.dueDate <= todayKey,
      );
    case 'upcoming':
      return tasks.filter(
        (task) =>
          !task.completed && task.dueDate !== null && task.dueDate > todayKey,
      );
    case 'completed':
      return tasks.filter((task) => task.completed);
  }
}

/**
 * Filters tasks by view, completion status, priority, category, and
 * case-insensitive substring search across title and description.
 */
export function filterTasks(
  tasks: readonly Task[],
  criteria: TaskFilterCriteria,
  todayKey: string = formatLocalDateKey(),
): Task[] {
  const view = criteria.view ?? 'all';
  const scoped = selectTasksByView(tasks, view, todayKey);
  const query = criteria.search?.trim().toLowerCase() ?? '';

  return scoped.filter((task) => {
    if (criteria.status === 'pending' && task.completed) {
      return false;
    }
    if (criteria.status === 'completed' && !task.completed) {
      return false;
    }
    if (
      criteria.priority &&
      criteria.priority !== 'all' &&
      task.priority !== criteria.priority
    ) {
      return false;
    }
    if (
      criteria.category &&
      criteria.category !== 'all' &&
      task.category !== criteria.category
    ) {
      return false;
    }
    if (query.length > 0) {
      const inTitle = task.title.toLowerCase().includes(query);
      const inDescription = task.description.toLowerCase().includes(query);
      if (!inTitle && !inDescription) {
        return false;
      }
    }
    return true;
  });
}

function compareDueDatesUndatedLast(
  a: string | null,
  b: string | null,
  direction: TaskSortDirection,
): number {
  if (a === null && b === null) {
    return 0;
  }
  if (a === null) {
    return 1;
  }
  if (b === null) {
    return -1;
  }
  const cmp = a.localeCompare(b);
  return direction === 'asc' ? cmp : -cmp;
}

function compareCreatedAt(
  a: string,
  b: string,
  direction: TaskSortDirection,
): number {
  const timeA = Date.parse(a);
  const timeB = Date.parse(b);
  const diff =
    Number.isNaN(timeA) || Number.isNaN(timeB)
      ? a.localeCompare(b)
      : timeA - timeB;
  return direction === 'asc' ? diff : -diff;
}

/**
 * Deterministically sorts tasks without mutating the input array.
 * - priority: high > medium > low ('desc' default), tie-breaking by dueDate, createdAt, id
 * - dueDate: dated tasks sorted by direction with undated tasks always last, tie-breaking by priority, createdAt, id
 * - createdAt: sorted by timestamp direction, tie-breaking by id
 */
export function sortTasks(
  tasks: readonly Task[],
  sortBy: TaskSortBy,
  direction: TaskSortDirection = sortBy === 'dueDate' ? 'asc' : 'desc',
): Task[] {
  return [...tasks].sort((a, b) => {
    if (sortBy === 'priority') {
      const diff = PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority];
      if (diff !== 0) {
        return direction === 'asc' ? diff : -diff;
      }
      const dueDiff = compareDueDatesUndatedLast(a.dueDate, b.dueDate, 'asc');
      if (dueDiff !== 0) {
        return dueDiff;
      }
      const createdDiff = compareCreatedAt(a.createdAt, b.createdAt, 'desc');
      return createdDiff !== 0 ? createdDiff : a.id.localeCompare(b.id);
    }

    if (sortBy === 'dueDate') {
      const dueDiff = compareDueDatesUndatedLast(
        a.dueDate,
        b.dueDate,
        direction,
      );
      if (dueDiff !== 0) {
        return dueDiff;
      }
      const priorityDiff =
        PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
      if (priorityDiff !== 0) {
        return priorityDiff;
      }
      const createdDiff = compareCreatedAt(a.createdAt, b.createdAt, 'desc');
      return createdDiff !== 0 ? createdDiff : a.id.localeCompare(b.id);
    }

    const createdDiff = compareCreatedAt(a.createdAt, b.createdAt, direction);
    return createdDiff !== 0 ? createdDiff : a.id.localeCompare(b.id);
  });
}

/**
 * Computes summary counters and integer completion percentage (0..100)
 * for progress tracking UI.
 */
export function computeTaskProgress(
  tasks: readonly Task[],
  todayKey: string = formatLocalDateKey(),
): TaskProgressStats {
  let completed = 0;
  let overdue = 0;
  let todayCount = 0;
  let upcomingCount = 0;

  for (const task of tasks) {
    if (task.completed) {
      completed += 1;
      continue;
    }

    if (isTaskOverdue(task, todayKey)) {
      overdue += 1;
    }

    if (task.dueDate !== null) {
      if (task.dueDate <= todayKey) {
        todayCount += 1;
      } else {
        upcomingCount += 1;
      }
    }
  }

  const total = tasks.length;
  const pending = total - completed;
  const completionPercent =
    total === 0 ? 0 : Math.round((completed / total) * 100);

  return {
    total,
    completed,
    pending,
    overdue,
    todayCount,
    upcomingCount,
    completionPercent,
  };
}
