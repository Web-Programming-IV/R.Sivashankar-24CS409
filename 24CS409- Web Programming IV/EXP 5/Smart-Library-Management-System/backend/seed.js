import "dotenv/config";
import Admin from "./models/Admin.js";
import Student from "./models/Student.js";
import Book from "./models/Book.js";
import BorrowRecord from "./models/BorrowRecord.js";
import Notification from "./models/Notification.js";
import Achievement from "./models/Achievement.js";
import { connectDB, disconnectDB } from "./config/db.js";
import { generateBookQRDataUrl } from "./utils/qr.js";
import { checkAndAwardBadges } from "./utils/rewards.js";
import { syncOverdueAndDueReminders } from "./utils/notifications.js";

function coverSvg(title, subtitle, c1, c2) {
  const safeT = String(title).replace(/[<>&'"]/g, "");
  const safeS = String(subtitle).replace(/[<>&'"]/g, "");
  const lines = safeT.length > 17 ? [safeT.slice(0, 17), safeT.slice(17, 34)] : [safeT, ""];
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='440' viewBox='0 0 320 440'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='${c1}'/><stop offset='100%' stop-color='${c2}'/></linearGradient></defs><rect width='320' height='440' rx='18' fill='url(%23g)'/><circle cx='270' cy='80' r='90' fill='rgba(255,255,255,0.08)'/><circle cx='40' cy='390' r='110' fill='rgba(255,255,255,0.06)'/><rect x='22' y='26' width='276' height='388' rx='12' fill='none' stroke='rgba(255,255,255,0.28)' stroke-width='2'/><text x='38' y='68' font-family='Inter,Arial,sans-serif' font-size='13' letter-spacing='2' fill='rgba(255,255,255,0.85)' font-weight='700'>SMART LIBRARY</text><text x='38' y='190' font-family='Inter,Arial,sans-serif' font-size='27' fill='white' font-weight='800'>${lines[0]}</text><text x='38' y='228' font-family='Inter,Arial,sans-serif' font-size='27' fill='white' font-weight='800'>${lines[1]}</text><rect x='38' y='342' width='205' height='36' rx='18' fill='rgba(255,255,255,0.22)'/><text x='54' y='365' font-family='Inter,Arial,sans-serif' font-size='13' fill='white' font-weight='600'>${safeS}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const SAMPLE_BOOKS = [
  {
    bookId: "BK-1001",
    title: "Java Programming",
    author: "James Gosling",
    isbn: "978-0-13-468599-1",
    category: "Programming",
    publisher: "Addison-Wesley",
    publicationYear: 2021,
    pages: 640,
    shelfLocation: "A-101",
    totalQuantity: 5,
    availableQuantity: 4,
    timesBorrowed: 24,
    tags: ["java", "oop", "programming", "backend"],
    description: "Comprehensive guide to modern Java fundamentals, object-oriented architecture, collections, concurrency, and best practices.",
    coverImage: coverSvg("Java Programming", "Programming", "#5b21b6", "#2563eb"),
  },
  {
    bookId: "BK-1002",
    title: "Database Management",
    author: "Raghu Ramakrishnan",
    isbn: "978-0-07-246563-1",
    category: "Database",
    publisher: "McGraw-Hill",
    publicationYear: 2020,
    pages: 780,
    shelfLocation: "B-204",
    totalQuantity: 3,
    availableQuantity: 0,
    timesBorrowed: 31,
    tags: ["dbms", "sql", "relational", "indexing"],
    description: "Classic textbook covering relational database design, SQL optimization, transactions, concurrency control, and storage internals.",
    coverImage: coverSvg("Database Mgmt", "Database", "#1d4ed8", "#0891b2"),
  },
  {
    bookId: "BK-1003",
    title: "Web Development",
    author: "Jon Duckett",
    isbn: "978-1-11-800818-8",
    category: "Web Development",
    publisher: "Wiley",
    publicationYear: 2022,
    pages: 512,
    shelfLocation: "C-105",
    totalQuantity: 4,
    availableQuantity: 3,
    timesBorrowed: 28,
    tags: ["html", "css", "javascript", "frontend"],
    description: "Visually rich guide to designing and building responsive, accessible modern websites with HTML, CSS, and JavaScript.",
    coverImage: coverSvg("Web Development", "Web Development", "#6d28d9", "#ec4899"),
  },
  {
    bookId: "BK-1004",
    title: "Python Basics",
    author: "Eric Matthes",
    isbn: "978-1-59-327928-8",
    category: "Programming",
    publisher: "No Starch Press",
    publicationYear: 2023,
    pages: 544,
    shelfLocation: "A-102",
    totalQuantity: 6,
    availableQuantity: 5,
    timesBorrowed: 35,
    tags: ["python", "beginner", "automation", "scripting"],
    description: "Hands-on project-based introduction to Python covering data structures, functions, classes, APIs, and data visualization.",
    coverImage: coverSvg("Python Basics", "Programming", "#4338ca", "#06b6d4"),
  },
  {
    bookId: "BK-1005",
    title: "Clean Code",
    author: "Robert C. Martin",
    isbn: "978-0-13-235088-4",
    category: "Software Engineering",
    publisher: "Prentice Hall",
    publicationYear: 2019,
    pages: 464,
    shelfLocation: "A-210",
    totalQuantity: 4,
    availableQuantity: 3,
    timesBorrowed: 42,
    tags: ["clean code", "refactoring", "craftsmanship", "agile"],
    description: "A handbook of agile software craftsmanship teaching how to write readable, maintainable, and resilient production code.",
    coverImage: coverSvg("Clean Code", "Software Eng", "#4f46e5", "#7c3aed"),
  },
  {
    bookId: "BK-1006",
    title: "Deep Learning Essentials",
    author: "Ian Goodfellow",
    isbn: "978-0-26-203561-3",
    category: "Artificial Intelligence",
    publisher: "MIT Press",
    publicationYear: 2022,
    pages: 775,
    shelfLocation: "D-301",
    totalQuantity: 3,
    availableQuantity: 2,
    timesBorrowed: 29,
    tags: ["ai", "deep learning", "neural networks", "ml"],
    description: "Foundational textbook on neural networks, backpropagation, CNNs, RNNs, optimization, and generative modeling.",
    coverImage: coverSvg("Deep Learning", "AI & ML", "#312e81", "#7c3aed"),
  },
  {
    bookId: "BK-1007",
    title: "Hands-On Machine Learning",
    author: "Aurelien Geron",
    isbn: "978-1-49-203264-9",
    category: "Artificial Intelligence",
    publisher: "O'Reilly Media",
    publicationYear: 2023,
    pages: 856,
    shelfLocation: "D-302",
    totalQuantity: 4,
    availableQuantity: 4,
    timesBorrowed: 33,
    tags: ["machine learning", "scikit-learn", "tensorflow", "ai"],
    description: "Practical guide to building intelligent systems with Scikit-Learn, Keras, and TensorFlow from prototypes to deployment.",
    coverImage: coverSvg("Machine Learning", "AI & ML", "#5b21b6", "#3b82f6"),
  },
  {
    bookId: "BK-1008",
    title: "MongoDB in Action",
    author: "Kyle Banker",
    isbn: "978-1-61-729160-9",
    category: "Database",
    publisher: "Manning",
    publicationYear: 2021,
    pages: 480,
    shelfLocation: "B-209",
    totalQuantity: 3,
    availableQuantity: 3,
    timesBorrowed: 19,
    tags: ["mongodb", "nosql", "aggregation", "mern"],
    description: "Detailed guide to document modeling, indexing strategies, aggregation pipelines, and scaling MongoDB applications.",
    coverImage: coverSvg("MongoDB Action", "Database", "#0f766e", "#2563eb"),
  },
  {
    bookId: "BK-1009",
    title: "Data Science from Scratch",
    author: "Joel Grus",
    isbn: "978-1-49-204113-9",
    category: "Data Science",
    publisher: "O'Reilly Media",
    publicationYear: 2022,
    pages: 406,
    shelfLocation: "D-112",
    totalQuantity: 4,
    availableQuantity: 3,
    timesBorrowed: 22,
    tags: ["data science", "statistics", "python", "analytics"],
    description: "Learn core data science algorithms, linear algebra, probability, and visualization by implementing them cleanly in Python.",
    coverImage: coverSvg("Data Science", "Data Science", "#0369a1", "#6d28d9"),
  },
  {
    bookId: "BK-1010",
    title: "Computer Networking",
    author: "James Kurose",
    isbn: "978-0-13-359414-0",
    category: "Computer Networks",
    publisher: "Pearson",
    publicationYear: 2021,
    pages: 864,
    shelfLocation: "E-104",
    totalQuantity: 4,
    availableQuantity: 4,
    timesBorrowed: 17,
    tags: ["networking", "tcp/ip", "http", "dns"],
    description: "Top-down approach to modern computer networks covering HTTP, DNS, TCP/UDP, routing protocols, and network security.",
    coverImage: coverSvg("Computer Networks", "Networking", "#1e40af", "#4f46e5"),
  },
  {
    bookId: "BK-1011",
    title: "Operating System Concepts",
    author: "Abraham Silberschatz",
    isbn: "978-1-11-945633-9",
    category: "Operating Systems",
    publisher: "Wiley",
    publicationYear: 2020,
    pages: 976,
    shelfLocation: "E-208",
    totalQuantity: 3,
    availableQuantity: 2,
    timesBorrowed: 20,
    tags: ["os", "processes", "threads", "memory"],
    description: "Essential concepts of process scheduling, deadlocks, virtual memory, file systems, and virtualization.",
    coverImage: coverSvg("OS Concepts", "Operating Sys", "#3730a3", "#0284c7"),
  },
  {
    bookId: "BK-1012",
    title: "Practical Cybersecurity",
    author: "William Stallings",
    isbn: "978-0-13-477280-6",
    category: "Cybersecurity",
    publisher: "Pearson",
    publicationYear: 2022,
    pages: 620,
    shelfLocation: "F-110",
    totalQuantity: 3,
    availableQuantity: 3,
    timesBorrowed: 16,
    tags: ["cybersecurity", "encryption", "authentication", "defense"],
    description: "Modern principles of network defense, applied cryptography, threat modeling, and secure software architecture.",
    coverImage: coverSvg("Cybersecurity", "Security", "#1e1b4b", "#4338ca"),
  },
  {
    bookId: "BK-1013",
    title: "Designing Data Systems",
    author: "Martin Kleppmann",
    isbn: "978-1-44-937332-0",
    category: "Software Engineering",
    publisher: "O'Reilly Media",
    publicationYear: 2023,
    pages: 616,
    shelfLocation: "A-215",
    totalQuantity: 3,
    availableQuantity: 3,
    timesBorrowed: 27,
    tags: ["distributed systems", "architecture", "scalability", "databases"],
    description: "Deep dive into the big ideas behind reliable, scalable, and maintainable distributed data-intensive applications.",
    coverImage: coverSvg("Data Systems", "Software Eng", "#4c1d95", "#2563eb"),
  },
  {
    bookId: "BK-1014",
    title: "Discrete Mathematics",
    author: "Kenneth Rosen",
    isbn: "978-1-25-967651-2",
    category: "Mathematics",
    publisher: "McGraw-Hill",
    publicationYear: 2021,
    pages: 912,
    shelfLocation: "G-103",
    totalQuantity: 5,
    availableQuantity: 5,
    timesBorrowed: 15,
    tags: ["math", "logic", "graphs", "combinatorics"],
    description: "Core mathematical foundations for computer science including logic, proofs, recursion, graph theory, and discrete probability.",
    coverImage: coverSvg("Discrete Math", "Mathematics", "#5b21b6", "#0ea5e9"),
  },
  {
    bookId: "BK-1015",
    title: "React Design Patterns",
    author: "Michele Bertoli",
    isbn: "978-1-78-646453-8",
    category: "Web Development",
    publisher: "Packt",
    publicationYear: 2024,
    pages: 340,
    shelfLocation: "C-109",
    totalQuantity: 4,
    availableQuantity: 4,
    timesBorrowed: 21,
    tags: ["react", "hooks", "ui", "patterns"],
    description: "Practical patterns for scalable React components, hooks composition, state management, performance tuning, and testing.",
    coverImage: coverSvg("React Patterns", "Web Development", "#7c3aed", "#2563eb"),
  },
  {
    bookId: "BK-1016",
    title: "Atomic Habits",
    author: "James Clear",
    isbn: "978-0-73-521129-2",
    category: "Self-Help",
    publisher: "Avery",
    publicationYear: 2020,
    pages: 320,
    shelfLocation: "H-102",
    totalQuantity: 5,
    availableQuantity: 5,
    timesBorrowed: 38,
    tags: ["habits", "productivity", "focus", "growth"],
    description: "An actionable framework for building consistent study habits, breaking distractions, and compounding tiny daily improvements.",
    coverImage: coverSvg("Atomic Habits", "Self-Help", "#6d28d9", "#c026d3"),
  },
];

export async function seedDatabaseIfEmpty() {
  const adminExists = await Admin.exists({ email: "admin@smartlibrary.edu" });
  const bookCount = await Book.countDocuments();
  if (adminExists && bookCount > 0) {
    return false;
  }

  console.log("Seeding Smart Library MongoDB database with realistic sample data...");

  if (!adminExists) {
    await Admin.create({
      name: "Dr. Evelyn Harper",
      email: "admin@smartlibrary.edu",
      passwordHash: await Admin.hashPassword("admin123"),
      role: "admin",
      designation: "Chief Librarian",
    });
  }

  const studentDefs = [
    {
      studentId: "STU-2026-001",
      name: "Aarav Sharma",
      email: "aarav@student.edu",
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
    },
    {
      studentId: "STU-2026-002",
      name: "Priya Nair",
      email: "priya@student.edu",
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
    },
    {
      studentId: "STU-2026-003",
      name: "Rohan Verma",
      email: "rohan@student.edu",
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
    },
    {
      studentId: "STU-2026-004",
      name: "Ananya Patel",
      email: "ananya@student.edu",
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
    },
    {
      studentId: "STU-2026-005",
      name: "Karthik Reddy",
      email: "karthik@student.edu",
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
    },
  ];

  const students = [];
  for (const s of studentDefs) {
    let doc = await Student.findOne({ studentId: s.studentId });
    if (!doc) {
      doc = await Student.create({
        ...s,
        passwordHash: await Student.hashPassword("student123"),
        lastActivityDate: new Date(),
      });
    }
    students.push(doc);
  }

  const books = [];
  for (const b of SAMPLE_BOOKS) {
    let doc = await Book.findOne({ bookId: b.bookId });
    if (!doc) {
      doc = new Book(b);
      doc.qrCodeData = await generateBookQRDataUrl(doc);
      await doc.save();
    }
    books.push(doc);
  }

  const existingRecords = await BorrowRecord.countDocuments();
  if (existingRecords === 0) {
    const now = new Date();
    const daysAgo = (d) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
    const daysAhead = (d) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

    const byId = (bid) => books.find((b) => b.bookId === bid)?._id;

    const sampleRecords = [
      // Historical returned records across past months (drives interactive charts!)
      { recordId: "REC-5001", book: byId("BK-1005"), student: students[0]._id, issueDate: daysAgo(155), dueDate: daysAgo(141), returnDate: daysAgo(143), status: "returned", fineAmount: 0, finePaid: true },
      { recordId: "REC-5002", book: byId("BK-1004"), student: students[1]._id, issueDate: daysAgo(140), dueDate: daysAgo(126), returnDate: daysAgo(129), status: "returned", fineAmount: 0, finePaid: true },
      { recordId: "REC-5003", book: byId("BK-1001"), student: students[2]._id, issueDate: daysAgo(125), dueDate: daysAgo(111), returnDate: daysAgo(108), status: "returned", fineAmount: 30, finePaid: true, finePaidAt: daysAgo(108) },
      { recordId: "REC-5004", book: byId("BK-1006"), student: students[1]._id, issueDate: daysAgo(105), dueDate: daysAgo(91), returnDate: daysAgo(93), status: "returned", fineAmount: 0, finePaid: true },
      { recordId: "REC-5005", book: byId("BK-1016"), student: students[3]._id, issueDate: daysAgo(95), dueDate: daysAgo(81), returnDate: daysAgo(82), status: "returned", fineAmount: 0, finePaid: true },
      { recordId: "REC-5006", book: byId("BK-1003"), student: students[2]._id, issueDate: daysAgo(78), dueDate: daysAgo(64), returnDate: daysAgo(60), status: "returned", fineAmount: 40, finePaid: true, finePaidAt: daysAgo(59) },
      { recordId: "REC-5007", book: byId("BK-1009"), student: students[1]._id, issueDate: daysAgo(65), dueDate: daysAgo(51), returnDate: daysAgo(53), status: "returned", fineAmount: 0, finePaid: true },
      { recordId: "REC-5008", book: byId("BK-1013"), student: students[0]._id, issueDate: daysAgo(46), dueDate: daysAgo(32), returnDate: daysAgo(34), status: "returned", fineAmount: 0, finePaid: true },
      { recordId: "REC-5009", book: byId("BK-1007"), student: students[1]._id, issueDate: daysAgo(40), dueDate: daysAgo(26), returnDate: daysAgo(27), status: "returned", fineAmount: 0, finePaid: true },
      { recordId: "REC-5010", book: byId("BK-1014"), student: students[4]._id, issueDate: daysAgo(35), dueDate: daysAgo(21), returnDate: daysAgo(19), status: "returned", fineAmount: 20, finePaid: true, finePaidAt: daysAgo(19) },
      { recordId: "REC-5011", book: byId("BK-1015"), student: students[3]._id, issueDate: daysAgo(22), dueDate: daysAgo(8), returnDate: daysAgo(10), status: "returned", fineAmount: 0, finePaid: true },
      // Currently active & overdue loans matching book availableQuantity counts
      { recordId: "REC-5012", book: byId("BK-1001"), student: students[0]._id, issueDate: daysAgo(12), dueDate: daysAhead(2), status: "borrowed", notes: "Preparing for Java lab exam" },
      { recordId: "REC-5013", book: byId("BK-1002"), student: students[0]._id, issueDate: daysAgo(19), dueDate: daysAgo(5), status: "overdue", fineAmount: 50, finePaid: false },
      { recordId: "REC-5014", book: byId("BK-1002"), student: students[2]._id, issueDate: daysAgo(10), dueDate: daysAhead(4), status: "borrowed" },
      { recordId: "REC-5015", book: byId("BK-1002"), student: students[3]._id, issueDate: daysAgo(16), dueDate: daysAgo(2), status: "overdue", fineAmount: 20, finePaid: false },
      { recordId: "REC-5016", book: byId("BK-1003"), student: students[2]._id, issueDate: daysAgo(6), dueDate: daysAhead(8), status: "borrowed" },
      { recordId: "REC-5017", book: byId("BK-1004"), student: students[4]._id, issueDate: daysAgo(4), dueDate: daysAhead(10), status: "borrowed" },
      { recordId: "REC-5018", book: byId("BK-1005"), student: students[3]._id, issueDate: daysAgo(11), dueDate: daysAhead(3), status: "borrowed" },
      { recordId: "REC-5019", book: byId("BK-1006"), student: students[1]._id, issueDate: daysAgo(5), dueDate: daysAhead(9), status: "borrowed" },
      { recordId: "REC-5020", book: byId("BK-1009"), student: students[1]._id, issueDate: daysAgo(3), dueDate: daysAhead(11), status: "borrowed" },
      { recordId: "REC-5021", book: byId("BK-1011"), student: students[4]._id, issueDate: daysAgo(8), dueDate: daysAhead(6), status: "borrowed" },
    ];

    await BorrowRecord.insertMany(sampleRecords);
  }

  for (const s of students) {
    await checkAndAwardBadges(s._id);
  }

  const notifCount = await Notification.countDocuments();
  if (notifCount === 0) {
    await Notification.create({
      recipientType: "all",
      title: "Welcome to Smart Library v2.0",
      message: "Explore QR code scanning, our AI Smart Library Assistant, personalized recommendations, and reading rewards!",
      type: "system",
    });
  }

  await syncOverdueAndDueReminders();
  console.log("Seed completed successfully!");
  return true;
}

// Allow running standalone: node seed.js
const isDirectRun = process.argv[1] && process.argv[1].endsWith("seed.js");
if (isDirectRun) {
  (async () => {
    try {
      await connectDB();
      await seedDatabaseIfEmpty();
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      console.error("Seed failed:", err);
      process.exit(1);
    }
  })();
}
