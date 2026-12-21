---
artifact: spec
status: approved
version: 2
updated_at: '2026-12-21T05:52:05Z'
upstream_hashes:
  project_context: c9eea1679bf28fb44dbd1acb7530306f5493df9649b3681c51f5742794af38eb
---

# Specification: P2-S1 — 7-Period Dynamic Theme System & Atmospheric Backgrounds

## 1. Traceability
- **Roadmap Phase:** `PHASE-2` — Dynamic Themes, Full-Screen Clock & Animated Hourglass
- **Specification ID:** `P2-S1`
- **Depends On:** `P1-S2` (`IMPLEMENTED` — provides `THEME_PERIODS`, `ThemePeriod`, `ThemeOverride`, `useClock`, and `usePreferences`)
- **Project Context References:**
  - Section 4.4 — Dynamic Time-Based Themes (7-period local-time schedule, Auto/Manual override, smooth transition rules)
  - Section 4.7 — Accessibility & `prefers-reduced-motion`
  - Section 7 — Non-Functional Requirements (Performance & Resource Efficiency, Visual Polish, Maintainability)

## 2. Objective & Scope

### Objective
Deliver HourTask's 7-period time-of-day dynamic theming engine, CSS custom property design tokens, Canvas-ready palette definitions, smooth cross-fading atmospheric backgrounds, `prefers-reduced-motion` support, and a subtle Auto/Manual theme override switcher. This establishes the cohesive visual foundation consumed by the full-screen clock (`P2-S2`), animated hourglass (`P2-S3`), Picture-in-Picture compositor (`P3-S1`), and collapsible to-do sidebar (`P4-S2`).

### In Scope
- **Theme Types & Registry (`src/types/theme.ts`, `src/themes/`):**
  - Strictly typed theme definitions for all 7 local-time periods (`dawn`, `morning`, `noon`, `afternoon`, `sunset`, `night`, `midnight`) keyed by `ThemePeriod` from `src/types/preferences.ts`.
  - CSS custom property token map (surfaces, text hierarchy, accents, glows, borders, semantic status colors) for DOM/Tailwind UI styling.
  - Structured Canvas 2D palette object on every theme definition so `P2-S3` (Hourglass) and `P3-S1` (PiP compositor) can render theme-matched graphics without parsing CSS variables per frame.
- **Deterministic Local-Hour Theme Resolver:**
  - Pure function mapping local hour (`0..23`) to the exact `ThemePeriod`, including the midnight wrap-around (`23:00–04:59`).
  - Helper to resolve effective active theme given `(localHour, themeOverride)`.
- **Reduced-Motion Hook (`src/hooks/useReducedMotion.ts`):**
  - Reactive hook subscribing to `window.matchMedia('(prefers-reduced-motion: reduce)')` with safe fallback when `matchMedia` is unavailable.
- **Theme Context & Hook (`src/themes/ThemeProvider.tsx`, `src/hooks/useTheme.ts`):**
  - Provides active `ThemeDefinition`, resolved `autoPeriod`, current `themeOverride` (`'auto' | ThemePeriod`), `isManualOverride`, `reducedMotion`, and `setThemeOverride`.
  - Applies theme CSS custom properties, `data-theme="<period>"`, and `data-color-scheme="light|dark"` to `document.documentElement` (or a configured root target) so all descendant components adapt automatically.
- **Atmospheric Background Component (`src/components/AtmosphericBackground.tsx`):**
  - Renders full-viewport, GPU-lightweight multi-stop gradient backgrounds with smooth opacity cross-fading on theme changes (avoiding abrupt gradient jumps).
  - Renders subtle, theme-matched atmospheric accents (sunrise glow, soft sunlight rays/bloom, warm golden afternoon haze, sunset horizon gradient, subtle twinkling starfield for Night, gentle moonlight halo for Midnight) using compositor-friendly CSS properties (`opacity`, `transform`) and deterministic geometry.
  - Softens/pauses ambient animations and eliminates motion-heavy transitions when `prefers-reduced-motion: reduce` is enabled.
- **Auto/Manual Theme Switcher (`src/components/ThemeSwitcher.tsx`):**
  - Compact, accessible, theme-adapted switcher allowing users to toggle between `Auto` (live local-time period) and manual preview/lock of any of the 7 themes, persisting selection through `usePreferences`.
  - Built as a self-contained reusable component ready for placement inside `P2-S2`'s `ControlBar`.
