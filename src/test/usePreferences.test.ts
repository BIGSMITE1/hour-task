import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PREFERENCES_SCHEMA_VERSION,
  PREFERENCES_STORAGE_KEY,
  getDefaultPreferences,
  sanitizePreferences,
  usePreferences,
} from '@/hooks/usePreferences';

describe('usePreferences', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('initializes with default preferences when storage is empty', () => {
    const { result } = renderHook(() => usePreferences());
    const defaults = getDefaultPreferences();

    expect(result.current.preferences).toEqual(defaults);
    expect(result.current.preferences.showSeconds).toBe(true);
    expect(result.current.preferences.themeOverride).toBe('auto');
    expect(result.current.preferences.audioEnabled).toBe(false);
  });

  it('persists updates to localStorage and restores them across remounts', () => {
    const { result, unmount } = renderHook(() => usePreferences());

    act(() => {
      result.current.setClockFormat('12h');
      result.current.setShowSeconds(false);
      result.current.setThemeOverride('sunset');
      result.current.setAudioEnabled(true);
    });

    expect(result.current.preferences).toEqual({
      clockFormat: '12h',
      showSeconds: false,
      themeOverride: 'sunset',
      audioEnabled: true,
    });

    unmount();

    const { result: reloaded } = renderHook(() => usePreferences());
    expect(reloaded.current.preferences).toEqual({
      clockFormat: '12h',
      showSeconds: false,
      themeOverride: 'sunset',
      audioEnabled: true,
    });
  });

  it('sanitizes partially corrupted stored preferences field-by-field', () => {
    const defaults = getDefaultPreferences();
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        version: PREFERENCES_SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
        data: {
          clockFormat: '12h',
          showSeconds: 'not-a-boolean',
          themeOverride: 'invalid-theme',
          audioEnabled: true,
        },
      }),
    );

    const { result } = renderHook(() => usePreferences());
    expect(result.current.preferences).toEqual({
      clockFormat: '12h',
      showSeconds: defaults.showSeconds,
      themeOverride: defaults.themeOverride,
      audioEnabled: true,
    });
  });

  it('falls back to defaults when localStorage contains corrupt JSON or throws', () => {
    const defaults = getDefaultPreferences();
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, '{{corrupt');

    const { result } = renderHook(() => usePreferences());
    expect(result.current.preferences).toEqual(defaults);

    // Simulate unavailable localStorage on write/read
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    act(() => {
      result.current.setAudioEnabled(true);
    });

    // In-memory state still updates cleanly without throwing
    expect(result.current.preferences.audioEnabled).toBe(true);
  });

  it('syncs preferences across tabs on window storage events and supports resetPreferences', () => {
    const { result } = renderHook(() => usePreferences());

    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        version: PREFERENCES_SCHEMA_VERSION,
        updatedAt: new Date().toISOString(),
        data: {
          clockFormat: '24h',
          showSeconds: false,
          themeOverride: 'midnight',
          audioEnabled: true,
        },
      }),
    );

    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: PREFERENCES_STORAGE_KEY }),
      );
    });

    expect(result.current.preferences).toEqual({
      clockFormat: '24h',
      showSeconds: false,
      themeOverride: 'midnight',
      audioEnabled: true,
    });

    act(() => {
      result.current.resetPreferences();
    });

    expect(result.current.preferences).toEqual(getDefaultPreferences());
  });

  it('sanitizePreferences falls back cleanly for non-object payloads', () => {
    const defaults = getDefaultPreferences('en-US');
    expect(sanitizePreferences(null, defaults)).toEqual(defaults);
    expect(sanitizePreferences('bad', defaults)).toEqual(defaults);
    expect(sanitizePreferences([], defaults)).toEqual(defaults);
  });
});
