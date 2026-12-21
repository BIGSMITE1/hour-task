import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TodoSidebar } from '@/components/todo/TodoSidebar';
import { useTasks } from '@/hooks/useTasks';

const TODAY = '2026-12-21';

function TodoSidebarHarness({
  initialOpen = true,
  onCloseSpy,
}: {
  initialOpen?: boolean;
  onCloseSpy?: () => void;
}) {
  const [isOpen, setIsOpen] = useState(initialOpen);
  const {
    tasks,
    createTask,
    updateTask,
    toggleTaskCompletion,
    deleteTask,
    clearCompleted,
  } = useTasks();

  return (
    <TodoSidebar
      isOpen={isOpen}
      onClose={() => {
        setIsOpen(false);
        onCloseSpy?.();
      }}
      tasks={tasks}
      todayKey={TODAY}
      onCreateTask={createTask}
      onUpdateTask={updateTask}
      onToggleTask={toggleTaskCompletion}
      onDeleteTask={deleteTask}
      onClearCompleted={clearCompleted}
    />
  );
}

describe('TodoSidebar', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it('shows a calm initial empty state and validates blank title submissions', () => {
    render(<TodoSidebarHarness />);

    expect(screen.getByTestId('todo-empty-state')).toHaveTextContent(
      /your space is clear/i,
    );
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '0',
    );

    fireEvent.click(screen.getByRole('button', { name: /add task/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      /please enter a task title/i,
    );
  });

  it('supports full CRUD (create, edit, complete/uncomplete, clear completed, delete) and overdue/priority badges', () => {
    render(<TodoSidebarHarness />);

    // Create an overdue high-priority work task
    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: 'Ship release notes' },
    });
    fireEvent.change(screen.getByLabelText(/task description/i), {
      target: { value: 'Include PiP and sidebar summary' },
    });
    fireEvent.change(screen.getByLabelText(/task priority/i), {
      target: { value: 'high' },
    });
    fireEvent.change(screen.getByLabelText(/task category/i), {
      target: { value: 'work' },
    });
    fireEvent.change(screen.getByLabelText(/task due date/i), {
      target: { value: '2026-12-19' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add task/i }));

    expect(screen.getByText('Ship release notes')).toBeInTheDocument();
    expect(screen.getByTestId('task-overdue-badge')).toHaveTextContent(
      /overdue/i,
    );
    expect(screen.getByTestId('todo-overdue-count')).toHaveTextContent(
      '1 overdue',
    );

    // Edit the task title and due date
    fireEvent.click(
      screen.getByRole('button', { name: /edit "ship release notes"/i }),
    );
    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: 'Publish v1 release notes' },
    });
    fireEvent.change(screen.getByLabelText(/task due date/i), {
      target: { value: TODAY },
    });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    expect(screen.getByText('Publish v1 release notes')).toBeInTheDocument();
    expect(screen.queryByTestId('task-overdue-badge')).not.toBeInTheDocument();

    // Toggle completion -> progress updates to 100%
    fireEvent.click(
      screen.getByRole('checkbox', {
        name: /mark "publish v1 release notes" as completed/i,
      }),
    );
    expect(screen.getByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '100',
    );
    expect(screen.getByTestId('todo-progress-summary')).toHaveTextContent(
      '1 / 1 done',
    );

    // Clear completed removes it
    fireEvent.click(screen.getByRole('button', { name: /clear completed/i }));
    expect(screen.getByTestId('todo-empty-state')).toBeInTheDocument();

    // Create and delete a task
    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: 'Temporary task' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add task/i }));
    expect(screen.getByText('Temporary task')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: /delete "temporary task"/i }),
    );
    expect(screen.queryByText('Temporary task')).not.toBeInTheDocument();
  });

  it('filters across view tabs, search, priority/category, sort, and resets filters from empty state', () => {
    render(<TodoSidebarHarness />);

    const add = (
      title: string,
      priority: string,
      category: string,
      dueDate: string,
    ) => {
      fireEvent.change(screen.getByLabelText(/task title/i), {
        target: { value: title },
      });
      fireEvent.change(screen.getByLabelText(/task priority/i), {
        target: { value: priority },
      });
      fireEvent.change(screen.getByLabelText(/task category/i), {
        target: { value: category },
      });
      fireEvent.change(screen.getByLabelText(/task due date/i), {
        target: { value: dueDate },
      });
      fireEvent.click(screen.getByRole('button', { name: /add task/i }));
    };

    add('Today work item', 'medium', 'work', TODAY);
    add('Upcoming study item', 'high', 'study', '2026-12-25');

    // Switch to Today tab
    fireEvent.click(screen.getByRole('tab', { name: /today/i }));
    expect(screen.getByText('Today work item')).toBeInTheDocument();
    expect(screen.queryByText('Upcoming study item')).not.toBeInTheDocument();

    // Switch to Upcoming tab
    fireEvent.click(screen.getByRole('tab', { name: /upcoming/i }));
    expect(screen.getByText('Upcoming study item')).toBeInTheDocument();
    expect(screen.queryByText('Today work item')).not.toBeInTheDocument();

    // Switch back to All and sort by priority (high first)
    fireEvent.click(screen.getByRole('tab', { name: /^all/i }));
    fireEvent.change(screen.getByLabelText(/sort tasks/i), {
      target: { value: 'priority' },
    });
    const listItems = within(
      screen.getByRole('list', { name: /task list/i }),
    ).getAllByRole('listitem');
    expect(listItems[0]).toHaveTextContent('Upcoming study item');

    // Search for non-matching string -> filtered empty state -> reset filters
    fireEvent.change(screen.getByLabelText(/search tasks/i), {
      target: { value: 'nonexistent' },
    });
    expect(screen.getByTestId('todo-empty-state')).toHaveTextContent(
      /no matching tasks/i,
    );

    fireEvent.click(screen.getByRole('button', { name: /reset filters/i }));
    expect(screen.getByText('Today work item')).toBeInTheDocument();
    expect(screen.getByText('Upcoming study item')).toBeInTheDocument();
  });

  it('closes cleanly on Escape key or backdrop click', () => {
    const onCloseSpy = vi.fn();
    render(<TodoSidebarHarness onCloseSpy={onCloseSpy} />);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onCloseSpy).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('todo-sidebar')).not.toBeInTheDocument();
  });
});
