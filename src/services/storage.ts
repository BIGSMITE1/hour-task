export interface VersionedStorageEnvelope<T> {
  version: number;
  updatedAt: string;
  data: T;
}

export interface ReadStorageOptions<T> {
  version: number;
  fallback: () => T;
  sanitize?: (rawData: unknown) => T;
  migrate?: (rawData: unknown, fromVersion: number) => unknown;
  storage?: Storage | null;
}

const STORAGE_PROBE_KEY = '__hourtask_storage_probe__';

function resolveStorage(storage?: Storage | null): Storage | null {
  if (storage !== undefined) {
    return storage;
  }

  try {
    return typeof globalThis !== 'undefined' && 'localStorage' in globalThis
      ? globalThis.localStorage
      : null;
  } catch {
    return null;
  }
}

function isEnvelope(value: unknown): value is VersionedStorageEnvelope<unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const record = value as Record<string, unknown>;
  return (
    typeof record.version === 'number' &&
    Number.isFinite(record.version) &&
    'data' in record
  );
}

/**
 * Checks whether browser Storage is accessible and writable without throwing.
 */
export function isStorageAvailable(storage?: Storage | null): boolean {
  const target = resolveStorage(storage);
  if (!target) {
    return false;
  }

  try {
    target.setItem(STORAGE_PROBE_KEY, '1');
    target.removeItem(STORAGE_PROBE_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * Reads a versioned JSON payload from storage, running optional migration and
 * sanitization. Safely returns fallback() on any error or corruption.
 */
export function readVersionedStorage<T>(
  key: string,
  options: ReadStorageOptions<T>,
): T {
  const target = resolveStorage(options.storage);
  if (!target) {
    return options.fallback();
  }

  try {
    const rawText = target.getItem(key);
    if (rawText === null) {
      return options.fallback();
    }

    const parsed: unknown = JSON.parse(rawText);
    if (!isEnvelope(parsed)) {
      return options.fallback();
    }

    let candidateData: unknown = parsed.data;
    if (parsed.version !== options.version) {
      if (!options.migrate) {
        return options.fallback();
      }
      candidateData = options.migrate(parsed.data, parsed.version);
      if (candidateData === undefined || candidateData === null) {
        return options.fallback();
      }
    }

    if (options.sanitize) {
      return options.sanitize(candidateData);
    }

    return candidateData as T;
  } catch {
    return options.fallback();
  }
}

/**
 * Writes a versioned JSON envelope to storage without throwing on quota or
 * security errors. Returns true if persistence succeeded.
 */
export function writeVersionedStorage<T>(
  key: string,
  version: number,
  data: T,
  storage?: Storage | null,
): boolean {
  const target = resolveStorage(storage);
  if (!target) {
    return false;
  }

  try {
    const envelope: VersionedStorageEnvelope<T> = {
      version,
      updatedAt: new Date().toISOString(),
      data,
    };
    target.setItem(key, JSON.stringify(envelope));
    return true;
  } catch {
    return false;
  }
}

/**
 * Removes an item from storage without throwing. Returns true if successful.
 */
export function removeStorageItem(
  key: string,
  storage?: Storage | null,
): boolean {
  const target = resolveStorage(storage);
  if (!target) {
    return false;
  }

  try {
    target.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
