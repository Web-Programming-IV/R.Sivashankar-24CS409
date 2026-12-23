import { Router } from "express";
import Student from "../models/Student.js";
import Achievement from "../models/Achievement.js";
import BorrowRecord from "../models/BorrowRecord.js";
import { authenticate } from "../middleware/auth.js";
import { BADGE_CATALOG } from "../config/constants.js";
import { getLeaderboard } from "../utils/rewards.js";

const router = Router();

// GET /api/rewards/leaderboard
router.get("/leaderboard", authenticate, async (req, res, next) => {
  try {
    const limit = Math.min(50, Math.max(5, Number(req.query.limit) || 10));
    const leaderboard = await getLeaderboard(limit);
    res.json({ leaderboard });
  } catch (err) {
    next(err);
  }
});

// GET /api/rewards/me
router.get("/me", authenticate, async (req, res, next) => {
  try {
    const leaderboard = await getLeaderboard(50);

    if (req.user.role === "admin") {
      const totalAchievements = await Achievement.countDocuments();
      const totalPointsAgg = await Student.aggregate([
        { $group: { _id: null, totalPoints: { $sum: "$readingPoints" } } },
      ]);
      return res.json({
        isAdminView: true,
        summary: {
          totalPointsAwarded: totalPointsAgg[0]?.totalPoints || 0,
          totalBadgesEarned: totalAchievements,
          activeReaders: leaderboard.length,
        },
        badgeCatalog: BADGE_CATALOG.map(({ code, title, description, icon, points }) => ({
          code,
          title,
          description,
          icon,
          points,
          earned: false,
        })),
        leaderboard,
      });
    }

    const student = await Student.findById(req.user.id).select("-passwordHash");
    const achievements = await Achievement.find({ student: req.user.id }).sort({ earnedAt: -1 });
    const earnedMap = new Map(achievements.map((a) => [a.badgeCode, a]));

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const returnedThisMonth = await BorrowRecord.countDocuments({
      student: req.user.id,
      status: "returned",
      returnDate: { $gte: startOfMonth },
    });

    const myRank = leaderboard.find((s) => String(s._id) === String(req.user.id))?.rank || null;

    res.json({
      student,
      stats: {
        readingPoints: student.readingPoints,
        currentStreak: student.currentStreak,
        longestStreak: student.longestStreak,
        totalBooksReturned: student.totalBooksReturned,
        onTimeReturns: student.onTimeReturns,
        monthlyGoal: student.monthlyGoal,
        returnedThisMonth,
        monthlyChallengeProgress: Math.min(100, Math.round((returnedThisMonth / (student.monthlyGoal || 4)) * 100)),
        rank: myRank,
      },
      achievements,
      badgeCatalog: BADGE_CATALOG.map(({ code, title, description, icon, points }) => ({
        code,
        title,
        description,
        icon,
        points,
        earned: earnedMap.has(code),
        earnedAt: earnedMap.get(code)?.earnedAt || null,
      })),
      leaderboard,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
