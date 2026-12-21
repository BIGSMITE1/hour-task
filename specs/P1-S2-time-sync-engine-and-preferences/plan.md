# Implementation Plan: P1-S2 — Automatic Time Sync Engine & Versioned localStorage Preferences

## 1. Technical Approach

`P1-S2` introduces the two foundational runtime engines for HourTask—**wall-clock time synchronization** and **versioned client-side persistence**—with strict Separation of Concerns across `types/`, `utils/`, `services/`, and `hooks/`:

1. **Domain Types (`src/types/clock.ts`, `src/types/preferences.ts`):**
   - Define strict, dependency-free TypeScript contracts (`ClockFormat`, `TimezoneInfo`, `ClockSnapshot`, `UseClockOptions`, `ThemePeriod`, `ThemeOverride`, `UserPreferences`).
   - Export `THEME_PERIODS` as a `readonly` tuple in `src/types/preferences.ts` so both `usePreferences` sanitization (`P1-S2`) and the 7-period theme resolver (`P2-S1`) share a single source of truth.

2. **Pure Time Utilities (`src/utils/time.ts`):**
   - Keep all date/time math pure and deterministic (accepting `Date` arguments rather than reading `new Date()` implicitly inside math functions) for straightforward unit testing.
   - `getHourlyProgress(date)`: `(minutes * 60_000 + seconds * 1_000 + milliseconds) / 3_600_000`, clamped to `[0, 1)` (handling edge cases like leap-second or invalid dates defensively).
   - `getLocalHourKey(date)`: zero-padded local `YYYY-MM-DDTHH` string.
   - `didHourRollOver(previous, current)`: returns `true` iff `current.getTime() >= previous.getTime()` and `getLocalHourKey(previous) !== getLocalHourKey(current)`.
   - `getTimezoneInfo(date)`: extracts IANA `timeZone` from `Intl.DateTimeFormat().resolvedOptions()` (fallback `'Local'`) and builds a concise human-readable label combining short timezone name and UTC offset (e.g., `PST (UTC-8)` or `UTC+8`, avoiding duplication when short name is already a `GMT`/`UTC` offset).
   - `detectDefaultClockFormat(locale)`: inspects `Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions()` (`hour12` / `hourCycle`) with safe `'24h'` fallback.
   - `createClockSnapshot(date, rolloverCount = 0)`: assembles a full `ClockSnapshot`.

3. **Drift-Resistant Clock Hook (`src/hooks/useClock.ts`):**
   - Initialize state synchronously via `createClockSnapshot(new Date(), 0)`.
   - Track the last synced `Date` in a ref (`lastDateRef`) and the latest `onHourRollover` callback in a ref (`onRolloverRef`) so timer setup never churns on re-renders.
   - Schedule ticks via recursive `setTimeout` computing `delay = Math.max(16, 1000 - now.getMilliseconds())` against wall-clock `new Date()` so ticks stay aligned to `:XX.000` without cumulative drift.
   - Subscribe to `document` `visibilitychange` (when becoming `'visible'`) and `window` `focus` to trigger an immediate resync, catching missed rollovers or OS timezone changes immediately upon returning to the tab.
   - Clear pending timeout and event listeners cleanly on unmount.

4. **Generic Versioned Storage Service (`src/services/storage.ts`):**
   - Provide a reusable, zero-throw persistence layer designed for both `P1-S2` (`hourtask:preferences`) and `P4-S1` (`hourtask:tasks`).
   - Store values wrapped in `{ version: number, updatedAt: string, data: T }`.
   - Accept optional `storage?: Storage` injection (defaulting to `globalThis.localStorage` guarded by try/catch) so unit tests can easily simulate `SecurityError`, `QuotaExceededError`, or missing storage.
   - Support optional `migrate(rawData, fromVersion)` and `sanitize(rawData)` hooks during reads, always returning `fallback()` when data is absent, malformed, or incompatible.

5. **User Preferences Hook (`src/hooks/usePreferences.ts`):**
   - Persist under key `'hourtask:preferences'` at schema `version: 1`.
   - Default values: `{ clockFormat: detectDefaultClockFormat(), showSeconds: true, themeOverride: 'auto', audioEnabled: false }`.
   - Implement `sanitizePreferences(raw: unknown, defaults?: UserPreferences): UserPreferences` to validate each field independently so a single corrupted field falls back without wiping valid preferences.
   - Expose `{ preferences, updatePreferences, setClockFormat, setShowSeconds, setThemeOverride, setAudioEnabled, resetPreferences }`.
   - Persist synchronously inside state update transitions and subscribe to `window` `'storage'` events filtered by `PREFERENCES_STORAGE_KEY` for cross-tab synchronization.

