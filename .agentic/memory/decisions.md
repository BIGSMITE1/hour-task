# Architectural Decision Records (ADRs)

> Git-tracked project memory for durable architectural decisions.
> Add entries via `atool memory add decisions --title "..." --body "..."`.

## ADR-001: HTML5 Canvas 2D Wall-Clock Hourglass & Canvas-to-Video Borderless PiP

- **Date:** 2026-12-17

Render the animated hourglass using HTML5 Canvas 2D with strict wall-clock hourly alignment (flips at :00 every hour, reflecting exact elapsed fraction on load). Implement Picture-in-Picture via Canvas-to-Video stream (captureStream + Video PiP) as the primary borderless YouTube-like experience, with an in-page draggable floating mini-clock fallback when native PiP is unavailable or blocked.

## ADR-002: Client-Side Versioned localStorage & Static Predefined Categories

- **Date:** 2026-12-17

HourTask is a database-free static Vite SPA. Tasks and user preferences (12h/24h format, seconds toggle, theme auto/manual override, muted-by-default Web Audio cues) persist in browser localStorage with a versioned schema and safe fallback parsing. Tasks use 3 priorities (Low, Medium, High), 4 predefined categories (Work, Personal, Study, Other), and date-only due dates.
