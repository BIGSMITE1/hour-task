---
artifact: spec
status: approved
version: 2
updated_at: '2026-12-21T05:35:57Z'
upstream_hashes:
  project_context: c9eea1679bf28fb44dbd1acb7530306f5493df9649b3681c51f5742794af38eb
---

# Specification: P1-S2 — Automatic Time Sync Engine & Versioned localStorage Preferences

## 1. Traceability
- **Roadmap Phase:** `PHASE-1` (Foundation, Time Engine & Client Persistence)
- **Specification ID:** `P1-S2` (`time-sync-engine-and-preferences`)
- **Depends On:** `P1-S1` (`project-scaffold-and-tooling`)
- **Project Context References:**
  - `docs/context/project-context.md` §4.2 (Automatic Time Synchronization & Digital Clock Display)
  - `docs/context/project-context.md` §4.4 (Dynamic Time-Based Themes — 7-period schedule & Auto/Manual override)
  - `docs/context/project-context.md` §4.5 (Built-in To-Do List & Sidebar — Persistence)
  - `docs/context/project-context.md` §4.7 (Optional Audio — muted-by-default persisted toggle)
  - `docs/context/project-context.md` §6 (External Integrations & Interfaces — Browser/Platform APIs)
  - `docs/context/project-context.md` §7 (Non-Functional Requirements — Reliability & Time Accuracy)
  - `.agentic/memory/decisions.md` (`ADR-002`: Client-Side Versioned localStorage & Static Predefined Categories)

## 2. Objective & Scope

### Objective
Implement HourTask's drift-resistant local system time and timezone synchronization engine (`src/utils/time.ts`, `src/hooks/useClock.ts`) and a reusable, versioned `localStorage` persistence layer with user preferences state (`src/services/storage.ts`, `src/hooks/usePreferences.ts`), backed by comprehensive unit tests.

### In Scope
- Shared TypeScript types for clock snapshots, timezone metadata, theme periods, and user preferences (`src/types/clock.ts`, `src/types/preferences.ts`).
- Pure time calculation utilities (`src/utils/time.ts`):
  - Exact wall-clock hourly progress fraction mapping `:00:00.000`..`:59:59.999` to `[0, 1)`.
  - Local hour identity key (`YYYY-MM-DDTHH`) and forward top-of-hour rollover detection.
  - Local timezone detection (`Intl.DateTimeFormat`) and human-readable timezone label formatting with safe fallback.
  - Locale-based default 12h/24h clock format detection (`Intl.DateTimeFormat`).
- Drift-resistant `useClock` React hook (`src/hooks/useClock.ts`) aligned to wall-clock second boundaries, immediately resynchronizing on tab visibility/focus changes, detecting timezone shifts, and emitting top-of-hour rollover signals.
- Generic versioned `localStorage` persistence utility (`src/services/storage.ts`) with schema versioning, validation/sanitization hooks, migration support, and safe fallback when storage is unavailable, full, or corrupted.
- `usePreferences` React hook (`src/hooks/usePreferences.ts`) managing `clockFormat`, `showSeconds`, `themeOverride`, and `audioEnabled` with field-level fallback sanitization, persistence across reloads, and cross-tab `storage` event sync.
- Automated Vitest unit and hook tests covering time calculations, rollover edge cases, timezone detection, `useClock` drift-free ticking/resync, and `storage`/`usePreferences` corruption and unavailability fallbacks.

### Out of Scope
- 7-period theme color palettes, CSS custom properties, and atmospheric background components (`P2-S1`).
- Digital clock display UI, floating control bar, and settings popover (`P2-S2`).
- Canvas 2D animated hourglass renderer and flip animation (`P2-S3`).
- Picture-in-Picture compositor and fallback widget (`P3-S1`).
- To-do list domain model and task persistence store (`P4-S1` — though `P4-S1` will reuse `src/services/storage.ts`).
- Web Audio synthesis and keyboard shortcuts (`P5-S1`).

## 3. Functional Requirements

