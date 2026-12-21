import { useCallback, useEffect, useRef, useState } from 'react';
import {
  readVersionedStorage,
  writeVersionedStorage,
} from '@/services/storage';
import type { CreateTaskInput, Task, UpdateTaskPatch } from '@/types/task';
import {
  sanitizeTaskList,
  validateCreateTaskInput,
  validateUpdateTaskPatch,
} from '@/utils/taskValidation';

export const TASKS_STORAGE_KEY = 'hourtask:tasks';
export const TASKS_SCHEMA_VERSION = 1;

let fallbackIdCounter = 0;

function generateTaskId(): string {
  if (
    typeof globalThis !== 'undefined' &&
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    return globalThis.crypto.randomUUID();
  }

  fallbackIdCounter += 1;
  return `task-${Date.now().toString(36)}-${fallbackIdCounter}`;
}

function readStoredTasks(): Task[] {
  return readVersionedStorage<Task[]>(TASKS_STORAGE_KEY, {
    version: TASKS_SCHEMA_VERSION,
    fallback: () => [],
    sanitize: (rawData) => sanitizeTaskList(rawData),
  });
}

export interface UseTasksOptions {
  /** Optional callback fired when a task transitions from pending -> completed (used by P5-S1 audio cues). */
  onTaskCompleted?: (task: Task) => void;
}

export interface UseTasksResult {
  tasks: Task[];
  createTask: (input: CreateTaskInput) => Task | null;
  updateTask: (id: string, patch: UpdateTaskPatch) => Task | null;
  toggleTaskCompletion: (id: string) => Task | null;
  deleteTask: (id: string) => boolean;
  clearCompleted: () => number;
}

/**
 * Manages the local-first to-do task list backed by versioned localStorage
 * with safe fallback recovery and cross-tab synchronization.
 */
export function useTasks(options: UseTasksOptions = {}): UseTasksResult {
  const [tasks, setTasks] = useState<Task[]>(() => readStoredTasks());
  const tasksRef = useRef<Task[]>(tasks);
  tasksRef.current = tasks;

  const onTaskCompletedRef = useRef(options.onTaskCompleted);
  onTaskCompletedRef.current = options.onTaskCompleted;

  const commitTasks = useCallback((nextTasks: Task[]) => {
    tasksRef.current = nextTasks;
    writeVersionedStorage(TASKS_STORAGE_KEY, TASKS_SCHEMA_VERSION, nextTasks);
    setTasks(nextTasks);
  }, []);

  const createTask = useCallback(
    (input: CreateTaskInput): Task | null => {
      const normalized = validateCreateTaskInput(input);
      if (!normalized) {
        return null;
      }

      const nowIso = new Date().toISOString();
      const newTask: Task = {
        id: generateTaskId(),
        title: normalized.title,
        description: normalized.description,
        priority: normalized.priority,
        category: normalized.category,
        dueDate: normalized.dueDate,
        completed: false,
        completedAt: null,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      commitTasks([newTask, ...tasksRef.current]);
      return newTask;
    },
    [commitTasks],
  );

  const updateTask = useCallback(
    (id: string, patch: UpdateTaskPatch): Task | null => {
      const normalizedPatch = validateUpdateTaskPatch(patch);
      if (!normalizedPatch) {
        return null;
      }

      const current = tasksRef.current;
      const index = current.findIndex((task) => task.id === id);
      if (index === -1) {
        return null;
      }

      const existing = current[index];
      if (!existing) {
        return null;
      }
      const updated: Task = {
        ...existing,
        ...normalizedPatch,
        updatedAt: new Date().toISOString(),
      };

      const next = [...current];
      next[index] = updated;
      commitTasks(next);
      return updated;
    },
    [commitTasks],
  );

  const toggleTaskCompletion = useCallback(
    (id: string): Task | null => {
      const current = tasksRef.current;
      const index = current.findIndex((task) => task.id === id);
      if (index === -1) {
        return null;
      }

      const existing = current[index];
      if (!existing) {
        return null;
      }
      const nextCompleted = !existing.completed;
      const nowIso = new Date().toISOString();

      const updated: Task = {
        ...existing,
        completed: nextCompleted,
        completedAt: nextCompleted ? nowIso : null,
        updatedAt: nowIso,
      };

      const next = [...current];
      next[index] = updated;
      commitTasks(next);

      if (nextCompleted) {
        onTaskCompletedRef.current?.(updated);
      }

      return updated;
    },
    [commitTasks],
  );

  const deleteTask = useCallback(
    (id: string): boolean => {
      const current = tasksRef.current;
      const next = current.filter((task) => task.id !== id);
      if (next.length === current.length) {
        return false;
      }

      commitTasks(next);
      return true;
    },
    [commitTasks],
  );

  const clearCompleted = useCallback((): number => {
    const current = tasksRef.current;
    const next = current.filter((task) => !task.completed);
    const removedCount = current.length - next.length;
    if (removedCount === 0) {
      return 0;
    }

    commitTasks(next);
    return removedCount;
  }, [commitTasks]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === TASKS_STORAGE_KEY) {
        const reloaded = readStoredTasks();
        tasksRef.current = reloaded;
        setTasks(reloaded);
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return {
    tasks,
    createTask,
    updateTask,
    toggleTaskCompletion,
    deleteTask,
    clearCompleted,
  };
}
