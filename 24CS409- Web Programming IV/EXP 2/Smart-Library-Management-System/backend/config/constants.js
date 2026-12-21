export const FINE_PER_DAY = Number(process.env.FINE_PER_DAY || 10); // INR/units per overdue day
export const DEFAULT_BORROW_DAYS = Number(process.env.DEFAULT_BORROW_DAYS || 14);
export const MAX_ACTIVE_BORROWS = Number(process.env.MAX_ACTIVE_BORROWS || 5);
export const MAX_RENEWALS = 2;

export const BOOK_CATEGORIES = [
  "Programming",
  "Database",
  "Web Development",
  "Artificial Intelligence",
  "Data Science",
  "Computer Networks",
  "Operating Systems",
  "Cybersecurity",
  "Software Engineering",
  "Mathematics",
  "Physics",
  "Literature",
  "Business & Management",
  "Self-Help",
];

export const DEPARTMENTS = [
  "Computer Science",
  "Information Technology",
  "Artificial Intelligence & DS",
  "Electronics & Communication",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Business Administration",
];

export const BADGE_CATALOG = [
  {
    code: "FIRST_READ",
    title: "First Chapter",
    description: "Returned your very first library book.",
    icon: "BookOpen",
    points: 25,
    check: ({ totalBooksReturned }) => totalBooksReturned >= 1,
  },
  {
    code: "BOOKWORM_5",
    title: "Avid Reader",
    description: "Completed 5 library books.",
    icon: "BookmarkCheck",
    points: 75,
    check: ({ totalBooksReturned }) => totalBooksReturned >= 5,
  },
  {
    code: "SCHOLAR_10",
    title: "Campus Scholar",
    description: "Completed 10 library books.",
    icon: "GraduationCap",
    points: 150,
    check: ({ totalBooksReturned }) => totalBooksReturned >= 10,
  },
  {
    code: "PUNCTUAL_3",
    title: "On-Time Champion",
    description: "Returned 3 books on or before their due date.",
    icon: "Clock",
    points: 50,
    check: ({ onTimeReturns }) => onTimeReturns >= 3,
  },
  {
    code: "STREAK_3",
    title: "Streak Starter",
    description: "Maintained a 3-activity reading streak.",
    icon: "Flame",
    points: 40,
    check: ({ longestStreak }) => longestStreak >= 3,
  },
  {
    code: "EXPLORER_3",
    title: "Genre Explorer",
    description: "Borrowed books from 3 or more distinct categories.",
    icon: "Compass",
    points: 60,
    check: ({ distinctCategories }) => distinctCategories >= 3,
  },
  {
    code: "TOP_POINTS_250",
    title: "Reading Luminary",
    description: "Earned 250 or more total reading points.",
    icon: "Trophy",
    points: 100,
    check: ({ readingPoints }) => readingPoints >= 250,
  },
];

export const LIBRARY_FAQS = [
  {
    keywords: ["hour", "time", "open", "close", "timing"],
    answer:
      "The Smart Library is open Monday to Saturday from 8:00 AM to 8:00 PM, and on Sundays from 10:00 AM to 4:00 PM. Digital catalog and QR lookup are available 24/7.",
  },
  {
    keywords: ["fine", "late", "overdue", "penalty", "charge"],
    answer: `Late returns incur a fine of ₹${FINE_PER_DAY} per day after the due date. Return books on time to earn bonus reading points and unlock the On-Time Champion badge!`,
  },
  {
    keywords: ["renew", "extend", "extension"],
    answer: `Borrowed books can be renewed up to ${MAX_RENEWALS} times (7 days each) as long as the book is not already overdue.`,
  },
  {
    keywords: ["limit", "many", "maximum", "max"],
    answer: `Each student can borrow up to ${MAX_ACTIVE_BORROWS} books at a time for a standard duration of ${DEFAULT_BORROW_DAYS} days.`,
  },
  {
    keywords: ["borrow", "issue", "how to borrow", "take"],
    answer:
      "To borrow a book: 1) Search the catalog or scan the book's QR code to check availability. 2) Note the Book ID and shelf location. 3) Request an issue from the library desk (Admin → Issue & Return). Your due date and confirmation notification will appear immediately in your Student Dashboard!",
  },
  {
    keywords: ["return", "submit", "how to return", "drop"],
    answer:
      "To return a book: Bring it to the circulation desk before your due date. The admin marks it returned, which automatically restores available quantity, calculates any late fine, updates your reading streak, awards reading points, and checks for new achievement badges.",
  },
  {
    keywords: ["qr", "scan", "code"],
    answer:
      "Every book has a unique QR code on its details page. Open the QR Scanner from the sidebar to scan with your device camera, or type the Book ID (e.g., BK-1001) as a fallback to view details instantly.",
  },
  {
    keywords: ["point", "reward", "badge", "streak", "leaderboard", "challenge"],
    answer:
      "You earn +30 points for every on-time return (+15 for late returns), plus bonus points when you unlock badges like First Chapter, Avid Reader, On-Time Champion, and Genre Explorer. Track your progress and monthly reading challenge on the Rewards & Leaderboard page!",
  },
];
