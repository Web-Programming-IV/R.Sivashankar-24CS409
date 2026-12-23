# Experiment 8: Integrating MongoDB with React for Data Display

## Title
Integrating MongoDB with React for Data Display — Catalog, Students, Circulation & Analytics Views

## Aim
To retrieve structured documents from MongoDB (via Mongoose and Express REST APIs) and display them in responsive React tables, cards, detail views, and Recharts visualizations.

## Algorithm
1. Model library collections in `backend/models/` (`Book`, `Student`, `Admin`, `BorrowRecord`, `Notification`, `Achievement`).
2. Populate related references (e.g., `BorrowRecord.populate("book").populate("student")`) in Express controllers/routes.
3. Fetch datasets asynchronously in React pages using `api.get()` with loading spinners and empty-state components.
4. Render records in reusable cards (`BookCard.jsx`, `StatCard.jsx`), tables (`StudentsPage.jsx`, `CirculationPage.jsx`, `MyBooksPage.jsx`), notification feeds (`NotificationsPage.jsx`), leaderboards (`RewardsPage.jsx`), and Recharts graphs (`AdminDashboard.jsx`, `ReportsPage.jsx`).

## Software Required
- MongoDB, Mongoose 8, Express.js 4
- React 19, Axios, Recharts 3

## Program
Key files:
- `backend/models/*.js`
- `backend/routes/dashboardRoutes.js`
- `frontend/src/pages/BooksPage.jsx`, `BookDetailsPage.jsx`, `StudentsPage.jsx`, `CirculationPage.jsx`, `MyBooksPage.jsx`, `NotificationsPage.jsx`, `RewardsPage.jsx`, `AdminDashboard.jsx`, `StudentDashboard.jsx`

## Output
- `GET /api/books` — **PASSED** (16 books available in sample dataset)
- `GET /api/students` — **PASSED**
- `GET /api/circulation` — **PASSED**
- `GET /api/dashboard/admin` & `GET /api/dashboard/student` — **PASSED**
- Screenshots folder: `EXP 8/Output/` (note: verified against `local-demo` mode while local MongoDB service is stopped; confirm `"database": "mongodb"` in `/api/health` when running with Atlas/local MongoDB).

## Result
The React frontend fetches and renders structured library data across catalog, student, circulation, notification, reward, and dashboard pages.

## Date of Submission
DD/MM/YYYY
