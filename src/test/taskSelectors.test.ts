import { describe, expect, it } from 'vitest';
import type { Task } from '@/types/task';
import {
  computeTaskProgress,
  filterTasks,
  selectTasksByView,
  sortTasks,
} from '@/utils/taskSelectors';

const TODAY = '2026-12-21';

const FIXTURE_TASKS: Task[] = [
  {
    id: 'overdue-high',
    title: 'Submit tax form',
    description: 'Urgent filing',
    priority: 'high',
    category: 'personal',
    dueDate: '2026-12-19',
    completed: false,
    completedAt: null,
    createdAt: '2026-12-18T08:00:00.000Z',
    updatedAt: '2026-12-18T08:00:00.000Z',
  },
  {
    id: 'today-medium',
    title: 'Prepare sprint demo',
    description: 'Slides for HourTask',
    priority: 'medium',
    category: 'work',
    dueDate: '2026-12-21',
    completed: false,
    completedAt: null,
    createdAt: '2026-12-21T07:00:00.000Z',
    updatedAt: '2026-12-21T07:00:00.000Z',
  },
  {
    id: 'upcoming-low',
    title: 'Read Canvas 2D chapter',
    description: 'Study rendering pipelines',
    priority: 'low',
    category: 'study',
    dueDate: '2026-12-25',
    completed: false,
    completedAt: null,
    createdAt: '2026-12-20T09:00:00.000Z',
    updatedAt: '2026-12-20T09:00:00.000Z',
  },
  {
    id: 'undated-high',
    title: 'Clean desk',
    description: '',
    priority: 'high',
    category: 'other',
    dueDate: null,
    completed: false,
    completedAt: null,
    createdAt: '2026-12-21T06:00:00.000Z',
    updatedAt: '2026-12-21T06:00:00.000Z',
  },
  {
    id: 'completed-past',
    title: 'Buy coffee beans',
    description: 'Medium roast',
    priority: 'low',
    category: 'personal',
    dueDate: '2026-12-15',
    completed: true,
    completedAt: '2026-12-15T12:00:00.000Z',
    createdAt: '2026-12-14T10:00:00.000Z',
    updatedAt: '2026-12-15T12:00:00.000Z',
  },
];

describe('taskSelectors', () => {
  it('partitions tasks accurately across All, Today (including overdue), Upcoming, and Completed views', () => {
    expect(selectTasksByView(FIXTURE_TASKS, 'all', TODAY)).toHaveLength(5);

    expect(
      selectTasksByView(FIXTURE_TASKS, 'today', TODAY).map((t) => t.id),
    ).toEqual(['overdue-high', 'today-medium']);

    expect(
      selectTasksByView(FIXTURE_TASKS, 'upcoming', TODAY).map((t) => t.id),
    ).toEqual(['upcoming-low']);

    expect(
      selectTasksByView(FIXTURE_TASKS, 'completed', TODAY).map((t) => t.id),
    ).toEqual(['completed-past']);
  });

  it('filters by status, priority, category, and case-insensitive title/description search', () => {
    expect(
      filterTasks(
        FIXTURE_TASKS,
        { view: 'all', status: 'pending', priority: 'high' },
        TODAY,
      ).map((t) => t.id),
    ).toEqual(['overdue-high', 'undated-high']);

    expect(
      filterTasks(FIXTURE_TASKS, { category: 'work' }, TODAY).map((t) => t.id),
    ).toEqual(['today-medium']);

    // Matches description substring case-insensitively
    expect(
      filterTasks(FIXTURE_TASKS, { search: '  HOURTASK ' }, TODAY).map(
        (t) => t.id,
      ),
    ).toEqual(['today-medium']);
  });

  it('sorts deterministically by priority, dueDate (undated always last), and createdAt without mutating input', () => {
    const originalOrder = FIXTURE_TASKS.map((t) => t.id);

    // Priority desc: high (dated before undated), medium, low (earliest due first)
    const byPriority = sortTasks(FIXTURE_TASKS, 'priority', 'desc');
    expect(byPriority.map((t) => t.id)).toEqual([
      'overdue-high',
      'undated-high',
      'today-medium',
      'completed-past',
      'upcoming-low',
    ]);

    // Due date asc: dated earliest -> latest, undated always last
    const byDueAsc = sortTasks(FIXTURE_TASKS, 'dueDate', 'asc');
    expect(byDueAsc.map((t) => t.id)).toEqual([
      'completed-past',
      'overdue-high',
      'today-medium',
      'upcoming-low',
      'undated-high',
    ]);

    // Due date desc: dated latest -> earliest, undated STILL last
    const byDueDesc = sortTasks(FIXTURE_TASKS, 'dueDate', 'desc');
    expect(byDueDesc.map((t) => t.id)).toEqual([
      'upcoming-low',
      'today-medium',
      'overdue-high',
      'completed-past',
      'undated-high',
    ]);

    // CreatedAt desc: newest first
    const byCreatedDesc = sortTasks(FIXTURE_TASKS, 'createdAt', 'desc');
    expect(byCreatedDesc.map((t) => t.id)).toEqual([
      'today-medium',
      'undated-high',
      'upcoming-low',
      'overdue-high',
      'completed-past',
    ]);

    // Input array was not mutated
    expect(FIXTURE_TASKS.map((t) => t.id)).toEqual(originalOrder);
  });

  it('computes task progress counters and integer completion percentage accurately', () => {
    expect(computeTaskProgress(FIXTURE_TASKS, TODAY)).toEqual({
      total: 5,
      completed: 1,
      pending: 4,
      overdue: 1,
      todayCount: 2,
      upcomingCount: 1,
      completionPercent: 20,
    });

    expect(computeTaskProgress([], TODAY)).toEqual({
      total: 0,
      completed: 0,
      pending: 0,
      overdue: 0,
      todayCount: 0,
      upcomingCount: 0,
      completionPercent: 0,
    });
  });
});
