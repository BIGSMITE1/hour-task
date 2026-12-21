import { useEffect, useRef } from 'react';

export interface UseKeyboardShortcutsOptions {
  onToggleSidebar: () => void;
  onTogglePiP: () => void;
  onQuickAddTask: () => void;
  enabled?: boolean;
}

const EDITABLE_TAGS: ReadonlySet<string> = new Set([
  'INPUT',
  'TEXTAREA',
  'SELECT',
]);

/**
 * Returns true when an event target is an editable form control or
 * contenteditable region, so single-key shortcuts never hijack typing.
 */
export function isEditableEventTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') {
    return false;
  }

  const element = target as Partial<HTMLElement>;
  if (typeof element.tagName === 'string' && EDITABLE_TAGS.has(element.tagName.toUpperCase())) {
    return true;
  }

  if (element.isContentEditable === true) {
    return true;
  }

  if (
    typeof element.getAttribute === 'function' &&
    element.getAttribute('contenteditable') === 'true'
  ) {
    return true;
  }

  if (
    typeof element.closest === 'function' &&
    element.closest('[contenteditable="true"]') !== null
  ) {
    return true;
  }

  return false;
}

/**
 * Registers lightweight, non-intrusive global shortcuts:
 * - T: toggle to-do sidebar
 * - P: toggle Picture-in-Picture mode
 * - N: open sidebar & focus quick-add task input
 */
export function useKeyboardShortcuts({
  onToggleSidebar,
  onTogglePiP,
  onQuickAddTask,
  enabled = true,
}: UseKeyboardShortcutsOptions): void {
  const handlersRef = useRef({
    onToggleSidebar,
    onTogglePiP,
    onQuickAddTask,
  });

  handlersRef.current = {
    onToggleSidebar,
    onTogglePiP,
    onQuickAddTask,
  };

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }

      if (isEditableEventTarget(event.target)) {
        return;
      }

      const key = event.key.toLowerCase();

      if (key === 't') {
        event.preventDefault();
        handlersRef.current.onToggleSidebar();
      } else if (key === 'p') {
        event.preventDefault();
        handlersRef.current.onTogglePiP();
      } else if (key === 'n') {
        event.preventDefault();
        handlersRef.current.onQuickAddTask();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled]);
}
