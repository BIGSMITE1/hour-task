import {
  TASK_CATEGORY_LABELS,
  TASK_PRIORITY_LABELS,
  type Task,
  type TaskPriority,
} from '@/types/task';
import { isTaskOverdue } from '@/utils/taskValidation';

export interface TaskItemProps {
  task: Task;
  todayKey: string;
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

const PRIORITY_TOKEN_COLOR: Readonly<Record<TaskPriority, string>> = {
  high: 'var(--ht-danger)',
  medium: 'var(--ht-warning)',
  low: 'var(--ht-success)',
};

const PRIORITY_BG: Readonly<Record<TaskPriority, string>> = {
  high: 'rgba(239, 68, 68, 0.14)',
  medium: 'rgba(245, 158, 11, 0.16)',
  low: 'rgba(34, 197, 94, 0.14)',
};

/**
 * Single task card with completion micro-interaction, priority/category/due-date
 * badges, overdue indicator, and edit/delete controls.
 */
export function TaskItem({
  task,
  todayKey,
  onToggle,
  onEdit,
  onDelete,
}: TaskItemProps) {
  const overdue = isTaskOverdue(task, todayKey);

  return (
    <li
      data-testid={`task-item-${task.id}`}
      className="ht-theme-surface group flex items-start gap-2.5 rounded-2xl border p-3 transition-opacity duration-200"
      style={{
        backgroundColor: 'var(--ht-surface)',
        borderColor: overdue
          ? 'var(--ht-danger)'
          : 'var(--ht-surface-border)',
        opacity: task.completed ? 0.68 : 1,
      }}
    >
      <input
        type="checkbox"
        checked={task.completed}
        onChange={() => onToggle(task.id)}
        aria-label={`Mark "${task.title}" as ${task.completed ? 'pending' : 'completed'}`}
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded accent-[var(--ht-accent)] focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{ outlineColor: 'var(--ht-accent)' }}
      />

      <div className="min-w-0 flex-1">
        <p
          className={`break-words text-xs font-semibold leading-snug ${
            task.completed ? 'line-through' : ''
          }`}
          style={{ color: 'var(--ht-text-primary)' }}
        >
          {task.title}
        </p>

        {task.description ? (
          <p
            className="mt-1 break-words text-[11px] leading-relaxed"
            style={{ color: 'var(--ht-text-secondary)' }}
          >
            {task.description}
          </p>
        ) : null}

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span
            className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold"
            style={{
              backgroundColor: PRIORITY_BG[task.priority],
              color: PRIORITY_TOKEN_COLOR[task.priority],
            }}
          >
            {TASK_PRIORITY_LABELS[task.priority]}
          </span>

          <span
            className="inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium"
            style={{
              borderColor: 'var(--ht-surface-border)',
              color: 'var(--ht-text-secondary)',
            }}
          >
            {TASK_CATEGORY_LABELS[task.category]}
          </span>

          {task.dueDate ? (
            <span
              className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium tabular-nums"
              style={{
                backgroundColor: overdue
                  ? 'rgba(239, 68, 68, 0.16)'
                  : 'var(--ht-accent-soft)',
                color: overdue ? 'var(--ht-danger)' : 'var(--ht-text-primary)',
              }}
            >
              {task.dueDate}
            </span>
          ) : null}

          {overdue ? (
            <span
              data-testid="task-overdue-badge"
              className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.2)',
                color: 'var(--ht-danger)',
              }}
            >
              Overdue
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          aria-label={`Edit "${task.title}"`}
          onClick={() => onEdit(task)}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg opacity-75 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1"
          style={{
            color: 'var(--ht-text-secondary)',
            outlineColor: 'var(--ht-accent)',
          }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
          </svg>
        </button>

        <button
          type="button"
          aria-label={`Delete "${task.title}"`}
          onClick={() => onDelete(task.id)}
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg opacity-75 transition-opacity hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1"
          style={{
            color: 'var(--ht-danger)',
            outlineColor: 'var(--ht-accent)',
          }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
          </svg>
        </button>
      </div>
    </li>
  );
}
