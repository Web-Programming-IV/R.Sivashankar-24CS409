import { Router } from "express";
import { body } from "express-validator";
import Admin from "../models/Admin.js";
import Student from "../models/Student.js";
import { authenticate, signToken } from "../middleware/auth.js";
import { handleValidationErrors } from "../middleware/validateMiddleware.js";
import { createNotification } from "../utils/notifications.js";

const router = Router();

const isEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val || "").trim());

function deriveNameFromEmail(email) {
  const local = String(email).split("@")[0] || "User";
  const cleaned = local.replace(/[._-]+/g, " ").trim();
  return cleaned
    .split(/\s+/)
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1).toLowerCase() : ""))
    .join(" ") || "Library User";
}

async function generateNextStudentId() {
  const count = await Student.countDocuments();
  let num = 100 + count + 1;
  while (await Student.exists({ studentId: `STU-2026-${num}` })) {
    num += 1;
  }
  return `STU-2026-${num}`;
}

function sanitizeUser(doc, role) {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  delete obj.passwordHash;
  return { ...obj, id: String(obj._id), role };
}

// POST /api/auth/admin/login
router.post("/admin/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || "").toLowerCase().trim();
    if (!normalizedEmail || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }
    if (!isEmail(normalizedEmail)) {
      return res.status(400).json({ message: "Please enter a valid email address." });
    }

    const allowAnyEmail = process.env.ALLOW_ANY_EMAIL_LOGIN !== "false";
    let admin = await Admin.findOne({ email: normalizedEmail }).select("+passwordHash");

    if (!admin) {
      if (!allowAnyEmail) {
        return res.status(401).json({ message: "Invalid admin email or password." });
      }
      if (String(password).length < 4) {
        return res.status(400).json({ message: "Password must be at least 4 characters." });
      }
      admin = await Admin.create({
        name: deriveNameFromEmail(normalizedEmail),
        email: normalizedEmail,
        passwordHash: await Admin.hashPassword(password),
        role: "admin",
        designation: "Library Administrator",
        lastLogin: new Date(),
      });
    } else {
      const isMatch = await admin.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({ message: "Incorrect password for this admin account." });
      }
      admin.lastLogin = new Date();
      await admin.save();
    }

    const token = signToken({ id: admin._id.toString(), role: "admin" });
    res.json({ token, user: sanitizeUser(admin, "admin") });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/admin/register
router.post(
  "/admin/register",
  [
    body("name").trim().notEmpty().withMessage("Name is required."),
    body("email").trim().isEmail().withMessage("Please enter a valid email address."),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters long."),
    body("phone")
      .optional({ values: "falsy" })
      .trim()
      .matches(/^[0-9+\-\s]{7,15}$/)
      .withMessage("Please enter a valid phone number (7-15 digits)."),
  ],
  handleValidationErrors,
  async (req, res, next) => {
  try {
    const { name, email, password, designation, phone } = req.body;
    const normalizedEmail = String(email || "").toLowerCase().trim();

    if (!name || !normalizedEmail || !password) {
      return res.status(400).json({ message: "Name, email, and password are required." });
    }
    if (!isEmail(normalizedEmail)) {
      return res.status(400).json({ message: "Please enter a valid email address." });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long." });
    }
    if (phone && !/^[0-9+\-\s]{7,15}$/.test(String(phone).trim())) {
      return res.status(400).json({ message: "Please enter a valid phone number (7-15 digits)." });
    }

    const exists = await Admin.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).json({ message: "An admin account with this email already exists." });
    }

    const admin = await Admin.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash: await Admin.hashPassword(password),
      role: "admin",
      designation: designation ? String(designation).trim() : "Librarian",
      lastLogin: new Date(),
    });

    const token = signToken({ id: admin._id.toString(), role: "admin" });
    res.status(201).json({ token, user: sanitizeUser(admin, "admin") });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/student/login
