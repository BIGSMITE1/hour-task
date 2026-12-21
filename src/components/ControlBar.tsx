import { useEffect, useId, useRef, useState } from 'react';
import { ThemeSwitcher } from '@/components/ThemeSwitcher';
import type { ClockFormat } from '@/types/clock';

export interface ControlBarProps {
  clockFormat: ClockFormat;
  showSeconds: boolean;
  audioEnabled: boolean;
  onClockFormatChange: (format: ClockFormat) => void;
  onShowSecondsChange: (showSeconds: boolean) => void;
  onAudioEnabledChange: (audioEnabled: boolean) => void;
  onTogglePiP?: () => void;
  isPiPActive?: boolean;
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
  pendingTaskCount?: number;
}

interface SwitchRowProps {
  label: string;
  description: string;
  checked: boolean;
  onToggle: (next: boolean) => void;
}

function SwitchRow({ label, description, checked, onToggle }: SwitchRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <div className="min-w-0">
        <div className="text-xs font-medium">{label}</div>
        <div
          className="text-[11px]"
          style={{ color: 'var(--ht-text-muted)' }}
        >
          {description}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onToggle(!checked)}
        className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{
          backgroundColor: checked ? 'var(--ht-accent)' : 'var(--ht-surface)',
          borderColor: 'var(--ht-surface-border)',
          outlineColor: 'var(--ht-accent)',
        }}
      >
        <span
          aria-hidden="true"
          className="inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform"
          style={{
            transform: checked ? 'translateX(17px)' : 'translateX(2px)',
          }}
        />
      </button>
    </div>
  );
}

/**
 * Unobtrusive, translucent floating top control bar hosting the subtle brand
 * wordmark, ThemeSwitcher, clock/audio settings popover, PiP trigger, and
 * collapsible to-do sidebar trigger.
 */
