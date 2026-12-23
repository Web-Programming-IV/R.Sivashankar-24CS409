# Experiment 3: Building the Frontend with React

## Title
Building the Frontend with React — Role-Based Dashboards, Book Catalog, QR Scanner & Analytics

## Aim
To build a responsive React 19 frontend using Vite, React Router v7, Context API state management, reusable UI components, Recharts visualizations, Light/Dark theme support, and role-specific dashboards for Admins and Students.

## Algorithm
1. Initialize the React 19 + Vite project in `frontend/` with `vite.config.js` proxying `/api` to the backend.
2. Configure routing in `frontend/src/App.jsx` with `ProtectedRoute` guards separating Admin, Student, and shared routes.
3. Build reusable components in `frontend/src/components/` (`Layout.jsx`, `BookCard.jsx`, `StatCard.jsx`, `ConfirmModal.jsx`, `EmptyState.jsx`, `GlobalSearchModal.jsx`, `LoadingSpinner.jsx`, `ProtectedRoute.jsx`).
4. Implement global state providers in `frontend/src/context/` (`AuthContext.jsx`, `SocketContext.jsx`, `ThemeContext.jsx`, `ToastContext.jsx`).
5. Create 15 feature pages in `frontend/src/pages/` including `AdminDashboard.jsx`, `StudentDashboard.jsx`, `BooksPage.jsx`, `BookDetailsPage.jsx`, `StudentsPage.jsx`, `CirculationPage.jsx`, `MyBooksPage.jsx`, `QRScannerPage.jsx`, `AIAssistantPage.jsx`, `NotificationsPage.jsx`, `RewardsPage.jsx`, `ReportsPage.jsx`, `ProfilePage.jsx`, `AdminLoginPage.jsx`, and `StudentLoginPage.jsx`.

## Software Required
- React 19, Vite 8, React Router v7
- Recharts 3, Lucide React, `qrcode.react`, `html5-qrcode`
- Node.js & npm

## Program
Run the frontend:
```bash
npm run dev:client
# Production build check:
npm run build:client
```

## Output
- Production build verified via `npm --prefix frontend run build` (`dist/` compiled cleanly).
- Screenshots folder: `EXP 3/Output/`

## Result
The responsive React frontend with role-based dashboards, interactive charts, QR scanning, and reusable components builds cleanly for production.

## Date of Submission
DD/MM/YYYY
