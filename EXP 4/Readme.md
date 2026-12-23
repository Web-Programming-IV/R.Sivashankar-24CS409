# Experiment 4: User Authentication with JWT

## Title
User Authentication with JWT — Bcrypt Password Hashing, RBAC & Protected Routes

## Aim
To implement secure user registration, login authentication using `bcryptjs` password hashing, signed JWT tokens, role-based access control (`admin`, `student`), React `AuthContext` session persistence, and `ProtectedRoute` guards.

## Algorithm
1. Hash passwords securely using `bcryptjs` inside `Admin.js` and `Student.js` Mongoose models (`passwordHash` excluded from default queries via `select: false`).
2. Issue signed JWT tokens (`signToken`) on successful login/registration containing `{ id, role }`.
3. Verify `Authorization: Bearer <token>` headers in `backend/middleware/auth.js` (`authenticate`) and enforce role isolation via `requireRole(...roles)` returning HTTP `403`.
4. Store the session token in `frontend/src/api/client.js`, attach it automatically via Axios request interceptor, and clear it on `401` responses.
5. Manage user state and login/register/logout actions in `frontend/src/context/AuthContext.jsx` and guard routes in `frontend/src/components/ProtectedRoute.jsx`.

## Software Required
- `jsonwebtoken`, `bcryptjs`
- Express.js, React 19, Axios, React Router v7

## Program
Key files:
- `backend/middleware/auth.js` (`signToken`, `authenticate`, `requireRole`)
- `backend/routes/authRoutes.js` (admin/student login, register, `/me`, `/profile`, `/change-password`)
- `backend/models/Admin.js`, `backend/models/Student.js`
- `frontend/src/context/AuthContext.jsx`
- `frontend/src/components/ProtectedRoute.jsx`
- `frontend/src/pages/AdminLoginPage.jsx`, `frontend/src/pages/StudentLoginPage.jsx`

## Output
- Unauthenticated protected requests return HTTP `401`.
- Cross-role actions (e.g., student calling `POST /api/books`) return HTTP `403`.
- Screenshots folder: `EXP 4/Output/`

## Result
JWT-based authentication with bcrypt hashing and Admin/Student role-based access control protects both backend API routes and frontend pages.

## Date of Submission
DD/MM/YYYY
