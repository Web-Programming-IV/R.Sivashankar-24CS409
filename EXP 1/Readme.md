# Experiment 1: Introduction to MERN Stack

## Title
Introduction to MERN Stack — AI-Powered Smart Library Management System

## Aim
To understand the MERN (MongoDB, Express.js, React.js, Node.js) stack architecture, project folder organization, Vite + React 19 frontend setup, Node.js/Express backend server configuration, MongoDB/Mongoose connection setup, and the root monorepo workflow of the **Smart Library Management System**.

## Algorithm
1. Organize the project into separate `backend/` (Node.js + Express + Mongoose + Socket.IO) and `frontend/` (React 19 + Vite + Axios + Socket.IO Client) applications.
2. Configure environment variables via `backend/.env.example` and `frontend/.env.example` (keeping real `.env` files ignored via root `.gitignore`).
3. Create the Express HTTP server entry point (`backend/server.js`) with Helmet, CORS, Morgan logging, JSON body parsing, `/api/health`, and Socket.IO initialization.
4. Connect to MongoDB using Mongoose (`backend/config/db.js`) with clear separation between real MongoDB (`database: "mongodb"`, `isRealMongoDB: true`) and development fallback (`database: "local-demo"`).
5. Configure React 19 with Vite (`frontend/vite.config.js`), proxying `/api` requests to `http://localhost:5000`.
6. Provide unified root monorepo scripts (`package.json`) using `concurrently` to start both servers together (`npm run dev`).

## Software Required
- Node.js & npm
- MongoDB (Community Server or MongoDB Atlas)
- Express.js, Mongoose, React 19, Vite, Socket.IO
- Visual Studio Code & Web Browser

## Program
Key files in the live application:
- Root runner: `package.json` (`install:all`, `dev`, `dev:server`, `dev:client`, `build:client`, `seed`, `test:e2e`)
- Backend entry point: `backend/server.js`
- Database connector: `backend/config/db.js`
- Frontend entry point: `frontend/src/main.jsx`, `frontend/src/App.jsx`
- Environment templates: `backend/.env.example`, `frontend/.env.example`

```bash
npm run install:all
cp backend/.env.example backend/.env
npm run dev
```

## Output
- Frontend runs at `http://localhost:5173`
- Backend health check at `GET http://localhost:5000/api/health`
- Screenshots folder: `EXP 1/Output/` (place live capture screenshots here)

## Result
The modular MERN stack architecture for the Smart Library Management System is configured with unified monorepo scripts, clean `.gitignore`, environment templates, and separate frontend/backend applications.

## Date of Submission
DD/MM/YYYY