## 2. Planned File Changes

### Create
- `src/types/clock.ts` — Clock snapshot, format, timezone, and hook option TypeScript types.
- `src/types/preferences.ts` — `THEME_PERIODS`, `ThemePeriod`, `ThemeOverride`, and `UserPreferences` types.
- `src/utils/time.ts` — Pure time calculation, rollover detection, timezone formatting, and locale 12h/24h detection utilities.
- `src/hooks/useClock.ts` — Drift-resistant React clock synchronization hook with visibility/focus resync and rollover signaling.
- `src/services/storage.ts` — Generic versioned `localStorage` read/write/remove service with safe fallback error handling.
- `src/hooks/usePreferences.ts` — Persisted user preferences hook with field-level sanitization and cross-tab sync.
- `src/test/time.test.ts` — Unit tests for `src/utils/time.ts`.
- `src/test/useClock.test.ts` — Hook tests for `src/hooks/useClock.ts`.
- `src/test/storage.test.ts` — Unit tests for `src/services/storage.ts`.
- `src/test/usePreferences.test.ts` — Hook tests for `src/hooks/usePreferences.ts`.

### Delete
- `src/types/.gitkeep` — Replaced by `clock.ts` and `preferences.ts`.
- `src/utils/.gitkeep` — Replaced by `time.ts`.
- `src/services/.gitkeep` — Replaced by `storage.ts`.
- `src/hooks/.gitkeep` — Replaced by `useClock.ts` and `usePreferences.ts`.

### Modify
- None (no UI wiring into `src/App.tsx` yet; UI integration occurs in `P2-S1` and `P2-S2`).

## 3. Data & Migration Plan

- **Database:** None (`workflow.database.enabled: false`).
- **Client Persistence (`localStorage`):**
  - Key: `hourtask:preferences`
  - Envelope: `{ "version": 1, "updatedAt": "<ISO-8601>", "data": { "clockFormat": "12h"|"24h", "showSeconds": boolean, "themeOverride": "auto"|ThemePeriod, "audioEnabled": boolean } }`
  - Forward/backward safety: Unknown schema versions without a migrator or corrupted JSON safely fall back to `getDefaultPreferences()`.

## 4. Verification & Test Strategy

| Acceptance Criterion (`spec.md` §6) | Automated Verification |
|---|---|
| Strict TypeScript contracts (`clock.ts`, `preferences.ts`) | `npm run typecheck` (`tsc --noEmit`) with zero errors |
| Pure time math, rollover, timezone, and locale 12h/24h detection | `src/test/time.test.ts`: `:00:00.000` (`0`), `:30:00.000` (`0.5`), `:59:59.999` (`< 1`), forward rollover, midnight `23:59:59 -> 00:00:00`, backward jump (no rollover), timezone label & fallback, `en-US` (`12h`) vs `en-GB`/`de-DE` (`24h`) |
| `useClock` drift-free ticking, rollover callback, visibility/focus resync, timezone detection | `src/test/useClock.test.ts` with `vi.useFakeTimers()`: second-boundary alignment, `:59 -> :00` rollover increments `rolloverCount` and fires `onHourRollover`, background sleep jump + `visibilitychange`/`focus` immediate resync, unmount cleanup |
| Versioned `localStorage` service safe fallback | `src/test/storage.test.ts`: valid envelope round-trip, schema migration, malformed JSON, wrong version without migrator, throwing `getItem`/`setItem` (`SecurityError`, `QuotaExceededError`) |
| `usePreferences` defaults, persistence, field sanitization, cross-tab sync | `src/test/usePreferences.test.ts`: default initialization, reload persistence across hook unmount/remount, partial corruption preserves valid fields while resetting invalid ones, unavailable storage in-memory operation, `StorageEvent` cross-tab sync, `resetPreferences` |
| Full build & check suite | `atool verify P1-S2 --json` (`npm test`, `npm run typecheck`, `npm run build`) |
