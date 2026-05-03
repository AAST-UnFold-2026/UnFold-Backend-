# UnFold Backend History

Append new entries at the top. Keep entries short and explain why.
6: 
7: ## 2026-05-03 - Mentor Ecosystem & Advanced Pagination

- **Mentor Authorization**: Expanded `profile` and `bigProject` routes to fully support `company_member` roles, resolving previous 403 access issues.
- **AI Integrity Service**: Integrated high-fidelity AI content checking in both Applicant and Submission workflows.
- **Platform Stats API**: Added `GET /api/tasks/stats` to provide real-time counts of active tasks, students, and companies.
- **Server-Side Pagination**: Implemented `page` and `limit` support for task browsing, moving heavy filtering logic from the frontend to the backend for performance.
- **Case-Insensitive RBAC**: Updated middleware to handle `companyRole` in a case-insensitive manner, ensuring a consistent experience regardless of manual data entry casing.
- **Schema Hardening**: Updated `Task` model to include `location` and `companyName` fields for better search indexing and data persistence.

Why:
- Enable professional mentorship workflows where staff members (Mentors/PMs) can review student work with AI-assisted integrity checks.
- Optimize platform performance for large datasets using industry-standard pagination and server-side filtering.
- Standardize role-based access control (RBAC) to be more resilient to minor data entry variations.

## 2026-05-03 - Ultra-Realistic Full Workflow Seeding
8: 
9: - **Unified Seeding (`seed.js`)**: Consolidated multiple seed scripts into one master workflow simulation.
10: - **Dynamic Leaderboard**: Populated leaderboard with 23 authentic Egyptian student profiles, ensuring Ahmed Sameh holds the top spot (50 completed tasks).
11: - **Full Profile Coverage**: Added comprehensive mock data for `Experience`, `Education`, `Certifications`, `Courses`, `Languages`, `Military`, and `Volunteering`.
12: - **Big Project Integration**: Seeded high-scale enterprise projects with realistic recruiting/active states.
13: - **Mixed Workflow Statuses**: Simulated a realistic pipeline with `Approved`, `Pending`, `Rejected`, and `Submitted` task states.
14: - **Communications & Social**: Seeded mock `Conversations`, `Messages`, and `Posts` (for both students and companies).
15: - **Login Security Fix**: Resolved a critical double-hashing bug in the seed script that was preventing logins with seeded accounts.
16: - **Frontend Realism**: Wired the student Events Calendar to the backend API, removing all hardcoded frontend mock data.
17: - **UI Polishing**: Removed all mock profile images to ensure a clean, placeholder-free user experience.
18: 
19: Why:
20: - Provide a production-ready demonstration environment with interconnected data.
21: - Ensure the platform's social and professional features (messaging, big projects) are fully functional out of the box.
22: - Fix critical authentication barriers for seeded accounts.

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