1. **Wall-Clock Time Calculations & Timezone Detection (`src/utils/time.ts`)**
   - `getHourlyProgress(date: Date): number` must compute the exact elapsed fraction of the current wall-clock hour:
     `(minutes * 60_000 + seconds * 1_000 + milliseconds) / 3_600_000`, clamped to `[0, 1)`.
     - At `:00:00.000`, it returns `0`.
     - At `:30:00.000`, it returns `0.5`.
     - At `:59:59.999`, it returns `3_599_999 / 3_600_000` (strictly `< 1`).
   - `getLocalHourKey(date: Date): string` must format the local calendar date and hour as `YYYY-MM-DDTHH` (zero-padded, using local time getters) to uniquely identify the active local hour across midnight and date boundaries.
   - `didHourRollOver(previous: Date, current: Date): boolean` must return `true` when `current.getTime() >= previous.getTime()` and `getLocalHourKey(previous) !== getLocalHourKey(current)`. Backward clock adjustments (`current.getTime() < previous.getTime()`) must not falsely emit a forward rollover.
   - `getTimezoneInfo(date?: Date): TimezoneInfo` must detect the browser's IANA timezone ID via `Intl.DateTimeFormat().resolvedOptions().timeZone` (falling back to `'Local'` if unavailable) and format a concise human-readable `timezoneLabel` (e.g., short timezone name with UTC offset such as `PST (UTC-8)` or `UTC+8`, falling back safely if `Intl` formatting fails).
   - `detectDefaultClockFormat(locale?: string): ClockFormat` must inspect `Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions()` (`hour12` / `hourCycle`) to return `'12h'` or `'24h'`, safely falling back to `'24h'` if `Intl` returns indeterminate metadata or throws.
   - `createClockSnapshot(date: Date, rolloverCount?: number): ClockSnapshot` must build a complete, immutable snapshot containing local date/time parts, `hourlyProgress`, `hourKey`, `timezoneId`, `timezoneLabel`, and `rolloverCount`.

2. **Drift-Resistant Clock Synchronization Hook (`src/hooks/useClock.ts`)**
   - `useClock(options?: UseClockOptions): ClockSnapshot` must initialize synchronously from the current system `Date` with zero manual configuration.
   - On each tick, the hook must read the current system clock (`new Date()`) rather than incrementing a cached timestamp, and schedule the next `setTimeout` dynamically for the next wall-clock second boundary (`Math.max(16, 1000 - now.getMilliseconds())`) to avoid cumulative timer drift.
   - When `didHourRollOver(previousDate, currentDate)` is `true`, the hook must increment `rolloverCount` and invoke `options.onHourRollover?.(nextSnapshot)` (stored via a ref so callback identity changes do not reset the timer).
   - The hook must listen for `document` `visibilitychange` (when `document.visibilityState === 'visible'`) and `window` `focus` events to resynchronize immediately after background throttling, device sleep, or OS clock/timezone changes.
   - On every sync, timezone metadata must be re-evaluated so local timezone changes are reflected automatically without a page reload.
   - All timers and event listeners must be cleaned up on unmount.

3. **Versioned `localStorage` Service (`src/services/storage.ts`)**
   - Provide generic, type-safe helpers:
     - `isStorageAvailable(storage?: Storage): boolean`
     - `readVersionedStorage<T>(key: string, options: ReadStorageOptions<T>): T`
     - `writeVersionedStorage<T>(key: string, version: number, data: T, storage?: Storage): boolean`
     - `removeStorageItem(key: string, storage?: Storage): boolean`
   - Persisted payloads must be stored in a versioned JSON envelope: `{ version: number, updatedAt: string, data: T }`.
   - `readVersionedStorage` must:
     - Return `fallback()` if storage is unavailable, key is absent, JSON parsing fails, or the parsed value is not a valid envelope object.
     - Support an optional `migrate(rawData: unknown, fromVersion: number): unknown` function when `envelope.version !== options.version`.
     - Pass candidate data through a caller-provided `sanitize(rawData: unknown): T` function so partial/corrupted fields safely fall back to defaults.
   - `writeVersionedStorage` and `removeStorageItem` must catch all storage exceptions (`SecurityError`, `QuotaExceededError`, etc.) and return `false` without throwing.

4. **User Preferences Hook (`src/hooks/usePreferences.ts`)**
   - Manage `UserPreferences` persisted under storage key `'hourtask:preferences'` at schema `version: 1`.
   - Default preference values:
     - `clockFormat`: auto-detected via `detectDefaultClockFormat()`
     - `showSeconds`: `true`
     - `themeOverride`: `'auto'`
     - `audioEnabled`: `false`
   - Field-level sanitization: when reading persisted preferences, valid fields must be preserved while any invalid/unrecognized field (e.g., an invalid `themeOverride` string or non-boolean `showSeconds`) falls back individually to its default.
   - Expose `{ preferences, updatePreferences, setClockFormat, setShowSeconds, setThemeOverride, setAudioEnabled, resetPreferences }` with stable memoized callbacks.
   - Any update must immediately update React state and persist the new preferences to `localStorage`.
   - Listen to `window` `'storage'` events for `'hourtask:preferences'` so preference updates in another tab synchronize automatically.

