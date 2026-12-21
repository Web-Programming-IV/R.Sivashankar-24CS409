import Book from "../models/Book.js";
import Student from "../models/Student.js";
import BorrowRecord from "../models/BorrowRecord.js";
import {
  DEFAULT_BORROW_DAYS,
  FINE_PER_DAY,
  MAX_ACTIVE_BORROWS,
  MAX_RENEWALS,
} from "../config/constants.js";
import {
  calculateFine,
  createNotification,
  syncOverdueAndDueReminders,
} from "../utils/notifications.js";
import { awardReadingProgress } from "../utils/rewards.js";
import { emitLibraryEvent, emitNotificationEvent } from "../config/socket.js";

async function generateRecordId() {
  const count = await BorrowRecord.countDocuments();
  let num = 5001 + count;
  while (await BorrowRecord.exists({ recordId: `REC-${num}` })) {
    num += 1;
  }
  return `REC-${num}`;
}

export async function getCirculationRecords(req, res, next) {
  try {
    await syncOverdueAndDueReminders();

    const { status, search } = req.query;
    const filter = {};

    if (req.user.role === "student") {
      filter.student = req.user.id;
    }

    if (status && status !== "all") {
      filter.status = status;
    }

    let records = await BorrowRecord.find(filter)
      .sort({ issueDate: -1 })
      .populate("book", "bookId title author isbn category coverImage shelfLocation")
      .populate("student", "studentId name department year email");

    if (search && String(search).trim()) {
      const q = String(search).trim().toLowerCase();
      records = records.filter(
        (r) =>
          r.recordId.toLowerCase().includes(q) ||
          r.book?.title?.toLowerCase().includes(q) ||
          r.book?.bookId?.toLowerCase().includes(q) ||
          r.student?.name?.toLowerCase().includes(q) ||
          r.student?.studentId?.toLowerCase().includes(q)
      );
    }

    res.json({
      records,
      finePerDay: FINE_PER_DAY,
      total: records.length,
    });
  } catch (err) {
    next(err);
  }
}

export async function issueBook(req, res, next) {
  try {
    const { bookId, studentId, dueDate, borrowDays, notes } = req.body;
    if (!bookId || !studentId) {
      return res.status(400).json({ message: "Please select both a book and a student." });
    }

    const book = await Book.findById(bookId);
    if (!book) return res.status(404).json({ message: "Book not found." });

    const student = await Student.findById(studentId);
    if (!student) return res.status(404).json({ message: "Student not found." });
    if (!student.isActive) {
      return res.status(400).json({ message: "Student account is inactive." });
    }

    if (book.availableQuantity <= 0) {
      return res.status(400).json({
        message: `"${book.title}" is currently unavailable (0 copies in stock).`,
      });
    }

    const duplicateLoan = await BorrowRecord.findOne({
      book: book._id,
      student: student._id,
      status: { $in: ["borrowed", "overdue"] },
    });
    if (duplicateLoan) {
      return res.status(400).json({
        message: `${student.name} already has an active copy of "${book.title}".`,
      });
    }

    const activeCount = await BorrowRecord.countDocuments({
      student: student._id,
      status: { $in: ["borrowed", "overdue"] },
    });
    if (activeCount >= MAX_ACTIVE_BORROWS) {
      return res.status(400).json({
        message: `${student.name} has reached the maximum borrow limit (${MAX_ACTIVE_BORROWS} books).`,
      });
    }

    const issueDate = new Date();
    let finalDueDate;
    if (dueDate) {
      finalDueDate = new Date(dueDate);
      if (Number.isNaN(finalDueDate.getTime()) || finalDueDate <= issueDate) {
        return res.status(400).json({ message: "Due date must be a valid future date." });
      }
    } else {
      const days = Math.max(1, Math.min(90, Number(borrowDays) || DEFAULT_BORROW_DAYS));
      finalDueDate = new Date(issueDate.getTime() + days * 24 * 60 * 60 * 1000);
    }

    const recordId = await generateRecordId();
    const record = await BorrowRecord.create({
      recordId,
      book: book._id,
      student: student._id,
      issueDate,
      dueDate: finalDueDate,
      status: "borrowed",
      notes: notes ? String(notes).trim() : "",
      issuedBy: req.user.id,
    });

    book.availableQuantity -= 1;
    book.timesBorrowed += 1;
    await book.save();

    const studentNotif = await createNotification({
      recipientType: "student",
      student: student._id,
      title: `Book Issued: ${book.title}`,
      message: `"${book.title}" (${book.bookId}) has been issued to you. Please return it by ${finalDueDate.toLocaleDateString()}.`,
      type: "issue",
      relatedBook: book._id,
      relatedRecord: record._id,
    });

    const adminNotif = await createNotification({
      recipientType: "admin",
      title: "Book Issued Successfully",
      message: `Issued "${book.title}" to ${student.name} (${student.studentId}). Due: ${finalDueDate.toLocaleDateString()}.`,
      type: "issue",
      relatedBook: book._id,
      relatedRecord: record._id,
    });

    const populated = await BorrowRecord.findById(record._id)
      .populate("book", "bookId title author isbn category coverImage shelfLocation")
      .populate("student", "studentId name department year email");

    const bookSummary = book.toObject();
    delete bookSummary.qrCodeData;
    emitLibraryEvent("book:updated", { book: bookSummary });
    emitLibraryEvent("circulation:issued", { record: populated });
    emitLibraryEvent("dashboard:refresh", { reason: "book_issued" });
    emitNotificationEvent(studentNotif);
    emitNotificationEvent(adminNotif);

    res.status(201).json({
      record: populated,
      message: `Issued "${book.title}" to ${student.name}.`,
    });
  } catch (err) {
    next(err);
  }
}

