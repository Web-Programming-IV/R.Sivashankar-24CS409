# Experiment 10: Deployment of MERN Application on Cloud

## Aim
To prepare, configure, and verify the Smart Library Management System for production cloud deployment using **MongoDB Atlas** (cloud database), **Render** (Node.js/Express/Socket.IO backend), and **Vercel** (React/Vite frontend).

## Theory
Deploying a MERN application separates its three tiers across managed cloud platforms:
- **Database (MongoDB Atlas):** Managed cloud MongoDB cluster accessed via a TLS connection string (`MONGO_URI` / `MONGODB_URI`) with IP access controls and authenticated users.
- **Backend (Render Web Service):** Runs `npm start` inside `backend/`, exposes REST + Socket.IO endpoints over HTTPS/WSS, and configures health monitoring via `/api/health`.
- **Frontend (Vercel):** Builds the Vite production bundle (`dist/`) and serves static assets globally over CDN with SPA rewrite rules (`vercel.json`) so client-side routes (`/admin/dashboard`, `/books`, etc.) resolve to `/index.html`.
- **Security:** Secrets (`MONGO_URI`, `JWT_SECRET`, optional `OPENAI_API_KEY`) live only in platform environment variables and `.env` is excluded via `.gitignore`.

## Algorithm
1. Exclude `.env`, `node_modules/`, `dist/`, and logs using root `.gitignore`.
2. Document required environment variables in `backend/.env.example` and `frontend/.env.example`.
3. Configure Render blueprint in `render.yaml` (`rootDir: backend`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/health`).
4. Configure Vercel SPA rewrites in `frontend/vercel.json`.
5. Update `frontend/src/api/client.js` and `frontend/src/context/SocketContext.jsx` to read `VITE_API_URL` and `VITE_SOCKET_URL`.
6. Verify production frontend build (`npm --prefix frontend run build`) and backend health check (`/api/health`).

## Procedure
1. **MongoDB Atlas:** Create a free M0 cluster, add a DB user, allow network access (`0.0.0.0/0` for demo), and copy the connection string.
2. **Render (Backend):**
   - Connect GitHub repository `https://github.com/Web-Programming-IV/R.Sivashankar-24CS409.git`.
   - Create a Web Service or Blueprint using `render.yaml` (`Root Directory`: `backend`).
   - Set env vars: `MONGO_URI` (or `MONGODB_URI`), `JWT_SECRET`, `FRONTEND_URL` (your Vercel URL), `ALLOW_ANY_EMAIL_LOGIN=false` (recommended for strict production).
3. **Vercel (Frontend):**
   - Import the GitHub repository with `Root Directory`: `frontend`.
   - Set env vars: `VITE_API_URL=https://<render-app>.onrender.com/api` and `VITE_SOCKET_URL=https://<render-app>.onrender.com`.
   - Deploy (`vercel.json` handles SPA routing automatically).

## Program
Snapshots included in `EXP 10/Source Code/config/`:
- `render.yaml` — Render backend deployment blueprint (`rootDir: backend`)
- `vercel.json` — Vercel SPA routing rewrites
- `backend.env.example` — Backend environment variable template
- `frontend.env.example` — Frontend environment variable template
- `gitignore` — Root `.gitignore` preventing `.env`, `node_modules/`, and `dist/` commits

## Execution
Verified locally:
- **Frontend production build (`npm --prefix frontend run build`):** **PASSED** (`dist/` compiled in `2.74s`, `0` build errors).
- **Backend health endpoint (`GET /api/health`):** **PASSED** (returns `status`, `database`, `isRealMongoDB`, `service`, `timestamp`).
- **Secrets audit:** Verified `backend/.env`, `node_modules/`, and `frontend/dist/` are ignored by Git.
- **Live Cloud Deployment Status:** *Not yet deployed live — requires user accounts/credentials for MongoDB Atlas, Render, and Vercel.*

## Output

### Live Backend Health Endpoint (`/api/health`)
![Backend /api/health JSON response](Output/exp10-api-health.png)

### Production Frontend Preview (`/admin/dashboard`)
![Production frontend preview](Output/exp10-production-preview.png)

## Result
The Smart Library Management System is configured, security-audited, and build-verified for cloud deployment on MongoDB Atlas, Render, and Vercel. Live cloud URLs can be recorded here once the user deploys via their own Render, Vercel, and Atlas accounts.

## Date of Submission
DD/MM/YYYY
