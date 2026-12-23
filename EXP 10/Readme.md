# Experiment 10: Deployment of MERN Application on Cloud

## Title
Deployment of MERN Application on Cloud — Render (Backend), Vercel (Frontend) & MongoDB Atlas

## Aim
To prepare and configure the Smart Library Management System for cloud deployment using **MongoDB Atlas** (database), **Render** (Node.js/Express/Socket.IO backend), and **Vercel** (React/Vite frontend) with secure environment variables and SPA routing.

## Algorithm
1. Store all secrets and deployment URLs in environment variables documented by `backend/.env.example` and `frontend/.env.example` (never committing `.env` files).
2. Configure the Render deployment blueprint in root `render.yaml` (`rootDir: backend`, `buildCommand: npm install`, `startCommand: npm start`, `healthCheckPath: /api/health`).
3. Configure Vercel SPA routing in `frontend/vercel.json` so React Router client-side routes rewrite cleanly to `/index.html`.
4. Provision a MongoDB Atlas M0 cluster, whitelist network access, and set `MONGO_URI` (or `MONGODB_URI`), `JWT_SECRET`, and `FRONTEND_URL` on Render.
5. Set `VITE_API_URL` and `VITE_SOCKET_URL` on Vercel pointing to the deployed Render service URL.
6. Verify the deployed frontend production bundle locally via `npm run build:client`.

## Software Required
- GitHub Repository (`https://github.com/Web-Programming-IV/R.Sivashankar-24CS409.git`)
- MongoDB Atlas (cloud database)
- Render (backend hosting)
- Vercel (frontend hosting)

## Program
Key deployment configuration files:
- `render.yaml` — updated to `rootDir: backend` matching the flattened repository structure
- `frontend/vercel.json` — SPA rewrite configuration
- `backend/.env.example` & `frontend/.env.example` — environment variable templates
- `.gitignore` — excludes `.env`, `node_modules/`, `dist/`, `build/`, and logs

## Output
- Frontend production build (`npm --prefix frontend run build`) — **PASSED** (`dist/` built in 2.74s).
- `render.yaml`, `frontend/vercel.json`, and `.gitignore` verified ready for cloud deployment.
- **Live Cloud URLs:** *Pending user credentials/account connection on MongoDB Atlas, Render, and Vercel (not deployed from this environment).*

## Result
The Smart Library Management System is fully configured and build-verified for deployment on MongoDB Atlas, Render, and Vercel. Complete live deployment by connecting the GitHub repository and adding the required environment variables in Render and Vercel.

## Date of Submission
DD/MM/YYYY
