# AI-Powered Smart Library Management System (MERN Stack)

A full-stack, real-time **MERN** (MongoDB, Express.js, React 19, Node.js) Smart Library Management System built for college final-year project demonstration — covering REST APIs, JWT/bcrypt authentication, form validation, **Axios** frontend integration, **Socket.IO** real-time updates, advanced MongoDB operations (search, filter, sort, pagination, aggregation), QR code generation/scanning, AI Library Assistant, gamified reading rewards, and cloud deployment configs (**Vercel + Render + MongoDB Atlas**).

---

## Project Structure

```text
Smart-Library-Management-System/
├── render.yaml                      # Render deployment blueprint (backend)
├── backend/                         # Node.js + Express + Mongoose + Socket.IO API
│   ├── config/
│   │   ├── constants.js             # Fine rate, categories, badges, FAQs
│   │   ├── db.js                    # MongoDB connection (local or Atlas)
│   │   └── socket.js                # Socket.IO setup & room-based emitters
│   ├── controllers/                 # Request handlers & business logic
│   │   ├── bookController.js        # Books CRUD, pagination, QR lookup, CSV export
│   │   ├── circulationController.js # Issue/return, fines, renewal, live Socket.IO emits
│   │   └── studentController.js     # Student CRUD, pagination, history
│   ├── middleware/
│   │   ├── auth.js                  # JWT authenticate + role-based requireRole
│   │   └── errorHandler.js          # 404 + validation/duplicate/cast error handler
│   ├── models/                      # Mongoose schemas
│   │   ├── Admin.js
│   │   ├── Student.js
│   │   ├── Book.js
│   │   ├── BorrowRecord.js
│   │   ├── Notification.js
│   │   └── Achievement.js
│   ├── routes/                      # Express REST API routes
│   ├── utils/                       # QR PNG generator, fines/reminders, rewards, CSV
│   ├── seed.js                      # Auto-seeds realistic sample data on empty DB
│   ├── server.js                    # Express + HTTP + Socket.IO entry point
│   └── .env.example                 # Environment variables template
└── frontend/                        # React 19 + Vite + Axios + Socket.IO Client
    ├── vercel.json                  # Vercel SPA routing rewrites
    ├── .env.example                 # VITE_API_URL & VITE_SOCKET_URL template
    └── src/
        ├── api/client.js            # Axios instance with JWT interceptor & CSV download
        ├── context/                 # AuthContext, SocketContext, ThemeContext, ToastContext
        ├── components/              # Layout, GlobalSearchModal, BookCard, StatCard, Modals
        └── pages/                   # Login/Register, Dashboards, Books, Details+QR, Students,
                                     # Circulation, MyBooks, AI Assistant, QR Scanner,
                                     # Notifications, Rewards, Reports, Profile
```

---

## Mapping to All 10 College Experiments

| # | Experiment | Implementation in This Project |
|---|------------|-------------------------------|
| 1 | Introduction to MERN Stack | React 19 + Vite frontend, Node.js + Express backend, MongoDB + Mongoose database |
| 2 | REST APIs with Express & MongoDB | Full CRUD APIs under `/api/books`, `/api/students`, `/api/circulation`, `/api/notifications`, `/api/auth` |
| 3 | React Frontend | Modular reusable components, React Router v7, interactive Recharts, Light/Dark mode |
| 4 | JWT Authentication | `bcryptjs` password hashing, signed JWT tokens, protected routes, Admin/Student RBAC |
| 5 | Form Validation & Error Handling | Frontend + backend validation, Mongoose validators, centralized error middleware, toasts |
| 6 | Frontend & Backend Integration | Axios client (`src/api/client.js`) with interceptors connected to live Express APIs |
| 7 | Real-Time WebSockets | Socket.IO live updates: book availability, issue/return sync, new book notifications, dashboard refresh |
| 8 | MongoDB Data Display | Tables & cards displaying books, students, circulation history, notifications, leaderboard |
| 9 | Advanced MongoDB Operations | Regex search, category/availability filtering, sorting, `skip`/`limit` pagination, aggregation pipelines |
| 10 | Cloud Deployment | Ready for Vercel (`vercel.json`), Render (`render.yaml`), and MongoDB Atlas (`MONGODB_URI`) |

---

