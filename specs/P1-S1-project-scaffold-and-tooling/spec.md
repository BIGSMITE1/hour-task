---
artifact: spec
status: approved
version: 2
updated_at: '2026-12-17T09:43:43Z'
upstream_hashes:
  project_context: c9eea1679bf28fb44dbd1acb7530306f5493df9649b3681c51f5742794af38eb
---

# Specification: P1-S1 — Project Scaffold, TypeScript, Tailwind CSS & Test Harness

## 1. Traceability
- **Roadmap Phase:** `PHASE-1` (Foundation, Time Engine & Client Persistence)
- **Specification ID:** `P1-S1` (`project-scaffold-and-tooling`)
- **Depends On:** None
- **Project Context References:**
  - `docs/context/project-context.md` §5 (Technology Stack & Architectural Constraints)
  - `docs/context/project-context.md` §7 (Non-Functional Requirements — Maintainability & Code Quality)

## 2. Objective & Scope

### Objective
Initialize the **HourTask** static frontend application using **React + Vite + TypeScript + Tailwind CSS**, establish the modular `src/` directory architecture, configure **Vitest + React Testing Library** with a passing baseline smoke test, and wire the deterministic verification commands (`test`, `typecheck`, `build`) into `.agentic/config.yaml`.

### In Scope
- `package.json` initialization using npm (compatible with Node 24+ / evergreen Vite toolchain) with minimal, purposeful dependencies:
  - Runtime: `react`, `react-dom`
  - Build & TypeScript: `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`
  - Styling: `tailwindcss`, `@tailwindcss/vite`
  - Testing: `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`
- Strict TypeScript configuration (`tsconfig.json`) with `tsc --noEmit` verification and `@/*` path alias mapped to `src/*`.
- Vite configuration (`vite.config.ts`) integrating `@vitejs/plugin-react`, `@tailwindcss/vite`, `@/` alias resolution, and Vitest `jsdom` test environment with setup file.
- Static SPA entrypoint (`index.html`, `src/main.tsx`, `src/index.css`, and minimal full-viewport `src/App.tsx` shell).
- Modular `src/` folder layout (`components/`, `hooks/`, `services/`, `themes/`, `types/`, `utils/`, `test/`) ready for downstream Phase 1–5 specs.
- Baseline Vitest + React Testing Library smoke test verifying `App` mounts cleanly in `jsdom` with accessible landmark markup.
- Wiring `commands.test`, `commands.typecheck`, and `commands.build` in `.agentic/config.yaml`.

### Out of Scope
- Time synchronization engine, timezone detection, and `localStorage` preferences (`P1-S2`).
- Dynamic 7-period time-of-day themes and atmospheric backgrounds (`P2-S1`).
- Digital clock UI, floating control bar, and layout shell (`P2-S2`).
- Canvas 2D animated hourglass (`P2-S3`) and Picture-in-Picture mode (`P3-S1`).
- To-do data model, persistence, and sidebar UI (`P4-S1`, `P4-S2`).
- Web Audio cues and keyboard shortcuts (`P5-S1`).
- Heavyweight linter/formatter suites or backend/server tooling not requested in `project-context.md`.

## 3. Functional Requirements

1. **Static SPA Entrypoint & HTML Shell**
   - `index.html` must declare `lang="en"`, UTF-8 charset, responsive viewport meta tag, title `HourTask`, and a `#root` mount container loading `/src/main.tsx`.
   - `src/main.tsx` must mount `<App />` inside `<StrictMode>` onto `#root`, throwing a clear error if `#root` is missing.
   - `src/App.tsx` must render a minimal, valid full-viewport (`min-h-screen`) placeholder shell with a `<main>` landmark and visible `HourTask` heading so dev server startup and smoke tests verify the React + Tailwind pipeline end-to-end.

2. **Tailwind CSS Integration**
   - `src/index.css` must load Tailwind CSS (`@import "tailwindcss";`) and establish baseline full-height viewport styling (`html, body, #root { height: 100%; }`) with smooth font antialiasing.
   - Tailwind utility classes used in `src/App.tsx` must compile cleanly in both `vite` dev mode and `vite build` production output.

