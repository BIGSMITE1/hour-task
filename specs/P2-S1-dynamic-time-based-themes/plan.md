# Implementation Plan: P2-S1 — 7-Period Dynamic Theme System & Atmospheric Backgrounds

## 1. Technical Approach

### Architectural Design & Module Boundaries
- **Pure Domain Layer (`src/types/theme.ts`, `src/themes/themes.ts`, `src/themes/resolver.ts`):**
  - Strictly typed `ThemeDefinition` objects keyed by `ThemePeriod` (reused from `src/types/preferences.ts`).
  - Each theme defines two coordinated palettes:
    1. `tokens: ThemeCssTokens` — applied as `--ht-*` CSS custom properties on `document.documentElement` for DOM/Tailwind styling across `P2-S2` (clock & controls) and `P4-S2` (collapsible sidebar).
    2. `canvas: ThemeCanvasPalette` — raw hex/rgba values directly consumable by `P2-S3` (Canvas 2D hourglass) and `P3-S1` (PiP compositor) without runtime `getComputedStyle` lookups.
  - `resolveThemePeriod(hour)` is a pure, side-effect-free function normalizing arbitrary finite numbers into `0..23` (`((Math.floor(hour) % 24) + 24) % 24`, defaulting non-finite values to `'midnight'`) and mapping all 7 periods with zero gaps or overlaps.
  - `applyThemeToDocument(theme, reducedMotion, target?)` encapsulates DOM side effects (`style.setProperty`, `dataset.theme`, `dataset.colorScheme`, `dataset.reducedMotion`, `style.colorScheme`) for deterministic testing and zero leakage.

- **Reactive State & Accessibility Layer (`src/hooks/useReducedMotion.ts`, `src/themes/ThemeProvider.tsx`, `src/hooks/useTheme.ts`):**
  - `useReducedMotion()` wraps `window.matchMedia('(prefers-reduced-motion: reduce)')` with feature detection (safe fallback to `false` in JSDOM/unsupported environments) and subscribes to live preference changes (`addEventListener('change', ...)` with `addListener` fallback).
  - `ThemeProvider` receives `hour: number`, `themeOverride: ThemeOverride`, and `setThemeOverride: (override: ThemeOverride) => void` as explicit props so the provider remains decoupled from specific clock/storage hooks in unit tests while `App.tsx` wires `useClock().hours` and `usePreferences()`.
  - `ThemeProvider` applies CSS tokens synchronously via `useEffect` (with an immediate initial call or `useLayoutEffect` guarded for browser environments) so initial mount renders the exact active theme with zero flash.
  - `useTheme()` consumes the context and throws `"useTheme must be used within a ThemeProvider"` if called outside a provider.

- **Visual & Smooth Cross-Fade Layer (`src/components/AtmosphericBackground.tsx`, `src/index.css`):**
  - Because CSS `linear-gradient` backgrounds do not interpolate smoothly across browsers, `AtmosphericBackground` renders a lightweight dual-layer stack (`previousTheme` underneath, `activeTheme` on top fading from `opacity: 0` to `opacity: 1` over `1000ms ease-in-out`, cleared cleanly after transition completion with cleanup on rapid switches/unmount).
  - Atmospheric accents are purely declarative, deterministic DOM/SVG layers (`pointer-events-none`, `aria-hidden="true"`):
    - Fixed coordinate starfield (no `Math.random()` in render) with subtle staggered CSS opacity twinkle for `night` and sparser, calmer stars + lunar halo for `midnight`.
    - Soft radial sunlight/horizon glow layers for `dawn`, `morning`, `noon`, `afternoon`, and `sunset`.
  - All animations strictly use GPU-composited properties (`opacity`, `transform`) with CSS keyframes in `src/index.css`.
  - When `reducedMotion` is `true` (both via `data-reduced-motion="true"` and `@media (prefers-reduced-motion: reduce)`), ambient animations pause (`animation: none`) and cross-fade transitions switch cleanly without motion.

- **Theme Switcher UI (`src/components/ThemeSwitcher.tsx`):**
  - Self-contained, compact, theme-adapted popover button designed to drop cleanly into `P2-S2`'s `ControlBar` while also usable standalone.
  - Displays current status (`Auto · <Active Period>` or `<Manual Theme>`), opens a keyboard-accessible menu listing `Auto` plus all 7 themes with dual-stop color swatches and time range labels, marks the active option with `aria-pressed` / `aria-checked`, and closes on `Escape` or outside click.

## 2. Planned File Changes

