# Smart Campus Room Availability Checker

A responsive single-page application for checking study room availability using fictional sample data. The application checks availability only and does not create or save bookings.

## Prototype Scope

The prototype models a **single fictional study room** and has **no backend, no authentication, and no database**. All booking data is hardcoded in the UI. The `@supabase/supabase-js` package is declared as a dependency in `package.json` but is not imported or used by the current application.

## Architecture

```
src/
├── App.tsx                    React UI: form state, sample booking data, result display
├── lib/
│   ├── availability.ts        Booking validation and overlap detection (pure function)
│   ├── availability.test.ts   Vitest regression tests (20 tests, T01–T20)
│   └── time.ts                Time conversion utilities (minutes ↔ HH:MM)
├── index.css                  Tailwind CSS entry
└── main.tsx                   React entry point
```

Validation logic (`checkAvailability`) is kept separate from UI rendering, per the project engineering rules.

## Installation

```bash
npm install
```

Requires Node.js and npm. No environment variables or credentials are needed. If an agent is performing the installation, it must obtain explicit human approval first (see `AGENTS.md`).

## Verification Commands

| Command | Purpose |
|---------|---------|
| `npm test` | Run the Vitest test suite |
| `npm run typecheck` | TypeScript type-checking (no emit) |
| `npm run lint` | ESLint across the project |
| `npm run build` | Production build via Vite |

These four commands are safe to run autonomously. Do not start `npm run dev` or modify dependencies without human approval (see `AGENTS.md`).

## Acceptance Criteria

| AC | Description |
|----|-------------|
| AC1 | Accept intervals only when `0 <= start < end <= 1440` and `start > currentTime` |
| AC2 | Reject bookings longer than 120 minutes |
| AC3 | Reject blocked rooms |
| AC4 | Reject overlapping bookings; touching endpoints are allowed |
| AC5 | Return Available or Unavailable without modifying existing booking data |
| AC6 | Preserve responsive desktop/mobile UI and understandable validation feedback |

## Known Limitations

- One fictional room only; no multi-room support.
- No backend, authentication, database, or booking creation.
- No CI pipeline or coverage threshold configured.
- `@supabase/supabase-js` is an unused dependency.

## Agent Guidelines

See `AGENTS.md` for constraints, engineering rules, verification requirements, and human approval gates.
