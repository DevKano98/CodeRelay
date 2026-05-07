# CodeRelay HyperCube: Scalable Migration Plan

## Current Reality (from codebase scan)
- Backend is Node/Express.
- Execution is wired to Sphere Engine (`backend/services/sphereEngine.js`).
- Data layer is now PostgreSQL-ready via `DATABASE_URL` in `backend/services/neon.js`.
- Judge0 Docker compose exists but is optional if using Sphere Engine API.

## What was fixed now
- Added JWT protection to contest, submission, and admin routes.
- Fixed runtime crash in submissions route (missing DB service import).
- Fixed auth mismatch (`teamName` + password from frontend) and removed brittle external auth dependency for team login.
- Locked all admin routes behind admin guard.
- Reworked DB service internals to direct PostgreSQL queries so Neon can be used immediately.

## Neon migration steps
1. Create a Neon project and copy connection string.
2. Set `DATABASE_URL` in backend `.env`.
3. Run schema SQL from `backend/scripts/neon-schema.sql` on Neon.
4. Start backend and verify `GET /health`.

## Scalable architecture for college competitions
- Frontend: Vercel/Netlify static hosting.
- Backend API: Render/Fly.io container hosting with autosleep-aware health checks.
- Database: Neon Postgres (branching + pooled connection string).
- Cache/rate-limit store: Upstash Redis (free tier) for distributed limiter and queue state.
- Code execution: Sphere Engine Compilers API v4.

## Next high-priority work (not yet implemented)
- Replace in-memory/API-node-local rate limiting with Redis-backed store for multi-instance scaling.
- Add background queue for submissions (BullMQ/Redis) so API does not block on compiler polling.
- Add idempotency keys for submission requests.
- Add contest templates: ICPC style, LeetCode style, Kaggle-style scored tracks, college custom modes.
- Add audit logs + anti-cheat event stream (rapid resubmits, suspicious identical code windows).