3. **Strict TypeScript Configuration**
   - `tsconfig.json` must enable `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `noFallthroughCasesInSwitch: true`, `noEmit: true`, `isolatedModules: true`, `moduleResolution: "bundler"`, and JSX transform `react-jsx`.
   - Path alias `"@/*": ["./src/*"]` must be configured consistently in both `tsconfig.json` and `vite.config.ts` so TypeScript, Vite, and Vitest resolve `@/` imports identically.

4. **Modular Source Directory Architecture**
   - Create the agreed Separation-of-Concerns directory layout under `src/`:
     - `src/components/` — Reusable UI components
     - `src/hooks/` — Custom React hooks
     - `src/services/` — Client-side services (storage, PiP compositor, audio)
     - `src/themes/` — Time-based theme definitions and resolvers
     - `src/types/` — Shared TypeScript domain interfaces and types
     - `src/utils/` — Pure utility functions (time math, date helpers, validators)
     - `src/test/` — Test environment setup (`setup.ts`) and baseline smoke test (`App.test.tsx`)
   - Empty directories that do not yet contain source files may use a minimal `.gitkeep` file (removed as modules are added in subsequent specs) so the structure is tracked cleanly in Git.

5. **NPM Scripts & Automated Test Harness**
   - `package.json` must define:
     - `"dev": "vite"`
     - `"build": "vite build"`
     - `"preview": "vite preview"`
     - `"typecheck": "tsc --noEmit"`
     - `"test": "vitest run"`
     - `"test:watch": "vitest"`
   - Vitest must run in `jsdom` environment, load `src/test/setup.ts` (importing `@testing-library/jest-dom/vitest`), and execute `src/test/App.test.tsx` cleanly via `npm test`.

6. **SDD Verification Command Wiring**
   - Update `.agentic/config.yaml` under `commands:` to configure:
     - `test: 'npm test'`
     - `typecheck: 'npm run typecheck'`
     - `build: 'npm run build'`
   - Running `atool verify P1-S1 --json` during Phase 6d must execute these commands and report passing results.

## 4. Data & Interface Contracts

- **Database / Storage Schema:** None (`workflow.database.enabled: false`; `localStorage` schemas are introduced in `P1-S2` and `P4-S1`).
- **Build & Tooling Contracts:**
  - Static production output directory: `dist/` (compatible with Vercel, Netlify, GitHub Pages).
  - Path alias contract: `@/*` resolves to `<repo-root>/src/*` across `tsc`, `vite`, and `vitest`.
  - `.agentic/config.yaml` `commands` contract:
    ```yaml
    commands:
      test: 'npm test'
      lint: ''
      typecheck: 'npm run typecheck'
      build: 'npm run build'
    ```

## 5. Edge Cases, Error Handling & Security

- **Missing Root Element:** `src/main.tsx` must guard against `document.getElementById('root')` returning `null` with an explicit runtime error rather than a non-null assertion crash without context.
- **No Unused Dependencies or Dead Code:** Only install packages directly required for the React + Vite + TypeScript + Tailwind + Vitest/RTL baseline.
- **Clean Git Hygiene:** Ensure `node_modules/`, `dist/`, and `*.tsbuildinfo` remain excluded by `.gitignore` (already configured in `.gitignore`).
- **Safe Rendering:** No `dangerouslySetInnerHTML`, inline unsafe scripts, or external runtime CDN dependencies in `index.html`.
- **Windows / Cross-Platform Compatibility:** All npm scripts and Vite/Vitest configs must work reliably on Windows PowerShell as well as macOS/Linux without POSIX-only shell syntax.

## 6. Acceptance Criteria

- [ ] `npm install` completes cleanly and generates `package-lock.json` with zero peer-dependency errors.
- [ ] `npm run dev` starts the Vite development server cleanly without console or configuration errors.
- [ ] `npm run typecheck` (`tsc --noEmit`) passes with exit code `0` and zero TypeScript errors under strict mode.
- [ ] `npm run build` (`vite build`) produces a clean static bundle in `dist/` with exit code `0` and zero errors or warnings.
- [ ] `npm test` (`vitest run`) executes the baseline React Testing Library smoke test (`src/test/App.test.tsx`) and passes with exit code `0`.
- [ ] Modular `src/` directory layout (`components`, `hooks`, `services`, `themes`, `types`, `utils`, `test`) exists and `@/` path alias resolves cleanly in TypeScript, Vite, and Vitest.
- [ ] `.agentic/config.yaml` has `commands.test`, `commands.typecheck`, and `commands.build` configured and executable by `atool verify`.

## 7. Open Questions & Ambiguities

None — all ambiguities resolved.
