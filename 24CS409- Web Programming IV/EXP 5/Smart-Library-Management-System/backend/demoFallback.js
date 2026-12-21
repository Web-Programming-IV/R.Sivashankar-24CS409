import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  BADGE_CATALOG,
  BOOK_CATEGORIES,
  DEFAULT_BORROW_DAYS,
  FINE_PER_DAY,
  LIBRARY_FAQS,
  MAX_ACTIVE_BORROWS,
  MAX_RENEWALS,
} from "./config/constants.js";
import { generateBookQRDataUrl, extractBookIdFromQR } from "./utils/qr.js";
import { booksToCsv } from "./utils/csv.js";
import { emitLibraryEvent, emitNotificationEvent } from "./config/socket.js";

const DATA_DIR = path.resolve(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "demo-db.json");

const newId = () => crypto.randomBytes(12).toString("hex");
const jwtSecret = () => process.env.JWT_SECRET || "smart_library_local_dev_secret_2026";
const signToken = (payload) => jwt.sign(payload, jwtSecret(), { expiresIn: process.env.JWT_EXPIRES_IN || "7d" });
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim());

function deriveNameFromEmail(email) {
  const local = String(email).split("@")[0] || "User";
  return (
    local
      .replace(/[._-]+/g, " ")
      .trim()
      .split(/\s+/)
      .map((p) => (p ? p[0].toUpperCase() + p.slice(1).toLowerCase() : ""))
      .join(" ") || "Library User"
  );
}

