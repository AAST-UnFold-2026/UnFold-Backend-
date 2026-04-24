# CLAUDE.md - UnFold Backend HyperSaaS Standard

Purpose: enforce low-token, high-reliability AI execution for this backend.

## 1) Decision Order

1. Current user instruction
2. Security and data safety
3. This file
4. `docs/*`
5. Convenience

If conflict exists, follow higher priority and state trade-off.

## 2) Source-of-Truth Files

- Runtime wiring: `server.js`
- Auth and roles: `src/middleware/auth.js`
- Auth endpoints: `src/modules/auth/auth.routes.js`, `src/modules/auth/auth.controller.js`
- User role model: `src/modules/user/models/User.js`
- Student profile routes: `src/modules/user/routes/profile.routes.js`
- Admin routes: `src/modules/user/routes/admin.routes.js`
- Project routes: `src/modules/project/project.routes.js`
- Env contract: `.env.example`

Do not claim behavior that contradicts these files.

## 3) Architecture Boundaries

- Keep feature logic inside `src/modules/*`.
- Keep cross-cutting middleware in `src/middleware/*`.
- Keep DB connection logic in `src/config/*`.
- Keep route handlers thin; place business logic in controllers/services.
- Do not move files across modules unless requested.

## 4) Auth and Role Rules

- JWT is required for protected endpoints.
- `protect` must run before any `authorize(...)`.
- Preserve role checks unless user asks for policy changes.
- Current model enum includes: `student`, `professor`, `admin`, `company`.
- Never silently broaden access.

## 5) API Contract Rules

- Keep response shapes consistent for existing consumers.
- Use stable error envelopes (`error`, `message`) for failures.
- Do not introduce breaking field renames without explicit request.
- If contract changes are required, update docs in same task.

## 6) Security Rules

- Never log JWTs, passwords, secrets, or full PII.
- Never commit `.env` or secrets.
- Keep auth-sensitive logic server-side only.
- Validate/normalize user input before persistence.

## 7) Data and Persistence Rules

- Keep user-scoped writes constrained to authenticated `req.user`.
- Preserve ownership checks on update/delete operations.
- Avoid schema changes unless explicitly requested.
- If schema changes are made, document migration impact.

## 8) Performance and Reliability Rules

- Keep middleware lightweight and ordered correctly.
- Avoid blocking I/O in request path unless necessary.
- Ensure new endpoints return deterministic HTTP status codes.
- Keep startup behavior resilient (port fallback already exists in `server.js`).

## 9) Quality Gates

Before task completion:

1. Ensure changed paths are coherent with module boundaries.
2. Ensure auth and role behavior is not accidentally weakened.
3. Run available checks when relevant (`npm test`).
4. Update docs when behavior/contracts change.
5. Keep diffs focused and minimal.

Note: lint/build scripts are not yet standardized; do not invent fake checks.

## 10) Git Safety

- No destructive git operations unless explicitly requested.
- Do not revert unrelated local changes.
- If unexpected concurrent edits appear, stop and ask.

## 11) Execution Protocol

1. Identify target module and boundary.
2. Reuse existing patterns.
3. Implement minimal complete fix.
4. Verify behavior and contracts.
5. Report concise outcome + residual risk.

## 12) Docs Map

- Architecture: `docs/architecture.md`
- Engineering standards: `docs/standards.md`
- Change log: `docs/history.md`
- API surface: `API_DOCUMENTATION.md`
