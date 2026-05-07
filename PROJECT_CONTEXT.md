# Project Context: CodeRelay HyperCube

## User Goal
Build a college-ready, customizable competition platform that:
- Uses **NeonDB** (PostgreSQL), not Supabase/Mongo.
- Uses **Node + Express** backend.
- Uses **Sphere Engine Compilers API v4** for coding evaluation.
- Is deployable with **Frontend on Vercel** and **Backend on Render (free tier)**.
- Supports multiple competition/task types and admin control.
- Targets stability for high student participation (around 500).

## What Was Requested
1. Remove Supabase usage and naming confusion.
2. Integrate NeonDB properly.
3. Make frontend very simple and remove useless files/folders.
4. Keep all core flows working.
5. Make system scalable/stable and customizable for different competition types.

## Current Architecture (After Refactor)
- Frontend: React + Vite (minimal UI)
- Backend: Express APIs with JWT auth
- Database: Neon Postgres via `pg` and `DATABASE_URL`
- Code execution: Sphere Engine API
- Submission load control: in-process concurrency queue

## Major Backend Changes Done
- Added Neon service:
  - `backend/services/neon.js`
- Added schema for Neon:
  - `backend/scripts/neon-schema.sql`
- Added submission concurrency limiter:
  - `backend/services/submissionQueue.js`
- Reworked routes to Neon service and active-contest model:
  - `backend/routes/auth.js`
  - `backend/routes/admin.js`
  - `backend/routes/contest.js`
  - `backend/routes/problems.js`
  - `backend/routes/submissions.js`
- Protected sensitive routes using JWT middleware.
- Added admin contest management APIs:
  - Create contest
  - List contests
  - Activate contest
- Added support for task types:
  - `coding`
  - `mcq`
  - `text`

## Frontend Simplification Done
- Replaced heavy/complex screens with minimal working pages:
  - `frontend/src/pages/Login.jsx`
  - `frontend/src/pages/Register.jsx`
  - `frontend/src/pages/Contest.jsx`
  - `frontend/src/pages/Admin.jsx`
- Simplified auth/session flow:
  - `frontend/src/context/AuthContext.jsx`
- Updated API client for new admin contest endpoints:
  - `frontend/src/services/api.jsx`
- Simplified styling:
  - `frontend/src/index.css`
- Removed extra/unused files:
  - Monaco editor component
  - old problem form component
  - asset leftovers
  - Tailwind config

## Legacy Removed
- Deleted Supabase service file and related legacy pieces.
- Deleted Mongoose models and old Mongo-based setup code.
- Updated setup script:
  - `setup-competition.js` now seeds Neon/active contest path.

## Docs Updated
- `README.md` rewritten for Neon + Render + Vercel + Sphere Engine flow.
- `SCALING_AND_MIGRATION.md` updated to Neon paths.

## Environment Requirements
Backend `.env` expects:
- `DATABASE_URL`
- `JWT_SECRET`
- `SPHERE_ENGINE_URL`
- `SPHERE_ENGINE_ACCESS_TOKEN`
- `ADMIN_PASSWORD`
- optional tuning:
  - `MAX_CONCURRENT_SUBMISSIONS`
  - `MAX_SUBMISSIONS_PER_MINUTE`
  - `DB_POOL_MAX`

## Current Constraints / Notes
- In-process queue improves stability but is **single-instance local memory**.
- For true multi-instance scale (stronger 500-student reliability), next step is:
  - Redis-backed distributed queue
  - Distributed rate limiting
  - Async worker pattern for submissions

## Validation Status
- Backend files passed `node --check`.
- Frontend build could not be fully validated in this sandbox due local process spawn permission issue (`EPERM`), not confirmed as application logic issue.

## Important File Index
- Backend entry: `backend/server.js`
- Neon DB service: `backend/services/neon.js`
- Judge integration: `backend/services/sphereEngine.js`
- Submission control: `backend/services/submissionQueue.js`
- Neon schema: `backend/scripts/neon-schema.sql`
- Frontend app: `frontend/src/App.jsx`
- Frontend API layer: `frontend/src/services/api.jsx`
- Root setup seed: `setup-competition.js`