function coverSvg(title, subtitle, c1 = "#5b21b6", c2 = "#2563eb") {
  const safeT = String(title || "Book").replace(/[<>&'"]/g, "");
  const safeS = String(subtitle || "Library").replace(/[<>&'"]/g, "");
  const lines = safeT.length > 17 ? [safeT.slice(0, 17), safeT.slice(17, 34)] : [safeT, ""];
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='440' viewBox='0 0 320 440'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='${c1}'/><stop offset='100%' stop-color='${c2}'/></linearGradient></defs><rect width='320' height='440' rx='18' fill='url(%23g)'/><circle cx='270' cy='80' r='90' fill='rgba(255,255,255,0.08)'/><circle cx='40' cy='390' r='110' fill='rgba(255,255,255,0.06)'/><rect x='22' y='26' width='276' height='388' rx='12' fill='none' stroke='rgba(255,255,255,0.28)' stroke-width='2'/><text x='38' y='68' font-family='Inter,Arial,sans-serif' font-size='13' letter-spacing='2' fill='rgba(255,255,255,0.85)' font-weight='700'>SMART LIBRARY</text><text x='38' y='190' font-family='Inter,Arial,sans-serif' font-size='27' fill='white' font-weight='800'>${lines[0]}</text><text x='38' y='228' font-family='Inter,Arial,sans-serif' font-size='27' fill='white' font-weight='800'>${lines[1]}</text><rect x='38' y='342' width='205' height='36' rx='18' fill='rgba(255,255,255,0.22)'/><text x='54' y='365' font-family='Inter,Arial,sans-serif' font-size='13' fill='white' font-weight='600'>${safeS}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function calcFine(dueDate, refDate = new Date()) {
  const due = new Date(dueDate).setHours(0, 0, 0, 0);
  const ref = new Date(refDate).setHours(0, 0, 0, 0);
  const diff = ref - due;
  if (diff <= 0) return { overdueDays: 0, fineAmount: 0 };
  const overdueDays = Math.floor(diff / 86400000);
  return { overdueDays, fineAmount: overdueDays * FINE_PER_DAY };
}

function sanitize(doc, role) {
  if (!doc) return null;
  const copy = { ...doc };
  delete copy.passwordHash;
  return { ...copy, id: copy._id, ...(role ? { role } : {}) };
}

async function createSeedData() {
  const now = new Date();
  const daysAgo = (d) => new Date(now.getTime() - d * 86400000).toISOString();
  const daysAhead = (d) => new Date(now.getTime() + d * 86400000).toISOString();

  const adminHash = await bcrypt.hash("admin123", 10);
  const studentHash = await bcrypt.hash("student123", 10);

  const admins = [
    {
      _id: newId(),
      name: "Dr. Evelyn Harper",
      email: "admin@smartlibrary.edu",
      passwordHash: adminHash,
      role: "admin",
      designation: "Chief Librarian",
      lastLogin: null,
      createdAt: daysAgo(180),
    },
  ];

  const students = [
    {
      _id: newId(),
      studentId: "STU-2026-001",
      name: "Aarav Sharma",
      email: "aarav@student.edu",
      passwordHash: studentHash,
      role: "student",
      department: "Computer Science",
      year: "4th Year",
      phone: "9876543210",
      readingPreferences: ["Artificial Intelligence", "Programming", "Software Engineering"],
      readingPoints: 240,
      currentStreak: 4,
      longestStreak: 5,
      totalBooksReturned: 6,
      onTimeReturns: 5,
      monthlyGoal: 5,
      isActive: true,
      lastLogin: null,
      createdAt: daysAgo(160),
    },
    {
      _id: newId(),
      studentId: "STU-2026-002",
      name: "Priya Nair",
      email: "priya@student.edu",
      passwordHash: studentHash,
      role: "student",
      department: "Artificial Intelligence & DS",
      year: "3rd Year",
      phone: "9876543211",
      readingPreferences: ["Data Science", "Artificial Intelligence", "Database"],
      readingPoints: 310,
      currentStreak: 6,
      longestStreak: 6,
      totalBooksReturned: 8,
      onTimeReturns: 8,
      monthlyGoal: 6,
      isActive: true,
      lastLogin: null,
      createdAt: daysAgo(150),
    },
    {
      _id: newId(),
      studentId: "STU-2026-003",
      name: "Rohan Verma",
      email: "rohan@student.edu",
      passwordHash: studentHash,
      role: "student",
      department: "Information Technology",
      year: "2nd Year",
      phone: "9876543212",
      readingPreferences: ["Web Development", "Programming", "Cybersecurity"],
      readingPoints: 135,
      currentStreak: 2,
      longestStreak: 3,
      totalBooksReturned: 4,
      onTimeReturns: 3,
      monthlyGoal: 4,
      isActive: true,
      lastLogin: null,
      createdAt: daysAgo(130),
    },
    {
      _id: newId(),
      studentId: "STU-2026-004",
      name: "Ananya Patel",
      email: "ananya@student.edu",
      passwordHash: studentHash,
      role: "student",
      department: "Computer Science",
      year: "3rd Year",
      phone: "9876543213",
      readingPreferences: ["Software Engineering", "Self-Help", "Web Development"],
      readingPoints: 185,
      currentStreak: 3,
      longestStreak: 4,
      totalBooksReturned: 5,
      onTimeReturns: 4,
      monthlyGoal: 4,
      isActive: true,
      lastLogin: null,
      createdAt: daysAgo(120),
    },
    {
      _id: newId(),
      studentId: "STU-2026-005",
      name: "Karthik Reddy",
      email: "karthik@student.edu",
      passwordHash: studentHash,
      role: "student",
      department: "Electronics & Communication",
      year: "1st Year",
      phone: "9876543214",
      readingPreferences: ["Mathematics", "Operating Systems", "Computer Networks"],
      readingPoints: 65,
      currentStreak: 1,
      longestStreak: 2,
      totalBooksReturned: 2,
      onTimeReturns: 2,
      monthlyGoal: 3,
      isActive: true,
      lastLogin: null,
      createdAt: daysAgo(90),
    },
  ];

  const bookDefs = [
    ["BK-1001", "Java Programming", "James Gosling", "978-0-13-468599-1", "Programming", "Addison-Wesley", 2021, 640, "A-101", 5, 4, 24, "#5b21b6", "#2563eb", ["java", "oop", "programming"], "Comprehensive guide to modern Java fundamentals, OOP, collections, concurrency, and best practices."],
    ["BK-1002", "Database Management", "Raghu Ramakrishnan", "978-0-07-246563-1", "Database", "McGraw-Hill", 2020, 780, "B-204", 3, 0, 31, "#1d4ed8", "#0891b2", ["dbms", "sql", "relational"], "Classic textbook covering relational database design, SQL optimization, transactions, and storage internals."],
    ["BK-1003", "Web Development", "Jon Duckett", "978-1-11-800818-8", "Web Development", "Wiley", 2022, 512, "C-105", 4, 3, 28, "#6d28d9", "#ec4899", ["html", "css", "javascript"], "Visually rich guide to building responsive, accessible modern websites with HTML, CSS, and JavaScript."],
    ["BK-1004", "Python Basics", "Eric Matthes", "978-1-59-327928-8", "Programming", "No Starch Press", 2023, 544, "A-102", 6, 5, 35, "#4338ca", "#06b6d4", ["python", "beginner", "automation"], "Hands-on project-based introduction to Python covering data structures, APIs, and visualization."],
    ["BK-1005", "Clean Code", "Robert C. Martin", "978-0-13-235088-4", "Software Engineering", "Prentice Hall", 2019, 464, "A-210", 4, 3, 42, "#4f46e5", "#7c3aed", ["clean code", "agile", "refactoring"], "A handbook of agile software craftsmanship for writing readable, maintainable production code."],
    ["BK-1006", "Deep Learning Essentials", "Ian Goodfellow", "978-0-26-203561-3", "Artificial Intelligence", "MIT Press", 2022, 775, "D-301", 3, 2, 29, "#312e81", "#7c3aed", ["ai", "deep learning", "neural networks"], "Foundational textbook on neural networks, backpropagation, CNNs, RNNs, and generative modeling."],
    ["BK-1007", "Hands-On Machine Learning", "Aurelien Geron", "978-1-49-203264-9", "Artificial Intelligence", "O'Reilly Media", 2023, 856, "D-302", 4, 4, 33, "#5b21b6", "#3b82f6", ["machine learning", "ai", "tensorflow"], "Practical guide to building intelligent systems with Scikit-Learn, Keras, and TensorFlow."],
    ["BK-1008", "MongoDB in Action", "Kyle Banker", "978-1-61-729160-9", "Database", "Manning", 2021, 480, "B-209", 3, 3, 19, "#0f766e", "#2563eb", ["mongodb", "nosql", "mern"], "Detailed guide to document modeling, indexing, aggregation pipelines, and scaling MongoDB."],
    ["BK-1009", "Data Science from Scratch", "Joel Grus", "978-1-49-204113-9", "Data Science", "O'Reilly Media", 2022, 406, "D-112", 4, 3, 22, "#0369a1", "#6d28d9", ["data science", "python", "statistics"], "Learn core data science algorithms, probability, and visualization cleanly in Python."],
    ["BK-1010", "Computer Networking", "James Kurose", "978-0-13-359414-0", "Computer Networks", "Pearson", 2021, 864, "E-104", 4, 4, 17, "#1e40af", "#4f46e5", ["networking", "tcp/ip", "http"], "Top-down approach to computer networks covering HTTP, DNS, TCP/UDP, and routing."],
    ["BK-1011", "Operating System Concepts", "Abraham Silberschatz", "978-1-11-945633-9", "Operating Systems", "Wiley", 2020, 976, "E-208", 3, 2, 20, "#3730a3", "#0284c7", ["os", "threads", "memory"], "Essential concepts of scheduling, deadlocks, virtual memory, and file systems."],
    ["BK-1012", "Practical Cybersecurity", "William Stallings", "978-0-13-477280-6", "Cybersecurity", "Pearson", 2022, 620, "F-110", 3, 3, 16, "#1e1b4b", "#4338ca", ["cybersecurity", "encryption", "defense"], "Modern principles of network defense, applied cryptography, and secure architecture."],
    ["BK-1013", "Designing Data Systems", "Martin Kleppmann", "978-1-44-937332-0", "Software Engineering", "O'Reilly Media", 2023, 616, "A-215", 3, 3, 27, "#4c1d95", "#2563eb", ["distributed systems", "architecture"], "Deep dive into reliable, scalable, and maintainable distributed data-intensive applications."],
    ["BK-1014", "Discrete Mathematics", "Kenneth Rosen", "978-1-25-967651-2", "Mathematics", "McGraw-Hill", 2021, 912, "G-103", 5, 5, 15, "#5b21b6", "#0ea5e9", ["math", "logic", "graphs"], "Core mathematical foundations for CS: logic, proofs, recursion, graph theory, and probability."],
    ["BK-1015", "React Design Patterns", "Michele Bertoli", "978-1-78-646453-8", "Web Development", "Packt", 2024, 340, "C-109", 4, 4, 21, "#7c3aed", "#2563eb", ["react", "hooks", "ui"], "Practical patterns for scalable React components, hooks, state management, and performance."],
    ["BK-1016", "Atomic Habits", "James Clear", "978-0-73-521129-2", "Self-Help", "Avery", 2020, 320, "H-102", 5, 5, 38, "#6d28d9", "#c026d3", ["habits", "productivity", "focus"], "An actionable framework for building consistent study habits and compounding daily improvements."],
  ];

  const books = [];
  for (let i = 0; i < bookDefs.length; i += 1) {
    const [bookId, title, author, isbn, category, publisher, publicationYear, pages, shelfLocation, totalQuantity, availableQuantity, timesBorrowed, c1, c2, tags, description] = bookDefs[i];
    const b = {
      _id: newId(),
      bookId,
      title,
      author,
      isbn,
      category,
      publisher,
      publicationYear,
      pages,
      shelfLocation,
      totalQuantity,
      availableQuantity,
      timesBorrowed,
      tags,
      description,
      coverImage: coverSvg(title, category, c1, c2),
      qrCodeData: "",
      createdAt: daysAgo(160 - i * 8),
    };
    b.qrCodeData = await generateBookQRDataUrl(b);
    books.push(b);
  }

  const byBk = (code) => books.find((b) => b.bookId === code)?._id;
  const records = [
    { _id: newId(), recordId: "REC-5001", book: byBk("BK-1005"), student: students[0]._id, issueDate: daysAgo(155), dueDate: daysAgo(141), returnDate: daysAgo(143), status: "returned", fineAmount: 0, finePaid: true, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5002", book: byBk("BK-1004"), student: students[1]._id, issueDate: daysAgo(140), dueDate: daysAgo(126), returnDate: daysAgo(129), status: "returned", fineAmount: 0, finePaid: true, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5003", book: byBk("BK-1001"), student: students[2]._id, issueDate: daysAgo(125), dueDate: daysAgo(111), returnDate: daysAgo(108), status: "returned", fineAmount: 30, finePaid: true, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5004", book: byBk("BK-1006"), student: students[1]._id, issueDate: daysAgo(105), dueDate: daysAgo(91), returnDate: daysAgo(93), status: "returned", fineAmount: 0, finePaid: true, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5005", book: byBk("BK-1016"), student: students[3]._id, issueDate: daysAgo(95), dueDate: daysAgo(81), returnDate: daysAgo(82), status: "returned", fineAmount: 0, finePaid: true, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5006", book: byBk("BK-1003"), student: students[2]._id, issueDate: daysAgo(78), dueDate: daysAgo(64), returnDate: daysAgo(60), status: "returned", fineAmount: 40, finePaid: true, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5007", book: byBk("BK-1009"), student: students[1]._id, issueDate: daysAgo(65), dueDate: daysAgo(51), returnDate: daysAgo(53), status: "returned", fineAmount: 0, finePaid: true, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5008", book: byBk("BK-1013"), student: students[0]._id, issueDate: daysAgo(46), dueDate: daysAgo(32), returnDate: daysAgo(34), status: "returned", fineAmount: 0, finePaid: true, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5009", book: byBk("BK-1007"), student: students[1]._id, issueDate: daysAgo(40), dueDate: daysAgo(26), returnDate: daysAgo(27), status: "returned", fineAmount: 0, finePaid: true, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5010", book: byBk("BK-1014"), student: students[4]._id, issueDate: daysAgo(35), dueDate: daysAgo(21), returnDate: daysAgo(19), status: "returned", fineAmount: 20, finePaid: true, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5011", book: byBk("BK-1015"), student: students[3]._id, issueDate: daysAgo(22), dueDate: daysAgo(8), returnDate: daysAgo(10), status: "returned", fineAmount: 0, finePaid: true, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5012", book: byBk("BK-1001"), student: students[0]._id, issueDate: daysAgo(12), dueDate: daysAhead(2), returnDate: null, status: "borrowed", fineAmount: 0, finePaid: false, renewalCount: 0, notes: "Preparing for Java lab exam" },
    { _id: newId(), recordId: "REC-5013", book: byBk("BK-1002"), student: students[0]._id, issueDate: daysAgo(19), dueDate: daysAgo(5), returnDate: null, status: "overdue", fineAmount: 50, finePaid: false, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5014", book: byBk("BK-1002"), student: students[2]._id, issueDate: daysAgo(10), dueDate: daysAhead(4), returnDate: null, status: "borrowed", fineAmount: 0, finePaid: false, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5015", book: byBk("BK-1002"), student: students[3]._id, issueDate: daysAgo(16), dueDate: daysAgo(2), returnDate: null, status: "overdue", fineAmount: 20, finePaid: false, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5016", book: byBk("BK-1003"), student: students[2]._id, issueDate: daysAgo(6), dueDate: daysAhead(8), returnDate: null, status: "borrowed", fineAmount: 0, finePaid: false, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5017", book: byBk("BK-1004"), student: students[4]._id, issueDate: daysAgo(4), dueDate: daysAhead(10), returnDate: null, status: "borrowed", fineAmount: 0, finePaid: false, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5018", book: byBk("BK-1005"), student: students[3]._id, issueDate: daysAgo(11), dueDate: daysAhead(3), returnDate: null, status: "borrowed", fineAmount: 0, finePaid: false, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5019", book: byBk("BK-1006"), student: students[1]._id, issueDate: daysAgo(5), dueDate: daysAhead(9), returnDate: null, status: "borrowed", fineAmount: 0, finePaid: false, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5020", book: byBk("BK-1009"), student: students[1]._id, issueDate: daysAgo(3), dueDate: daysAhead(11), returnDate: null, status: "borrowed", fineAmount: 0, finePaid: false, renewalCount: 0, notes: "" },
    { _id: newId(), recordId: "REC-5021", book: byBk("BK-1011"), student: students[4]._id, issueDate: daysAgo(8), dueDate: daysAhead(6), returnDate: null, status: "borrowed", fineAmount: 0, finePaid: false, renewalCount: 0, notes: "" },
  ];

  const achievements = [];
  for (const s of students) {
    const distinctCategories = new Set(
      records.filter((r) => r.student === s._id).map((r) => books.find((b) => b._id === r.book)?.category).filter(Boolean)
    ).size;
    for (const badge of BADGE_CATALOG) {
      if (badge.check({ ...s, distinctCategories })) {
        achievements.push({
          _id: newId(),
          student: s._id,
          badgeCode: badge.code,
          title: badge.title,
          description: badge.description,
          icon: badge.icon,
          pointsAwarded: badge.points,
          earnedAt: daysAgo(12),
        });
      }
    }
  }

  const notifications = [
    {
      _id: newId(),
      recipientType: "all",
      student: null,
      title: "Welcome to Smart Library v2.1 (Local Demo Mode)",
      message: "Running with persistent local JSON storage — sign in with any email ID! Connect MONGODB_URI in backend/.env anytime to switch to MongoDB Atlas.",
      type: "system",
      isRead: false,
      relatedBook: null,
      createdAt: daysAgo(0),
    },
    {
      _id: newId(),
      recipientType: "admin",
      student: null,
      title: "Overdue Book Alert",
      message: "Aarav Sharma (STU-2026-001) has \"Database Management\" overdue by 5 day(s). Fine: ₹50.",
      type: "overdue",
      isRead: false,
      relatedBook: byBk("BK-1002"),
      createdAt: daysAgo(0),
    },
  ];

  return { admins, students, books, records, achievements, notifications };
}

let db = null;

function saveDb() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
}

async function loadDb() {
  if (fs.existsSync(DB_FILE)) {
    try {
      db = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
      return;
    } catch {
      // recreate if corrupted
    }
  }
  db = await createSeedData();
  saveDb();
}

function getBookSummary(b) {
  if (!b) return null;
  const copy = { ...b };
  delete copy.qrCodeData;
  return { ...copy, status: b.availableQuantity > 0 ? "Available" : "Issued" };
}

function populateRecord(r) {
  const b = db.books.find((x) => x._id === r.book);
  const s = db.students.find((x) => x._id === r.student);
  return {
    ...r,
    book: b ? { _id: b._id, bookId: b.bookId, title: b.title, author: b.author, isbn: b.isbn, category: b.category, coverImage: b.coverImage, shelfLocation: b.shelfLocation } : null,
    student: s ? { _id: s._id, studentId: s.studentId, name: s.name, department: s.department, year: s.year, email: s.email } : null,
  };
}

function buildLeaderboard(limit = 10) {
  return [...db.students]
    .filter((s) => s.isActive !== false)
    .sort((a, b) => b.readingPoints - a.readingPoints || b.totalBooksReturned - a.totalBooksReturned)
    .slice(0, limit)
    .map((s, idx) => ({
      ...sanitize(s, "student"),
      rank: idx + 1,
      badgeCount: db.achievements.filter((a) => a.student === s._id).length,
    }));
}

function pushNotification(notif) {
  const doc = { _id: newId(), isRead: false, relatedBook: null, student: null, createdAt: new Date().toISOString(), ...notif };
  db.notifications.unshift(doc);
  saveDb();
  emitNotificationEvent(doc);
  return doc;
}

function syncRemindersLocal() {
  const now = new Date();
  let overdueCount = 0;
  let dueSoonCount = 0;
  const threeDays = new Date(now.getTime() + 3 * 86400000);
  for (const r of db.records) {
    if (r.status === "returned") continue;
    const { overdueDays, fineAmount } = calcFine(r.dueDate, now);
    if (overdueDays > 0) {
      overdueCount += 1;
      r.status = "overdue";
      if (!r.finePaid) r.fineAmount = fineAmount;
    } else if (new Date(r.dueDate) <= threeDays && new Date(r.dueDate) >= now) {
      dueSoonCount += 1;
    }
  }
  saveDb();
  return { overdueCount, dueSoonCount, checked: db.records.filter((r) => r.status !== "returned").length };
}

export async function mountDemoFallbackRoutes(app) {
  await loadDb();

  const auth = (req, res, next) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;
    if (!token) return res.status(401).json({ message: "Authentication required. Please log in." });
    try {
      const decoded = jwt.verify(token, jwtSecret());
      if (decoded.role === "admin") {
        const a = db.admins.find((x) => x._id === decoded.id);
        if (!a) return res.status(401).json({ message: "Session expired." });
        req.user = sanitize(a, "admin");
        return next();
      }
      const s = db.students.find((x) => x._id === decoded.id);
      if (!s) return res.status(401).json({ message: "Session expired." });
      req.user = sanitize(s, "student");
      return next();
    } catch {
      return res.status(401).json({ message: "Invalid or expired token." });
    }
  };

  const requireRole = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied." });
    }
    next();
  };

  // Auth routes
  app.post("/api/auth/admin/login", async (req, res) => {
    const email = String(req.body.email || "").toLowerCase().trim();
    const password = String(req.body.password || "");
    if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
    if (!isEmail(email)) return res.status(400).json({ message: "Please enter a valid email address." });

    let admin = db.admins.find((a) => a.email === email);
    if (!admin) {
      if (password.length < 4) return res.status(400).json({ message: "Password must be at least 4 characters." });
      admin = {
        _id: newId(),
        name: deriveNameFromEmail(email),
        email,
        passwordHash: await bcrypt.hash(password, 10),
        role: "admin",
        designation: "Library Administrator",
        lastLogin: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      db.admins.push(admin);
      saveDb();
    } else {
      const ok = await bcrypt.compare(password, admin.passwordHash);
      if (!ok) return res.status(401).json({ message: "Incorrect password for this admin account." });
      admin.lastLogin = new Date().toISOString();
      saveDb();
    }
    res.json({ token: signToken({ id: admin._id, role: "admin" }), user: sanitize(admin, "admin") });
  });

  app.post("/api/auth/admin/register", async (req, res) => {
    const { name, email, password, designation } = req.body;
    const normalizedEmail = String(email || "").toLowerCase().trim();
    if (!name || !normalizedEmail || !password) {
      return res.status(400).json({ message: "Name, email, and password are required." });
    }
    if (!isEmail(normalizedEmail)) return res.status(400).json({ message: "Invalid email address." });
    if (String(password).length < 6) return res.status(400).json({ message: "Password must be at least 6 characters." });
    if (db.admins.some((a) => a.email === normalizedEmail)) {
      return res.status(409).json({ message: "An admin with this email already exists." });
    }
    const admin = {
      _id: newId(),
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 10),
      role: "admin",
      designation: designation ? String(designation).trim() : "Librarian",
      lastLogin: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    db.admins.push(admin);
    saveDb();
    res.status(201).json({ token: signToken({ id: admin._id, role: "admin" }), user: sanitize(admin, "admin") });
  });

  app.post("/api/auth/student/login", async (req, res) => {
    const loginValue = String(req.body.identifier || req.body.email || "").trim();
    const password = String(req.body.password || "");
    if (!loginValue || !password) return res.status(400).json({ message: "Email/Student ID and password are required." });

    const looksEmail = loginValue.includes("@");
    let student = db.students.find((s) =>
      looksEmail ? s.email === loginValue.toLowerCase() : s.studentId === loginValue.toUpperCase()
    );
    if (!student) {
      if (!isEmail(loginValue)) return res.status(401).json({ message: "Student ID not found. Enter a valid email ID to sign in." });
      if (password.length < 4) return res.status(400).json({ message: "Password must be at least 4 characters." });
      let num = 100 + db.students.length + 1;
      while (db.students.some((s) => s.studentId === `STU-2026-${num}`)) num += 1;
      student = {
        _id: newId(),
        studentId: `STU-2026-${num}`,
        name: deriveNameFromEmail(loginValue),
        email: loginValue.toLowerCase(),
        passwordHash: await bcrypt.hash(password, 10),
        role: "student",
        department: "Computer Science",
        year: "1st Year",
        phone: "",
        readingPreferences: ["Programming", "Artificial Intelligence"],
        readingPoints: 0,
        currentStreak: 0,
        longestStreak: 0,
        totalBooksReturned: 0,
        onTimeReturns: 0,
        monthlyGoal: 4,
        isActive: true,
        lastLogin: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      db.students.push(student);
      pushNotification({
        recipientType: "student",
        student: student._id,
        title: "Welcome to Smart Library!",
        message: `Your student account (${student.studentId}) was created. Explore books, scan QR codes, and ask the AI Assistant!`,
        type: "system",
      });
    } else {
      const ok = await bcrypt.compare(password, student.passwordHash);
      if (!ok) return res.status(401).json({ message: "Incorrect password for this student account." });
      student.lastLogin = new Date().toISOString();
      saveDb();
    }
    res.json({ token: signToken({ id: student._id, role: "student" }), user: sanitize(student, "student") });
  });

  app.post("/api/auth/student/register", async (req, res) => {
    const { studentId, name, email, password, department, year, phone, readingPreferences } = req.body;
    if (!studentId || !name || !email || !password || !department || !year) {
      return res.status(400).json({ message: "All required registration fields must be filled." });
    }
    if (!isEmail(email)) return res.status(400).json({ message: "Invalid email address." });
    if (String(password).length < 6) return res.status(400).json({ message: "Password must be at least 6 characters." });
    if (db.students.some((s) => s.email === email.toLowerCase() || s.studentId === studentId.toUpperCase())) {
      return res.status(409).json({ message: "A student with this email or Student ID already exists." });
    }
    const student = {
      _id: newId(),
      studentId: studentId.toUpperCase().trim(),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash: await bcrypt.hash(password, 10),
      role: "student",
      department,
      year,
      phone: phone || "",
      readingPreferences: Array.isArray(readingPreferences) ? readingPreferences : [],
      readingPoints: 0,
      currentStreak: 0,
      longestStreak: 0,
      totalBooksReturned: 0,
      onTimeReturns: 0,
      monthlyGoal: 4,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.students.push(student);
    saveDb();
    res.status(201).json({ token: signToken({ id: student._id, role: "student" }), user: sanitize(student, "student") });
  });

  app.get("/api/auth/me", auth, (req, res) => res.json({ user: req.user }));

  app.put("/api/auth/profile", auth, (req, res) => {
    if (req.user.role === "admin") {
      const a = db.admins.find((x) => x._id === req.user.id);
      if (req.body.name) a.name = req.body.name.trim();
      if (req.body.designation) a.designation = req.body.designation.trim();
      saveDb();
      return res.json({ user: sanitize(a, "admin") });
    }
    const s = db.students.find((x) => x._id === req.user.id);
    if (req.body.name) s.name = req.body.name.trim();
    if (req.body.department) s.department = req.body.department;
    if (req.body.year) s.year = req.body.year;
    if (req.body.phone !== undefined) s.phone = req.body.phone;
    if (Array.isArray(req.body.readingPreferences)) s.readingPreferences = req.body.readingPreferences;
    if (req.body.monthlyGoal) s.monthlyGoal = Math.max(1, Math.min(30, Number(req.body.monthlyGoal) || 4));
    saveDb();
    res.json({ user: sanitize(s, "student") });
  });

  app.put("/api/auth/change-password", auth, async (req, res) => {
    const list = req.user.role === "admin" ? db.admins : db.students;
    const acc = list.find((x) => x._id === req.user.id);
    const ok = await bcrypt.compare(req.body.currentPassword || "", acc.passwordHash);
    if (!ok) return res.status(401).json({ message: "Current password is incorrect." });
    if (String(req.body.newPassword || "").length < 6) return res.status(400).json({ message: "New password must be at least 6 characters." });
    acc.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
    saveDb();
    res.json({ message: "Password updated successfully." });
  });

  // Dashboards
  app.get("/api/dashboard/admin", auth, requireRole("admin"), (_req, res) => {
    syncRemindersLocal();
    const totalCopies = db.books.reduce((s, b) => s + b.totalQuantity, 0);
    const availableBooks = db.books.reduce((s, b) => s + b.availableQuantity, 0);
    const active = db.records.filter((r) => r.status !== "returned");
    const overdueBooks = active.filter((r) => r.status === "overdue").length;
    const totalFineCollected = db.records.filter((r) => r.finePaid).reduce((s, r) => s + (r.fineAmount || 0), 0);
    const pendingFineAmount = db.records.filter((r) => !r.finePaid).reduce((s, r) => s + (r.fineAmount || 0), 0);

    const catMap = {};
    for (const b of db.books) {
      if (!catMap[b.category]) catMap[b.category] = { category: b.category, titles: 0, copies: 0, available: 0 };
      catMap[b.category].titles += 1;
      catMap[b.category].copies += b.totalQuantity;
      catMap[b.category].available += b.availableQuantity;
    }

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const now = new Date();
    const monthlyStats = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const issued = db.records.filter((r) => {
        const rd = new Date(r.issueDate);
        return rd.getFullYear() === y && rd.getMonth() === m;
      }).length;
      const returned = db.records.filter((r) => {
        if (!r.returnDate) return false;
        const rd = new Date(r.returnDate);
        return rd.getFullYear() === y && rd.getMonth() === m;
      }).length;
      monthlyStats.push({ month: `${monthNames[m]} ${String(y).slice(2)}`, issued, returned });
    }

    res.json({
      stats: {
        totalBookTitles: db.books.length,
        totalCopies,
        availableBooks,
        issuedBooks: active.length,
        totalStudents: db.students.length,
        overdueBooks,
        totalFineCollected,
        pendingFineAmount,
        unreadNotifications: db.notifications.filter((n) => (n.recipientType === "admin" || n.recipientType === "all") && !n.isRead).length,
      },
      monthlyStats,
      categoryDistribution: Object.values(catMap).sort((a, b) => b.titles - a.titles),
      popularBooks: [...db.books].sort((a, b) => b.timesBorrowed - a.timesBorrowed).slice(0, 6).map(getBookSummary),
      recentlyAdded: [...db.books].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5).map(getBookSummary),
      recentActivity: [...db.records].sort((a, b) => new Date(b.issueDate) - new Date(a.issueDate)).slice(0, 6).map(populateRecord),
    });
  });

  app.get("/api/dashboard/student", auth, requireRole("student"), (req, res) => {
    syncRemindersLocal();
    const s = db.students.find((x) => x._id === req.user.id);
    const currentBorrowed = db.records.filter((r) => r.student === s._id && r.status !== "returned").map(populateRecord);
    const now = new Date();
    const returnedThisMonth = db.records.filter((r) => {
      if (r.student !== s._id || r.status !== "returned" || !r.returnDate) return false;
      const d = new Date(r.returnDate);
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    }).length;
    const achievements = db.achievements.filter((a) => a.student === s._id);
    const leaderboard = buildLeaderboard(5);
    const rank = buildLeaderboard(100).find((e) => e._id === s._id)?.rank || null;
    const prefs = new Set((s.readingPreferences || []).map((p) => p.toLowerCase()));
    const borrowedIds = new Set(currentBorrowed.map((r) => r.book?._id));
    const recommendedBooks = [...db.books]
      .filter((b) => !borrowedIds.has(b._id))
      .sort((a, b) => (prefs.has(b.category.toLowerCase()) ? 1 : 0) - (prefs.has(a.category.toLowerCase()) ? 1 : 0) || b.timesBorrowed - a.timesBorrowed)
      .slice(0, 6)
      .map(getBookSummary);

    res.json({
      student: sanitize(s, "student"),
      stats: {
        currentlyBorrowed: currentBorrowed.length,
        overdueCount: currentBorrowed.filter((r) => r.status === "overdue").length,
        totalBorrowedEver: db.records.filter((r) => r.student === s._id).length,
        totalBooksReturned: s.totalBooksReturned,
        readingPoints: s.readingPoints,
        currentStreak: s.currentStreak,
        badgeCount: achievements.length,
        pendingFines: db.records.filter((r) => r.student === s._id && !r.finePaid).reduce((sum, r) => sum + (r.fineAmount || 0), 0),
        monthlyGoal: s.monthlyGoal || 4,
        returnedThisMonth,
        rank,
        unreadNotifications: db.notifications.filter((n) => (n.student === s._id || n.recipientType === "all") && !n.isRead).length,
      },
      currentBorrowed,
      recommendedBooks,
      recentlyAdded: [...db.books].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4).map(getBookSummary),
      achievements,
      leaderboard,
    });
  });

  // Books
  app.get("/api/books/meta/categories", auth, (_req, res) => {
    const merged = Array.from(new Set([...BOOK_CATEGORIES, ...db.books.map((b) => b.category)])).sort();
    res.json({ categories: merged });
  });

  app.get("/api/books/export/csv", auth, requireRole("admin"), (_req, res) => {
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="smart-library-books.csv"');
    res.send(booksToCsv(db.books));
  });

  app.get("/api/books/lookup/qr", auth, async (req, res) => {
    const extracted = extractBookIdFromQR(req.query.code || "");
    const book = db.books.find((b) => b.bookId === extracted || b.isbn === String(req.query.code || "").trim() || b._id === extracted);
    if (!book) return res.status(404).json({ message: `No book found matching "${extracted}".` });
    if (!book.qrCodeData) {
      book.qrCodeData = await generateBookQRDataUrl(book);
      saveDb();
    }
    res.json({ book });
  });

  app.get("/api/books", auth, (req, res) => {
    const { search = "", category = "all", availability = "all", sort = "newest", page, limit } = req.query;
    let list = [...db.books];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((b) =>
        [b.title, b.author, b.isbn, b.bookId, b.category, ...(b.tags || [])].some((v) => String(v || "").toLowerCase().includes(q))
      );
    }
    if (category !== "all") list = list.filter((b) => b.category === category);
    if (availability === "available") list = list.filter((b) => b.availableQuantity > 0);
    if (availability === "unavailable" || availability === "issued") list = list.filter((b) => b.availableQuantity <= 0);

    if (sort === "popular") list.sort((a, b) => b.timesBorrowed - a.timesBorrowed);
    else if (sort === "title") list.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === "author") list.sort((a, b) => a.author.localeCompare(b.author));
    else list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const total = list.length;
    const hasPag = page !== undefined || limit !== undefined;
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = hasPag ? Math.min(100, Math.max(1, Number(limit) || 12)) : total || 1;
    const totalPages = hasPag ? Math.max(1, Math.ceil(total / pageSize)) : 1;
    const items = hasPag ? list.slice((currentPage - 1) * pageSize, currentPage * pageSize) : list;

    res.json({
      books: items.map(getBookSummary),
      total,
      pagination: { currentPage, limit: pageSize, totalPages, totalItems: total, hasNextPage: currentPage < totalPages, hasPrevPage: currentPage > 1 },
    });
  });

  app.get("/api/books/:id", auth, async (req, res) => {
    const id = req.params.id;
    const book = db.books.find((b) => b._id === id || b.bookId === String(id).toUpperCase());
    if (!book) return res.status(404).json({ message: "Book not found." });
    if (!book.qrCodeData) {
      book.qrCodeData = await generateBookQRDataUrl(book);
      saveDb();
    }
    const similarBooks = db.books.filter((b) => b._id !== book._id && (b.category === book.category || b.author === book.author)).slice(0, 4).map(getBookSummary);
    const activeBorrowCount = db.records.filter((r) => r.book === book._id && r.status !== "returned").length;
    res.json({ book, similarBooks, activeBorrowCount });
  });

  app.post("/api/books", auth, requireRole("admin"), async (req, res) => {
    const { title, author, isbn, category, bookId, totalQuantity, publisher, publicationYear, pages, shelfLocation, coverImage, description, tags } = req.body;
    if (!title || !author || !isbn || !category) return res.status(400).json({ message: "Title, author, ISBN, and category are required." });
    if (Number(totalQuantity) < 1) return res.status(400).json({ message: "Total quantity must be a positive number (at least 1)." });
    if (db.books.some((b) => b.isbn.toLowerCase() === String(isbn).trim().toLowerCase())) {
      return res.status(409).json({ message: `A book with ISBN "${String(isbn).trim()}" already exists.` });
    }
    let num = 1001 + db.books.length;
    while (db.books.some((b) => b.bookId === `BK-${num}`)) num += 1;
    const qty = Math.max(1, Number(totalQuantity) || 1);
    const book = {
      _id: newId(),
      bookId: bookId ? bookId.toUpperCase().trim() : `BK-${num}`,
      title: title.trim(),
      author: author.trim(),
      isbn: isbn.trim(),
      category: category.trim(),
      publisher: publisher || "Academic Press",
      publicationYear: Number(publicationYear) || new Date().getFullYear(),
      pages: Number(pages) || 300,
      shelfLocation: shelfLocation || "A-101",
      coverImage: coverImage?.trim() || coverSvg(title, category),
      description: description || "",
      tags: Array.isArray(tags) ? tags : String(tags || "").split(",").map((t) => t.trim()).filter(Boolean),
      totalQuantity: qty,
      availableQuantity: qty,
      timesBorrowed: 0,
      qrCodeData: "",
      createdAt: new Date().toISOString(),
    };
    book.qrCodeData = await generateBookQRDataUrl(book);
    db.books.unshift(book);
    saveDb();
    pushNotification({ recipientType: "all", title: "New Book Arrival!", message: `"${book.title}" by ${book.author} is now available.`, type: "new_book", relatedBook: book._id });
    emitLibraryEvent("book:created", { book: getBookSummary(book) });
    emitLibraryEvent("dashboard:refresh", { reason: "book_created" });
    res.status(201).json({ book, message: "Book added successfully." });
  });

  app.put("/api/books/:id", auth, requireRole("admin"), async (req, res) => {
    const book = db.books.find((b) => b._id === req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found." });
    if (req.body.totalQuantity !== undefined) {
      const issued = book.totalQuantity - book.availableQuantity;
      const newTotal = Math.max(1, Number(req.body.totalQuantity) || 1);
      if (newTotal < issued) return res.status(400).json({ message: `Cannot reduce below ${issued} currently issued copy/copies.` });
      book.totalQuantity = newTotal;
      book.availableQuantity = newTotal - issued;
    }
    ["title", "author", "isbn", "category", "publisher", "shelfLocation", "description"].forEach((k) => {
      if (req.body[k] !== undefined) book[k] = String(req.body[k]).trim();
    });
    if (req.body.coverImage !== undefined) book.coverImage = req.body.coverImage.trim() || coverSvg(book.title, book.category);
    if (req.body.tags !== undefined) book.tags = Array.isArray(req.body.tags) ? req.body.tags : String(req.body.tags).split(",").map((t) => t.trim()).filter(Boolean);
    book.qrCodeData = await generateBookQRDataUrl(book);
    saveDb();
    emitLibraryEvent("book:updated", { book: getBookSummary(book) });
    emitLibraryEvent("dashboard:refresh", { reason: "book_updated" });
    res.json({ book, message: "Book updated successfully." });
  });

  app.delete("/api/books/:id", auth, requireRole("admin"), (req, res) => {
    const idx = db.books.findIndex((b) => b._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: "Book not found." });
    if (db.records.some((r) => r.book === req.params.id && r.status !== "returned")) {
      return res.status(400).json({ message: "Cannot delete a book with active issued copies." });
    }
    const [removed] = db.books.splice(idx, 1);
    saveDb();
    emitLibraryEvent("book:deleted", { bookId: removed._id });
    emitLibraryEvent("dashboard:refresh", { reason: "book_deleted" });
    res.json({ message: `"${removed.title}" deleted successfully.` });
  });

  // Students
  app.get("/api/students", auth, requireRole("admin"), (req, res) => {
    const { search = "", department = "all", year = "all" } = req.query;
    let list = [...db.students];
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((s) => [s.name, s.studentId, s.email, s.department].some((v) => String(v || "").toLowerCase().includes(q)));
    }
    if (department !== "all") list = list.filter((s) => s.department === department);
    if (year !== "all") list = list.filter((s) => s.year === year);
    const enriched = list.map((s) => ({
      ...sanitize(s, "student"),
      activeBorrowedCount: db.records.filter((r) => r.student === s._id && r.status !== "returned").length,
    }));
    res.json({ students: enriched, total: enriched.length });
  });

  app.post("/api/students", auth, requireRole("admin"), async (req, res) => {
    const { studentId, name, email, password, department, year, phone, readingPreferences } = req.body;
    if (!studentId || !name || !email || !password || !department || !year) return res.status(400).json({ message: "Required fields missing." });
    const s = {
      _id: newId(),
      studentId: studentId.toUpperCase().trim(),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash: await bcrypt.hash(password, 10),
      role: "student",
      department,
      year,
      phone: phone || "",
      readingPreferences: Array.isArray(readingPreferences) ? readingPreferences : String(readingPreferences || "").split(",").map((p) => p.trim()).filter(Boolean),
      readingPoints: 0,
      currentStreak: 0,
      longestStreak: 0,
      totalBooksReturned: 0,
      onTimeReturns: 0,
      monthlyGoal: 4,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    db.students.unshift(s);
    saveDb();
    res.status(201).json({ student: sanitize(s, "student"), message: "Student created." });
  });

  app.get("/api/students/me/history", auth, requireRole("student"), (req, res) => {
    const records = db.records.filter((r) => r.student === req.user.id).sort((a, b) => new Date(b.issueDate) - new Date(a.issueDate)).map(populateRecord);
    res.json({
      records,
      currentBorrowed: records.filter((r) => r.status !== "returned"),
      returnedHistory: records.filter((r) => r.status === "returned"),
      achievements: db.achievements.filter((a) => a.student === req.user.id),
    });
  });

  app.get("/api/students/:id", auth, (req, res) => {
    const s = db.students.find((x) => x._id === req.params.id);
    if (!s) return res.status(404).json({ message: "Student not found." });
    const records = db.records.filter((r) => r.student === s._id).map(populateRecord);
    res.json({ student: sanitize(s, "student"), records, currentBorrowed: records.filter((r) => r.status !== "returned"), achievements: db.achievements.filter((a) => a.student === s._id) });
  });

  app.put("/api/students/:id", auth, requireRole("admin"), (req, res) => {
    const s = db.students.find((x) => x._id === req.params.id);
    if (!s) return res.status(404).json({ message: "Student not found." });
    ["name", "email", "department", "year", "phone"].forEach((k) => { if (req.body[k] !== undefined) s[k] = req.body[k]; });
    if (req.body.readingPreferences !== undefined) {
      s.readingPreferences = Array.isArray(req.body.readingPreferences) ? req.body.readingPreferences : String(req.body.readingPreferences).split(",").map((p) => p.trim()).filter(Boolean);
    }
    saveDb();
    res.json({ student: sanitize(s, "student"), message: "Student updated." });
  });

  app.delete("/api/students/:id", auth, requireRole("admin"), (req, res) => {
    const idx = db.students.findIndex((s) => s._id === req.params.id);
    if (idx === -1) return res.status(404).json({ message: "Student not found." });
    if (db.records.some((r) => r.student === req.params.id && r.status !== "returned")) {
      return res.status(400).json({ message: "Cannot delete student with active borrowed books." });
    }
    db.students.splice(idx, 1);
    saveDb();
    res.json({ message: "Student deleted." });
  });

  // Circulation
  app.get("/api/circulation", auth, (req, res) => {
    syncRemindersLocal();
    const { status = "all", search = "" } = req.query;
    let list = db.records.map(populateRecord);
    if (req.user.role === "student") list = list.filter((r) => r.student?._id === req.user.id);
    if (status !== "all") list = list.filter((r) => r.status === status);
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter((r) => [r.recordId, r.book?.title, r.book?.bookId, r.student?.name, r.student?.studentId].some((v) => String(v || "").toLowerCase().includes(q)));
    }
    list.sort((a, b) => new Date(b.issueDate) - new Date(a.issueDate));
    res.json({ records: list, finePerDay: FINE_PER_DAY, total: list.length });
  });

  app.post("/api/circulation/issue", auth, requireRole("admin"), (req, res) => {
    const { bookId, studentId, dueDate, notes } = req.body;
    const book = db.books.find((b) => b._id === bookId);
    const student = db.students.find((s) => s._id === studentId);
    if (!book || !student) return res.status(404).json({ message: "Book or student not found." });
    if (book.availableQuantity <= 0) return res.status(400).json({ message: `"${book.title}" is currently unavailable.` });
    if (db.records.filter((r) => r.student === student._id && r.status !== "returned").length >= MAX_ACTIVE_BORROWS) {
      return res.status(400).json({ message: `Borrow limit (${MAX_ACTIVE_BORROWS}) reached.` });
    }
    const rec = {
      _id: newId(),
      recordId: `REC-${5001 + db.records.length}`,
      book: book._id,
      student: student._id,
      issueDate: new Date().toISOString(),
      dueDate: dueDate ? new Date(dueDate).toISOString() : new Date(Date.now() + DEFAULT_BORROW_DAYS * 86400000).toISOString(),
      returnDate: null,
      status: "borrowed",
      fineAmount: 0,
      finePaid: false,
      renewalCount: 0,
      notes: notes || "",
    };
    book.availableQuantity -= 1;
    book.timesBorrowed += 1;
    db.records.unshift(rec);
    saveDb();
    pushNotification({ recipientType: "student", student: student._id, title: `Book Issued: ${book.title}`, message: `Issued "${book.title}". Due ${new Date(rec.dueDate).toLocaleDateString()}.`, type: "issue", relatedBook: book._id });
    emitLibraryEvent("book:updated", { book: getBookSummary(book) });
    emitLibraryEvent("circulation:issued", { record: populateRecord(rec) });
    emitLibraryEvent("dashboard:refresh", { reason: "book_issued" });
    res.status(201).json({ record: populateRecord(rec), message: `Issued "${book.title}" to ${student.name}.` });
  });

  app.post("/api/circulation/:id/return", auth, requireRole("admin"), (req, res) => {
    const rec = db.records.find((r) => r._id === req.params.id);
    if (!rec) return res.status(404).json({ message: "Record not found." });
    const { overdueDays, fineAmount } = calcFine(rec.dueDate);
    const isOnTime = overdueDays === 0;
    rec.status = "returned";
    rec.returnDate = new Date().toISOString();
    rec.fineAmount = fineAmount;
    rec.finePaid = fineAmount === 0 || Boolean(req.body?.finePaid);
    const book = db.books.find((b) => b._id === rec.book);
    if (book) book.availableQuantity = Math.min(book.totalQuantity, book.availableQuantity + 1);
    const stu = db.students.find((s) => s._id === rec.student);
    if (stu) {
      stu.readingPoints += isOnTime ? 30 : 15;
      stu.totalBooksReturned += 1;
      if (isOnTime) {
        stu.onTimeReturns += 1;
        stu.currentStreak += 1;
      } else {
        stu.currentStreak = 1;
      }
      stu.longestStreak = Math.max(stu.longestStreak, stu.currentStreak);
    }
    saveDb();
    if (book) emitLibraryEvent("book:updated", { book: getBookSummary(book) });
    emitLibraryEvent("circulation:returned", { record: populateRecord(rec) });
    emitLibraryEvent("dashboard:refresh", { reason: "book_returned" });
    res.json({ record: populateRecord(rec), message: isOnTime ? "Returned on time! +30 reading points." : `Returned with ₹${fineAmount} late fine.` });
  });

  app.post("/api/circulation/:id/pay-fine", auth, requireRole("admin"), (req, res) => {
    const rec = db.records.find((r) => r._id === req.params.id);
    if (!rec) return res.status(404).json({ message: "Record not found." });
    rec.finePaid = true;
    saveDb();
    emitLibraryEvent("circulation:fine_paid", { recordId: rec._id });
    emitLibraryEvent("dashboard:refresh", { reason: "fine_paid" });
    res.json({ record: populateRecord(rec), message: `Fine of ₹${rec.fineAmount} marked paid.` });
  });

  app.post("/api/circulation/:id/renew", auth, (req, res) => {
    const rec = db.records.find((r) => r._id === req.params.id);
    if (!rec) return res.status(404).json({ message: "Record not found." });
    if (rec.renewalCount >= MAX_RENEWALS) return res.status(400).json({ message: `Max renewals (${MAX_RENEWALS}) reached.` });
    rec.dueDate = new Date(new Date(rec.dueDate).getTime() + 7 * 86400000).toISOString();
    rec.renewalCount += 1;
    saveDb();
    emitLibraryEvent("circulation:renewed", { recordId: rec._id });
    res.json({ record: populateRecord(rec), message: `Renewed for 7 days! New due: ${new Date(rec.dueDate).toLocaleDateString()}.` });
  });

  app.post("/api/circulation/sync-reminders", auth, requireRole("admin"), (_req, res) => {
    const r = syncRemindersLocal();
    res.json({ ...r, message: `Checked ${r.checked} active loan(s): ${r.overdueCount} overdue, ${r.dueSoonCount} due soon.` });
  });

  // AI Assistant
  app.get("/api/ai/status", auth, (_req, res) => res.json({ name: "Smart Library Assistant", mode: "catalog-ai", externalAiEnabled: false }));
  app.post("/api/ai/chat", auth, (req, res) => {
    const message = String(req.body.message || "").trim();
    const q = message.toLowerCase();
    for (const faq of LIBRARY_FAQS) {
      if (faq.keywords.some((k) => q.includes(k))) {
        return res.json({ reply: faq.answer, books: [], suggestions: ["Show available books", "Show most popular books", "Recommend AI books"] });
      }
    }
    if (/(popular|top|trending|best)/.test(q)) {
      return res.json({
        reply: "Here are our **most popular books** right now:",
        books: [...db.books].sort((a, b) => b.timesBorrowed - a.timesBorrowed).slice(0, 6).map(getBookSummary),
        suggestions: ["Show available books", "How do I borrow a book?"],
      });
    }
    if (/(available|stock)/.test(q)) {
      return res.json({
        reply: "Here are popular books **currently available** to borrow:",
        books: db.books.filter((b) => b.availableQuantity > 0).slice(0, 6).map(getBookSummary),
        suggestions: ["Recommend AI books", "What are late return fines?"],
      });
    }
    const hits = db.books.filter((b) =>
      [b.title, b.author, b.category, ...(b.tags || [])].some((v) =>
        q.split(/\s+/).filter((t) => t.length > 2).some((t) => String(v).toLowerCase().includes(t))
      )
    );
    if (hits.length > 0) {
      return res.json({ reply: `I found **${hits.length}** matching book(s):`, books: hits.slice(0, 6).map(getBookSummary), suggestions: ["Show available books", "How do I borrow a book?"] });
    }
    res.json({
      reply: `I can search **${db.books.length} books** in our Smart Library. Try asking: *"Show available books"*, *"Find Python books"*, *"Books by Robert Martin"*, or *"How do I borrow a book?"*`,
      books: [],
      suggestions: ["Show available books", "Find Python books", "Recommend AI books", "How do I borrow a book?"],
    });
  });

  // Notifications
  app.get("/api/notifications", auth, (req, res) => {
    const list = db.notifications.filter((n) => req.user.role === "admin" ? n.recipientType !== "student" : n.student === req.user.id || n.recipientType === "all");
    res.json({ notifications: list, unreadCount: list.filter((n) => !n.isRead).length });
  });
  app.get("/api/notifications/unread-count", auth, (req, res) => {
    const list = db.notifications.filter((n) => req.user.role === "admin" ? n.recipientType !== "student" : n.student === req.user.id || n.recipientType === "all");
    res.json({ unreadCount: list.filter((n) => !n.isRead).length });
  });
  app.patch("/api/notifications/read-all", auth, (_req, res) => {
    db.notifications.forEach((n) => { n.isRead = true; });
    saveDb();
    res.json({ message: "All marked read." });
  });
  app.patch("/api/notifications/:id/read", auth, (req, res) => {
    const n = db.notifications.find((x) => x._id === req.params.id);
    if (n) { n.isRead = true; saveDb(); }
    res.json({ notification: n });
  });
  app.delete("/api/notifications/:id", auth, (req, res) => {
    db.notifications = db.notifications.filter((x) => x._id !== req.params.id);
    saveDb();
    res.json({ message: "Deleted." });
  });

  // Rewards & Leaderboard
  app.get("/api/rewards/leaderboard", auth, (_req, res) => res.json({ leaderboard: buildLeaderboard(10) }));
  app.get("/api/rewards/me", auth, (req, res) => {
    const leaderboard = buildLeaderboard(50);
    if (req.user.role === "admin") {
      return res.json({
        isAdminView: true,
        summary: {
          totalPointsAwarded: db.students.reduce((s, x) => s + x.readingPoints, 0),
          totalBadgesEarned: db.achievements.length,
          activeReaders: leaderboard.length,
        },
        badgeCatalog: BADGE_CATALOG.map(({ code, title, description, icon, points }) => ({ code, title, description, icon, points, earned: false })),
        leaderboard,
      });
    }
    const stu = db.students.find((x) => x._id === req.user.id);
    const ach = db.achievements.filter((a) => a.student === stu._id);
    const earnedMap = new Map(ach.map((a) => [a.badgeCode, a]));
    const returnedThisMonth = db.records.filter((r) => r.student === stu._id && r.status === "returned").length;
    res.json({
      student: sanitize(stu, "student"),
      stats: {
        readingPoints: stu.readingPoints,
        currentStreak: stu.currentStreak,
        longestStreak: stu.longestStreak,
        totalBooksReturned: stu.totalBooksReturned,
        onTimeReturns: stu.onTimeReturns,
        monthlyGoal: stu.monthlyGoal || 4,
        returnedThisMonth,
        monthlyChallengeProgress: Math.min(100, Math.round((returnedThisMonth / (stu.monthlyGoal || 4)) * 100)),
        rank: leaderboard.find((l) => l._id === stu._id)?.rank || null,
      },
      achievements: ach,
      badgeCatalog: BADGE_CATALOG.map(({ code, title, description, icon, points }) => ({ code, title, description, icon, points, earned: earnedMap.has(code) })),
      leaderboard,
    });
  });

  // Search
  app.get("/api/search", auth, (req, res) => {
    const q = String(req.query.q || "").trim().toLowerCase();
    const { availability = "all", category = "all" } = req.query;
    let books = [...db.books];
    if (q) books = books.filter((b) => [b.title, b.author, b.isbn, b.bookId, b.category].some((v) => String(v || "").toLowerCase().includes(q)));
    if (category !== "all") books = books.filter((b) => b.category === category);
    if (availability === "available") books = books.filter((b) => b.availableQuantity > 0);
    if (availability === "issued") books = books.filter((b) => b.availableQuantity <= 0);
    const students = req.user.role === "admin" && q
      ? db.students.filter((s) => [s.name, s.studentId, s.email, s.department].some((v) => String(v || "").toLowerCase().includes(q))).map((s) => sanitize(s, "student"))
      : [];
    res.json({ query: q, books: books.slice(0, 20).map(getBookSummary), students });
  });

  // Recommendations
  app.get("/api/recommendations", auth, (_req, res) => {
    const popular = [...db.books].sort((a, b) => b.timesBorrowed - a.timesBorrowed).slice(0, 6).map(getBookSummary);
    const recentlyAdded = [...db.books].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6).map(getBookSummary);
    res.json({ personalized: popular, basedOn: ["Most Popular"], popular, recentlyAdded });
  });

  console.log(`Local persistent demo DB loaded: ${DB_FILE} (${db.books.length} books, ${db.students.length} students)`);
}
