/**
 * Experiment 7 — Multi-Session Real-Time Socket.IO Verification Test
 *
 * Connects TWO independent Socket.IO sessions (Admin + Student), performs
 * live book create/update/delete actions via REST API, and verifies that
 * real-time events arrive on BOTH connected sessions without polling.
 */
import { io } from "../../frontend/node_modules/socket.io-client/build/esm/index.js";

const API_BASE = (process.env.API_BASE_URL || "http://localhost:5000/api").replace(/\/$/, "");
const SOCKET_URL = (process.env.SOCKET_URL || "http://localhost:5000").replace(/\/$/, "");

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

function waitForEvent(socket, eventName, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(eventName, handler);
      reject(new Error(`Timed out waiting for Socket.IO event "${eventName}"`));
    }, timeoutMs);
    const handler = (payload) => {
      clearTimeout(timer);
      socket.off(eventName, handler);
      resolve(payload);
    };
    socket.on(eventName, handler);
  });
}

function connectSocket(auth) {
  return new Promise((resolve, reject) => {
    const s = io(SOCKET_URL, { transports: ["websocket", "polling"], auth });
    const timer = setTimeout(() => reject(new Error("Socket connection timeout")), 5000);
    s.on("connect", () => {
      clearTimeout(timer);
      resolve(s);
    });
    s.on("connect_error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

async function main() {
  console.log(`\n=== EXP 7: Multi-Session Socket.IO Real-Time Test (${SOCKET_URL}) ===\n`);

  const adminLogin = await req("/auth/admin/login", {
    method: "POST",
    body: { email: "admin@smartlibrary.edu", password: "admin123" },
  });
  const studentLogin = await req("/auth/student/login", {
    method: "POST",
    body: { identifier: "aarav@student.edu", password: "student123" },
  });

  const adminToken = adminLogin.data.token;
  const adminSocket = await connectSocket({ userId: adminLogin.data.user.id, role: "admin" });
  const studentSocket = await connectSocket({ userId: studentLogin.data.user.id, role: "student" });

  record("Session A (Admin) connected", adminSocket.connected, `id=${adminSocket.id}`);
  record("Session B (Student) connected", studentSocket.connected, `id=${studentSocket.id}`);

  // Test 1: Create book triggers real-time book:created, dashboard:refresh & notification:new on Student session
  const createdEventPromise = waitForEvent(studentSocket, "book:created");
  const notifEventPromise = waitForEvent(studentSocket, "notification:new");
  const dashRefreshPromise = waitForEvent(adminSocket, "dashboard:refresh");

  const tempIsbn = `978-WS-${Date.now()}`;
  const created = await req("/books", {
    method: "POST",
    token: adminToken,
    body: {
      title: "Socket.IO Live Test Book",
      author: "Real-Time Verifier",
      isbn: tempIsbn,
      category: "Web Development",
      totalQuantity: 2,
      shelfLocation: "WS-101",
    },
  });
  const bookId = created.data.book?._id;
  record("Admin POST /api/books succeeded", created.status === 201 && Boolean(bookId), `id=${bookId}`);

  const createdEvt = await createdEventPromise;
  const notifEvt = await notifEventPromise;
  const dashEvt = await dashRefreshPromise;

  record("Student session received book:created", createdEvt?.book?.title === "Socket.IO Live Test Book");
  record("Student session received notification:new", Boolean(notifEvt?.title), `title="${notifEvt?.title}"`);
  record("Admin session received dashboard:refresh", dashEvt?.reason === "book_created");

  // Test 2: Update book triggers book:updated on Student session
  const updatedEventPromise = waitForEvent(studentSocket, "book:updated");
  await req(`/books/${bookId}`, {
    method: "PUT",
    token: adminToken,
    body: { totalQuantity: 5 },
  });
  const updatedEvt = await updatedEventPromise;
  record("Student session received book:updated", updatedEvt?.book?.totalQuantity === 5, "totalQuantity=5");

  // Test 3: Delete temp book triggers book:deleted on Student session
  const deletedEventPromise = waitForEvent(studentSocket, "book:deleted");
  await req(`/books/${bookId}`, { method: "DELETE", token: adminToken });
  const deletedEvt = await deletedEventPromise;
  record("Student session received book:deleted", deletedEvt?.bookId === bookId);

  adminSocket.disconnect();
  studentSocket.disconnect();

  console.log(`\n=== EXP 7 Summary: ${passed} passed, ${failed} failed ===\n`);
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("EXP 7 test failed:", err.message);
  process.exit(1);
});