- **Minimal App Integration (`src/App.tsx`):**
  - Wrap the existing placeholder shell in `ThemeProvider` and render `AtmosphericBackground` (with `useClock` + `usePreferences`) to verify live theming end-to-end without prematurely building `P2-S2`'s clock/layout UI.
- **Automated Tests (`src/test/`):**
  - Unit tests for all 24 hours (`0..23`) including every boundary transition and midnight wrap-around (`23:00–04:59`), invalid/fractional hour clamping/normalization, and Auto vs. Manual resolution.
  - Hook & component tests for `useReducedMotion`, `ThemeProvider`/`useTheme`, `AtmosphericBackground` (reduced-motion & cross-fade state), and `ThemeSwitcher` (Auto/Manual switching and `localStorage` persistence).

### Out of Scope
- Full-screen digital clock display, date/timezone metadata, `MainStage` layout, and full floating `ControlBar` (`P2-S2`).
- HTML5 Canvas 2D animated hourglass and hourly flip animation (`P2-S3`).
- Borderless Canvas-to-Video Picture-in-Picture mode and in-page draggable fallback (`P3-S1`).
- To-do list data model, task persistence, and collapsible sidebar UI (`P4-S1`, `P4-S2`).
- Web Audio cues and global keyboard shortcuts (`P5-S1`).

## 3. Functional Requirements

1. **7-Period Local-Time Schedule:**
   - The deterministic resolver `resolveThemePeriod(hour: number): ThemePeriod` MUST map local hours (`0..23`) according to Project Context Section 4.4:
     | Period ID | Display Name | Local Time Range | Local Hours (inclusive) | Color Scheme | Visual Direction |
     |---|---|---|---|---|---|
     | `dawn` | Dawn | `05:00–06:59` | `5, 6` | `dark` (soft twilight-pastel) or `light` (soft pastel) — *see design note below* | Soft pastel rose/lavender/peach sky, gentle sunrise horizon glow, calm start-of-day atmosphere |
     | `morning` | Morning | `07:00–10:59` | `7, 8, 9, 10` | `light` | Bright, refreshing sky blue & warm ivory tones, soft natural sunlight bloom, clean energetic feel |
     | `noon` | Noon | `11:00–13:59` | `11, 12, 13` | `light` | Bright, crisp azure & vibrant daylight tones, stronger overhead sunlight glow, clean minimal feel |
     | `afternoon` | Afternoon | `14:00–16:59` | `14, 15, 16` | `light` | Warm amber, apricot, and golden tones, soft angled sunlight and gentle shadow warmth, relaxing feel |
     | `sunset` | Sunset | `17:00–19:59` | `17, 18, 19` | `dark` | Rich orange, rose-pink, plum-purple, and gold gradients, warm-to-dusk horizon lighting, peaceful feel |
     | `night` | Night | `20:00–22:59` | `20, 21, 22` | `dark` | Deep indigo, navy, and dark purple sky, subtle deterministic stars and gentle ambient glow, calm feel |
     | `midnight` | Midnight | `23:00–04:59` | `23, 0, 1, 2, 3, 4` | `dark` | Minimal obsidian/slate-navy palette, subtle moonlight halo, ultra-gentle ambience, quiet immersive feel |
   - **Design Note on `dawn` Contrast:** `dawn` uses soft pastel rose/peach/indigo twilight tones with guaranteed readable contrast (WCAG AA `>= 4.5:1` for primary text against its background and surface tokens). Every single one of the 7 themes MUST maintain WCAG AA contrast for `--ht-text-primary` over both the background midpoint and `--ht-surface`.

