import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
} from 'react';
import {
  TASK_CATEGORIES,
  TASK_CATEGORY_LABELS,
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  type CreateTaskInput,
  type Task,
  type TaskCategory,
  type TaskPriority,
  type UpdateTaskPatch,
} from '@/types/task';
import { MAX_TASK_DESCRIPTION_LENGTH, MAX_TASK_TITLE_LENGTH } from '@/utils/taskValidation';

export interface TaskFormProps {
  editingTask: Task | null;
  onCreateTask: (input: CreateTaskInput) => Task | null;
  onUpdateTask: (id: string, patch: UpdateTaskPatch) => Task | null;
  onCancelEdit: () => void;
  titleInputRef?: RefObject<HTMLInputElement | null>;
}

/**
 * Reusable form for creating a new task or editing an existing task,
 * with accessible inline validation and optional external ref for quick-add focus.
 */
export function TaskForm({
  editingTask,
  onCreateTask,
  onUpdateTask,
  onCancelEdit,
  titleInputRef,
}: TaskFormProps) {
  const internalInputRef = useRef<HTMLInputElement>(null);
  const inputRef = titleInputRef ?? internalInputRef;

  const [title, setTitle] = useState(editingTask?.title ?? '');
  const [description, setDescription] = useState(
    editingTask?.description ?? '',
  );
  const [priority, setPriority] = useState<TaskPriority>(
    editingTask?.priority ?? 'medium',
  );
  const [category, setCategory] = useState<TaskCategory>(
    editingTask?.category ?? 'other',
  );
  const [dueDate, setDueDate] = useState(editingTask?.dueDate ?? '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description);
      setPriority(editingTask.priority);
      setCategory(editingTask.category);
      setDueDate(editingTask.dueDate ?? '');
      setError(null);
      inputRef.current?.focus();
    } else {
      setTitle('');
      setDescription('');
      setPriority('medium');
      setCategory('other');
      setDueDate('');
      setError(null);
    }
  }, [editingTask, inputRef]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (title.trim().length === 0) {
      setError('Please enter a task title.');
      inputRef.current?.focus();
      return;
    }

    if (editingTask) {
      const updated = onUpdateTask(editingTask.id, {
        title,
        description,
        priority,
        category,
        dueDate: dueDate.trim() === '' ? null : dueDate,
      });

      if (!updated) {
        setError('Please check the task details and try again.');
        return;
      }

      setError(null);
      onCancelEdit();
      return;
    }

    const created = onCreateTask({
      title,
      description,
      priority,
      category,
      dueDate: dueDate.trim() === '' ? null : dueDate,
    });

    if (!created) {
      setError('Please check the task details and try again.');
      return;
    }

    setTitle('');
    setDescription('');
    setPriority('medium');
    setCategory('other');
    setDueDate('');
    setError(null);
  };

  const fieldStyle = {
    backgroundColor: 'var(--ht-surface)',
    borderColor: 'var(--ht-surface-border)',
    color: 'var(--ht-text-primary)',
    outlineColor: 'var(--ht-accent)',
  };

  return (
    <form
      onSubmit={handleSubmit}
      aria-label={editingTask ? 'Edit task' : 'Add new task'}
      className="flex flex-col gap-2 rounded-2xl border p-3"
      style={{
        backgroundColor: 'var(--ht-surface)',
        borderColor: 'var(--ht-surface-border)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className="text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--ht-text-muted)' }}
        >
          {editingTask ? 'Edit task' : 'New task'}
        </span>
        {editingTask ? (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-[11px] font-medium underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-1"
            style={{
              color: 'var(--ht-text-muted)',
              outlineColor: 'var(--ht-accent)',
            }}
          >
            Cancel
          </button>
        ) : null}
      </div>

      <input
        ref={inputRef}
        type="text"
        aria-label="Task title"
        placeholder="What needs your focus?"
        maxLength={MAX_TASK_TITLE_LENGTH}
        value={title}
        onChange={(event) => {
          setTitle(event.target.value);
          if (error) {
            setError(null);
          }
        }}
        className="w-full rounded-xl border px-3 py-2 text-xs font-medium placeholder:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-1"
        style={fieldStyle}
      />

      <textarea
        aria-label="Task description"
        placeholder="Optional notes..."
        rows={2}
        maxLength={MAX_TASK_DESCRIPTION_LENGTH}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        className="w-full resize-none rounded-xl border px-3 py-1.5 text-xs placeholder:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-1"
        style={fieldStyle}
      />

      <div className="grid grid-cols-3 gap-1.5">
        <select
          aria-label="Task priority"
          value={priority}
          onChange={(event) => setPriority(event.target.value as TaskPriority)}
          className="min-w-0 rounded-xl border px-2 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-1"
          style={fieldStyle}
        >
          {TASK_PRIORITIES.map((prio) => (
            <option key={prio} value={prio}>
              {TASK_PRIORITY_LABELS[prio]}
            </option>
          ))}
        </select>

        <select
          aria-label="Task category"
          value={category}
          onChange={(event) => setCategory(event.target.value as TaskCategory)}
          className="min-w-0 rounded-xl border px-2 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-1"
          style={fieldStyle}
        >
          {TASK_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {TASK_CATEGORY_LABELS[cat]}
            </option>
          ))}
        </select>

        <input
          type="date"
          aria-label="Task due date"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          className="min-w-0 rounded-xl border px-2 py-1.5 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-1"
          style={fieldStyle}
        />
      </div>

      {error ? (
        <p
          role="alert"
          className="text-[11px] font-medium"
          style={{ color: 'var(--ht-danger)' }}
        >
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="mt-0.5 inline-flex items-center justify-center rounded-xl px-3 py-2 text-xs font-semibold transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{
          backgroundColor: 'var(--ht-accent)',
          color: '#ffffff',
          outlineColor: 'var(--ht-accent)',
        }}
      >
        {editingTask ? 'Save changes' : 'Add task'}
      </button>
    </form>
  );
}