export function ControlBar({
  clockFormat,
  showSeconds,
  audioEnabled,
  onClockFormatChange,
  onShowSecondsChange,
  onAudioEnabledChange,
  onTogglePiP,
  isPiPActive = false,
  onToggleSidebar,
  isSidebarOpen = false,
  pendingTaskCount = 0,
}: ControlBarProps) {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const settingsContainerRef = useRef<HTMLDivElement>(null);
  const settingsTriggerRef = useRef<HTMLButtonElement>(null);
  const settingsId = useId();

  useEffect(() => {
    if (!isSettingsOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsSettingsOpen(false);
        settingsTriggerRef.current?.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (
        settingsContainerRef.current &&
        !settingsContainerRef.current.contains(event.target as Node)
      ) {
        setIsSettingsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isSettingsOpen]);

  const pillButtonClass =
    'ht-theme-surface inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-md transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-45';

  const pillButtonStyle = {
    backgroundColor: 'var(--ht-surface)',
    borderColor: 'var(--ht-surface-border)',
    color: 'var(--ht-text-primary)',
    outlineColor: 'var(--ht-accent)',
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3">
      <h1
        className="text-sm font-semibold tracking-tight opacity-85 sm:text-base"
        style={{ color: 'var(--ht-text-primary)' }}
      >
        HourTask
      </h1>

      <nav
        aria-label="Workspace controls"
        className="flex flex-wrap items-center justify-end gap-2"
      >
        <ThemeSwitcher />

        <div ref={settingsContainerRef} className="relative">
          <button
            ref={settingsTriggerRef}
            type="button"
            aria-haspopup="true"
            aria-expanded={isSettingsOpen}
            aria-controls={settingsId}
            aria-label="Clock and audio settings"
            onClick={() => setIsSettingsOpen((prev) => !prev)}
            className={pillButtonClass}
            style={pillButtonStyle}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="4" y1="21" x2="4" y2="14" />
              <line x1="4" y1="10" x2="4" y2="3" />
              <line x1="12" y1="21" x2="12" y2="12" />
              <line x1="12" y1="8" x2="12" y2="3" />
              <line x1="20" y1="21" x2="20" y2="16" />
              <line x1="20" y1="12" x2="20" y2="3" />
              <line x1="2" y1="14" x2="6" y2="14" />
              <line x1="10" y1="8" x2="14" y2="8" />
              <line x1="18" y1="16" x2="22" y2="16" />
            </svg>
            <span className="hidden sm:inline">Display</span>
          </button>

          {isSettingsOpen ? (
            <div
              id={settingsId}
              role="region"
              aria-label="Clock settings"
              className="ht-theme-surface absolute right-0 z-30 mt-2 w-64 rounded-2xl border p-3.5 shadow-xl backdrop-blur-xl"
              style={{
                backgroundColor: 'var(--ht-surface-elevated)',
                borderColor: 'var(--ht-surface-border)',
                color: 'var(--ht-text-primary)',
              }}
            >
              <div className="mb-3">
                <div className="mb-1.5 text-xs font-medium">Clock format</div>
                <div
                  role="group"
                  aria-label="Clock format"
                  className="grid grid-cols-2 gap-1 rounded-xl border p-1"
                  style={{
                    backgroundColor: 'var(--ht-surface)',
                    borderColor: 'var(--ht-surface-border)',
                  }}
                >
                  {(['12h', '24h'] as const).map((formatOption) => {
                    const active = clockFormat === formatOption;
                    return (
                      <button
                        key={formatOption}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onClockFormatChange(formatOption)}
                        className="rounded-lg py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1"
                        style={{
                          backgroundColor: active
                            ? 'var(--ht-accent-soft)'
                            : 'transparent',
                          color: 'var(--ht-text-primary)',
                          outlineColor: 'var(--ht-accent)',
                        }}
                      >
                        {formatOption === '12h' ? '12-hour' : '24-hour'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div
                role="separator"
                className="my-2 h-px w-full"
                style={{ backgroundColor: 'var(--ht-surface-border)' }}
              />

              <SwitchRow
                label="Show seconds"
                description="Display ticking seconds"
                checked={showSeconds}
                onToggle={onShowSecondsChange}
              />

              <SwitchRow
                label="Sound cues"
                description="Subtle hourly & task chimes"
                checked={audioEnabled}
                onToggle={onAudioEnabledChange}
              />

              <div
                role="separator"
                className="my-2 h-px w-full"
                style={{ backgroundColor: 'var(--ht-surface-border)' }}
              />

              <p
                className="text-[11px]"
                style={{ color: 'var(--ht-text-muted)' }}
              >
                Shortcuts: <kbd className="font-semibold">T</kbd> Tasks ·{' '}
                <kbd className="font-semibold">P</kbd> PiP ·{' '}
                <kbd className="font-semibold">N</kbd> New task
              </p>
            </div>
          ) : null}
        </div>

        <button
          type="button"
          aria-label="Toggle Picture-in-Picture"
          aria-pressed={isPiPActive}
          disabled={!onTogglePiP}
          title={
            onTogglePiP
              ? isPiPActive
                ? 'Exit Picture-in-Picture (P)'
                : 'Open Picture-in-Picture (P)'
              : 'Picture-in-Picture coming soon'
          }
          onClick={onTogglePiP}
          className={pillButtonClass}
          style={{
            ...pillButtonStyle,
            backgroundColor: isPiPActive
              ? 'var(--ht-accent-soft)'
              : 'var(--ht-surface)',
          }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="4" width="18" height="14" rx="2" />
            <rect x="12" y="10" width="7" height="6" rx="1" />
          </svg>
          <span className="hidden sm:inline">PiP</span>
        </button>

        <button
          type="button"
          aria-label="Toggle tasks sidebar"
          aria-expanded={isSidebarOpen}
          disabled={!onToggleSidebar}
          title={
            onToggleSidebar
              ? isSidebarOpen
                ? 'Close tasks sidebar (T)'
                : 'Open tasks sidebar (T)'
              : 'Tasks sidebar coming soon'
          }
          onClick={onToggleSidebar}
          className={pillButtonClass}
          style={{
            ...pillButtonStyle,
            backgroundColor: isSidebarOpen
              ? 'var(--ht-accent-soft)'
              : 'var(--ht-surface)',
          }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-3.5 w-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="9" y1="6" x2="20" y2="6" />
            <line x1="9" y1="12" x2="20" y2="12" />
            <line x1="9" y1="18" x2="20" y2="18" />
            <circle cx="4.5" cy="6" r="1" fill="currentColor" />
            <circle cx="4.5" cy="12" r="1" fill="currentColor" />
            <circle cx="4.5" cy="18" r="1" fill="currentColor" />
          </svg>
          <span className="hidden sm:inline">Tasks</span>
          {pendingTaskCount > 0 ? (
            <span
              data-testid="pending-task-badge"
              className="inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold tabular-nums"
              style={{
                backgroundColor: 'var(--ht-accent-soft)',
                color: 'var(--ht-text-primary)',
              }}
            >
              {pendingTaskCount}
            </span>
          ) : null}
        </button>
      </nav>
    </div>
  );
}
