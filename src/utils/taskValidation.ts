import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  type CreateTaskInput,
  type Task,
  type TaskCategory,
  type TaskPriority,
  type UpdateTaskPatch,
} from '@/types/task';

export const MAX_TASK_TITLE_LENGTH = 200;
export const MAX_TASK_DESCRIPTION_LENGTH = 1000;

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const VALID_PRIORITIES: ReadonlySet<string> = new Set(TASK_PRIORITIES);
const VALID_CATEGORIES: ReadonlySet<string> = new Set(TASK_CATEGORIES);

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function isTaskPriority(value: unknown): value is TaskPriority {
  return typeof value === 'string' && VALID_PRIORITIES.has(value);
}

export function isTaskCategory(value: unknown): value is TaskCategory {
  return typeof value === 'string' && VALID_CATEGORIES.has(value);
}

/**
 * Formats a Date into a local calendar YYYY-MM-DD string (never UTC),
 * preventing off-by-one-day overdue errors across timezones.
 */
export function formatLocalDateKey(date: Date = new Date()): string {
  if (Number.isNaN(date.getTime())) {
    const fallback = new Date();
    return `${String(fallback.getFullYear()).padStart(4, '0')}-${pad2(fallback.getMonth() + 1)}-${pad2(fallback.getDate())}`;
  }

  const year = String(date.getFullYear()).padStart(4, '0');
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  return `${year}-${month}-${day}`;
}

/**
 * Validates that a value is a strict YYYY-MM-DD real calendar date
 * (verifying month lengths and leap years).
 */
export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string') {
    return false;
  }

  const match = DATE_KEY_PATTERN.exec(value);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const probe = new Date(year, month - 1, day);
  return (
    probe.getFullYear() === year &&
    probe.getMonth() === month - 1 &&
    probe.getDate() === day
  );
}

/**
 * Returns true if and only if a task is pending and its dueDate is strictly
 * earlier than today's local YYYY-MM-DD date key.
 */
export function isTaskOverdue(
  task: Pick<Task, 'completed' | 'dueDate'>,
  todayKey: string = formatLocalDateKey(),
): boolean {
  if (task.completed || task.dueDate === null) {
    return false;
  }
  if (!isValidDateKey(task.dueDate) || !isValidDateKey(todayKey)) {
    return false;
  }
  return task.dueDate < todayKey;
}

export function normalizeTaskTitle(raw: string): string | null {
  const trimmed = raw.trim().slice(0, MAX_TASK_TITLE_LENGTH);
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeTaskDescription(raw: string | undefined): string {
  if (typeof raw !== 'string') {
    return '';
  }
  return raw.trim().slice(0, MAX_TASK_DESCRIPTION_LENGTH);
}

export function normalizeDueDateInput(
  raw: string | null | undefined,
): { valid: true; value: string | null } | { valid: false } {
  if (raw === undefined || raw === null || raw.trim() === '') {
    return { valid: true, value: null };
  }

  const trimmed = raw.trim();
  if (!isValidDateKey(trimmed)) {
    return { valid: false };
  }

  return { valid: true, value: trimmed };
}

export interface NormalizedCreateTaskData {
  title: string;
  description: string;
  priority: TaskPriority;
  category: TaskCategory;
  dueDate: string | null;
}

export function validateCreateTaskInput(
  input: CreateTaskInput,
): NormalizedCreateTaskData | null {
  if (typeof input.title !== 'string') {
    return null;
  }

  const title = normalizeTaskTitle(input.title);
  if (!title) {
    return null;
  }

  const dueDateResult = normalizeDueDateInput(input.dueDate);
  if (!dueDateResult.valid) {
    return null;
  }

  const priority: TaskPriority =
    input.priority !== undefined && isTaskPriority(input.priority)
      ? input.priority
      : 'medium';

  const category: TaskCategory =
    input.category !== undefined && isTaskCategory(input.category)
      ? input.category
      : 'other';

  return {
    title,
    description: normalizeTaskDescription(input.description),
    priority,
    category,
    dueDate: dueDateResult.value,
  };
}

export function validateUpdateTaskPatch(
  patch: UpdateTaskPatch,
): Partial<NormalizedCreateTaskData> | null {
  const next: Partial<NormalizedCreateTaskData> = {};

  if (patch.title !== undefined) {
    if (typeof patch.title !== 'string') {
      return null;
    }
    const title = normalizeTaskTitle(patch.title);
    if (!title) {
      return null;
    }
    next.title = title;
  }

  if (patch.description !== undefined) {
    next.description = normalizeTaskDescription(patch.description);
  }

  if (patch.priority !== undefined) {
    if (!isTaskPriority(patch.priority)) {
      return null;
    }
    next.priority = patch.priority;
  }

  if (patch.category !== undefined) {
    if (!isTaskCategory(patch.category)) {
      return null;
    }
    next.category = patch.category;
  }

  if (patch.dueDate !== undefined) {
    const dueDateResult = normalizeDueDateInput(patch.dueDate);
    if (!dueDateResult.valid) {
      return null;
    }
    next.dueDate = dueDateResult.value;
  }

  return next;
}

function normalizeIsoTimestamp(value: unknown, fallbackIso: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return fallbackIso;
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? fallbackIso : value;
}

/**
 * Field-level sanitizer for a single persisted Task record. Returns null if
 * essential identity/title fields are missing or irreparably corrupt.
 */
export function sanitizeTask(
  raw: unknown,
  fallbackIso: string = new Date().toISOString(),
): Task | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;

  if (typeof record.id !== 'string' || record.id.trim().length === 0) {
    return null;
  }

  if (typeof record.title !== 'string') {
    return null;
  }

  const title = normalizeTaskTitle(record.title);
  if (!title) {
    return null;
  }

  const completed =
    typeof record.completed === 'boolean' ? record.completed : false;
  const createdAt = normalizeIsoTimestamp(record.createdAt, fallbackIso);
  const updatedAt = normalizeIsoTimestamp(record.updatedAt, createdAt);
  const completedAt = completed
    ? normalizeIsoTimestamp(record.completedAt, updatedAt)
    : null;

  return {
    id: record.id.trim(),
    title,
    description:
      typeof record.description === 'string'
        ? normalizeTaskDescription(record.description)
        : '',
    priority: isTaskPriority(record.priority) ? record.priority : 'medium',
    category: isTaskCategory(record.category) ? record.category : 'other',
    dueDate: isValidDateKey(record.dueDate) ? record.dueDate : null,
    completed,
    completedAt,
    createdAt,
    updatedAt,
  };
}

/**
 * Sanitizes a raw persisted task array: repairs recoverable fields, drops
 * irreparably corrupt entries, and deduplicates by task ID.
 */
export function sanitizeTaskList(raw: unknown): Task[] {
  if (!Array.isArray(raw)) {
    return [];
  }

  const fallbackIso = new Date().toISOString();
  const seenIds = new Set<string>();
  const sanitized: Task[] = [];

  for (const item of raw) {
    const task = sanitizeTask(item, fallbackIso);
    if (!task || seenIds.has(task.id)) {
      continue;
    }
    seenIds.add(task.id);
    sanitized.push(task);
  }

  return sanitized;
}
