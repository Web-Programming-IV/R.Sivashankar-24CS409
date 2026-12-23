import { Router } from "express";
import Book from "../models/Book.js";
import Student from "../models/Student.js";
import BorrowRecord from "../models/BorrowRecord.js";
import Notification from "../models/Notification.js";
import Achievement from "../models/Achievement.js";
import { authenticate, requireRole } from "../middleware/auth.js";
import { syncOverdueAndDueReminders } from "../utils/notifications.js";
import { getLeaderboard } from "../utils/rewards.js";

const router = Router();

// GET /api/dashboard/admin
router.get("/admin", authenticate, requireRole("admin"), async (req, res, next) => {
  try {
    await syncOverdueAndDueReminders();

    const [
      totalBookTitles,
      copyTotalsAgg,
      totalStudents,
      activeRecordsCount,
      overdueCount,
      fineAgg,
      popularBooks,
      recentlyAdded,
      categoryDist,
      recentRecords,
      unreadNotifications,
    ] = await Promise.all([
      Book.countDocuments(),
      Book.aggregate([
        {
          $group: {
            _id: null,
            totalCopies: { $sum: "$totalQuantity" },
            availableCopies: { $sum: "$availableQuantity" },
          },
        },
      ]),
      Student.countDocuments(),
      BorrowRecord.countDocuments({ status: { $in: ["borrowed", "overdue"] } }),
      BorrowRecord.countDocuments({ status: "overdue" }),
      BorrowRecord.aggregate([
        {
          $group: {
            _id: null,
            totalCollected: {
              $sum: { $cond: [{ $eq: ["$finePaid", true] }, "$fineAmount", 0] },
            },
            totalPending: {
              $sum: {
                $cond: [
                  { $and: [{ $eq: ["$finePaid", false] }, { $gt: ["$fineAmount", 0] }] },
                  "$fineAmount",
                  0,
                ],
              },
            },
          },
        },
      ]),
      Book.find().sort({ timesBorrowed: -1, createdAt: -1 }).limit(6).select("-qrCodeData"),
      Book.find().sort({ createdAt: -1 }).limit(5).select("-qrCodeData"),
      Book.aggregate([
        {
          $group: {
            _id: "$category",
            titles: { $sum: 1 },
            copies: { $sum: "$totalQuantity" },
            available: { $sum: "$availableQuantity" },
          },
        },
        { $sort: { titles: -1 } },
      ]),
      BorrowRecord.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .populate("book", "title bookId category")
        .populate("student", "name studentId department"),
      Notification.countDocuments({ recipientType: { $in: ["admin", "all"] }, isRead: false }),
    ]);

    // Monthly issue/return statistics for the last 6 months
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [monthlyIssues, monthlyReturns] = await Promise.all([
      BorrowRecord.aggregate([
        { $match: { issueDate: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { year: { $year: "$issueDate" }, month: { $month: "$issueDate" } },
            count: { $sum: 1 },
          },
        },
      ]),
      BorrowRecord.aggregate([
        { $match: { returnDate: { $gte: sixMonthsAgo } } },
        {
          $group: {
            _id: { year: { $year: "$returnDate" }, month: { $month: "$returnDate" } },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const issueMap = new Map(monthlyIssues.map((m) => [`${m._id.year}-${m._id.month}`, m.count]));
    const returnMap = new Map(monthlyReturns.map((m) => [`${m._id.year}-${m._id.month}`, m.count]));
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const monthlyStats = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
      monthlyStats.push({
        month: `${monthNames[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`,
        issued: issueMap.get(key) || 0,
        returned: returnMap.get(key) || 0,
      });
    }

    const totals = copyTotalsAgg[0] || { totalCopies: 0, availableCopies: 0 };
    const fines = fineAgg[0] || { totalCollected: 0, totalPending: 0 };

    res.json({
      stats: {
        totalBookTitles,
        totalCopies: totals.totalCopies,
        availableBooks: totals.availableCopies,
        issuedBooks: activeRecordsCount,
        totalStudents,
        overdueBooks: overdueCount,
        totalFineCollected: fines.totalCollected,
        pendingFineAmount: fines.totalPending,
        unreadNotifications,
      },
      monthlyStats,
      categoryDistribution: categoryDist.map((c) => ({
        category: c._id,
        titles: c.titles,
        copies: c.copies,
        available: c.available,
      })),
      popularBooks,
      recentlyAdded,
      recentActivity: recentRecords,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/dashboard/student
router.get("/student", authenticate, requireRole("student"), async (req, res, next) => {
  try {
    await syncOverdueAndDueReminders();

    const studentId = req.user.id;
    const student = await Student.findById(studentId).select("-passwordHash");

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [
      currentBorrowed,
      returnedThisMonth,
      totalHistoryCount,
      achievements,
      leaderboard,
      unreadNotifications,
      fineRecords,
      allBooks,
    ] = await Promise.all([
      BorrowRecord.find({ student: studentId, status: { $in: ["borrowed", "overdue"] } })
        .sort({ dueDate: 1 })
        .populate("book", "title author bookId category coverImage shelfLocation"),
      BorrowRecord.countDocuments({
        student: studentId,
        status: "returned",
        returnDate: { $gte: startOfMonth },
      }),
      BorrowRecord.countDocuments({ student: studentId }),
      Achievement.find({ student: studentId }).sort({ earnedAt: -1 }),
      getLeaderboard(5),
      Notification.countDocuments({
        $or: [{ student: studentId }, { recipientType: "all" }],
        isRead: false,
      }),
      BorrowRecord.find({ student: studentId, fineAmount: { $gt: 0 }, finePaid: false }),
      Book.find().sort({ timesBorrowed: -1 }).select("-qrCodeData"),
    ]);

    const pendingFines = fineRecords.reduce((sum, r) => sum + r.fineAmount, 0);
    const overdueCount = currentBorrowed.filter((r) => r.status === "overdue").length;

    const borrowedBookIds = new Set(currentBorrowed.map((r) => String(r.book?._id)));
    const prefs = new Set((student?.readingPreferences || []).map((p) => p.toLowerCase()));

    const recommendedBooks = allBooks
      .filter((b) => !borrowedBookIds.has(String(b._id)))
      .sort((a, b) => {
        const aMatch = prefs.has(a.category.toLowerCase()) ? 1 : 0;
        const bMatch = prefs.has(b.category.toLowerCase()) ? 1 : 0;
        if (aMatch !== bMatch) return bMatch - aMatch;
        return b.timesBorrowed - a.timesBorrowed;
      })
      .slice(0, 6);

    const recentlyAdded = [...allBooks]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 4);

    const myRankEntry = (await getLeaderboard(100)).find(
      (s) => String(s._id) === String(studentId)
    );

    res.json({
      student,
      stats: {
        currentlyBorrowed: currentBorrowed.length,
        overdueCount,
        totalBorrowedEver: totalHistoryCount,
        totalBooksReturned: student?.totalBooksReturned || 0,
        readingPoints: student?.readingPoints || 0,
        currentStreak: student?.currentStreak || 0,
        badgeCount: achievements.length,
        pendingFines,
        monthlyGoal: student?.monthlyGoal || 4,
        returnedThisMonth,
        rank: myRankEntry?.rank || null,
        unreadNotifications,
      },
      currentBorrowed,
      recommendedBooks,
      recentlyAdded,
      achievements,
      leaderboard,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
