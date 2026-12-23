# Experiment 6: Connecting Frontend with Backend (Full-Stack Application)

## Title
Connecting Frontend with Backend — React, Axios, Express REST API & Live Dashboard

## Aim
To connect the React 19 frontend to the Express REST API through a shared Axios client with JWT interceptors, perform full CRUD operations on the book catalog, and display live analytics on the Admin Dashboard.

## Algorithm
1. Configure `frontend/src/api/client.js` with Axios `baseURL`, JWT `Authorization: Bearer` request interceptor, and `401` auto-redirect response interceptor.
2. In `frontend/vite.config.js`, proxy `/api` requests to `http://localhost:5000`.
3. In `frontend/src/pages/BooksPage.jsx`, fetch books (`GET /api/books`), create (`POST /api/books`), update (`PUT /api/books/:id`), and delete (`DELETE /api/books/:id`) with loading states, validation feedback, and toast notifications.
4. Load live totals, category breakdowns, and monthly trends from `GET /api/dashboard/admin` into `frontend/src/pages/AdminDashboard.jsx`.
5. Run `backend/tests/e2eWorkflowTest.js` (`npm run test:e2e`) and `npm run build:client` to verify end-to-end connectivity.

## Software Required
- React 19, Axios, Vite 8
- Express.js 4, Mongoose 8, Socket.IO
- Node.js & npm

## Program
Key files:
- `frontend/src/api/client.js`
- `frontend/src/pages/BooksPage.jsx`
- `frontend/src/pages/AdminDashboard.jsx`
- `backend/routes/bookRoutes.js`, `backend/controllers/bookController.js`
- `backend/routes/dashboardRoutes.js`

## Output
Genuine captured screenshots (copied from `screenshots/`):
- `Output/experiment-06-dashboard.png` — Admin Dashboard with live totals & charts
- `Output/experiment-06-books.png` — Book Catalog management view
- `Output/experiment-06-add-book.png` — Add-Book form

### Verified Run Results
- `npm --prefix frontend run build` — **PASSED** (`dist/` built in 2.74s)
- `node backend/tests/e2eWorkflowTest.js` — **19 passed, 0 failed** (verified in `local-demo` mode; real MongoDB `127.0.0.1:27017` is not running on this machine, reported accurately as `"database": "local-demo", "isRealMongoDB": false` by `/api/health`).

## Result
The React/Axios frontend communicates seamlessly with the Express REST API for full book CRUD and live dashboard analytics. Real MongoDB verification requires starting a local MongoDB service or configuring MongoDB Atlas in `backend/.env`.

## Date of Submission
DD/MM/YYYY
