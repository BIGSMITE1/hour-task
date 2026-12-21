import {
  TASK_CATEGORIES,
  TASK_CATEGORY_LABELS,
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  type TaskCategory,
  type TaskPriority,
  type TaskProgressStats,
  type TaskSortBy,
  type TaskView,
} from '@/types/task';

export interface TaskFiltersProps {
  activeView: TaskView;
  onViewChange: (view: TaskView) => void;
  search: string;
  onSearchChange: (search: string) => void;
  priority: 'all' | TaskPriority;
  onPriorityChange: (priority: 'all' | TaskPriority) => void;
  category: 'all' | TaskCategory;
  onCategoryChange: (category: 'all' | TaskCategory) => void;
  sortBy: TaskSortBy;
  onSortByChange: (sortBy: TaskSortBy) => void;
  stats: TaskProgressStats;
}

const VIEW_TABS: readonly { id: TaskView; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'completed', label: 'Completed' },
];

function getViewCount(view: TaskView, stats: TaskProgressStats): number {
  switch (view) {
    case 'all':
      return stats.total;
    case 'today':
      return stats.todayCount;
    case 'upcoming':
      return stats.upcomingCount;
    case 'completed':
      return stats.completed;
  }
}

/**
 * Productivity view tabs (All, Today, Upcoming, Completed) plus search,
 * category, priority, and sort controls.
 */
export function TaskFilters({
  activeView,
  onViewChange,
  search,
  onSearchChange,
  priority,
  onPriorityChange,
  category,
  onCategoryChange,
  sortBy,
  onSortByChange,
  stats,
}: TaskFiltersProps) {
  const selectClass =
    'min-w-0 flex-1 rounded-xl border px-2.5 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-1';

  const inputStyle = {
    backgroundColor: 'var(--ht-surface)',
    borderColor: 'var(--ht-surface-border)',
    color: 'var(--ht-text-primary)',
    outlineColor: 'var(--ht-accent)',
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div
        role="tablist"
        aria-label="Task views"
        className="grid grid-cols-4 gap-1 rounded-xl border p-1"
        style={{
          backgroundColor: 'var(--ht-surface)',
          borderColor: 'var(--ht-surface-border)',
        }}
      >
        {VIEW_TABS.map((tab) => {
          const isSelected = activeView === tab.id;
          const count = getViewCount(tab.id, stats);

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onViewChange(tab.id)}
              className="flex items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1"
              style={{
                backgroundColor: isSelected
                  ? 'var(--ht-accent-soft)'
                  : 'transparent',
                color: isSelected
                  ? 'var(--ht-text-primary)'
                  : 'var(--ht-text-secondary)',
                outlineColor: 'var(--ht-accent)',
              }}
            >
              <span>{tab.label}</span>
              <span className="tabular-nums opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="relative">
        <input
          type="search"
          aria-label="Search tasks"
          placeholder="Search tasks..."
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          className="w-full rounded-xl border px-3 py-1.5 text-xs placeholder:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-1"
          style={inputStyle}
        />
      </div>

      <div className="flex items-center gap-1.5">
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(event) =>
            onCategoryChange(event.target.value as 'all' | TaskCategory)
          }
          className={selectClass}
          style={inputStyle}
        >
          <option value="all">All categories</option>
          {TASK_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {TASK_CATEGORY_LABELS[cat]}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by priority"
          value={priority}
          onChange={(event) =>
            onPriorityChange(event.target.value as 'all' | TaskPriority)
          }
          className={selectClass}
          style={inputStyle}
        >
          <option value="all">All priorities</option>
          {TASK_PRIORITIES.map((prio) => (
            <option key={prio} value={prio}>
              {TASK_PRIORITY_LABELS[prio]}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort tasks"
          value={sortBy}
          onChange={(event) => onSortByChange(event.target.value as TaskSortBy)}
          className={selectClass}
          style={inputStyle}
        >
          <option value="createdAt">Newest</option>
          <option value="priority">Priority</option>
          <option value="dueDate">Due date</option>
        </select>
      </div>
    </div>
  );
}
