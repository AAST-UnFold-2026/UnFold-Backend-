# UnFold Backend

Express + MongoDB backend for the UnFold platform.

## Quick Start

1. Install dependencies:
   - `npm install`
2. Create local env file:
   - Copy `.env.example` to `.env`
3. Start development server:
   - `npm run dev`
4. Health check:
   - `GET /api/health`

## Scripts

- `npm run dev` - start with nodemon
- `npm start` - start with node
- `npm test` - run Jest coverage

## Environment Variables

Defined in `.env.example`:

- `PORT`
- `MONGODB_URI`
- `JWT_SECRET`
- `CORS_ORIGIN`
- `NODE_ENV`

## API Mount Points

- `/api/auth`
- `/api/users`
- `/api/profile`
- `/api/projects`
- `/api/health`

## Project Structure

- `server.js` - app bootstrap, middleware, route mounts, error handling
- `src/config/` - infrastructure config (`db.js`)
- `src/middleware/` - auth, upload, error middleware
- `src/modules/auth/` - authentication module
- `src/modules/user/` - profile/admin/user domain modules
- `src/modules/project/` - project CRUD module
- `docs/` - architecture and engineering standards

## Documentation Map

- Agent contract: `CLAUDE.md`
- Architecture: `docs/architecture.md`
- Standards: `docs/standards.md`
- History: `docs/history.md`
- API reference: `API_DOCUMENTATION.md`

## Notes

- Runtime may auto-shift port if requested port is occupied.
- Keep API response shapes stable for frontend compatibility.
- Do not commit `.env` or any secret material.
-How to start mongodb:
"/Users/mostafanasser/Desktop/Graduation Project/mongodb-bin/bin/mongod" --dbpath "/Users/mostafanasser/Desktop/Graduation Project/mongodb-data"

## Verification

1. Start backend: `npm run dev` in `UnFold-Backend-/`
2. Run seeds: `node seed.js`
   - *Note: All seeded users (students and companies) are created with the default password: `Unfold#2026`*
3. Start frontend: `npm run dev` in `UnFold/`
4. Log in as a student (e.g., `ahmed.sameh@unfold.dev`) → check **Leaderboard** (top 3 ranking) and **My Tasks** (mixed Approved/Pending/Rejected statuses).
5. Go to **Big Projects** → see enterprise projects with recruiting status and active team members.
6. Verify **Calendar** → events are now dynamic from the backend API.
7. Profile check → students have full data for **Volunteering**, **Certifications**, and **Courses**.
8. Verify **Messaging** → check inbox for seeded mock conversations.
