export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_CATEGORIES = ['work', 'personal', 'study', 'other'] as const;
export type TaskCategory = (typeof TASK_CATEGORIES)[number];

export const TASK_PRIORITY_LABELS: Readonly<Record<TaskPriority, string>> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export const TASK_CATEGORY_LABELS: Readonly<Record<TaskCategory, string>> = {
  work: 'Work',
  personal: 'Personal',
  study: 'Study',
  other: 'Other',
};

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
  /** Local date-only deadline in YYYY-MM-DD format, or null if undated. */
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
