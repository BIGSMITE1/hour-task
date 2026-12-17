# Implementation Tasks: P1-S1 — Project Scaffold, TypeScript, Tailwind CSS & Test Harness

- [x] Task 1: Create `package.json`, `tsconfig.json`, and `vite.config.ts` with React, Vite, strict TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), `@/*` path alias, and Vitest `jsdom` configuration.
- [x] Task 2: Run `npm install` and verify clean installation with zero peer-dependency errors.
- [x] Task 3: Create static SPA entrypoint files (`index.html`, `src/index.css`, `src/main.tsx`, `src/App.tsx`) and modular `src/` directory layout (`components`, `hooks`, `services`, `themes`, `types`, `utils`, `test`).
- [x] Task 4: Create `src/test/setup.ts` and baseline smoke test `src/test/App.test.tsx` (importing via `@/App`) verifying accessible rendering.
- [x] Task 5: Wire `commands.test`, `commands.typecheck`, and `commands.build` in `.agentic/config.yaml`.
- [x] Task 6: Verify dev server startup (`npm run dev`), `npm run typecheck`, `npm run build`, `npm test`, and `atool verify P1-S1 --json`, resolving any issues.
