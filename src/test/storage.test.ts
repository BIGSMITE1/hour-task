import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  isStorageAvailable,
  readVersionedStorage,
  removeStorageItem,
  writeVersionedStorage,
} from '@/services/storage';

function createThrowingStorage(error: Error): Storage {
  return {
    length: 0,
    clear: vi.fn(() => {
      throw error;
    }),
    getItem: vi.fn(() => {
      throw error;
    }),
    key: vi.fn(() => {
      throw error;
    }),
    removeItem: vi.fn(() => {
      throw error;
    }),
    setItem: vi.fn(() => {
      throw error;
    }),
  };
}

describe('versioned storage service', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('writes and reads back a versioned envelope cleanly', () => {
    const ok = writeVersionedStorage('hourtask:test', 1, { count: 42 });
    expect(ok).toBe(true);

    const raw = window.localStorage.getItem('hourtask:test');
    expect(raw).not.toBeNull();
    const parsed = JSON.parse(raw as string);
    expect(parsed.version).toBe(1);
    expect(typeof parsed.updatedAt).toBe('string');
    expect(parsed.data).toEqual({ count: 42 });

    const loaded = readVersionedStorage('hourtask:test', {
      version: 1,
      fallback: () => ({ count: 0 }),
    });
    expect(loaded).toEqual({ count: 42 });
  });

  it('returns fallback when key is missing or contains malformed JSON', () => {
    expect(
      readVersionedStorage('hourtask:missing', {
        version: 1,
        fallback: () => ({ count: -1 }),
      }),
    ).toEqual({ count: -1 });

    window.localStorage.setItem('hourtask:corrupt', '{not-valid-json');
    expect(
      readVersionedStorage('hourtask:corrupt', {
        version: 1,
        fallback: () => ({ count: -1 }),
      }),
    ).toEqual({ count: -1 });

    window.localStorage.setItem('hourtask:wrong-shape', JSON.stringify([1, 2]));
    expect(
      readVersionedStorage('hourtask:wrong-shape', {
        version: 1,
        fallback: () => ({ count: -1 }),
      }),
    ).toEqual({ count: -1 });
  });

  it('falls back on version mismatch without migrator, and migrates when migrator is provided', () => {
    writeVersionedStorage('hourtask:v1', 1, { legacyCount: 7 });

    const withoutMigrator = readVersionedStorage('hourtask:v1', {
      version: 2,
      fallback: () => ({ count: 0 }),
    });
    expect(withoutMigrator).toEqual({ count: 0 });

    const withMigrator = readVersionedStorage('hourtask:v1', {
      version: 2,
      fallback: () => ({ count: 0 }),
      migrate: (rawData, fromVersion) => {
        if (fromVersion === 1 && typeof rawData === 'object' && rawData !== null) {
          const legacy = rawData as { legacyCount?: number };
          return { count: legacy.legacyCount ?? 0 };
        }
        return null;
      },
    });
    expect(withMigrator).toEqual({ count: 7 });
  });

  it('handles unavailable or throwing storage gracefully without throwing', () => {
    const securityError = createThrowingStorage(new Error('SecurityError'));
    const quotaError = createThrowingStorage(new Error('QuotaExceededError'));

    expect(isStorageAvailable(securityError)).toBe(false);
    expect(isStorageAvailable(null)).toBe(false);

    expect(
      readVersionedStorage('hourtask:test', {
        version: 1,
        fallback: () => 'default',
        storage: securityError,
      }),
    ).toBe('default');

    expect(writeVersionedStorage('hourtask:test', 1, 'val', quotaError)).toBe(
      false,
    );
    expect(removeStorageItem('hourtask:test', securityError)).toBe(false);
  });

  it('removes stored items cleanly', () => {
    writeVersionedStorage('hourtask:temp', 1, { ok: true });
    expect(removeStorageItem('hourtask:temp')).toBe(true);
    expect(window.localStorage.getItem('hourtask:temp')).toBeNull();
  });
});
