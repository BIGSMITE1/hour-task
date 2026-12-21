import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import {
  isEditableEventTarget,
  useKeyboardShortcuts,
} from '@/hooks/useKeyboardShortcuts';

describe('useKeyboardShortcuts', () => {
  it('identifies editable form elements and contenteditable targets accurately', () => {
    expect(isEditableEventTarget(document.createElement('input'))).toBe(true);
    expect(isEditableEventTarget(document.createElement('textarea'))).toBe(
      true,
    );
    expect(isEditableEventTarget(document.createElement('select'))).toBe(true);

    const editableDiv = document.createElement('div');
    editableDiv.setAttribute('contenteditable', 'true');
    expect(isEditableEventTarget(editableDiv)).toBe(true);

    expect(isEditableEventTarget(document.createElement('button'))).toBe(false);
    expect(isEditableEventTarget(document.body)).toBe(false);
    expect(isEditableEventTarget(null)).toBe(false);
  });

  it('dispatches T, P, and N shortcuts globally and ignores modifier combos or form inputs', () => {
    const onToggleSidebar = vi.fn();
    const onTogglePiP = vi.fn();
    const onQuickAddTask = vi.fn();

    renderHook(() =>
      useKeyboardShortcuts({
        onToggleSidebar,
        onTogglePiP,
        onQuickAddTask,
      }),
    );

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 't' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'P' }));
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'n' }));

    expect(onToggleSidebar).toHaveBeenCalledTimes(1);
    expect(onTogglePiP).toHaveBeenCalledTimes(1);
    expect(onQuickAddTask).toHaveBeenCalledTimes(1);

    // Modifier combos must be ignored
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 't', ctrlKey: true }),
    );
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'p', metaKey: true }),
    );
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'n', altKey: true }),
    );

    expect(onToggleSidebar).toHaveBeenCalledTimes(1);
    expect(onTogglePiP).toHaveBeenCalledTimes(1);
    expect(onQuickAddTask).toHaveBeenCalledTimes(1);

    // Events originating inside inputs/textareas must be ignored
    const input = document.createElement('input');
    document.body.appendChild(input);
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 't', bubbles: true }),
    );
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'p', bubbles: true }),
    );
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'n', bubbles: true }),
    );
    input.remove();

    expect(onToggleSidebar).toHaveBeenCalledTimes(1);
    expect(onTogglePiP).toHaveBeenCalledTimes(1);
    expect(onQuickAddTask).toHaveBeenCalledTimes(1);
  });
});
