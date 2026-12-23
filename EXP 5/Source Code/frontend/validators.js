// Reusable client-side validation helpers aligned with backend express-validator rules

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s]{7,15}$/;

export function isValidEmail(email) {
  return EMAIL_REGEX.test(String(email || "").trim());
}

export function isValidPhone(phone) {
  if (!phone || !String(phone).trim()) return true; // optional field
  return PHONE_REGEX.test(String(phone).trim());
}

export function validateAdminLoginForm({ email, password }) {
  const errors = {};
  if (!String(email || "").trim()) {
    errors.email = "Email address is required.";
  } else if (!isValidEmail(email)) {
    errors.email = "Please enter a valid email address.";
  }
  if (!password) {
    errors.password = "Password is required.";
  } else if (String(password).length < 4) {
    errors.password = "Password must be at least 4 characters.";
  }
  return errors;
}

export function validateStudentLoginForm({ identifier, password }) {
  const errors = {};
  const val = String(identifier || "").trim();
  if (!val) {
    errors.identifier = "Student ID or email address is required.";
  } else if (val.includes("@") && !isValidEmail(val)) {
    errors.identifier = "Please enter a valid email address.";
  }
  if (!password) {
    errors.password = "Password is required.";
  } else if (String(password).length < 4) {
    errors.password = "Password must be at least 4 characters.";
  }
  return errors;
}

export function validateStudentRegisterForm({
  studentId,
  name,
  email,
  password,
  department,
  year,
  phone,
}) {
  const errors = {};
  if (!String(studentId || "").trim()) {
    errors.studentId = "Student ID is required (e.g., STU-2026-101).";
  }
  if (!String(name || "").trim() || String(name).trim().length < 2) {
    errors.name = "Full name must be at least 2 characters.";
  }
  if (!String(email || "").trim()) {
    errors.email = "Email address is required.";
  } else if (!isValidEmail(email)) {
    errors.email = "Please enter a valid email address.";
  }
  if (!password) {
    errors.password = "Password is required.";
  } else if (String(password).length < 6) {
    errors.password = "Password must be at least 6 characters long.";
  }
  if (!String(department || "").trim()) {
    errors.department = "Department is required.";
  }
  if (!String(year || "").trim()) {
    errors.year = "Academic year is required.";
  }
  if (phone && !isValidPhone(phone)) {
    errors.phone = "Please enter a valid phone number (7-15 digits).";
  }
  return errors;
}

export function validateAdminRegisterForm({ name, email, password, phone }) {
  const errors = {};
  if (!String(name || "").trim() || String(name).trim().length < 2) {
    errors.name = "Name must be at least 2 characters.";
  }
  if (!String(email || "").trim()) {
    errors.email = "Email address is required.";
  } else if (!isValidEmail(email)) {
    errors.email = "Please enter a valid email address.";
  }
  if (!password) {
    errors.password = "Password is required.";
  } else if (String(password).length < 6) {
    errors.password = "Password must be at least 6 characters long.";
  }
  if (phone && !isValidPhone(phone)) {
    errors.phone = "Please enter a valid phone number (7-15 digits).";
  }
  return errors;
}

export function validateBookForm({ title, author, isbn, category, totalQuantity, publicationYear }) {
  const errors = {};
  if (!String(title || "").trim()) errors.title = "Book title is required.";
  if (!String(author || "").trim()) errors.author = "Author name is required.";
  if (!String(isbn || "").trim()) errors.isbn = "ISBN is required.";
  if (!String(category || "").trim()) errors.category = "Category is required.";
  const qty = Number(totalQuantity);
  if (Number.isNaN(qty) || qty < 1) {
    errors.totalQuantity = "Total quantity must be at least 1.";
  }
  if (publicationYear !== undefined && publicationYear !== "") {
    const yr = Number(publicationYear);
    if (Number.isNaN(yr) || yr < 1800 || yr > new Date().getFullYear() + 1) {
      errors.publicationYear = "Enter a valid publication year.";
    }
  }
  return errors;
}

export function validateCirculationIssueForm({ bookId, studentId, borrowDays }) {
  const errors = {};
  if (!String(bookId || "").trim()) errors.bookId = "Please select a book.";
  if (!String(studentId || "").trim()) errors.studentId = "Please select a student.";
  if (borrowDays !== undefined && borrowDays !== "") {
    const days = Number(borrowDays);
    if (Number.isNaN(days) || days < 1 || days > 90) {
      errors.borrowDays = "Borrow duration must be between 1 and 90 days.";
    }
  }
  return errors;
}
