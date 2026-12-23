# Experiment 9: Advanced Data Operations with MongoDB

## Aim
To implement and verify advanced MongoDB data operations—including regex searching, multi-field filtering, dynamic sorting, `skip`/`limit` pagination, text indexing, and aggregation pipelines—in the Smart Library Management System.

## Theory
Production web applications require more than simple `find()` queries:
- **Search & Text Indexes:** Case-insensitive regex `$or` queries and compound text indexes (`title`, `author`, `category`, `isbn`, `tags`) allow fast keyword discovery.
- **Filtering:** Combining conditions on `category`, `department`, `year`, and numeric comparisons (`$gt: 0`, `$lte: 0`) narrows large collections.
- **Sorting:** Mapping query parameters (`newest`, `oldest`, `popular`, `title`, `author`) to structured sort objects orders results deterministically.
- **Pagination:** Using `.skip((page - 1) * limit).limit(limit)` alongside `countDocuments()` returns bounded slices plus pagination metadata (`currentPage`, `totalPages`, `totalItems`, `hasNextPage`, `hasPrevPage`).
- **Aggregation Pipelines:** Multi-stage pipelines (`$match`, `$group`, `$sum`, `$cond`, `$sort`, `$year`, `$month`) compute analytics directly on the database server.

## Algorithm
1. Define a compound text index in `backend/models/Book.js` across `title`, `author`, `category`, `isbn`, and `tags`.
2. In `backend/controllers/bookController.js` (`getBooks`), parse `search`, `category`, `availability`, `sort`, `page`, and `limit` query parameters to build the MongoDB filter, sort map, and paginated query.
3. In `backend/controllers/studentController.js`, apply search/department/year filters, pagination, and a `BorrowRecord.aggregate()` pipeline to attach active loan counts per student.
4. In `backend/routes/dashboardRoutes.js`, execute aggregation pipelines for total/available copies, fines collected/pending, category-wise distribution, and 6-month issue/return statistics.
5. In `backend/routes/searchRoutes.js`, expose `/api/search` for global cross-collection search across books and students (admin).
6. Connect UI filter controls, sort dropdowns, pagination buttons, and Recharts visualizations to these APIs.

## Procedure
1. Start the backend server (`npm run dev:server`) and frontend (`npm run dev:client`).
2. Run the dedicated Experiment 9 verification suite:
   ```bash
   node backend/tests/exp9QueriesTest.js
   ```
3. In the browser, open **Books Catalog** (`/books`), apply a category filter (e.g., `Programming`) and sort order (`Title (A-Z)`), and inspect the updated count and pagination.
4. Open **Reports & Export** (`/reports`) and **Dashboard** (`/admin/dashboard`) to inspect aggregated statistics.

## Program
Snapshots included in `EXP 9/Source Code/`:
- `backend/controllers/bookController.js` — Search, filter, sort, and pagination logic
- `backend/controllers/studentController.js` — Filtered student list with `BorrowRecord.aggregate()`
- `backend/routes/dashboardRoutes.js` — Multi-stage aggregation pipelines for KPIs, categories, fines, and monthly trends
- `backend/routes/searchRoutes.js` — Global search endpoint
- `backend/tests/exp9QueriesTest.js` — Automated verification script

## Execution
Verified live via `node backend/tests/exp9QueriesTest.js`:

```text
=== EXP 9: Advanced Query & Aggregation Test (http://localhost:5000/api) ===

  Database mode: local-demo (isRealMongoDB=false)

  [PASS] Regex search (?search=clean) — matches=1
  [PASS] Category filter (?category=Programming) — matches=2
  [PASS] Availability filter (?availability=available) — matches=15
  [PASS] Sorting (?sort=title) — first="Atomic Habits"
  [PASS] Pagination (page=1&limit=5 vs page=2&limit=5) — p1=5, p2=5, totalPages=4
  [PASS] Aggregation: category distribution & copy totals — categories=11, totalCopies=63, monthlyBuckets=6
  [PASS] Global search (/api/search?q=clean) — books=1, students=0

=== EXP 9 Summary: 7 passed, 0 failed ===
```

> **Database Note:** Test outputs above ran in `local-demo` mode because no local `mongod` service is installed on this Windows host. Connect MongoDB Atlas or a local MongoDB instance via `MONGO_URI` in `backend/.env` to execute the same Mongoose pipelines natively on MongoDB.

## Output

### Filtered & Sorted Book Catalog (`Programming` + `Title A-Z`)
![Filtered and sorted Book Catalog](Output/exp9-books-filtered.png)

### Aggregated Reports & Analytics Page (`/reports`)
![Reports and aggregated library analytics](Output/exp9-reports-analytics.png)

## Result
Search, category/availability filtering, sorting, non-overlapping pagination, global search, and aggregation pipelines were implemented and verified (**7/7** tests passed).

## Date of Submission
DD/MM/YYYY
