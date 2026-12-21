import { describe, expect, it } from 'vitest';
import {
  formatLocalDateKey,
  isTaskOverdue,
  isValidDateKey,
  sanitizeTaskList,
  validateCreateTaskInput,
  validateUpdateTaskPatch,
} from '@/utils/taskValidation';

describe('taskValidation', () => {
  it('formats local calendar dates into YYYY-MM-DD without UTC drift', () => {
    expect(formatLocalDateKey(new Date(2026, 0, 5, 0, 15, 0))).toBe(
      '2026-01-05',
    );
    expect(formatLocalDateKey(new Date(2026, 11, 21, 23, 59, 59))).toBe(
      '2026-12-21',
    );
  });

  it('validates real calendar YYYY-MM-DD dates including leap years and rejects invalid dates', () => {
    expect(isValidDateKey('2024-02-29')).toBe(true);
    expect(isValidDateKey('2026-12-21')).toBe(true);

    expect(isValidDateKey('2026-02-29')).toBe(false);
    expect(isValidDateKey('2026-04-31')).toBe(false);
    expect(isValidDateKey('2026-13-01')).toBe(false);
    expect(isValidDateKey('21-12-2026')).toBe(false);
    expect(isValidDateKey('')).toBe(false);
    expect(isValidDateKey(null)).toBe(false);
  });

  it('flags overdue tasks strictly when pending and due before todayKey', () => {
    const today = '2026-12-21';

    expect(isTaskOverdue({ completed: false, dueDate: '2026-12-20' }, today)).toBe(true);
    expect(isTaskOverdue({ completed: false, dueDate: '2026-12-21' }, today)).toBe(false);
    expect(isTaskOverdue({ completed: false, dueDate: '2026-12-22' }, today)).toBe(false);
    expect(isTaskOverdue({ completed: false, dueDate: null }, today)).toBe(false);
    expect(isTaskOverdue({ completed: true, dueDate: '2026-12-10' }, today)).toBe(false);
  });

  it('validates create inputs and update patches cleanly', () => {
    expect(validateCreateTaskInput({ title: '   ' })).toBeNull();
    expect(
      validateCreateTaskInput({ title: 'Ship', dueDate: '2026-02-30' }),
    ).toBeNull();

    expect(
      validateCreateTaskInput({
        title: '  Review PR  ',
        description: '  Check tests  ',
        priority: 'high',
        category: 'work',
        dueDate: '2026-12-21',
      }),
    ).toEqual({
      title: 'Review PR',
      description: 'Check tests',
      priority: 'high',
      category: 'work',
      dueDate: '2026-12-21',
    });

    expect(validateUpdateTaskPatch({ title: '' })).toBeNull();
    expect(validateUpdateTaskPatch({ dueDate: 'not-a-date' })).toBeNull();
    expect(validateUpdateTaskPatch({ dueDate: '' })).toEqual({ dueDate: null });
  });

  it('sanitizes persisted arrays by repairing recoverable fields, dropping corrupt items, and deduplicating IDs', () => {
    const raw = [
      {
        id: 't1',
        title: '  Valid task ',
        priority: 'invalid-priority',
        category: 'unknown-category',
        dueDate: '2026-02-30',
        completed: false,
        createdAt: '2026-12-21T01:00:00.000Z',
        updatedAt: '2026-12-21T01:00:00.000Z',
      },
      {
        id: 't1',
        title: 'Duplicate ID should be dropped',
      },
      {
        id: '',
        title: 'Missing ID should be dropped',
      },
      {
        id: 't2',
        title: '   ',
      },
      null,
      'corrupt-string',
    ];

    const sanitized = sanitizeTaskList(raw);
    expect(sanitized).toHaveLength(1);
    expect(sanitized[0]).toMatchObject({
      id: 't1',
      title: 'Valid task',
      description: '',
      priority: 'medium',
      category: 'other',
      dueDate: null,
      completed: false,
      completedAt: null,
    });
  });
});