export async function returnBook(req, res, next) {
  try {
    const { finePaid = false } = req.body || {};
    const record = await BorrowRecord.findById(req.params.id).populate("book").populate("student");

    if (!record) return res.status(404).json({ message: "Borrow record not found." });
    if (record.status === "returned") {
      return res.status(400).json({ message: "This book has already been returned." });
    }

    const returnDate = new Date();
    const { overdueDays, fineAmount } = calculateFine(record.dueDate, returnDate);
    const isOnTime = overdueDays === 0;

    record.returnDate = returnDate;
    record.status = "returned";
    record.fineAmount = fineAmount;
    if (fineAmount === 0 || finePaid) {
      record.finePaid = true;
      record.finePaidAt = returnDate;
    }
    await record.save();

    let updatedBookSummary = null;
    if (record.book) {
      const book = await Book.findById(record.book._id);
      if (book) {
        book.availableQuantity = Math.min(book.totalQuantity, book.availableQuantity + 1);
        await book.save();
        updatedBookSummary = book.toObject();
        delete updatedBookSummary.qrCodeData;
      }
    }

    let rewardSummary = { pointsEarned: 0, newBadges: [] };
    if (record.student) {
      rewardSummary = await awardReadingProgress(record.student._id, { isOnTime });

      const returnNotif = await createNotification({
        recipientType: "student",
        student: record.student._id,
        title: `Book Returned: ${record.book?.title || "Book"}`,
        message: isOnTime
          ? `Thank you for returning "${record.book?.title}" on time! You earned +${rewardSummary.pointsEarned} reading points.`
          : `"${record.book?.title}" was returned ${overdueDays} day(s) late. Fine: ₹${fineAmount} (${record.finePaid ? "Paid" : "Pending"}). You earned +${rewardSummary.pointsEarned} reading points.`,
        type: "return",
        relatedBook: record.book?._id,
        relatedRecord: record._id,
      });
      emitNotificationEvent(returnNotif);

      if (fineAmount > 0) {
        const fineNotif = await createNotification({
          recipientType: "student",
          student: record.student._id,
          title: record.finePaid ? "Fine Payment Received" : "Pending Late Return Fine",
          message: record.finePaid
            ? `Payment of ₹${fineAmount} for "${record.book?.title}" has been marked paid.`
            : `You have a pending fine of ₹${fineAmount} for returning "${record.book?.title}" ${overdueDays} day(s) late.`,
          type: "fine",
          relatedBook: record.book?._id,
          relatedRecord: record._id,
        });
        emitNotificationEvent(fineNotif);
      }
    }

    const populated = await BorrowRecord.findById(record._id)
      .populate("book", "bookId title author isbn category coverImage shelfLocation")
      .populate("student", "studentId name department year email");

    if (updatedBookSummary) {
      emitLibraryEvent("book:updated", { book: updatedBookSummary });
    }
    emitLibraryEvent("circulation:returned", { record: populated });
    emitLibraryEvent("dashboard:refresh", { reason: "book_returned" });

    res.json({
      record: populated,
      overdueDays,
      fineAmount,
      rewardSummary,
      message: isOnTime
        ? "Book returned on time! Reading points awarded."
        : `Book returned with a late fine of ₹${fineAmount}.`,
    });
  } catch (err) {
    next(err);
  }
}