## 4. Data & Interface Contracts

### Shared Types (`src/types/clock.ts`)
```ts
export type ClockFormat = '12h' | '24h';

export interface TimezoneInfo {
  timezoneId: string;
  timezoneLabel: string;
}

export interface ClockSnapshot {
  now: Date;
  timestamp: number;
  hours: number;          // 0..23
  minutes: number;        // 0..59
  seconds: number;        // 0..59
  milliseconds: number;   // 0..999
  hourlyProgress: number; // [0, 1)
  hourKey: string;        // Local YYYY-MM-DDTHH
  timezoneId: string;
  timezoneLabel: string;
  rolloverCount: number;
}

export interface UseClockOptions {
  onHourRollover?: (snapshot: ClockSnapshot) => void;
}
```

### Shared Types (`src/types/preferences.ts`)
```ts
import type { ClockFormat } from './clock';

export type ThemePeriod =
  | 'dawn'
  | 'morning'
  | 'noon'
  | 'afternoon'
  | 'sunset'
  | 'night'
  | 'midnight';

export type ThemeOverride = 'auto' | ThemePeriod;

export interface UserPreferences {
  clockFormat: ClockFormat;
  showSeconds: boolean;
  themeOverride: ThemeOverride;
  audioEnabled: boolean;
}
```

### Versioned Storage Envelope (`src/services/storage.ts`)
```ts
export interface VersionedStorageEnvelope<T> {
  version: number;
  updatedAt: string; // ISO-8601 UTC timestamp
  data: T;
}
```
- **Storage Key:** `hourtask:preferences`
- **Schema Version:** `1`
- **Database Impact:** None (`workflow.database.enabled: false`; fully client-side `localStorage`).

## 5. Edge Cases, Error Handling & Security

- **Top-of-Hour & Midnight Rollover:** Transitioning `23:59:59 -> 00:00:00` must change `hourKey` across the date boundary, reset `hourlyProgress` from `~0.9997` to `0`, and emit exactly one rollover signal.
- **Tab Throttling / Device Sleep:** If a tab is suspended at `10:45:00` and resumed at `12:15:00`, returning visibility/focus must immediately snap to `12:15:00` (`hourlyProgress = 0.25`) and trigger a rollover signal without waiting for a stale interval.
- **Backward System Clock / DST Adjustment:** If the system clock moves backward, `useClock` must still update to the new wall-clock time without throwing or emitting a spurious forward rollover.
- **Unavailable / Restricted `localStorage`:** Private browsing modes, sandboxed iframes, or `SecurityError` / `QuotaExceededError` must never crash the app; preferences continue operating in memory with default values.
- **Corrupted or Tampered Storage Payloads:** Malformed JSON, `null`, primitive values, mismatched schema versions without a migrator, or partially invalid preference objects must safely fall back to defaults without throwing or leaving invalid enum values in state.
- **Security & Privacy:** All time and preference data remains strictly client-side in browser memory and `localStorage`; no network calls or unsafe `eval`/`JSON` execution.

## 6. Acceptance Criteria

- [ ] `src/types/clock.ts` and `src/types/preferences.ts` define strict TypeScript interfaces and union types matching the contracts above.
- [ ] `src/utils/time.ts` accurately computes `hourlyProgress` across `:00:00.000`..`:59:59.999` (`[0, 1)`), detects forward hour rollovers (including midnight wrap-around), resolves local timezone ID/label, and auto-detects locale 12h/24h format with safe fallbacks.
- [ ] `src/hooks/useClock.ts` synchronizes continuously to local system time without cumulative drift, resyncs on visibility/focus changes, detects timezone updates, and emits rollover notifications at `:00`.
- [ ] `src/services/storage.ts` reads/writes versioned JSON envelopes (`{ version, updatedAt, data }`) and gracefully falls back on missing, corrupted, incompatible, or throwing `localStorage`.
- [ ] `src/hooks/usePreferences.ts` initializes with locale-aware defaults (`showSeconds: true`, `themeOverride: 'auto'`, `audioEnabled: false`), persists updates across reloads under `hourtask:preferences` (`v1`), sanitizes corrupted fields, and syncs across tabs via `storage` events.
- [ ] Automated Vitest unit and hook tests cover hourly progress math, rollover edge cases (normal, midnight, backward jump, wake-up), `useClock` syncing, and `storage`/`usePreferences` persistence and corruption/unavailability fallbacks.
- [ ] `npm test`, `npm run typecheck`, and `npm run build` all pass with exit code `0` and zero errors.

## 7. Open Questions & Ambiguities

None — all ambiguities resolved.
