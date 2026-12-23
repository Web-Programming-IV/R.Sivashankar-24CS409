/**
 * Experiment 9 — Advanced Data Operations Verification Test
 *
 * Exercises search, category filtering, availability filtering, sorting,
 * pagination, and dashboard aggregation endpoints against the running backend.
 */
const API_BASE = (process.env.API_BASE_URL || "http://localhost:5000/api").replace(/\/$/, "");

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
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  return { status: res.status, data: await res.json() };
}

async function main() {
  console.log(`\n=== EXP 9: Advanced Query & Aggregation Test (${API_BASE}) ===\n`);

  const health = await req("/health");
  console.log(`  Database mode: ${health.data.database} (isRealMongoDB=${Boolean(health.data.isRealMongoDB)})\n`);

  const login = await req("/auth/admin/login", {
    method: "POST",
    body: { email: "admin@smartlibrary.edu", password: "admin123" },
  });
  const token = login.data.token;

  // 1. Search
  const searchRes = await req("/books?search=clean", { token });
  record("Regex search (?search=clean)", searchRes.status === 200 && Array.isArray(searchRes.data.books), `matches=${searchRes.data.total}`);

  // 2. Category filter
  const catRes = await req("/books?category=Programming", { token });
  record("Category filter (?category=Programming)", catRes.status === 200, `matches=${catRes.data.total}`);

  // 3. Availability filter
  const availRes = await req("/books?availability=available", { token });
  record("Availability filter (?availability=available)", availRes.status === 200 && availRes.data.books.every((b) => b.availableQuantity > 0), `matches=${availRes.data.total}`);

  // 4. Sorting (title ascending)
  const sortRes = await req("/books?sort=title&limit=100", { token });
  const titles = (sortRes.data.books || []).map((b) => b.title);
  const isSorted = titles.every((t, i) => i === 0 || t.localeCompare(titles[i - 1]) >= 0);
  record("Sorting (?sort=title)", sortRes.status === 200 && isSorted, `first="${titles[0]}"`);

  // 5. Pagination
  const p1 = await req("/books?page=1&limit=5&sort=title", { token });
  const p2 = await req("/books?page=2&limit=5&sort=title", { token });
  const noOverlap = p1.data.books.every((b1) => !p2.data.books.some((b2) => b2._id === b1._id));
  record(
    "Pagination (page=1&limit=5 vs page=2&limit=5)",
    p1.status === 200 && p2.status === 200 && noOverlap,
    `p1=${p1.data.books.length}, p2=${p2.data.books.length}, totalPages=${p1.data.pagination?.totalPages}`
  );

  // 6. Aggregation stats via Admin Dashboard
  const dash = await req("/dashboard/admin", { token });
  const catDist = dash.data.categoryDistribution || [];
  const monthly = dash.data.monthlyStats || [];
  record(
    "Aggregation: category distribution & copy totals",
    dash.status === 200 && catDist.length > 0 && typeof dash.data.stats?.totalCopies === "number",
    `categories=${catDist.length}, totalCopies=${dash.data.stats?.totalCopies}, monthlyBuckets=${monthly.length}`
  );

  // 7. Global search endpoint
  const globalSearch = await req("/search?q=clean", { token });
  record(
    "Global search (/api/search?q=clean)",
    globalSearch.status === 200 && Array.isArray(globalSearch.data.books),
    `books=${globalSearch.data.books?.length}, students=${globalSearch.data.students?.length}`
  );

  console.log(`\n=== EXP 9 Summary: ${passed} passed, ${failed} failed ===\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("EXP 9 test failed:", err.message);
  process.exit(1);
});
