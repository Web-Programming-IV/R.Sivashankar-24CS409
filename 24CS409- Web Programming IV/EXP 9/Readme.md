# Experiment 9: Advanced Data Operations with MongoDB

## Title
Advanced Data Operations with MongoDB — Search, Filtering, Sorting, Pagination, Indexing & Aggregation Pipelines

## Aim
To implement advanced MongoDB query operations including regex search, multi-field filtering, dynamic sorting, `skip`/`limit` pagination, text indexing, and aggregation pipelines for library analytics and leaderboards.

## Algorithm
1. Add a MongoDB text index in `backend/models/Book.js` across `title`, `author`, `category`, `isbn`, and `tags`.
2. In `backend/controllers/bookController.js` (`getBooks`), combine sanitized regex `$or` search, category filter, availability filter (`$gt: 0` / `$lte: 0`), dynamic sort map (`newest`, `oldest`, `popular`, `title`, `author`), and `skip`/`limit` pagination returning pagination metadata.
3. In `backend/controllers/studentController.js`, apply search/department/year filters, pagination, and a `BorrowRecord.aggregate()` pipeline to compute active loans per student.
4. In `backend/routes/dashboardRoutes.js`, run MongoDB aggregation pipelines (`$match`, `$group`, `$sum`, `$cond`, `$sort`, `$year`, `$month`) for total/available copies, fines collected/pending, category distributions, and 6-month issue/return charts.

## Software Required
- MongoDB & Mongoose 8
- Express.js 4, React 19

## Program
Key files:
- `backend/models/Book.js` (text index & virtual `status`)
- `backend/controllers/bookController.js` (`getBooks` search, filter, sort, pagination)
- `backend/controllers/studentController.js` (filter + `BorrowRecord.aggregate`)
- `backend/routes/dashboardRoutes.js` (copy totals, fines, category & 6-month aggregations)

## Output
- `GET /api/books?page=1&limit=5&sort=title` — **PASSED** (`total=16, returned=5`)
- `GET /api/dashboard/admin` — **PASSED** (`titles=16, copies=63`)
- Screenshots folder: `EXP 9/Output/` (note: verified against `local-demo` mode; rerun against MongoDB Atlas or local `mongod` to verify native MongoDB aggregation execution).

## Result
Search, filtering, sorting, pagination, text indexing, and aggregation pipelines are implemented in the Smart Library backend and connected to the React UI.

## Date of Submission
DD/MM/YYYY
