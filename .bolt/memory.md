# Project memory

## Product intent & audience

- Smart Campus Room Availability Checker — prototype modeling a single fictional room
- Part of a graded "Practice Work" exercise series (Task #02 defined feature, Task #03 implemented it)
- Audience: instructional/evaluative; feature work is constrained to specific task scope

## Brand personality & voice

- Factual, cautious; never overstates capabilities or invents facts
- UI labels distinguish "Mock explanation" vs "Fallback explanation" explicitly

## Visual design & UX direction

- Single-page app (`src/App.tsx`) with form inputs, result card, and separate explanation panel below result
- Desktop/mobile responsive; existing Tailwind styling preserved
- "Explain availability" button appears only after a confirmed result; never overrides Available/Unavailable status
- Stale async responses guarded by request-counter pattern; explanations cleared on reset, new check, or input change

## Decisions, constraints & rationale

- `checkAvailability()` in `src/lib/availability.ts` is authoritative — never modify it, `availability.test.ts`, or `time.ts`
- 20 original tests (T01–T20) + 26 new explain tests (E01–E26) = 46 total; all passing
- `AvailabilityResult.reason` is a string; explain module pattern-matches it rather than inventing a `reasonCode` field
- Mock LLM adapter (`src/lib/explain.ts`): deterministic, no external services/dependencies/API keys/backend/auth
- Explain output: ≤2 sentences, ≤300 chars, validated; fallback never implies room is available
- Do not modify `AGENTS.md`, `README.md`, `package.json`, or config files; do not deploy/publish
- Verification: `npm test`, `npm run typecheck`, `npm run lint`, `npm run build` — all pass; Browserslist advisory is pre-existing/non-blocking

## Open questions & assumptions

- Pattern matching on `reason` string may miss future reason formats → returns empty string → fallback used (safe but non-specific)
- No automated UI test for explain button/panel; verified by code review only
- No CI pipeline or coverage measurement (unchanged from prior work)