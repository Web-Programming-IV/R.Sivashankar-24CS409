import Achievement from "../models/Achievement.js";
import BorrowRecord from "../models/BorrowRecord.js";
import Student from "../models/Student.js";
import { BADGE_CATALOG } from "../config/constants.js";
import { createNotification } from "./notifications.js";

export async function awardReadingProgress(studentId, { isOnTime }) {
  const student = await Student.findById(studentId);
  if (!student) return { pointsEarned: 0, newBadges: [] };

  const basePoints = isOnTime ? 30 : 15;
  student.readingPoints += basePoints;
  student.totalBooksReturned += 1;
  if (isOnTime) {
    student.onTimeReturns += 1;
    student.currentStreak += 1;
  } else {
    student.currentStreak = 1;
  }
  if (student.currentStreak > student.longestStreak) {
    student.longestStreak = student.currentStreak;
  }
  student.lastActivityDate = new Date();
  await student.save();

  const newBadges = await checkAndAwardBadges(student._id);
  const bonusPoints = newBadges.reduce((acc, b) => acc + b.pointsAwarded, 0);

  return { pointsEarned: basePoints + bonusPoints, basePoints, bonusPoints, newBadges };
}

export async function checkAndAwardBadges(studentId) {
  const student = await Student.findById(studentId);
  if (!student) return [];

  const records = await BorrowRecord.find({ student: studentId }).populate("book", "category");
  const distinctCategories = new Set(
    records.map((r) => r.book?.category).filter(Boolean)
  ).size;

  const existing = await Achievement.find({ student: studentId });
  const earnedCodes = new Set(existing.map((a) => a.badgeCode));

  const stats = {
    totalBooksReturned: student.totalBooksReturned,
    onTimeReturns: student.onTimeReturns,
    longestStreak: student.longestStreak,
    readingPoints: student.readingPoints,
    distinctCategories,
  };

  const newlyAwarded = [];
  let bonusPoints = 0;

  for (const badge of BADGE_CATALOG) {
    if (earnedCodes.has(badge.code)) continue;
    if (badge.check(stats)) {
      const ach = await Achievement.create({
        student: studentId,
        badgeCode: badge.code,
        title: badge.title,
        description: badge.description,
        icon: badge.icon,
        pointsAwarded: badge.points,
      });
      newlyAwarded.push(ach);
      bonusPoints += badge.points;

      await createNotification({
        recipientType: "student",
        student: studentId,
        title: `Badge Unlocked: ${badge.title}!`,
        message: `${badge.description} You earned +${badge.points} bonus reading points.`,
        type: "reward",
      });
    }
  }

  if (bonusPoints > 0) {
    student.readingPoints += bonusPoints;
    await student.save();
  }

  return newlyAwarded;
}

export async function getLeaderboard(limit = 10) {
  const students = await Student.find({ isActive: true })
    .select("studentId name department year readingPoints currentStreak longestStreak totalBooksReturned onTimeReturns")
    .sort({ readingPoints: -1, totalBooksReturned: -1, onTimeReturns: -1 })
    .limit(limit)
    .lean();

  const ids = students.map((s) => s._id);
  const badgeCounts = await Achievement.aggregate([
    { $match: { student: { $in: ids } } },
    { $group: { _id: "$student", count: { $sum: 1 } } },
  ]);
  const badgeMap = new Map(badgeCounts.map((b) => [String(b._id), b.count]));

  return students.map((s, idx) => ({
    ...s,
    rank: idx + 1,
    badgeCount: badgeMap.get(String(s._id)) || 0,
  }));
}
