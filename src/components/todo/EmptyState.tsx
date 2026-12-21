import type { TaskView } from '@/types/task';

export interface EmptyStateProps {
  totalTasks: number;
  activeView: TaskView;
  hasActiveFilters: boolean;
  onResetFilters?: () => void;
}

function getEmptyCopy(
  totalTasks: number,
  activeView: TaskView,
  hasActiveFilters: boolean,
): { title: string; subtitle: string } {
  if (totalTasks === 0) {
    return {
      title: 'Your space is clear',
      subtitle: 'Add a task above to anchor your focus for the hour.',
    };
  }

  if (hasActiveFilters) {
    return {
      title: 'No matching tasks',
      subtitle: 'Try adjusting your search query or filters.',
    };
  }

  switch (activeView) {
    case 'today':
      return {
        title: 'Nothing due today',
        subtitle: 'Enjoy the calm — or schedule a task for today.',
      };
    case 'upcoming':
      return {
        title: 'No upcoming deadlines',
        subtitle: 'Add a due date to plan tasks ahead.',
      };
    case 'completed':
      return {
        title: 'No completed tasks yet',
        subtitle: 'Check off tasks as you finish them to track progress.',
      };
    case 'all':
      return {
        title: 'Your space is clear',
        subtitle: 'Add a task above to anchor your focus for the hour.',
      };
  }
}

/**
 * Calm, theme-aware empty state for initial launch and filtered/view empty lists.
 */
export function EmptyState({
  totalTasks,
  activeView,
  hasActiveFilters,
  onResetFilters,
}: EmptyStateProps) {
  const { title, subtitle } = getEmptyCopy(
    totalTasks,
    activeView,
    hasActiveFilters,
  );

  return (
    <div
      data-testid="todo-empty-state"
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center"
      style={{
        borderColor: 'var(--ht-surface-border)',
        backgroundColor: 'var(--ht-surface)',
      }}
    >
      <div
        className="mb-3 flex h-11 w-11 items-center justify-center rounded-full"
        style={{
          backgroundColor: 'var(--ht-accent-soft)',
          color: 'var(--ht-accent)',
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      </div>

      <p
        className="text-sm font-medium"
        style={{ color: 'var(--ht-text-primary)' }}
      >
        {title}
      </p>
      <p
        className="mt-1 max-w-xs text-xs leading-relaxed"
        style={{ color: 'var(--ht-text-muted)' }}
      >
        {subtitle}
      </p>

      {hasActiveFilters && onResetFilters ? (
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-4 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{
            backgroundColor: 'var(--ht-accent-soft)',
            borderColor: 'var(--ht-surface-border)',
            color: 'var(--ht-text-primary)',
            outlineColor: 'var(--ht-accent)',
          }}
        >
          Reset filters
        </button>
      ) : null}
    </div>
  );
}