2. **Automatic Switching & Manual Preview Override:**
   - When `themeOverride === 'auto'`, the active theme MUST automatically track `resolveThemePeriod(clock.hours)` and update immediately when the local hour crosses a period boundary (or when the user's local timezone changes).
   - When `themeOverride` is set to a specific `ThemePeriod` (e.g., `'sunset'`), the active theme MUST lock to that period regardless of the system clock, while `autoPeriod` continues to reflect the real local-time period so the UI can indicate what Auto corresponds to.
   - Changing the override persists immediately via `usePreferences().setThemeOverride` (`hourtask:preferences` in `localStorage`) and restores on page reload.
   - Selecting `'auto'` returns immediately to automatic local-time tracking.

3. **Smooth Theme Transitions:**
   - Because CSS `linear-gradient` / `radial-gradient` backgrounds do not natively interpolate cleanly across browsers, `AtmosphericBackground` MUST use a smooth cross-fade mechanism (e.g., dual stacked gradient layers transitioning `opacity` over `~1000ms ease-in-out`) whenever the active theme changes, preventing abrupt visual jumps.
   - Foreground text, surface backgrounds, and borders MUST transition smoothly via CSS `transition` on color/background-color/border-color (`~600ms ease-in-out`).
   - Initial mount MUST render the active theme immediately without an artificial flash from a wrong default theme.

4. **Lightweight Atmospheric Accents:**
   - `AtmosphericBackground` renders non-interactive (`pointer-events-none`, `aria-hidden="true"`) ambient layers behind application content (`z-0` / fixed inset-0):
     - **Dawn / Morning / Noon / Afternoon / Sunset:** Soft radial light orbs / horizon glow gradients with very slow, subtle opacity/transform breathing.
     - **Night:** Deterministic starfield (fixed coordinate set of subtle glowing dots with staggered gentle twinkle) plus soft indigo ambient glow.
     - **Midnight:** Subtle crescent/lunar radial halo glow and minimal deep-sky stars with ultra-calm ambience.
   - All ambient animations MUST use only GPU-composited properties (`opacity`, `transform`) with zero `requestAnimationFrame` JS loops in the background layer to keep CPU/GPU usage negligible.

5. **`prefers-reduced-motion` Support:**
   - `useReducedMotion()` MUST detect `window.matchMedia('(prefers-reduced-motion: reduce)').matches` and react dynamically to OS/browser preference changes via `addEventListener('change', ...)` (with legacy `addListener` fallback if needed).
   - When `reducedMotion` is `true`:
     - All continuous ambient CSS animations (twinkling stars, gentle glow drift/pulse) MUST be paused/disabled (`animation: none`).
     - Theme switch transitions MUST avoid disorienting motion (instant or minimal fade, no transform motion).
     - The static visual identity of each theme (colors, gradients, static stars/moonlight/sunlight glow) MUST remain intact and legible.

6. **Subtle Auto/Manual Theme Switcher (`ThemeSwitcher`):**
   - Provides a clean, accessible control displaying the current mode (`Auto` with active period label, or the manually selected theme name) and allowing one-click selection of `Auto` or any of the 7 themes (`Dawn`, `Morning`, `Noon`, `Afternoon`, `Sunset`, `Night`, `Midnight`).
   - Displays a small color swatch preview for each theme period and clearly marks the active selection (`aria-pressed` or `aria-selected` / `aria-checked`).
   - Supports full keyboard navigation (Tab, Enter/Space, Escape to close if rendered as a popover/menu) and visible focus states.

## 4. Data & Interface Contracts

### `src/types/theme.ts`
```ts
import type { ThemeOverride, ThemePeriod } from './preferences';

export type ThemeColorScheme = 'light' | 'dark';

export type ThemeAtmosphereKind =
  | 'sunrise'
  | 'morning-sun'
  | 'noon-sun'
  | 'afternoon-glow'
  | 'sunset-horizon'
  | 'starry-night'
  | 'moonlit-midnight';

export interface ThemeCssTokens {
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  surface: string;
  surfaceElevated: string;
  surfaceBorder: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  glowPrimary: string;
  glowSecondary: string;
  success: string;
  warning: string;
  danger: string;
}

export interface ThemeCanvasPalette {
  bgStops: readonly [string, string, string];
  textPrimary: string;
  textSecondary: string;
  glassStroke: string;
  glassFill: string;
  frameColor: string;
  sandLight: string;
  sandMain: string;
  sandShadow: string;
  accentGlow: string;
}

export interface ThemeDefinition {
  id: ThemePeriod;
  label: string;
  timeRangeLabel: string;
  colorScheme: ThemeColorScheme;
  atmosphere: ThemeAtmosphereKind;
  swatch: readonly [string, string];
  tokens: ThemeCssTokens;
  canvas: ThemeCanvasPalette;
}

export interface ThemeContextValue {
  theme: ThemeDefinition;
  period: ThemePeriod;
  autoPeriod: ThemePeriod;
  override: ThemeOverride;
  isManualOverride: boolean;
  reducedMotion: boolean;
  setThemeOverride: (override: ThemeOverride) => void;
}
```

### CSS Custom Properties Contract (applied on `:root` / `document.documentElement`)
- `--ht-bg-start`, `--ht-bg-mid`, `--ht-bg-end`
- `--ht-surface`, `--ht-surface-elevated`, `--ht-surface-border`
- `--ht-text-primary`, `--ht-text-secondary`, `--ht-text-muted`
- `--ht-accent`, `--ht-accent-soft`
- `--ht-glow-primary`, `--ht-glow-secondary`
- `--ht-success`, `--ht-warning`, `--ht-danger`
- Root DOM attributes: `data-theme="<ThemePeriod>"`, `data-color-scheme="light|dark"`, `data-reduced-motion="true|false"`

### Resolver & Registry Exports (`src/themes/`)
- `THEMES: Readonly<Record<ThemePeriod, ThemeDefinition>>` — authoritative registry of all 7 themes.
- `THEME_LIST: readonly ThemeDefinition[]` — ordered list matching `THEME_PERIODS`.
- `resolveThemePeriod(hour: number): ThemePeriod` — deterministic local-hour mapping (`0..23` with safe modulo normalization for out-of-range/float inputs, defaulting to `'midnight'` if `NaN`/non-finite).
- `resolveActiveThemePeriod(hour: number, override: ThemeOverride): ThemePeriod` — returns `override` when `override !== 'auto'`, otherwise `resolveThemePeriod(hour)`.
- `getThemeDefinition(period: ThemePeriod): ThemeDefinition` — lookup helper.
- `applyThemeToDocument(theme: ThemeDefinition, reducedMotion: boolean, target?: HTMLElement): void` — pure DOM token applicator for testability.

## 5. Edge Cases, Error Handling & Security
- **Midnight Wrap-Around (`23:00–04:59`):** Hours `23, 0, 1, 2, 3, 4` MUST all resolve to `'midnight'`; hour `5` transitions to `'dawn'`.
- **Boundary Hours:** Exact transitions at `05:00` (`dawn`), `07:00` (`morning`), `11:00` (`noon`), `14:00` (`afternoon`), `17:00` (`sunset`), `20:00` (`night`), `23:00` (`midnight`) MUST have zero gaps and zero overlaps.
- **Invalid Hour Input:** If `resolveThemePeriod` receives a negative number, `>= 24`, or fractional number (e.g., `14.7`, `-1`, `25`), it normalizes via `((Math.floor(hour) % 24) + 24) % 24`; if `!Number.isFinite(hour)`, it falls back safely to `'midnight'`.
- **Missing `window.matchMedia` (e.g., JSDOM / older test environments):** `useReducedMotion` MUST guard `typeof window !== 'undefined' && typeof window.matchMedia === 'function'` and safely default to `false` without throwing.
- **Rapid Manual Theme Switching:** Rapidly clicking through multiple themes in `ThemeSwitcher` MUST cleanly update the cross-fade layer without orphaned timers, stuck opacity, or React state-update-after-unmount warnings.
- **Zero Unsafe DOM Injection:** All CSS tokens and SVG/DOM atmospheric elements are static typed values from the theme registry; no `dangerouslySetInnerHTML` or user-supplied strings are injected into styles.
- **`useTheme()` Outside Provider:** Calling `useTheme()` outside `ThemeProvider` MUST throw a clear descriptive error (`"useTheme must be used within a ThemeProvider"`).

## 6. Acceptance Criteria
- [ ] `resolveThemePeriod` accurately maps every hour `0..23` to the 7 periods (`dawn` 5–6, `morning` 7–10, `noon` 11–13, `afternoon` 14–16, `sunset` 17–19, `night` 20–22, `midnight` 23–4) with zero gaps or overlaps, verified by unit tests.
- [ ] All 7 `ThemeDefinition` entries define distinct, cohesive color palettes, CSS custom property tokens, and Canvas 2D palettes (`bgStops`, glass, sand, text, glow) with clear visual differentiation across light and dark periods.
- [ ] `ThemeProvider` applies CSS custom properties (`--ht-*`) and `data-theme` / `data-color-scheme` attributes to `document.documentElement`, automatically updating when the local hour crosses a period boundary in `auto` mode.
- [ ] `AtmosphericBackground` renders full-viewport theme gradients with smooth opacity cross-fade transitions (no jarring jumps) and lightweight, deterministic theme-matched ambient accents (sunlight/glow/stars/moonlight).
- [ ] Users can manually preview/lock any of the 7 themes via `ThemeSwitcher` and return to `Auto` mode, with the choice persisted across reloads via `usePreferences` (`localStorage`).
- [ ] When `prefers-reduced-motion: reduce` is enabled, `useReducedMotion` returns `true`, ambient animations pause/disable, and theme transitions avoid motion while keeping theme visuals intact.
- [ ] Automated unit and component tests pass (`npm test`), TypeScript strict check passes (`npm run typecheck`), and production build succeeds cleanly (`npm run build`).

## 7. Open Questions & Ambiguities
None — all ambiguities resolved.
