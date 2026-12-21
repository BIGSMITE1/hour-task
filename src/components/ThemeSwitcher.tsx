import { useEffect, useId, useRef, useState } from 'react';
import { useTheme } from '@/hooks/useTheme';
import { getThemeDefinition } from '@/themes/resolver';
import { THEME_LIST } from '@/themes/themes';
import type { ThemeOverride } from '@/types/preferences';

export interface ThemeSwitcherProps {
  className?: string;
}

/**
 * Subtle, theme-adapted Auto/Manual theme switcher allowing users to preview
 * or lock any of the 7 time-of-day themes and return to Auto mode at any time.
 */
export function ThemeSwitcher({ className = '' }: ThemeSwitcherProps) {
  const { theme, autoPeriod, override, isManualOverride, setThemeOverride } =
    useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  const autoTheme = getThemeDefinition(autoPeriod);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isOpen]);

  const handleSelect = (nextOverride: ThemeOverride) => {
    setThemeOverride(nextOverride);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div ref={containerRef} className={`relative inline-block ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="true"
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-label={`Theme switcher: ${isManualOverride ? theme.label : `Auto (${autoTheme.label})`}`}
        onClick={() => setIsOpen((prev) => !prev)}
        className="ht-theme-surface inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{
          backgroundColor: 'var(--ht-surface)',
          borderColor: 'var(--ht-surface-border)',
          color: 'var(--ht-text-primary)',
          outlineColor: 'var(--ht-accent)',
        }}
      >
        <span
          aria-hidden="true"
          className="h-3 w-3 shrink-0 rounded-full border border-white/30"
          style={{
            backgroundImage: `linear-gradient(135deg, ${theme.swatch[0]}, ${theme.swatch[1]})`,
          }}
        />
        <span>
          {isManualOverride ? theme.label : `Auto · ${autoTheme.label}`}
        </span>
      </button>

      {isOpen ? (
        <div
          id={menuId}
          role="region"
          aria-label="Theme options"
          className="ht-theme-surface absolute right-0 z-30 mt-2 w-60 rounded-2xl border p-2 shadow-xl backdrop-blur-xl"
          style={{
            backgroundColor: 'var(--ht-surface-elevated)',
            borderColor: 'var(--ht-surface-border)',
            color: 'var(--ht-text-primary)',
          }}
        >
          <button
            type="button"
            aria-pressed={override === 'auto'}
            onClick={() => handleSelect('auto')}
            className="flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1"
            style={{
              backgroundColor:
                override === 'auto' ? 'var(--ht-accent-soft)' : 'transparent',
              color: 'var(--ht-text-primary)',
              outlineColor: 'var(--ht-accent)',
            }}
          >
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-3 w-3 rounded-full border border-white/30"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${autoTheme.swatch[0]}, ${autoTheme.swatch[1]})`,
                }}
              />
              <span>Auto</span>
            </span>
            <span
              className="text-[11px]"
              style={{ color: 'var(--ht-text-muted)' }}
            >
              Now: {autoTheme.label}
            </span>
          </button>

          <div
            role="separator"
            className="my-1.5 h-px w-full"
            style={{ backgroundColor: 'var(--ht-surface-border)' }}
          />

          <div className="space-y-0.5">
            {THEME_LIST.map((item) => {
              const isSelected = override === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(item.id)}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--ht-accent-soft)'
                      : 'transparent',
                    color: 'var(--ht-text-primary)',
                    outlineColor: 'var(--ht-accent)',
                  }}
                >
                  <span className="flex items-center gap-2 font-medium">
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 rounded-full border border-white/30"
                      style={{
                        backgroundImage: `linear-gradient(135deg, ${item.swatch[0]}, ${item.swatch[1]})`,
                      }}
                    />
                    <span>{item.label}</span>
                  </span>
                  <span
                    className="text-[11px] tabular-nums"
                    style={{ color: 'var(--ht-text-muted)' }}
                  >
                    {item.timeRangeLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
