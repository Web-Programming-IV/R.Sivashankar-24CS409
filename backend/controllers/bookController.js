import mongoose from "mongoose";
import Book from "../models/Book.js";
import BorrowRecord from "../models/BorrowRecord.js";
import { generateBookQRDataUrl, extractBookIdFromQR } from "../utils/qr.js";
import { createNotification } from "../utils/notifications.js";
import { booksToCsv } from "../utils/csv.js";
import { BOOK_CATEGORIES } from "../config/constants.js";
import { emitLibraryEvent, emitNotificationEvent } from "../config/socket.js";

async function generateUniqueBookId() {
  const count = await Book.countDocuments();
  let candidateNum = 1001 + count;
  while (await Book.exists({ bookId: `BK-${candidateNum}` })) {
    candidateNum += 1;
  }
  return `BK-${candidateNum}`;
}

function defaultCoverSvgUrl(title, category) {
  const colors = {
    Programming: ["#5b21b6", "#2563eb"],
    Database: ["#1d4ed8", "#0891b2"],
    "Web Development": ["#6d28d9", "#ec4899"],
    "Artificial Intelligence": ["#4338ca", "#7c3aed"],
    "Data Science": ["#0f766e", "#2563eb"],
    "Computer Networks": ["#1e40af", "#4f46e5"],
    "Operating Systems": ["#3730a3", "#0284c7"],
    Cybersecurity: ["#312e81", "#0f172a"],
    "Software Engineering": ["#4f46e5", "#6366f1"],
    Mathematics: ["#5b21b6", "#0ea5e9"],
    Literature: ["#7e22ce", "#db2777"],
  };
  const [c1, c2] = colors[category] || ["#5b21b6", "#2563eb"];
  const safeTitle = String(title || "Book").slice(0, 32).replace(/[<>&'"]/g, "");
  const safeCat = String(category || "Library").slice(0, 22).replace(/[<>&'"]/g, "");
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='440' viewBox='0 0 320 440'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='${c1}'/><stop offset='100%' stop-color='${c2}'/></linearGradient></defs><rect width='320' height='440' rx='18' fill='url(%23g)'/><rect x='22' y='28' width='276' height='384' rx='12' fill='none' stroke='rgba(255,255,255,0.28)' stroke-width='2'/><text x='38' y='74' font-family='Inter,Arial,sans-serif' font-size='14' fill='rgba(255,255,255,0.85)' font-weight='600'>SMART LIBRARY</text><text x='38' y='195' font-family='Inter,Arial,sans-serif' font-size='26' fill='white' font-weight='700'>${safeTitle.slice(0, 16)}</text><text x='38' y='230' font-family='Inter,Arial,sans-serif' font-size='26' fill='white' font-weight='700'>${safeTitle.slice(16, 32)}</text><rect x='38' y='345' width='180' height='34' rx='17' fill='rgba(255,255,255,0.2)'/><text x='54' y='367' font-family='Inter,Arial,sans-serif' font-size='13' fill='white' font-weight='600'>${safeCat}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export async function getCategories(_req, res, next) {
  try {
    const dbCats = await Book.distinct("category");
    const merged = Array.from(new Set([...BOOK_CATEGORIES, ...dbCats])).sort();
    res.json({ categories: merged });
  } catch (err) {
    next(err);
  }
}

export async function exportBooksCsv(_req, res, next) {
  try {
    const books = await Book.find().sort({ createdAt: -1 }).lean();
    const csv = booksToCsv(books);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="smart-library-books.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}

export async function lookupBookByQR(req, res, next) {
  try {
    const raw = req.query.code || "";
    const extracted = extractBookIdFromQR(raw);
    if (!extracted) {
      return res.status(400).json({ message: "Please provide a valid QR code or Book ID." });
    }

    const query = [{ bookId: extracted }, { isbn: String(raw).trim() }];
    if (mongoose.isValidObjectId(extracted)) {
      query.push({ _id: extracted });
    }

    const book = await Book.findOne({ $or: query });
    if (!book) {
      return res.status(404).json({ message: `No book found matching "${extracted}".` });
    }

    if (!book.qrCodeData) {
      book.qrCodeData = await generateBookQRDataUrl(book);
      await book.save();
    }

    res.json({ book });
  } catch (err) {
    next(err);
  }
}

export async function getBooks(req, res, next) {
  try {
    const { search, category, availability, sort = "newest", page, limit } = req.query;
    const filter = {};

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { title: regex },
        { author: regex },
        { isbn: regex },
        { bookId: regex },
        { category: regex },
        { tags: regex },
      ];
    }

    if (category && category !== "all") {
      filter.category = category;
    }

    if (availability === "available") {
      filter.availableQuantity = { $gt: 0 };
    } else if (availability === "unavailable" || availability === "issued") {
      filter.availableQuantity = { $lte: 0 };
    }

    const sortMap = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      popular: { timesBorrowed: -1, createdAt: -1 },
      title: { title: 1 },
      author: { author: 1 },
    };

    const total = await Book.countDocuments(filter);
    const hasPagination = page !== undefined || limit !== undefined;
    const currentPage = Math.max(1, Number(page) || 1);
    const pageSize = hasPagination ? Math.min(100, Math.max(1, Number(limit) || 12)) : total || 1;
    const totalPages = hasPagination ? Math.max(1, Math.ceil(total / pageSize)) : 1;

    let query = Book.find(filter)
      .sort(sortMap[sort] || { createdAt: -1 })
      .select("-qrCodeData");

    if (hasPagination) {
      query = query.skip((currentPage - 1) * pageSize).limit(pageSize);
    }

    const books = await query;

    res.json({
      books,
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

export async function getBookById(req, res, next) {
  try {
    const { id } = req.params;
    const book = mongoose.isValidObjectId(id)
      ? await Book.findById(id)
      : await Book.findOne({ bookId: String(id).toUpperCase() });

    if (!book) {
      return res.status(404).json({ message: "Book not found." });
    }

    if (!book.qrCodeData) {
      book.qrCodeData = await generateBookQRDataUrl(book);
      await book.save();
    }

    const [similarBooks, activeBorrowCount] = await Promise.all([
      Book.find({
        _id: { $ne: book._id },
        $or: [{ category: book.category }, { author: book.author }],
      })
        .sort({ timesBorrowed: -1 })
        .limit(4)
        .select("-qrCodeData"),
      BorrowRecord.countDocuments({ book: book._id, status: { $in: ["borrowed", "overdue"] } }),
    ]);

    res.json({ book, similarBooks, activeBorrowCount });
  } catch (err) {
    next(err);
  }
}

export async function createBook(req, res, next) {
  try {
    const {
      bookId,
      title,
      author,
      isbn,
      category,
      publisher,
      publicationYear,
      pages,
      shelfLocation,
      coverImage,
      description,
      tags,
      totalQuantity,
    } = req.body;

    if (!title || !author || !isbn || !category) {
      return res.status(400).json({ message: "Title, author, ISBN, and category are required." });
    }

    const qty = Math.max(1, Number(totalQuantity) || 1);
    const finalBookId = bookId ? String(bookId).toUpperCase().trim() : await generateUniqueBookId();
    const cover =
      coverImage && String(coverImage).trim()
        ? String(coverImage).trim()
        : defaultCoverSvgUrl(title, category);

    const parsedTags = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean)
      : typeof tags === "string"
        ? tags.split(",").map((t) => t.trim()).filter(Boolean)
        : [];

    const book = new Book({
      bookId: finalBookId,
      title: String(title).trim(),
      author: String(author).trim(),
      isbn: String(isbn).trim(),
      category: String(category).trim(),
      publisher: publisher ? String(publisher).trim() : "Academic Press",
      publicationYear: Number(publicationYear) || new Date().getFullYear(),
      pages: Number(pages) || 300,
      shelfLocation: shelfLocation ? String(shelfLocation).trim() : "A-101",
      coverImage: cover,
      description: description ? String(description).trim() : "",
      tags: parsedTags,
      totalQuantity: qty,
      availableQuantity: qty,
    });

    book.qrCodeData = await generateBookQRDataUrl(book);
    await book.save();

    const notif = await createNotification({
      recipientType: "all",
      title: "New Book Arrival!",
      message: `"${book.title}" by ${book.author} (${book.category}) is now available in the library at shelf ${book.shelfLocation}.`,
      type: "new_book",
      relatedBook: book._id,
    });

    const summary = book.toObject();
    delete summary.qrCodeData;
    emitLibraryEvent("book:created", { book: summary });
    emitLibraryEvent("dashboard:refresh", { reason: "book_created" });
    emitNotificationEvent(notif);

    res.status(201).json({ book, message: "Book added successfully." });
  } catch (err) {
    next(err);
  }
}

export async function updateBook(req, res, next) {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: "Book not found." });
    }

    const {
      title,
      author,
      isbn,
      category,
      publisher,
      publicationYear,
      pages,
      shelfLocation,
      coverImage,
      description,
      tags,
      totalQuantity,
    } = req.body;

    if (totalQuantity !== undefined) {
      const newTotal = Number(totalQuantity);
      if (Number.isNaN(newTotal) || newTotal < 1) {
        return res.status(400).json({ message: "Total quantity must be at least 1." });
      }
      const currentlyIssued = book.totalQuantity - book.availableQuantity;
      if (newTotal < currentlyIssued) {
        return res.status(400).json({
          message: `Cannot reduce total quantity below ${currentlyIssued} (copies currently issued).`,
        });
      }
      book.totalQuantity = newTotal;
      book.availableQuantity = newTotal - currentlyIssued;
    }

    if (title !== undefined) book.title = String(title).trim();
    if (author !== undefined) book.author = String(author).trim();
    if (isbn !== undefined) book.isbn = String(isbn).trim();
    if (category !== undefined) book.category = String(category).trim();
    if (publisher !== undefined) book.publisher = String(publisher).trim();
    if (publicationYear !== undefined) book.publicationYear = Number(publicationYear) || book.publicationYear;
    if (pages !== undefined) book.pages = Number(pages) || book.pages;
    if (shelfLocation !== undefined) book.shelfLocation = String(shelfLocation).trim();
    if (description !== undefined) book.description = String(description).trim();
    if (coverImage !== undefined) {
      book.coverImage = String(coverImage).trim() || defaultCoverSvgUrl(book.title, book.category);
    }
    if (tags !== undefined) {
      book.tags = Array.isArray(tags)
        ? tags.map((t) => String(t).trim()).filter(Boolean)
        : String(tags).split(",").map((t) => t.trim()).filter(Boolean);
    }

    book.qrCodeData = await generateBookQRDataUrl(book);
    await book.save();

    const summary = book.toObject();
    delete summary.qrCodeData;
    emitLibraryEvent("book:updated", { book: summary });
    emitLibraryEvent("dashboard:refresh", { reason: "book_updated" });

    res.json({ book, message: "Book updated successfully." });
  } catch (err) {
    next(err);
  }
}

export async function deleteBook(req, res, next) {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) {
      return res.status(404).json({ message: "Book not found." });
    }

    const activeLoans = await BorrowRecord.countDocuments({
      book: book._id,
      status: { $in: ["borrowed", "overdue"] },
    });
    if (activeLoans > 0) {
      return res.status(400).json({
        message: `Cannot delete "${book.title}" because ${activeLoans} copy/copies are currently issued.`,
      });
    }

    const deletedId = String(book._id);
    const title = book.title;
    await book.deleteOne();

    emitLibraryEvent("book:deleted", { bookId: deletedId, title });
    emitLibraryEvent("dashboard:refresh", { reason: "book_deleted" });

    res.json({ message: `"${title}" deleted successfully.` });
  } catch (err) {
    next(err);
  }
}
