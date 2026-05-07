# CodeRelay HyperCube (Neon + Render + Vercel)

College competition platform supporting multiple task types:
- `coding` (Sphere Engine judged)
- `mcq`
- `text` (exact match)

Admin can create contests, activate one contest, approve teams, and add problems to the active contest.

## Stack
- Frontend: React + Vite (deploy on Vercel)
- Backend: Node.js + Express (deploy on Render)
- DB: Neon Postgres (`DATABASE_URL`)
- Code execution: Sphere Engine Compilers API v4

## Backend Setup
1. `cd backend && npm install`
2. Copy `backend/env.example` to `backend/.env` and fill:
- `DATABASE_URL`
- `JWT_SECRET`
- `SPHERE_ENGINE_URL`
- `SPHERE_ENGINE_ACCESS_TOKEN`
- `ADMIN_PASSWORD`
3. Run SQL from `backend/scripts/neon-schema.sql` in Neon SQL editor.
4. Seed first contest and sample problem:
- `node setup-competition.js`
5. Start backend:
- `npm start`

## Frontend Setup
1. `cd frontend && npm install`
2. Set `VITE_API_BASE_URL` in `frontend/.env`
3. Run `npm run dev`

## Admin Flow
1. Login with:
- team name: `admin`
- password: value of `ADMIN_PASSWORD`
2. Create contest.
3. Activate contest.
4. Approve teams.
5. Add problems to active contest.

## Scale Notes (500 students target)
- Neon connection pooling is already used via `pg` pool.
- Backend limits concurrent judging using an internal queue (`MAX_CONCURRENT_SUBMISSIONS`) to reduce crashes on free tier.
- For true multi-instance scaling, add Redis-backed queue + distributed rate limiter (recommended next step).
"# CodeRelay" 
