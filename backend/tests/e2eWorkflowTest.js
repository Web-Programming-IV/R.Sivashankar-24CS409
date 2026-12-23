/**
 * Automated End-to-End API Verification Suite
 * Smart Library Management System — 24CS409 Web Programming IV
 *
 * Usage:
 *   Start backend server on http://localhost:5000 (or set API_BASE_URL)
 *   npm run test:e2e
 */

const BASE = (process.env.API_BASE_URL || "http://localhost:5000/api").replace(/\/$/, "");

let passed = 0;
let failed = 0;

function record(name, ok, detail = "") {
  if (ok) {
    passed += 1;
    console.log(`  [PASS] ${name}${detail ? ` — ${detail}` : ""}`);
  } else {
    failed += 1;
    console.error(`  [FAIL] ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function req(path, { method = "GET", token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, data: json, headers: res.headers };
}

async function main() {
  console.log(`\n=== Smart Library E2E Test Suite (${BASE}) ===\n`);

  // 1. Health check
  const health = await req("/health");
  record(
    "EXP 1/2: GET /api/health",
    health.status === 200 && health.data.status === "ok",
    `database=${health.data.database}, isRealMongoDB=${Boolean(health.data.isRealMongoDB)}`
  );

  // 2. Unauthorized access guard
  const unauthBooks = await req("/books");
  record("EXP 4: Unauthenticated GET /api/books returns 401", unauthBooks.status === 401, `status=${unauthBooks.status}`);

  // 3. Admin Login
  const adminLogin = await req("/auth/admin/login", {
    method: "POST",
    body: { email: "admin@smartlibrary.edu", password: "admin123" },
  });
  const adminToken = adminLogin.data.token;
  record("EXP 4: Admin login returns JWT", adminLogin.status === 200 && Boolean(adminToken), `role=${adminLogin.data.user?.role}`);

  // 4. Student Login
  const studentLogin = await req("/auth/student/login", {
    method: "POST",
    body: { identifier: "aarav@student.edu", password: "student123" },
  });
  const studentToken = studentLogin.data.token;
  record("EXP 4: Student login returns JWT", studentLogin.status === 200 && Boolean(studentToken), `role=${studentLogin.data.user?.role}`);

  // 5. Auth Me
  const me = await req("/auth/me", { token: adminToken });
  record("EXP 4: GET /api/auth/me with admin token", me.status === 200 && me.data.user?.role === "admin");

  // 6. RBAC: student cannot create book
  const forbidden = await req("/books", {
    method: "POST",
    token: studentToken,
    body: { title: "Blocked", author: "None", isbn: "000-000", category: "Programming", totalQuantity: 1 },
  });
  record("EXP 4: RBAC student POST /api/books returns 403", forbidden.status === 403, `status=${forbidden.status}`);

  // 7. Validation check on book creation
  const invalidBook = await req("/books", {
    method: "POST",
    token: adminToken,
    body: { title: "", author: "", isbn: "", category: "" },
  });
  record(
    "EXP 5: Validation rejects empty book payload",
    invalidBook.status === 422 || invalidBook.status === 400,
    `status=${invalidBook.status}, message="${invalidBook.data.message}"`
  );

  // 8. Admin Register validation (also verifies phone ReferenceError fix)
  const invalidAdminReg = await req("/auth/admin/register", {
    method: "POST",
    body: { name: "Test Admin", email: "bad-email", password: "123", phone: "abc" },
  });
  record(
    "EXP 5: Admin register validation handles invalid phone/email cleanly",
    invalidAdminReg.status === 422 || invalidAdminReg.status === 400,
    `status=${invalidAdminReg.status}`
  );

  // 9. GET Books with pagination, search & sort (EXP 8 & EXP 9)
  const listBooks = await req("/books?page=1&limit=5&sort=title", { token: adminToken });
  record(
    "EXP 8/9: GET /api/books paginated & sorted",
    listBooks.status === 200 && Array.isArray(listBooks.data.books),
    `total=${listBooks.data.total}, returned=${listBooks.data.books?.length}`
  );

  // 10. Book CRUD lifecycle (POST -> GET -> PUT -> DELETE)
  const testIsbn = `978-E2E-${Date.now()}`;
  const created = await req("/books", {
    method: "POST",
    token: adminToken,
    body: {
      title: "E2E Verification Book",
      author: "Automated Tester",
      isbn: testIsbn,
      category: "Software Engineering",
      publisher: "Test Press",
      publicationYear: 2026,
      totalQuantity: 3,
      shelfLocation: "T-001",
    },
  });
  const createdId = created.data.book?._id;
  record("EXP 2/6: POST /api/books creates book", created.status === 201 && Boolean(createdId), `id=${createdId}`);

  if (createdId) {
    const fetched = await req(`/books/${createdId}`, { token: adminToken });
    record("EXP 2: GET /api/books/:id returns created book", fetched.status === 200 && fetched.data.book?.isbn === testIsbn);

    const updated = await req(`/books/${createdId}`, {
      method: "PUT",
      token: adminToken,
      body: { title: "E2E Verification Book (Updated)", totalQuantity: 4 },
    });
    record(
      "EXP 2/6: PUT /api/books/:id updates book",
      updated.status === 200 && updated.data.book?.totalQuantity === 4
    );

    const deleted = await req(`/books/${createdId}`, { method: "DELETE", token: adminToken });
    record("EXP 2/6: DELETE /api/books/:id removes temp book", deleted.status === 200);
  }

  // 11. Admin Dashboard & MongoDB Aggregations
  const adminDash = await req("/dashboard/admin", { token: adminToken });
  record(
    "EXP 6/8/9: GET /api/dashboard/admin returns analytics",
    adminDash.status === 200 && typeof adminDash.data.stats?.totalBookTitles === "number",
    `titles=${adminDash.data.stats?.totalBookTitles}, copies=${adminDash.data.stats?.totalCopies}`
  );

  // 12. Student Dashboard
  const studentDash = await req("/dashboard/student", { token: studentToken });
  record("EXP 8: GET /api/dashboard/student succeeds", studentDash.status === 200);

  // 13. Students list (admin)
  const students = await req("/students", { token: adminToken });
  record("EXP 2/8: GET /api/students returns student list", students.status === 200 && Array.isArray(students.data.students));

  // 14. Circulation list
  const circulation = await req("/circulation", { token: adminToken });
  record("EXP 2/8: GET /api/circulation returns records", circulation.status === 200);

  // 15. Notifications
  const notifs = await req("/notifications", { token: adminToken });
  record("EXP 7/8: GET /api/notifications succeeds", notifs.status === 200);

  // 16. 404 Handler
  const notFoundRes = await req("/non-existent-endpoint-check", { token: adminToken });
  record("EXP 5: Unknown route returns 404", notFoundRes.status === 404, `status=${notFoundRes.status}`);

  console.log(`\n=== Summary: ${passed} passed, ${failed} failed ===\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("E2E test suite failed:", err.message);
  process.exit(1);
});
