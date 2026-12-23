# Experiment 2: Building REST APIs with Express.js and MongoDB

## Title
Building REST APIs with Express.js and MongoDB — Smart Library Books, Students & Circulation APIs

## Aim
To design, implement, and test modular RESTful APIs (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) using Express.js and Mongoose ODM connected to MongoDB for managing Books, Students, Circulation (Issue/Return/Renew/Fines), Notifications, Rewards, Search, and Recommendations.

## Algorithm
1. Define Mongoose schemas with validation and indexes inside `backend/models/` (`Admin.js`, `Student.js`, `Book.js`, `BorrowRecord.js`, `Notification.js`, `Achievement.js`).
2. Implement domain controllers inside `backend/controllers/` (`bookController.js`, `studentController.js`, `circulationController.js`).
3. Create modular Express routers in `backend/routes/` mounted under `/api/*` in `backend/server.js`.
4. Add security and logging middleware (`helmet`, `morgan`, `cors`) plus centralized error handling (`backend/middleware/errorHandler.js`).
5. Provide an importable Postman collection (`backend/postman_collection.json`) and automated E2E test script (`backend/tests/e2eWorkflowTest.js`).

## Software Required
- Node.js & npm
- Express.js 4, Mongoose 8, Helmet, Morgan, CORS
- MongoDB (local or Atlas)
- Postman (or `npm run test:e2e`)

## Program
Key REST endpoints:

| Resource | Base Path | Supported Operations |
|---|---|---|
| Health | `/api/health` | `GET` |
| Auth | `/api/auth` | `POST /admin/login`, `POST /admin/register`, `POST /student/login`, `POST /student/register`, `GET /me`, `PUT /profile`, `PUT /change-password` |
| Dashboard | `/api/dashboard` | `GET /admin`, `GET /student` |
| Books | `/api/books` | `GET /`, `GET /:id`, `GET /meta/categories`, `GET /lookup/qr`, `GET /export/csv`, `POST /`, `PUT /:id`, `DELETE /:id` |
| Students | `/api/students` | `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`, `GET /me/history` |
| Circulation | `/api/circulation` | `GET /`, `POST /issue`, `POST /:id/return`, `POST /:id/renew`, `POST /:id/pay-fine`, `POST /sync-reminders` |
| Notifications | `/api/notifications` | `GET /`, `GET /unread-count`, `PATCH /:id/read`, `PATCH /read-all` |
| Rewards | `/api/rewards` | `GET /me` |
| Search & AI | `/api/search`, `/api/recommendations`, `/api/ai` | `GET /search`, `GET /recommendations`, `POST /ai/chat` |

## Output
- Postman collection: `backend/postman_collection.json`
- Automated API verification suite: `backend/tests/e2eWorkflowTest.js` (`npm run test:e2e`)
- Screenshots folder: `EXP 2/Output/`

## Result
Modular REST APIs covering full CRUD, analytics, CSV export, and QR lookup are implemented and documented with an importable Postman collection and automated verification script.

## Date of Submission
DD/MM/YYYY
