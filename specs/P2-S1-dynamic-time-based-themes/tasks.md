# Implementation Tasks: P2-S1 — 7-Period Dynamic Theme System & Atmospheric Backgrounds

- [x] Task 1: Define theme domain types (`src/types/theme.ts`), 7-period theme registry (`src/themes/themes.ts`), and deterministic resolver & DOM applicator (`src/themes/resolver.ts`)
- [x] Task 2: Implement `useReducedMotion` (`src/hooks/useReducedMotion.ts`), `ThemeProvider` (`src/themes/ThemeProvider.tsx`), and `useTheme` (`src/hooks/useTheme.ts`)
- [x] Task 3: Add smooth theme transition rules and lightweight atmospheric keyframes with reduced-motion overrides in `src/index.css`
- [x] Task 4: Implement `AtmosphericBackground` (`src/components/AtmosphericBackground.tsx`) with dual-layer opacity cross-fading and deterministic theme-matched ambient effects
- [x] Task 5: Implement accessible Auto/Manual `ThemeSwitcher` (`src/components/ThemeSwitcher.tsx`) and wire `ThemeProvider`, `AtmosphericBackground`, and `ThemeSwitcher` into `src/App.tsx` (removing obsolete `.gitkeep` placeholders)
- [x] Task 6: Add comprehensive unit and component tests (`themeResolver.test.ts`, `useReducedMotion.test.ts`, `ThemeProvider.test.tsx`, `AtmosphericBackground.test.tsx`, `ThemeSwitcher.test.tsx`) covering all acceptance criteria
- [x] Task 7: Run configured verification checks (`atool verify P2-S1 --json`) and resolve any test, typecheck, or build issues