export async function payFine(req, res, next) {
  try {
    const record = await BorrowRecord.findById(req.params.id).populate("book").populate("student");
    if (!record) return res.status(404).json({ message: "Borrow record not found." });
    if (record.fineAmount <= 0) {
      return res.status(400).json({ message: "This record has no fine to pay." });
    }
    if (record.finePaid) {
      return res.status(400).json({ message: "Fine is already marked as paid." });
    }

    record.finePaid = true;
    record.finePaidAt = new Date();
    await record.save();

    if (record.student) {
      const notif = await createNotification({
        recipientType: "student",
        student: record.student._id,
        title: "Fine Payment Confirmed",
        message: `Your fine of ₹${record.fineAmount} for "${record.book?.title || "Book"}" has been marked paid. Thank you!`,
        type: "fine",
        relatedBook: record.book?._id,
        relatedRecord: record._id,
      });
      emitNotificationEvent(notif);
    }

    emitLibraryEvent("circulation:fine_paid", { recordId: String(record._id), fineAmount: record.fineAmount });
    emitLibraryEvent("dashboard:refresh", { reason: "fine_paid" });

    res.json({ record, message: `Fine of ₹${record.fineAmount} marked as paid.` });
  } catch (err) {
    next(err);
  }
}

export async function renewBook(req, res, next) {
  try {
    const record = await BorrowRecord.findById(req.params.id).populate("book").populate("student");
    if (!record) return res.status(404).json({ message: "Borrow record not found." });

    if (req.user.role === "student" && String(record.student?._id) !== req.user.id) {
      return res.status(403).json({ message: "You can only renew your own borrowed books." });
    }
    if (record.status === "returned") {
      return res.status(400).json({ message: "Cannot renew a returned book." });
    }
    if (record.status === "overdue" || new Date(record.dueDate) < new Date()) {
      return res.status(400).json({ message: "Overdue books cannot be renewed. Please return it first." });
    }
    if (record.renewalCount >= MAX_RENEWALS) {
      return res.status(400).json({ message: `Maximum renewal limit (${MAX_RENEWALS}) reached.` });
    }

    record.dueDate = new Date(new Date(record.dueDate).getTime() + 7 * 24 * 60 * 60 * 1000);
    record.renewalCount += 1;
    await record.save();

    emitLibraryEvent("circulation:renewed", { recordId: String(record._id), dueDate: record.dueDate });

    res.json({
      record,
      message: `Book renewed for 7 days. New due date: ${record.dueDate.toLocaleDateString()}.`,
    });
  } catch (err) {
    next(err);
  }
}

export async function syncReminders(_req, res, next) {
  try {
    const result = await syncOverdueAndDueReminders();
    emitLibraryEvent("dashboard:refresh", { reason: "reminders_synced" });
    res.json({
      ...result,
      message: `Checked ${result.checked} active loan(s): ${result.overdueCount} overdue, ${result.dueSoonCount} due soon.`,
    });
  } catch (err) {
    next(err);
  }
}
