import { Router } from "express";
import Notification from "../models/Notification.js";
import { authenticate } from "../middleware/auth.js";
import { syncOverdueAndDueReminders } from "../utils/notifications.js";

const router = Router();

function buildUserNotifFilter(user) {
  if (user.role === "admin") {
    return { recipientType: { $in: ["admin", "all"] } };
  }
  return {
    $or: [{ student: user.id }, { recipientType: "all" }],
  };
}

// GET /api/notifications
router.get("/", authenticate, async (req, res, next) => {
  try {
    await syncOverdueAndDueReminders();
    const filter = buildUserNotifFilter(req.user);

    const notifications = await Notification.find(filter)
      .sort({ createdAt: -1 })
      .limit(50)
      .populate("relatedBook", "bookId title");

    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
});

// GET /api/notifications/unread-count
router.get("/unread-count", authenticate, async (req, res, next) => {
  try {
    const filter = { ...buildUserNotifFilter(req.user), isRead: false };
    const unreadCount = await Notification.countDocuments(filter);
    res.json({ unreadCount });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/notifications/:id/read
router.patch("/:id/read", authenticate, async (req, res, next) => {
  try {
    const notification = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: "Notification not found." });
    res.json({ notification });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/notifications/read-all
router.patch("/read-all", authenticate, async (req, res, next) => {
  try {
    await Notification.updateMany(
      { ...buildUserNotifFilter(req.user), isRead: false },
      { isRead: true }
    );
    res.json({ message: "All notifications marked as read." });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/notifications/:id
router.delete("/:id", authenticate, async (req, res, next) => {
  try {
    const deleted = await Notification.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: "Notification not found." });
    res.json({ message: "Notification deleted." });
  } catch (err) {
    next(err);
  }
});

export default router;
