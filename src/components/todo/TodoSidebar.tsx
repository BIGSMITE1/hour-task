import { useEffect, useMemo, useState, type RefObject } from 'react';
import { EmptyState } from '@/components/todo/EmptyState';
import { TaskFilters } from '@/components/todo/TaskFilters';
import { TaskForm } from '@/components/todo/TaskForm';
import { TaskItem } from '@/components/todo/TaskItem';
import { TaskProgressHeader } from '@/components/todo/TaskProgressHeader';
import type {
  CreateTaskInput,
  Task,
  TaskCategory,
  TaskPriority,
  TaskSortBy,
  TaskView,
  UpdateTaskPatch,
} from '@/types/task';
import {
  computeTaskProgress,
  filterTasks,
  sortTasks,
} from '@/utils/taskSelectors';

export interface TodoSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: readonly Task[];
  todayKey: string;
  onCreateTask: (input: CreateTaskInput) => Task | null;
  onUpdateTask: (id: string, patch: UpdateTaskPatch) => Task | null;
  onToggleTask: (id: string) => Task | null;
  onDeleteTask: (id: string) => boolean;
  onClearCompleted: () => number;
  quickAddInputRef?: RefObject<HTMLInputElement | null>;
}

/**
 * Translucent, theme-adapted collapsible overlay sidebar for managing daily
 * tasks without shifting the full-screen clock and hourglass.
 */
export function TodoSidebar({
  isOpen,
  onClose,
  tasks,
  todayKey,
  onCreateTask,
  onUpdateTask,
  onToggleTask,
  onDeleteTask,
  onClearCompleted,
  quickAddInputRef,
}: TodoSidebarProps) {
  const [activeView, setActiveView] = useState<TaskView>('all');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>(
    'all',
  );
  const [categoryFilter, setCategoryFilter] = useState<'all' | TaskCategory>(
    'all',
  );
  const [sortBy, setSortBy] = useState<TaskSortBy>('createdAt');
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  const editingTask = useMemo(
    () =>
      editingTaskId
        ? (tasks.find((task) => task.id === editingTaskId) ?? null)
        : null,
    [editingTaskId, tasks],
  );

  const stats = useMemo(
    () => computeTaskProgress(tasks, todayKey),
    [tasks, todayKey],
  );

  const visibleTasks = useMemo(() => {
    const filtered = filterTasks(
      tasks,
      {
        view: activeView,
        priority: priorityFilter,
        category: categoryFilter,
        search,
      },
      todayKey,
    );
    return sortTasks(filtered, sortBy);
  }, [tasks, activeView, priorityFilter, categoryFilter, search, sortBy, todayKey]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    priorityFilter !== 'all' ||
    categoryFilter !== 'all';

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (editingTaskId) {
          setEditingTaskId(null);
        } else {
          onClose();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, editingTaskId, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleResetFilters = () => {
    setSearch('');
    setPriorityFilter('all');
    setCategoryFilter('all');
  };

  return (
    <>
      <div
        data-testid="todo-sidebar-backdrop"
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-20 bg-black/25 backdrop-blur-[2px]"
      />

      <aside
        role="complementary"
        aria-label="To-do list"
        data-testid="todo-sidebar"
        className="ht-theme-surface fixed inset-y-0 right-0 z-30 flex h-dvh w-full flex-col border-l shadow-2xl backdrop-blur-2xl sm:w-[400px] sm:max-w-[90vw]"
        style={{
          backgroundColor: 'var(--ht-surface-elevated)',
          borderColor: 'var(--ht-surface-border)',
          color: 'var(--ht-text-primary)',
        }}
      >
        <div
          className="flex shrink-0 items-center justify-between gap-3 border-b px-4 py-3.5"
          style={{ borderColor: 'var(--ht-surface-border)' }}
        >
          <div>
            <h2 className="text-sm font-semibold tracking-tight">Tasks</h2>
            <p
              className="text-[11px]"
              style={{ color: 'var(--ht-text-muted)' }}
            >
              Stay focused on what matters this hour
            </p>
          </div>

          <button
            type="button"
            aria-label="Close tasks sidebar"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: 'var(--ht-surface)',
              borderColor: 'var(--ht-surface-border)',
              color: 'var(--ht-text-primary)',
              outlineColor: 'var(--ht-accent)',
            }}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-3.5">
          <TaskProgressHeader
            stats={stats}
            onClearCompleted={onClearCompleted}
          />

          <TaskForm
            editingTask={editingTask}
            onCreateTask={onCreateTask}
            onUpdateTask={onUpdateTask}
            onCancelEdit={() => setEditingTaskId(null)}
            titleInputRef={quickAddInputRef}
          />

          <TaskFilters
            activeView={activeView}
            onViewChange={setActiveView}
            search={search}
            onSearchChange={setSearch}
            priority={priorityFilter}
            onPriorityChange={setPriorityFilter}
            category={categoryFilter}
            onCategoryChange={setCategoryFilter}
            sortBy={sortBy}
            onSortByChange={setSortBy}
            stats={stats}
          />

          {visibleTasks.length === 0 ? (
            <EmptyState
              totalTasks={tasks.length}
              activeView={activeView}
              hasActiveFilters={hasActiveFilters}
              onResetFilters={handleResetFilters}
            />
          ) : (
            <ul
              aria-label="Task list"
              className="flex flex-col gap-2 pb-4"
            >
              {visibleTasks.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  todayKey={todayKey}
                  onToggle={onToggleTask}
                  onEdit={(item) => setEditingTaskId(item.id)}
                  onDelete={(id) => {
                    if (editingTaskId === id) {
                      setEditingTaskId(null);
                    }
                    onDeleteTask(id);
                  }}
                />
              ))}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
}
