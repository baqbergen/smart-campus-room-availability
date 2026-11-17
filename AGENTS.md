Smart Campus Room Availability Checker

Project
A responsive single-page application for checking study room availability using fictional sample data. The application checks availability only and does not create or save bookings. The prototype models a single fictional study room, has no backend, no authentication, and no database. The prototype does not require secrets or credentials.

Project Structure
src/App.tsx — React UI, form state, sample booking data, and result display.
src/lib/availability.ts — booking validation and overlap detection.
src/lib/time.ts — time conversion utilities.
src/lib/availability.test.ts — Vitest regression tests.

Acceptance Criteria
AC1: Accept intervals only when 0 <= start < end <= 1440 and start > currentTime.
AC2: Reject bookings longer than 120 minutes.
AC3: Reject blocked rooms.
AC4: Reject overlapping bookings; touching endpoints are allowed.
AC5: Return Available or Unavailable without modifying existing booking data.
AC6: Preserve responsive desktop/mobile UI and understandable validation feedback.

Constraints
Preserve all AC1–AC6 requirements.
Do not add authentication, backend services, databases, APIs, or booking creation.
Do not add, commit, or hardcode secrets, API keys, or credentials.
Do not deploy the application or push to any external hosting, registry, or remote repository without explicit human approval.
Preserve existing sample data, current behavior, and UI appearance.
Do not modify existing test assertions to make failing tests pass.
Do not mutate booking fixtures.

Engineering Rules
Prefer pure functions and minimal changes.
Use at most two justified design patterns; zero patterns is acceptable.
Avoid unnecessary abstractions, classes, and dependencies.
Keep booking validation separate from UI rendering.
Explain every modified file and the reason for each change.

Verification
npm test
npm run typecheck
npm run lint
npm run build
These four commands are safe to run autonomously for verification. Do not start the dev server (npm run dev) or install, update, or remove dependencies without human approval.
Run the full test suite and report exact results before recommending acceptance of any change. Verify desktop and narrow/mobile layouts.

Approval Gates
Obtain explicit human approval before: code edits that exceed the approved scope, destructive actions (file or branch deletion, overwriting uncommitted work), dependency installation, dependency updates, dependency removal, configuration changes, merging, or deployment.
