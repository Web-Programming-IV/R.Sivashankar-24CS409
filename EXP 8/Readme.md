# Experiment 8: Integrating MongoDB with React for Data Display

## Aim
To integrate MongoDB (via Mongoose schemas and Express REST APIs) with the existing React 19 frontend to dynamically fetch and display book catalog entries, student records, circulation history, and library analytics with proper loading, empty, and error states.

## Theory
In a MERN stack application, React never connects directly to MongoDB. Instead:
1. **Mongoose ODM** defines structured document schemas (`Book`, `Student`, `Admin`, `BorrowRecord`, `Notification`, `Achievement`) and handles validation, virtual fields, and relationship population (`populate()`).
2. **Express REST APIs** expose JSON endpoints protected by JWT authentication.
3. **Axios** (`frontend/src/api/client.js`) fetches JSON documents from the backend, attaches the bearer token, and translates network/HTTP errors into user-readable messages.
4. **React components** manage `loading`, `error`, and `data` state cleanly using `LoadingSpinner`, `EmptyState`, inline error banners, and `ToastContext` notifications.

## Algorithm
1. Define Mongoose models inside `backend/models/` with typed fields, defaults, timestamps, and constraints.
2. Connect to MongoDB in `backend/config/db.js` (reporting `"database": "mongodb"` when MongoDB is connected, or `"database": "local-demo"` with `"isRealMongoDB": false` in local fallback mode).
3. Serve library records through REST endpoints (`/api/books`, `/api/books/:id`, `/api/students`, `/api/circulation`, `/api/dashboard/admin`, `/api/dashboard/student`).
4. In React pages (`BooksPage.jsx`, `BookDetailsPage.jsx`, `StudentsPage.jsx`), fetch records inside `useEffect`, display `LoadingSpinner` during fetches, handle failures via `toast.error` / error state, and render `EmptyState` when no records match.
5. Verify API data retrieval and UI rendering with both automated tests and live browser captures.

## Procedure
1. Ensure the backend is running (`npm run dev:server`) and check `GET http://localhost:5000/api/health`.
   - For native MongoDB, set a reachable `MONGO_URI` in `backend/.env` so `/api/health` returns `"isRealMongoDB": true`.
2. Start the frontend (`npm run dev:client`).
3. Log in as Admin (`admin@smartlibrary.edu` / `admin123`).
4. Open **Books Catalog** (`/books`) and **Students** (`/students`) to inspect dynamically fetched library records.
5. Run `npm run test:e2e` to verify all data endpoints.

## Program
Snapshots included in `EXP 8/Source Code/`:
- `backend/models/Book.js`, `Student.js`, `BorrowRecord.js` — Mongoose schemas
- `frontend/api/client.js` — Shared Axios client with JWT interceptor & error formatting
- `frontend/pages/BooksPage.jsx`, `BookDetailsPage.jsx`, `StudentsPage.jsx` — Dynamic data-display pages

## Execution
Verified via `node backend/tests/e2eWorkflowTest.js`:
- `GET /api/books paginated & sorted` — **PASS** (`total=16, returned=5`)
- `GET /api/dashboard/admin` — **PASS** (`titles=16, copies=63`)
- `GET /api/dashboard/student` — **PASS**
- `GET /api/students` — **PASS**
- `GET /api/circulation` — **PASS**
- `GET /api/notifications` — **PASS**
- Total E2E suite: **19 passed, 0 failed**

> **Database Note:** In this local Windows environment without a running `mongod` service at `127.0.0.1:27017`, the server ran honestly in `local-demo` mode (`isRealMongoDB: false`). The Mongoose models and MongoDB queries are fully implemented; configure a reachable local MongoDB server or MongoDB Atlas URI in `backend/.env` to verify against live MongoDB storage.

## Output

### Dynamic Book Catalog (`/books`)
![Dynamic Book Catalog displaying library records](Output/exp8-books-catalog.png)

### Dynamic Students Management Table (`/students`)
![Students Management table displaying records](Output/exp8-students-table.png)

## Result
The React frontend dynamically fetches and displays book catalog records, student tables, circulation data, and analytics through Express REST APIs with proper loading indicators, empty states, and error handling. All 19 E2E checks passed.

## Date of Submission
DD/MM/YYYY
