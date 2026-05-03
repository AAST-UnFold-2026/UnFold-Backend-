# UnFold Backend History

Append new entries at the top. Keep entries short and explain why.

## 2026-04-26 - Military Simplification & Auth Enhancements

- **2026-04-26**: Simplified `Military` model to a single-status enum (`Completed`, `Exempted`, `Postponed`) to align with Egyptian service requirements.
- **2026-04-26**: Added `POST /api/auth/logout` endpoint for session termination.
- **2026-04-26**: Updated `register` and `profile` controllers to persist a `projects` array, enabling GitHub extraction storage.
- **2026-04-26**: Finalized cascading delete implementation for all student-related sub-models (Experience, Education, etc.).

Why:
- Align backend data structures with the new frontend registration flow and Egyptian user requirements.
- Complete the authentication lifecycle with a dedicated logout route.
- Ensure 100% data integrity when a user account is removed.

## 2026-04-26 - Cascading deletes and validation updates (Previous)

## 2026-04-22 - HyperSaaS documentation baseline

- Added backend `CLAUDE.md` with strict agent rules and quality gates.
- Added `docs/architecture.md` for source-of-truth routing and auth flow.
- Added `docs/standards.md` for security, API, and change discipline.
- Added root `README.md` for quickstart and docs map.
- Added alignment note in `API_DOCUMENTATION.md` for port and role drift.

Why:

- Improve AI and developer reliability with low-token, high-signal docs.
- Reduce ambiguity in backend access control and runtime conventions.

## Existing technical debt to track

- Base URL drift across docs (`5000` vs `.env.example` `5001`).
- Role naming drift between frontend assumptions and backend enum (`professor` exists in backend).
- No lint script/config yet.
- Test script exists but automated test coverage may be incomplete.