router.post("/student/login", async (req, res, next) => {
  try {
    const { identifier, email, password } = req.body;
    const loginValue = String(identifier || email || "").trim();

    if (!loginValue || !password) {
      return res.status(400).json({ message: "Student ID/email and password are required." });
    }

    const looksLikeEmail = loginValue.includes("@");
    const query = looksLikeEmail
      ? { email: loginValue.toLowerCase() }
      : { studentId: loginValue.toUpperCase() };

    const allowAnyEmail = process.env.ALLOW_ANY_EMAIL_LOGIN !== "false";
    let student = await Student.findOne(query).select("+passwordHash");

    if (!student) {
      if (!allowAnyEmail || !isEmail(loginValue)) {
        return res.status(401).json({
          message: looksLikeEmail
            ? "Invalid student email or password."
            : "Student ID not found. Enter a valid email ID to sign in or register.",
        });
      }
      if (String(password).length < 4) {
        return res.status(400).json({ message: "Password must be at least 4 characters." });
      }

      const normalizedEmail = loginValue.toLowerCase();
      const studentId = await generateNextStudentId();
      student = await Student.create({
        studentId,
        name: deriveNameFromEmail(normalizedEmail),
        email: normalizedEmail,
        passwordHash: await Student.hashPassword(password),
        department: "Computer Science",
        year: "1st Year",
        readingPreferences: ["Programming", "Artificial Intelligence"],
        lastLogin: new Date(),
      });

      await createNotification({
        recipientType: "student",
        student: student._id,
        title: "Welcome to Smart Library!",
        message: `Your account (${student.studentId}) was created automatically. Explore books, scan QR codes, and update your profile preferences anytime!`,
        type: "system",
      });
    } else {
      if (!student.isActive) {
        return res.status(403).json({ message: "Your account is deactivated. Please contact the librarian." });
      }

      const isMatch = await student.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({ message: "Incorrect password for this student account." });
      }

      student.lastLogin = new Date();
      await student.save();
    }

    const token = signToken({ id: student._id.toString(), role: "student" });
    res.json({ token, user: sanitizeUser(student, "student") });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/student/register
router.post(
  "/student/register",
  [
    body("studentId").trim().notEmpty().withMessage("Student ID is required."),
    body("name").trim().notEmpty().withMessage("Full name is required."),
    body("email").trim().isEmail().withMessage("Please provide a valid email address."),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters long."),
    body("department").trim().notEmpty().withMessage("Department is required."),
    body("year").trim().notEmpty().withMessage("Academic year is required."),
    body("phone")
      .optional({ values: "falsy" })
      .trim()
      .matches(/^[0-9+\-\s]{7,15}$/)
      .withMessage("Please enter a valid phone number (7-15 digits)."),
  ],
  handleValidationErrors,
  async (req, res, next) => {
  try {
    const { studentId, name, email, password, department, year, phone, readingPreferences } = req.body;

    if (!studentId || !name || !email || !password || !department || !year) {
      return res.status(400).json({ message: "All required registration fields must be filled." });
    }
    if (!isEmail(email)) {
      return res.status(400).json({ message: "Please provide a valid email address." });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters long." });
    }
    if (phone && !/^[0-9+\-\s]{7,15}$/.test(String(phone).trim())) {
      return res.status(400).json({ message: "Please enter a valid phone number (7-15 digits)." });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const normalizedId = String(studentId).toUpperCase().trim();

    const existing = await Student.findOne({
      $or: [{ email: normalizedEmail }, { studentId: normalizedId }],
    });
    if (existing) {
      return res.status(409).json({
        message: existing.email === normalizedEmail
          ? "An account with this email already exists."
          : "An account with this Student ID already exists.",
      });
    }

    const passwordHash = await Student.hashPassword(password);
    const prefs = Array.isArray(readingPreferences)
      ? readingPreferences.filter(Boolean)
      : typeof readingPreferences === "string"
        ? readingPreferences.split(",").map((s) => s.trim()).filter(Boolean)
        : [];

    const student = await Student.create({
      studentId: normalizedId,
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
      department,
      year,
      phone: phone ? String(phone).trim() : "",
      readingPreferences: prefs,
    });

    await createNotification({
      recipientType: "student",
      student: student._id,
      title: "Welcome to Smart Library!",
      message: `Hi ${student.name}, your library account (${student.studentId}) is ready. Explore books, scan QR codes, and ask the Smart Library Assistant for recommendations!`,
      type: "system",
    });

    await createNotification({
      recipientType: "admin",
      title: "New Student Registered",
      message: `${student.name} (${student.studentId}) from ${student.department} (${student.year}) joined Smart Library.`,
      type: "system",
    });

    const token = signToken({ id: student._id.toString(), role: "student" });
    res.status(201).json({ token, user: sanitizeUser(student, "student") });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get("/me", authenticate, (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/auth/profile
router.put("/profile", authenticate, async (req, res, next) => {
  try {
    if (req.user.role === "admin") {
      const { name, designation } = req.body;
      const admin = await Admin.findByIdAndUpdate(
        req.user.id,
        {
          ...(name ? { name: String(name).trim() } : {}),
          ...(designation ? { designation: String(designation).trim() } : {}),
        },
        { new: true, runValidators: true }
      ).select("-passwordHash");
      return res.json({ user: sanitizeUser(admin, "admin") });
    }

    const { name, department, year, phone, readingPreferences, monthlyGoal } = req.body;
    const update = {};
    if (name) update.name = String(name).trim();
    if (department) update.department = department;
    if (year) update.year = year;
    if (phone !== undefined) update.phone = String(phone).trim();
    if (Array.isArray(readingPreferences)) update.readingPreferences = readingPreferences.filter(Boolean);
    if (monthlyGoal !== undefined) {
      const goal = Number(monthlyGoal);
      if (goal >= 1 && goal <= 30) update.monthlyGoal = goal;
    }

    const student = await Student.findByIdAndUpdate(req.user.id, update, {
      new: true,
      runValidators: true,
    }).select("-passwordHash");

    res.json({ user: sanitizeUser(student, "student") });
  } catch (err) {
    next(err);
  }
});

// PUT /api/auth/change-password
router.put("/change-password", authenticate, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: "Current and new passwords are required." });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ message: "New password must be at least 6 characters long." });
    }

    const Model = req.user.role === "admin" ? Admin : Student;
    const account = await Model.findById(req.user.id).select("+passwordHash");
    if (!account || !(await account.comparePassword(currentPassword))) {
      return res.status(401).json({ message: "Current password is incorrect." });
    }

    account.passwordHash = await Model.hashPassword(newPassword);
    await account.save();

    res.json({ message: "Password updated successfully." });
  } catch (err) {
    next(err);
  }
});

export default router;
