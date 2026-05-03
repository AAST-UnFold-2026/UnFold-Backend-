# UnFold Backend Architecture

This is the short source for system shape, request flow, and boundary rules.

## System Summary

- Stack: Node.js + Express + Mongoose
- Auth: JWT bearer token
- Entry: `server.js`
- Database: MongoDB via `src/config/db.js`
- API prefix: `/api/*`

## Route Mount Map

From `server.js`:

- `/api/auth` -> `src/modules/auth/auth.routes.js`
- `/api/users` -> `src/modules/user/routes/admin.routes.js`
- `/api/profile` -> `src/modules/user/routes/profile.routes.js`
- `/api/projects` -> `src/modules/project/project.routes.js`
- `/api/health` -> inline health handler

## Request Lifecycle

```mermaid
flowchart TD
  inboundReq[InboundRequest] --> appEntry[server.js]
  appEntry --> routeMatch[RouteMatch]
  routeMatch --> protectMW[protectMiddleware]
  protectMW --> authorizeMW[authorizeMiddlewareOptional]
  authorizeMW --> controllerFn[ControllerFunction]
  controllerFn --> mongoLayer[MongooseModelOps]
  mongoLayer --> jsonResp[JSONResponse]
  controllerFn --> errorMW[errorHandler]
```

## Auth and Role Enforcement

- **Cross-Module Operations**: Some operations, like user deletion, require cleanup across multiple modules. We use Mongoose middleware (pre-hooks) in models to handle these cascading deletes to maintain referential integrity.
- **Validation Philosophy**: We prioritize structural integrity over strict business rules in controllers where possible, allowing for flexible frontend onboarding (e.g., relaxed month validation in Military service).
- `protect` extracts and verifies bearer token and loads `req.user`.
- `authorize(...roles)` rejects disallowed roles with 403.
- `profile.routes.js` applies `protect` + `authorize('student')` globally.
- `admin.routes.js` currently enforces `authorize('admin')` on list endpoint only.

## Core Domain Modules

- `auth`: login/register/token-based identity
- `user`: profile, resume sections, admin user management, rank logic
- `project`: authenticated CRUD for projects

## Role Model (Current Code)

`User.role` enum currently allows:

- `student`
- `professor`
- `admin`
- `company`

Treat this as current backend truth unless intentionally changed.

## Known Runtime Notes

- CORS is currently `origin: true` in `server.js` (reflect origin).
- Startup uses port fallback if selected port is occupied.
- `.env.example` uses `PORT=5001`.
