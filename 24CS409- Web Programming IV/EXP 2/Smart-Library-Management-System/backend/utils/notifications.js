import Notification from "../models/Notification.js";
import BorrowRecord from "../models/BorrowRecord.js";
import { FINE_PER_DAY } from "../config/constants.js";

export function calculateOverdueDays(dueDate, referenceDate = new Date()) {
  const due = new Date(dueDate);
  const ref = new Date(referenceDate);
  const diffMs = ref.setHours(0, 0, 0, 0) - due.setHours(0, 0, 0, 0);
  if (diffMs <= 0) return 0;
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

export function calculateFine(dueDate, referenceDate = new Date()) {
  const days = calculateOverdueDays(dueDate, referenceDate);
  return { overdueDays: days, fineAmount: days * FINE_PER_DAY };
}

export async function createNotification({
  recipientType,
  student = null,
  title,
  message,
  type = "system",
  relatedBook = null,
  relatedRecord = null,
  dedupeKey = null,
}) {
  if (dedupeKey) {
    const existing = await Notification.findOne({ dedupeKey });
    if (existing) return existing;
  }

  return Notification.create({
    recipientType,
    student,
    title,
    message,
    type,
    relatedBook,
    relatedRecord,
    dedupeKey,
  });
}

export async function syncOverdueAndDueReminders() {
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const threeDaysLater = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  const activeRecords = await BorrowRecord.find({
    status: { $in: ["borrowed", "overdue"] },
  })
    .populate("book", "title bookId")
    .populate("student", "name studentId");

  let overdueCount = 0;
  let dueSoonCount = 0;

  for (const record of activeRecords) {
    if (!record.book || !record.student) continue;
    const { overdueDays, fineAmount } = calculateFine(record.dueDate, now);

    if (overdueDays > 0) {
      overdueCount += 1;
      let changed = false;
      if (record.status !== "overdue") {
        record.status = "overdue";
        changed = true;
      }
      if (!record.finePaid && record.fineAmount !== fineAmount) {
        record.fineAmount = fineAmount;
        changed = true;
      }
      if (changed) await record.save();

      await createNotification({
        recipientType: "student",
        student: record.student._id,
        title: `Overdue: ${record.book.title}`,
        message: `"${record.book.title}" (${record.book.bookId}) is overdue by ${overdueDays} day(s). Current fine: ₹${fineAmount}. Please return it as soon as possible.`,
        type: "overdue",
        relatedBook: record.book._id,
        relatedRecord: record._id,
        dedupeKey: `overdue_student_${record._id}_${todayKey}`,
      });

      await createNotification({
        recipientType: "admin",
        title: `Overdue Book Alert`,
        message: `${record.student.name} (${record.student.studentId}) has "${record.book.title}" overdue by ${overdueDays} day(s). Fine: ₹${fineAmount}.`,
        type: "overdue",
        relatedBook: record.book._id,
        relatedRecord: record._id,
        dedupeKey: `overdue_admin_${record._id}_${todayKey}`,
      });
    } else if (record.dueDate <= threeDaysLater && record.dueDate >= now) {
      dueSoonCount += 1;
      const daysLeft = Math.max(
        1,
        Math.ceil((new Date(record.dueDate).getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      );

      await createNotification({
        recipientType: "student",
        student: record.student._id,
        title: `Upcoming Due Date: ${record.book.title}`,
        message: `Reminder: "${record.book.title}" is due in ${daysLeft} day(s) on ${new Date(record.dueDate).toLocaleDateString()}.`,
        type: "due_soon",
        relatedBook: record.book._id,
        relatedRecord: record._id,
        dedupeKey: `duesoon_${record._id}_${todayKey}`,
      });
    }
  }

  return { overdueCount, dueSoonCount, checked: activeRecords.length };
}
