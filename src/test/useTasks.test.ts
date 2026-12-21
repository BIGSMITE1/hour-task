import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  TASKS_SCHEMA_VERSION,
  TASKS_STORAGE_KEY,
  useTasks,
} from '@/hooks/useTasks';

describe('useTasks', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('starts cleanly empty with zero tasks on fresh launch', () => {
    const { result } = renderHook(() => useTasks());
    expect(result.current.tasks).toEqual([]);
  });

  it('supports create, update, toggle completion (with onTaskCompleted callback), delete, clearCompleted, and localStorage round-trip', () => {
    const onTaskCompleted = vi.fn();
    const { result, unmount } = renderHook(() =>
      useTasks({ onTaskCompleted }),
    );

    let createdId = '';
    act(() => {
      const invalid = result.current.createTask({ title: '   ' });
      expect(invalid).toBeNull();

      const created = result.current.createTask({
        title: 'Write P4-S1 tests',
        description: 'Cover CRUD and persistence',
        priority: 'high',
        category: 'work',
        dueDate: '2026-12-21',
      });
      expect(created).not.toBeNull();
      createdId = created!.id;
    });

    expect(result.current.tasks).toHaveLength(1);
    expect(result.current.tasks[0]).toMatchObject({
      title: 'Write P4-S1 tests',
      priority: 'high',
      category: 'work',
      dueDate: '2026-12-21',
      completed: false,
      completedAt: null,
    });

    // Update task
    act(() => {
      const updated = result.current.updateTask(createdId, {
        title: 'Write P4-S1 unit tests',
        priority: 'medium',
      });
      expect(updated?.title).toBe('Write P4-S1 unit tests');
      expect(updated?.priority).toBe('medium');
    });

    // Toggle pending -> completed triggers callback and sets completedAt
    act(() => {
      const completed = result.current.toggleTaskCompletion(createdId);
      expect(completed?.completed).toBe(true);
      expect(completed?.completedAt).not.toBeNull();
    });
    expect(onTaskCompleted).toHaveBeenCalledTimes(1);

    // Toggle completed -> pending clears completedAt and does not re-fire callback
    act(() => {
      const reopened = result.current.toggleTaskCompletion(createdId);
      expect(reopened?.completed).toBe(false);
      expect(reopened?.completedAt).toBeNull();
    });
    expect(onTaskCompleted).toHaveBeenCalledTimes(1);

    // Persistence round-trip across hook remount
    unmount();
    const { result: reloaded } = renderHook(() => useTasks());
    expect(reloaded.current.tasks).toHaveLength(1);
    expect(reloaded.current.tasks[0]?.title).toBe('Write P4-S1 unit tests');

    // Add second task, complete it, clearCompleted, then delete remaining
    let secondId = '';
    act(() => {
      secondId = reloaded.current.createTask({ title: 'Second task' })!.id;
      reloaded.current.toggleTaskCompletion(secondId);
    });

    act(() => {
      const cleared = reloaded.current.clearCompleted();
      expect(cleared).toBe(1);
    });
    expect(reloaded.current.tasks).toHaveLength(1);

    act(() => {
      expect(reloaded.current.deleteTask(createdId)).toBe(true);
      expect(reloaded.current.deleteTask('non-existent')).toBe(false);
    });
    expect(reloaded.current.tasks).toEqual([]);
  });

  it('recovers gracefully from corrupted JSON and syncs across browser tabs via storage events', () => {
    window.localStorage.setItem(TASKS_STORAGE_KEY, '{corrupt json');

    const { result } = renderHook(() => useTasks());
    expect(result.current.tasks).toEqual([]);

    // Simulate another tab writing a valid versioned payload
    const remotePayload = {
      version: TASKS_SCHEMA_VERSION,
      updatedAt: '2026-12-21T06:00:00.000Z',
      data: [
        {
          id: 'remote-1',
          title: 'Synced from tab 2',
          description: '',
          priority: 'high',
          category: 'study',
          dueDate: '2026-12-22',
          completed: false,
          completedAt: null,
          createdAt: '2026-12-21T06:00:00.000Z',
          updatedAt: '2026-12-21T06:00:00.000Z',
        },
      ],
    };
    window.localStorage.setItem(
      TASKS_STORAGE_KEY,
      JSON.stringify(remotePayload),
    );

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: TASKS_STORAGE_KEY }),
      );
    });

    expect(result.current.tasks).toHaveLength(1);
    expect(result.current.tasks[0]?.id).toBe('remote-1');
  });
});