### Create
- `src/types/theme.ts` — Theme interfaces (`ThemeColorScheme`, `ThemeAtmosphereKind`, `ThemeCssTokens`, `ThemeCanvasPalette`, `ThemeDefinition`, `ThemeContextValue`).
- `src/themes/themes.ts` — Authoritative `THEMES` registry and `THEME_LIST` for all 7 periods (`dawn`, `morning`, `noon`, `afternoon`, `sunset`, `night`, `midnight`).
- `src/themes/resolver.ts` — Pure `resolveThemePeriod`, `resolveActiveThemePeriod`, `getThemeDefinition`, and `applyThemeToDocument` utilities.
- `src/hooks/useReducedMotion.ts` — Reactive `prefers-reduced-motion` hook with safe fallback.
- `src/themes/ThemeProvider.tsx` — React context provider managing active theme resolution, DOM token synchronization, and `ThemeContext`.
- `src/hooks/useTheme.ts` — Consumer hook for `ThemeContext`.
- `src/components/AtmosphericBackground.tsx` — Full-viewport cross-fading gradient background and deterministic ambient atmosphere layer.
- `src/components/ThemeSwitcher.tsx` — Subtle, accessible Auto/Manual theme override selector.
- `src/test/themeResolver.test.ts` — Unit tests for all 24 hours, boundary wrap-around, invalid inputs, and theme registry completeness.
- `src/test/useReducedMotion.test.ts` — Unit tests for `prefers-reduced-motion` detection, live updates, and missing `matchMedia` fallback.
- `src/test/ThemeProvider.test.tsx` — Integration tests for `ThemeProvider`, `useTheme`, CSS custom properties, automatic boundary updates, and manual override.
- `src/test/AtmosphericBackground.test.tsx` — Component tests for cross-fade transitions, atmospheric layer rendering, and reduced-motion behavior.
- `src/test/ThemeSwitcher.test.tsx` — Component tests for Auto/Manual switching, keyboard interaction, and `localStorage` persistence via `usePreferences`.

### Modify
- `src/index.css` — Add smooth foreground/surface theme transition defaults, lightweight GPU-composited atmospheric keyframes, and reduced-motion animation overrides.
- `src/App.tsx` — Connect `useClock`, `usePreferences`, `ThemeProvider`, `AtmosphericBackground`, and `ThemeSwitcher` around the minimal `HourTask` placeholder shell (preserving existing landmark/heading for `App.test.tsx`).

### Delete (Cleanup if present)
- `src/themes/.gitkeep` and `src/components/.gitkeep` — Remove placeholder files once populated.

## 3. Data & Migration Plan
- **None.** Reuses the existing `themeOverride: 'auto' | ThemePeriod` field in `hourtask:preferences` (schema v1) implemented in `P1-S2`. No storage schema migration is required.

## 4. Verification & Test Strategy

| Acceptance Criterion (`spec.md`) | Automated Verification |
|---|---|
| 1. `resolveThemePeriod` maps every hour `0..23` accurately across all 7 periods including midnight wrap-around (`23..4`) | `src/test/themeResolver.test.ts` — exhaustive 24-hour table assertion, boundary checks, fractional/negative/overflow/NaN inputs |
| 2. All 7 `ThemeDefinition` entries define distinct palettes, `--ht-*` CSS tokens, and Canvas 2D palettes | `src/test/themeResolver.test.ts` — validates all 7 `THEME_PERIODS` exist in `THEMES`, have distinct `bgStops` & swatches, and valid non-empty tokens |
| 3. `ThemeProvider` applies `--ht-*` custom properties and `data-theme`/`data-color-scheme` and auto-switches at period boundaries | `src/test/ThemeProvider.test.tsx` — verifies DOM root attributes & CSS custom properties on initial render and on `hour` prop boundary changes in `auto` mode |
| 4. `AtmosphericBackground` renders smooth cross-fading gradients and deterministic ambient accents | `src/test/AtmosphericBackground.test.tsx` — verifies active/cross-fade gradient layers on theme transitions, rapid-switch timer cleanup, and atmosphere variant rendering (stars in `night`, moonlight in `midnight`, sun/glow in day periods) |
| 5. Users can manually preview/lock any theme via `ThemeSwitcher` and return to `Auto` with persistence across reloads | `src/test/ThemeSwitcher.test.tsx` — exercises opening switcher, selecting a manual theme, verifying `localStorage` persistence across remount, returning to `Auto`, and `Escape` key dismissal |
| 6. `prefers-reduced-motion: reduce` disables/pauses ambient animations and avoids motion on transitions | `src/test/useReducedMotion.test.ts` & `src/test/AtmosphericBackground.test.tsx` — mocks `matchMedia` change events, asserts `data-reduced-motion="true"`, and verifies reduced-motion state disables ambient animation classes |
| 7. Full test suite, strict typecheck, and production build pass cleanly | `atool verify P2-S1 --json` (`npm test`, `npm run typecheck`, `npm run build`) |
