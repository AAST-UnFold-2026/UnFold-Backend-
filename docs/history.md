# UnFold Backend History

Append new entries at the top. Keep entries short and explain why.

## 2026-04-26 - Cascading deletes and validation updates

- **2026-04-26**: Implemented cascading deletion middleware in `User` model to clean up related student data (Experience, Education, etc.).
- **2026-04-26**: Relaxed validation in `Military` controller to allow for flexible profile onboarding.
- **2026-04-25**: Audited all controllers for consistent error response shapes.

Why:
- Ensure database integrity during user lifecycle management.
- Improve UX by reducing friction in initial profile data entry.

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
