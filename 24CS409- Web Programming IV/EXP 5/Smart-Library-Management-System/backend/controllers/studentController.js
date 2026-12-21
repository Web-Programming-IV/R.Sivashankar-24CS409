import Student from "../models/Student.js";
import BorrowRecord from "../models/BorrowRecord.js";
import Achievement from "../models/Achievement.js";

export async function getStudents(req, res, next) {
  try {
    const { search, department, year, page, limit } = req.query;
    const filter = {};

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: regex }, { studentId: regex }, { email: regex }, { department: regex }];
    }
    if (department && department !== "all") filter.department = department;
    if (year && year !== "all") filter.year = year;

    const total = await Student.countDocuments(filter);
    const hasPagination = page !== undefined || limit !== undefined;
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = hasPagination ? Math.min(100, Math.max(1, Number(limit) || 15)) : total || 1;
    const totalPages = hasPagination ? Math.max(1, Math.ceil(total / pageSize)) : 1;

    let query = Student.find(filter).select("-passwordHash").sort({ createdAt: -1 });
    if (hasPagination) {
      query = query.skip((currentPage - 1) * pageSize).limit(pageSize);
    }
    const students = await query.lean();

    const activeCounts = await BorrowRecord.aggregate([
      { $match: { status: { $in: ["borrowed", "overdue"] } } },
      { $group: { _id: "$student", count: { $sum: 1 } } },
    ]);
    const activeMap = new Map(activeCounts.map((c) => [String(c._id), c.count]));

    const enriched = students.map((s) => ({
      ...s,
      activeBorrowedCount: activeMap.get(String(s._id)) || 0,
    }));

    res.json({
      students: enriched,
      total,
      pagination: {
        currentPage,
        limit: pageSize,
        totalPages,
        totalItems: total,
        hasNextPage: currentPage < totalPages,
        hasPrevPage: currentPage > 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createStudent(req, res, next) {
  try {
    const { studentId, name, email, password, department, year, phone, readingPreferences } = req.body;
    if (!studentId || !name || !email || !password || !department || !year) {
      return res.status(400).json({ message: "Student ID, name, email, password, department, and year are required." });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const passwordHash = await Student.hashPassword(password);
    const prefs = Array.isArray(readingPreferences)
      ? readingPreferences
      : typeof readingPreferences === "string"
        ? readingPreferences.split(",").map((p) => p.trim()).filter(Boolean)
        : [];

    const student = await Student.create({
      studentId: String(studentId).toUpperCase().trim(),
      name: String(name).trim(),
      email: String(email).toLowerCase().trim(),
      passwordHash,
      department,
      year,
      phone: phone ? String(phone).trim() : "",
      readingPreferences: prefs,
    });

    const out = student.toObject();
    delete out.passwordHash;
    res.status(201).json({ student: out, message: "Student created successfully." });
  } catch (err) {
    next(err);
  }
}

export async function getMyHistory(req, res, next) {
  try {
    const records = await BorrowRecord.find({ student: req.user.id })
      .sort({ issueDate: -1 })
      .populate("book", "title author bookId isbn category coverImage shelfLocation");
    const achievements = await Achievement.find({ student: req.user.id }).sort({ earnedAt: -1 });

    res.json({
      records,
      currentBorrowed: records.filter((r) => r.status !== "returned"),
      returnedHistory: records.filter((r) => r.status === "returned"),
      achievements,
    });
  } catch (err) {
    next(err);
  }
}

export async function getStudentById(req, res, next) {
  try {
    if (req.user.role !== "admin" && req.user.id !== req.params.id) {
      return res.status(403).json({ message: "Access denied." });
    }

    const student = await Student.findById(req.params.id).select("-passwordHash");
    if (!student) {
      return res.status(404).json({ message: "Student not found." });
    }

    const [records, achievements] = await Promise.all([
      BorrowRecord.find({ student: student._id })
        .sort({ issueDate: -1 })
        .populate("book", "title author bookId category coverImage shelfLocation"),
      Achievement.find({ student: student._id }).sort({ earnedAt: -1 }),
    ]);

    res.json({
      student,
      records,
      currentBorrowed: records.filter((r) => r.status !== "returned"),
      achievements,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateStudent(req, res, next) {
  try {
    const { name, email, department, year, phone, readingPreferences, isActive, monthlyGoal } = req.body;
    const update = {};
    if (name !== undefined) update.name = String(name).trim();
    if (email !== undefined) update.email = String(email).toLowerCase().trim();
    if (department !== undefined) update.department = department;
    if (year !== undefined) update.year = year;
    if (phone !== undefined) update.phone = String(phone).trim();
    if (isActive !== undefined) update.isActive = Boolean(isActive);
    if (monthlyGoal !== undefined) update.monthlyGoal = Math.max(1, Math.min(30, Number(monthlyGoal) || 4));
    if (readingPreferences !== undefined) {
      update.readingPreferences = Array.isArray(readingPreferences)
        ? readingPreferences
        : String(readingPreferences).split(",").map((p) => p.trim()).filter(Boolean);
    }

    const student = await Student.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    }).select("-passwordHash");

    if (!student) {
      return res.status(404).json({ message: "Student not found." });
    }

    res.json({ student, message: "Student updated successfully." });
  } catch (err) {
    next(err);
  }
}

export async function deleteStudent(req, res, next) {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) {
      return res.status(404).json({ message: "Student not found." });
    }

    const activeLoans = await BorrowRecord.countDocuments({
      student: student._id,
      status: { $in: ["borrowed", "overdue"] },
    });
    if (activeLoans > 0) {
      return res.status(400).json({
        message: `Cannot delete ${student.name} while they have ${activeLoans} borrowed book(s).`,
      });
    }

    await student.deleteOne();
    res.json({ message: `Student ${student.name} deleted successfully.` });
  } catch (err) {
    next(err);
  }
}
