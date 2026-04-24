# UnFold Backend Engineering Standards

Concise operating rules for human and AI contributors.

## 1) Priority Rules

1. User instruction
2. Security and data safety
3. `CLAUDE.md`
4. `docs/*`
5. Convenience

## 2) API Standards

- Keep existing response contracts stable.
- Error responses should include `error` and `message`.
- Use correct status classes:
  - 2xx success
  - 4xx client/auth/validation issues
  - 5xx server faults
- Do not ship breaking contract changes without explicit approval.

## 3) Auth and Access Standards

- Protected routes must use `protect`.
- Role-restricted routes must use `authorize(...)` after `protect`.
- Do not expand role access silently.
- Ownership checks are required for user-scoped resource changes.

## 4) Security Standards

- Never log secrets, JWTs, passwords, or full PII.
- Never commit `.env` or credentials.
- Validate inputs before write operations.
- Keep authentication logic centralized in middleware and auth module.

## 5) Module and File Standards

- Keep routes, controllers, and models inside their module.
- Avoid cross-module coupling unless reusable behavior is extracted clearly.
- Keep route files declarative; keep business logic in controllers/services.

## 6) Testing and Quality

Current repository reality:

- Available script: `npm test`
- No standard lint script configured yet

Contribution rule:

- Run available checks relevant to your change.
- If checks are missing, state what was not verifiable.

## 7) Documentation Discipline

- Update docs in the same task when behavior or contracts change.
- Keep docs short, factual, and operational.
- Prefer checklists and constraints over long prose.
