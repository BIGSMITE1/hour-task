import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from '@/App';

describe('App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('renders the full-screen HourTask clock shell with landmark, heading, digital clock, and hourglass stage', () => {
    render(<App />);

    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /hourtask/i }),
    ).toBeInTheDocument();
    expect(screen.getByTestId('clock-time')).toBeInTheDocument();
    expect(screen.getByTestId('hourglass-stage')).toBeInTheDocument();
    expect(screen.getByTestId('hourglass-canvas')).toBeInTheDocument();
    expect(
      screen.getByRole('navigation', { name: /workspace controls/i }),
    ).toBeInTheDocument();
  });

  it('enables the PiP control button and toggles the floating mini-clock fallback cleanly', () => {
    render(<App />);

    const pipButton = screen.getByRole('button', {
      name: /toggle picture-in-picture/i,
    });
    expect(pipButton).toBeEnabled();
    expect(pipButton).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(pipButton);

    expect(pipButton).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('floating-mini-clock')).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();

    fireEvent.click(pipButton);

    expect(pipButton).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByTestId('floating-mini-clock')).not.toBeInTheDocument();
  });

  it('keeps the to-do sidebar collapsed by default, opens it as an overlay, and updates the pending task badge', () => {
    render(<App />);

    const tasksButton = screen.getByRole('button', {
      name: /toggle tasks sidebar/i,
    });
    expect(tasksButton).toBeEnabled();
    expect(tasksButton).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('todo-sidebar')).not.toBeInTheDocument();
    expect(screen.queryByTestId('pending-task-badge')).not.toBeInTheDocument();

    fireEvent.click(tasksButton);

    expect(tasksButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('todo-sidebar')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/task title/i), {
      target: { value: 'Focus on deep work' },
    });
    fireEvent.click(screen.getByRole('button', { name: /add task/i }));

    expect(screen.getByTestId('pending-task-badge')).toHaveTextContent('1');

    fireEvent.click(screen.getByTestId('todo-sidebar-backdrop'));
    expect(screen.queryByTestId('todo-sidebar')).not.toBeInTheDocument();
    expect(tasksButton).toHaveAttribute('aria-expanded', 'false');
  });

  it('supports global keyboard shortcuts (T, P, N) while never hijacking typing inside inputs', () => {
    render(<App />);

    // T toggles sidebar open and closed
    fireEvent.keyDown(window, { key: 't' });
    expect(screen.getByTestId('todo-sidebar')).toBeInTheDocument();

    // Typing 't', 'p', 'n' inside task title input must NOT close sidebar or open PiP
    const titleInput = screen.getByLabelText(/task title/i);
    fireEvent.keyDown(titleInput, { key: 't' });
    fireEvent.keyDown(titleInput, { key: 'p' });
    expect(screen.getByTestId('todo-sidebar')).toBeInTheDocument();
    expect(screen.queryByTestId('floating-mini-clock')).not.toBeInTheDocument();

    // Close sidebar via T on window
    fireEvent.keyDown(window, { key: 't' });
    expect(screen.queryByTestId('todo-sidebar')).not.toBeInTheDocument();

    // N opens sidebar and focuses quick-add task input
    fireEvent.keyDown(window, { key: 'n' });
    expect(screen.getByTestId('todo-sidebar')).toBeInTheDocument();
    expect(screen.getByLabelText(/task title/i)).toHaveFocus();

    // P toggles PiP fallback cleanly
    fireEvent.keyDown(window, { key: 'p' });
    expect(screen.getByTestId('floating-mini-clock')).toBeInTheDocument();
  });
});