## REST API Documentation

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/admin/login` | Public | Admin login → returns JWT + profile |
| `POST` | `/api/auth/student/login` | Public | Student login (ID or email) → returns JWT |
| `POST` | `/api/auth/student/register` | Public | Student registration (hashed password) |
| `GET` | `/api/auth/me` | Auth | Current logged-in user |
| `PUT` | `/api/auth/profile` | Auth | Update profile, preferences, monthly goal |
| `PUT` | `/api/auth/change-password` | Auth | Change password with current password check |
| `GET` | `/api/dashboard/admin` | Admin | KPI stats, 6-month chart, category pie, activity |
| `GET` | `/api/dashboard/student` | Student | Loans, points, streak, recommendations, leaderboard |
| `GET` | `/api/books` | Auth | List books (`search`, `category`, `availability`, `sort`, `page`, `limit`) |
| `GET` | `/api/books/:id` | Auth | Book details + QR code + similar books |
| `GET` | `/api/books/lookup/qr?code=` | Auth | Lookup book via QR payload, Book ID, or ISBN |
| `GET` | `/api/books/export/csv` | Admin | Export full catalog to CSV |
| `POST` | `/api/books` | Admin | Add book (generates QR + emits Socket.IO event) |
| `PUT` | `/api/books/:id` | Admin | Update book (validates quantity + live Socket.IO) |
| `DELETE` | `/api/books/:id` | Admin | Delete book (blocks if copies are currently issued) |
| `GET` | `/api/students` | Admin | List students (`search`, `department`, `year`, `page`, `limit`) |
| `POST/PUT/DELETE` | `/api/students` | Admin | Manage student records |
| `GET` | `/api/students/me/history` | Student | Own current loans & returned history |
| `GET` | `/api/circulation` | Auth | List records (admin: all, student: own) |
| `POST` | `/api/circulation/issue` | Admin | Issue book (updates quantity + Socket.IO) |
| `POST` | `/api/circulation/:id/return` | Admin | Return book, calculate fine, award points/badges |
| `POST` | `/api/circulation/:id/pay-fine` | Admin | Mark late fine as paid |
| `POST` | `/api/circulation/:id/renew` | Auth | Renew active non-overdue loan (+7 days, max 2) |
| `POST` | `/api/circulation/sync-reminders` | Admin | Trigger due-soon & overdue notification sync |
| `POST` | `/api/ai/chat` | Auth | Smart Library Assistant (live MongoDB + optional OpenAI) |
| `GET` | `/api/recommendations` | Auth | Personalized, popular & recently added books |
| `GET` | `/api/notifications` | Auth | List notifications + unread count |
| `PATCH` | `/api/notifications/:id/read` | Auth | Mark single notification read |
| `PATCH` | `/api/notifications/read-all` | Auth | Mark all notifications read |
| `GET` | `/api/rewards/me` | Auth | Points, streak, monthly challenge, badges, leaderboard |
| `GET` | `/api/search` | Auth | Global search across books & students (admin) |

### Socket.IO Real-Time Events
- `book:created`, `book:updated`, `book:deleted` — live catalog & stock updates
- `circulation:issued`, `circulation:returned`, `circulation:renewed`, `circulation:fine_paid` — real-time circulation refresh
- `notification:new` — instant notification toast + unread badge increment
- `dashboard:refresh` — live Admin Dashboard KPI & chart refresh

---

## Database Setup & Running in VS Code

### Step 1: Configure MongoDB
- **Option A — MongoDB Atlas (Cloud, recommended):**
  1. Create a free M0 cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
  2. Add a database user and allow network access (`0.0.0.0/0` for development/demo).
  3. Copy the connection string into `backend/.env` as `MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/smart_library`.
- **Option B — Local MongoDB:**
  Install MongoDB Community Server and ensure it runs on `mongodb://127.0.0.1:27017` (default in `backend/.env`).

### Step 2: Run the Backend (Terminal 1 in VS Code)
```bash
cd Smart-Library-Management-System/backend
npm install
npm run dev
```
Starts on `http://localhost:5000` with Express + Socket.IO and automatically seeds sample data on first run.

### Step 3: Run the Frontend (Terminal 2 in VS Code)
```bash
cd Smart-Library-Management-System/frontend
npm install
npm run dev
```
Opens on `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5000`.

### Demo Login Credentials
- **Admin Portal** (`/login/admin`): `admin@smartlibrary.edu` / `admin123`
- **Student Portal** (`/login/student`): `aarav@student.edu` / `student123` (or `STU-2026-001`)

---

## Cloud Deployment Guide (Vercel + Render + MongoDB Atlas)

### 1. Deploy Backend on Render
1. Push the repository to GitHub (make sure `backend/.env` is **not** committed — it is in `.gitignore`).
2. On [render.com](https://render.com), choose **New → Web Service** (or **Blueprint** using `render.yaml`).
3. Set **Root Directory** to `Smart-Library-Management-System/backend`.
4. Build Command: `npm install` | Start Command: `npm start`.
5. Add Environment Variables:
   - `MONGODB_URI`: Your MongoDB Atlas connection string
   - `JWT_SECRET`: Strong random secret
   - `FRONTEND_URL`: Your deployed Vercel URL (e.g., `https://smart-library.vercel.app`)
   - *(Optional)* `OPENAI_API_KEY`: Server-side only key for hybrid AI fallback

### 2. Deploy Frontend on Vercel
1. On [vercel.com](https://vercel.com), import the GitHub repository.
2. Set **Root Directory** to `Smart-Library-Management-System/frontend`.
3. Add Environment Variables:
   - `VITE_API_URL`: `https://<your-render-service>.onrender.com/api`
   - `VITE_SOCKET_URL`: `https://<your-render-service>.onrender.com`
4. Deploy — `vercel.json` handles SPA routing automatically.
