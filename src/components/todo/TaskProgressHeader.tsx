import type { TaskProgressStats } from '@/types/task';

export interface TaskProgressHeaderProps {
  stats: TaskProgressStats;
  onClearCompleted: () => void;
}

/**
 * Displays task completion progress bar, pending/completed/overdue counters,
 * and a quick Clear Completed action.
 */
export function TaskProgressHeader({
  stats,
  onClearCompleted,
}: TaskProgressHeaderProps) {
  return (
    <div
      className="rounded-2xl border p-3.5"
      style={{
        backgroundColor: 'var(--ht-surface)',
        borderColor: 'var(--ht-surface-border)',
      }}
    >
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="font-semibold tabular-nums"
            style={{ color: 'var(--ht-text-primary)' }}
            data-testid="todo-progress-summary"
          >
            {stats.completed} / {stats.total} done
          </span>
          <span
            className="tabular-nums"
            style={{ color: 'var(--ht-text-muted)' }}
          >
            {stats.pending} pending
          </span>
          {stats.overdue > 0 ? (
            <span
              data-testid="todo-overdue-count"
              className="inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums"
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.16)',
                color: 'var(--ht-danger)',
              }}
            >
              {stats.overdue} overdue
            </span>
          ) : null}
        </div>

        <span
          className="text-xs font-semibold tabular-nums"
          style={{ color: 'var(--ht-text-secondary)' }}
        >
          {stats.completionPercent}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-label="Task completion progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={stats.completionPercent}
        className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full"
        style={{ backgroundColor: 'var(--ht-surface-border)' }}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${stats.completionPercent}%`,
            backgroundColor: 'var(--ht-accent)',
          }}
        />
      </div>

      {stats.completed > 0 ? (
        <div className="mt-2.5 flex justify-end">
          <button
            type="button"
            onClick={onClearCompleted}
            className="text-[11px] font-medium underline-offset-2 transition-opacity hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              color: 'var(--ht-text-muted)',
              outlineColor: 'var(--ht-accent)',
            }}
          >
            Clear completed ({stats.completed})
          </button>
        </div>
      ) : null}
    </div>
  );
}
