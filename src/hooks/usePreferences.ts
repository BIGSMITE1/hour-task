import { useCallback, useEffect, useState } from 'react';
import {
  readVersionedStorage,
  writeVersionedStorage,
} from '@/services/storage';
import type { ClockFormat } from '@/types/clock';
import {
  THEME_PERIODS,
  type ThemeOverride,
  type UserPreferences,
} from '@/types/preferences';
import { detectDefaultClockFormat } from '@/utils/time';

export const PREFERENCES_STORAGE_KEY = 'hourtask:preferences';
export const PREFERENCES_SCHEMA_VERSION = 1;

const VALID_THEME_OVERRIDES: ReadonlySet<string> = new Set<string>([
  'auto',
  ...THEME_PERIODS,
]);

function isClockFormat(value: unknown): value is ClockFormat {
  return value === '12h' || value === '24h';
}

function isThemeOverride(value: unknown): value is ThemeOverride {
  return typeof value === 'string' && VALID_THEME_OVERRIDES.has(value);
}

/**
 * Returns default user preferences with locale-detected 12h/24h format.
 */
export function getDefaultPreferences(locale?: string): UserPreferences {
  return {
    clockFormat: detectDefaultClockFormat(locale),
    showSeconds: true,
    themeOverride: 'auto',
    audioEnabled: false,
  };
}

/**
 * Field-level sanitizer for persisted preferences. Preserves valid fields while
 * falling back individually to defaults for missing or corrupted entries.
 */
export function sanitizePreferences(
  raw: unknown,
  defaults: UserPreferences = getDefaultPreferences(),
): UserPreferences {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ...defaults };
  }

  const record = raw as Record<string, unknown>;

  return {
    clockFormat: isClockFormat(record.clockFormat)
      ? record.clockFormat
      : defaults.clockFormat,
    showSeconds:
      typeof record.showSeconds === 'boolean'
        ? record.showSeconds
        : defaults.showSeconds,
    themeOverride: isThemeOverride(record.themeOverride)
      ? record.themeOverride
      : defaults.themeOverride,
    audioEnabled:
      typeof record.audioEnabled === 'boolean'
        ? record.audioEnabled
        : defaults.audioEnabled,
  };
}

function readStoredPreferences(): UserPreferences {
  return readVersionedStorage<UserPreferences>(PREFERENCES_STORAGE_KEY, {
    version: PREFERENCES_SCHEMA_VERSION,
    fallback: () => getDefaultPreferences(),
    sanitize: (rawData) => sanitizePreferences(rawData),
  });
}

export interface UsePreferencesResult {
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  setClockFormat: (clockFormat: ClockFormat) => void;
  setShowSeconds: (showSeconds: boolean) => void;
  setThemeOverride: (themeOverride: ThemeOverride) => void;
  setAudioEnabled: (audioEnabled: boolean) => void;
  resetPreferences: () => void;
}

/**
 * Manages persisted user preferences backed by versioned localStorage with
 * safe fallback parsing and cross-tab synchronization.
 */
export function usePreferences(): UsePreferencesResult {
  const [preferences, setPreferences] = useState<UserPreferences>(() =>
    readStoredPreferences(),
  );

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = sanitizePreferences({ ...prev, ...patch }, prev);
      writeVersionedStorage(
        PREFERENCES_STORAGE_KEY,
        PREFERENCES_SCHEMA_VERSION,
        next,
      );
      return next;
    });
  }, []);

  const setClockFormat = useCallback(
    (clockFormat: ClockFormat) => {
      updatePreferences({ clockFormat });
    },
    [updatePreferences],
  );

  const setShowSeconds = useCallback(
    (showSeconds: boolean) => {
      updatePreferences({ showSeconds });
    },
    [updatePreferences],
  );

  const setThemeOverride = useCallback(
    (themeOverride: ThemeOverride) => {
      updatePreferences({ themeOverride });
    },
    [updatePreferences],
  );

  const setAudioEnabled = useCallback(
    (audioEnabled: boolean) => {
      updatePreferences({ audioEnabled });
    },
    [updatePreferences],
  );

  const resetPreferences = useCallback(() => {
    const defaults = getDefaultPreferences();
    writeVersionedStorage(
      PREFERENCES_STORAGE_KEY,
      PREFERENCES_SCHEMA_VERSION,
      defaults,
    );
    setPreferences(defaults);
  }, []);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === PREFERENCES_STORAGE_KEY) {
        setPreferences(readStoredPreferences());
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return {
    preferences,
    updatePreferences,
    setClockFormat,
    setShowSeconds,
    setThemeOverride,
    setAudioEnabled,
    resetPreferences,
  };
}
