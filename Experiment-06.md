# Experiment 6: Connecting Frontend with Backend

## Aim

Connect the existing React application to the Express REST API through Axios, use the existing Mongoose book model for database operations, and display live library information in the admin dashboard.

## Software Requirements

- Windows 10/11 and Visual Studio Code
- Node.js and npm
- MongoDB Community Server (local) or MongoDB Atlas
- Existing project dependencies: React, Axios, Express, Mongoose, and Socket.IO
- A web browser

## Algorithm

1. Load backend settings from `backend/.env`.
2. Connect Express to MongoDB with Mongoose. The backend exposes `/api/health` to report whether it is using MongoDB or Local Demo Mode.
3. Mount the existing book routes under `/api/books` and protect them with the existing authentication and admin-role middleware.
4. On the React book catalog page, use the shared Axios client to request the catalog and display the returned book documents.
5. For create, update, and delete actions, send the form data to the existing `POST`, `PUT`, and `DELETE` endpoints. Display loading states, validation/API errors, and success toasts.
6. Calculate dashboard totals and analytics from backend database queries. Book changes emit a Socket.IO dashboard refresh event so connected clients reload their metrics.

## Program

Experiment 6 reuses the project implementation; these are excerpts from the files already used by the running application.

### 1. Shared Axios client — `frontend/src/api/client.js`

```js
const API_BASE = import.meta.env.VITE_API_URL || "/api";

const axiosInstance = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
  timeout: 15000,
});

export const api = {
  get: (url, params) => apiRequest(url, { method: "GET", params }),
  post: (url, body) => apiRequest(url, { method: "POST", body }),
  put: (url, body) => apiRequest(url, { method: "PUT", body }),
  patch: (url, body) => apiRequest(url, { method: "PATCH", body }),
  delete: (url) => apiRequest(url, { method: "DELETE" }),
  downloadCsv,
};
```

The shared client adds the stored bearer token, applies the common API base URL, and converts network/server errors into messages used by the UI.

### 2. Book catalog operations — `frontend/src/pages/BooksPage.jsx`

```js
const data = await api.get(`/books?${params.toString()}`);
setBooks(data.books || []);

if (editingBook) {
  await api.put(`/books/${editingBook._id}`, form);
  toast.success("Book updated successfully!");
} else {
  await api.post("/books", form);
  toast.success("New book added with QR code!");
}

await api.delete(`/books/${deleteTarget._id}`);
toast.success(`Deleted "${deleteTarget.title}".`);
```

The page also validates required fields and quantity, shows loading/saving states, and reports request errors through the existing form error and toast components.

### 3. Existing Express book routes — `backend/routes/bookRoutes.js`

```js
router.get("/", authenticate, getBooks);
router.get("/:id", authenticate, getBookById);
router.post("/", authenticate, requireRole("admin"), createBook);
router.put("/:id", authenticate, requireRole("admin"), updateBook);
router.delete("/:id", authenticate, requireRole("admin"), deleteBook);
```

The controller in `backend/controllers/bookController.js` queries the Mongoose `Book` model, validates input and active loans, saves changes, and emits catalog/dashboard Socket.IO events. MongoDB connection setup is in `backend/config/db.js`.

### 4. Live dashboard

`backend/routes/dashboardRoutes.js` calculates totals, availability, circulation, fines, categories, and recently added/popular books from database queries. `frontend/src/pages/AdminDashboard.jsx` renders those results and listens for `dashboard:refresh` to reload them.

## Output

### Admin dashboard with live library totals

![Admin dashboard showing library totals and analytics](screenshots/experiment-06-dashboard.png)

### Book catalog

![Existing book catalog with search and management controls](screenshots/experiment-06-books.png)

### Add-book form

![Add-book form with validation-ready fields](screenshots/experiment-06-add-book.png)

### Verification performed

| Check | Result |
|---|---|
| React production build | Passed |
| Frontend → API through the Vite proxy | Passed |
| GET book list | Passed (16 books returned in Local Demo Mode) |
| POST new book | Passed |
| PUT book details | Passed |
| DELETE temporary test book | Passed; test record removed |
| Admin dashboard API | Passed (16 titles, 63 copies returned in Local Demo Mode) |
| MongoDB/Mongoose connectivity | Not verified: the configured local MongoDB endpoint refused the connection (`ECONNREFUSED 127.0.0.1:27017`); the Windows MongoDB service is not installed |
| `npm.cmd run lint` | Reports existing React hook/context lint errors across the repository; the production build succeeds |

**Important:** CRUD and dashboard checks above ran against the existing JSON-backed Local Demo Mode, not MongoDB. Confirm `/api/health` reports `"database":"mongodb"` before treating an experiment run as verified against MongoDB. Configure a reachable local MongoDB server or Atlas URI in `backend/.env` and retry.

## Result

The existing React/Axios and Express book CRUD flow and live dashboard were exercised successfully without duplicating features or changing the existing UI. MongoDB connectivity remains unverified in this environment because no MongoDB server is reachable. After starting/configuring MongoDB, rerun the steps below and verify the health endpoint reports `mongodb`.

## Run and Test in VS Code

1. Open the existing project directory containing the `backend` and `frontend` folders.
2. Configure MongoDB:
   - Copy `backend/.env.example` to `backend/.env`.
   - Set `MONGO_URI` (or `MONGODB_URI`) to a working MongoDB connection string. For a local server, use `mongodb://127.0.0.1:27017/smart_library`; for Atlas, use the connection string supplied by Atlas.
   - Set a private `JWT_SECRET`. Do not commit `.env`.
   - Set `ALLOW_LOCAL_FALLBACK=false` when you want startup to fail rather than silently use JSON persistence if MongoDB is unavailable.
   - Ensure the local MongoDB service is running, or that the Atlas user and network access settings permit the connection.
3. In VS Code Terminal 1, start the backend:

   ```powershell
   cd backend
   npm.cmd install
   npm.cmd run dev
   ```

   Check `http://localhost:5000/api/health`. For the MongoDB experiment, the response must contain `"database":"mongodb"`; `"local-demo"` means MongoDB did not connect.

4. In VS Code Terminal 2, start the frontend:

   ```powershell
   cd frontend
   npm.cmd install
   npm.cmd run dev
   ```

5. Open `http://localhost:5173`, go to **Admin Login**, and sign in. The seeded demo admin is `admin@smartlibrary.edu` / `admin123`; change demo credentials before production use.
6. Open **Books Catalog**. Confirm that existing books load, then add a temporary book using a unique ISBN. Edit its title or quantity and save; verify the success message and updated catalog entry. Delete only that temporary test book and confirm the success message.
7. Open **Dashboard** and confirm the totals, categories, and recent books reflect the database. With the admin session connected, a book create/update/delete should trigger the existing Socket.IO dashboard refresh.
8. For a final frontend build check, run `npm.cmd run build` in the `frontend` directory.
