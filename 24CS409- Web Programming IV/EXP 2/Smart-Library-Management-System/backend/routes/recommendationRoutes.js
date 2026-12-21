import { Router } from "express";
import Book from "../models/Book.js";
import BorrowRecord from "../models/BorrowRecord.js";
import Student from "../models/Student.js";
import { authenticate } from "../middleware/auth.js";

const router = Router();

// GET /api/recommendations
router.get("/", authenticate, async (req, res, next) => {
  try {
    const allBooks = await Book.find().select("-qrCodeData");
    const popular = [...allBooks].sort((a, b) => b.timesBorrowed - a.timesBorrowed).slice(0, 6);
    const recentlyAdded = [...allBooks]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 6);

    let personalized = popular;
    let basedOn = ["Most Popular"];

    if (req.user.role === "student") {
      const [student, history] = await Promise.all([
        Student.findById(req.user.id),
        BorrowRecord.find({ student: req.user.id }).populate("book", "category author"),
      ]);

      const readBookIds = new Set(history.map((r) => String(r.book?._id)).filter(Boolean));
      const historyCats = history.map((r) => r.book?.category).filter(Boolean);
      const historyAuthors = new Set(history.map((r) => r.book?.author).filter(Boolean));
      const prefCats = student?.readingPreferences || [];
      const interestSet = new Set([...prefCats, ...historyCats].map((c) => c.toLowerCase()));

      if (interestSet.size > 0) {
        basedOn = Array.from(new Set([...prefCats, ...historyCats])).slice(0, 4);
      }

      personalized = allBooks
        .filter((b) => !readBookIds.has(String(b._id)))
        .map((b) => {
          let score = b.timesBorrowed * 1.5;
          if (interestSet.has(b.category.toLowerCase())) score += 25;
          if (historyAuthors.has(b.author)) score += 15;
          if (b.availableQuantity > 0) score += 6;
          return { book: b, score };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
        .map((item) => item.book);

      if (personalized.length === 0) personalized = popular;
    }

    res.json({
      personalized,
      basedOn,
      popular,
      recentlyAdded,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/recommendations/similar/:bookId
router.get("/similar/:bookId", authenticate, async (req, res, next) => {
  try {
    const target = await Book.findById(req.params.bookId);
    if (!target) return res.status(404).json({ message: "Book not found." });

    const similar = await Book.find({
      _id: { $ne: target._id },
      $or: [
        { category: target.category },
        { author: target.author },
        { tags: { $in: target.tags || [] } },
      ],
    })
      .sort({ timesBorrowed: -1 })
      .limit(6)
      .select("-qrCodeData");

    res.json({ similar });
  } catch (err) {
    next(err);
  }
});

export default router;
