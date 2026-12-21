import { Router } from "express";
import Book from "../models/Book.js";
import Student from "../models/Student.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();

// GET /api/search?q=...&availability=all|available|issued&category=...
router.get("/", authenticate, async (req, res, next) => {
  try {
    const q = String(req.query.q || "").trim();
    const availability = req.query.availability || "all";
    const category = req.query.category || "all";

    const bookFilter = {};
    if (q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      bookFilter.$or = [
        { title: regex },
        { author: regex },
        { isbn: regex },
        { bookId: regex },
        { category: regex },
        { tags: regex },
      ];
    }
    if (category && category !== "all") {
      bookFilter.category = category;
    }
    if (availability === "available") {
      bookFilter.availableQuantity = { $gt: 0 };
    } else if (availability === "issued" || availability === "unavailable") {
      bookFilter.availableQuantity = { $lte: 0 };
    }

    const books = await Book.find(bookFilter)
      .sort({ timesBorrowed: -1, createdAt: -1 })
      .limit(20)
      .select("-qrCodeData");

    let students = [];
    if (req.user.role === "admin" && q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      students = await Student.find({
        $or: [{ name: regex }, { studentId: regex }, { email: regex }, { department: regex }],
      })
        .select("-passwordHash")
        .limit(10);
    }

    res.json({ query: q, books, students });
  } catch (err) {
    next(err);
  }
});

export default router;
