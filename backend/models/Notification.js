import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipientType: {
      type: String,
      enum: ["admin", "student", "all"],
      required: true,
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      default: null,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["due_soon", "overdue", "issue", "return", "new_book", "fine", "reward", "system"],
      default: "system",
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    relatedBook: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Book",
      default: null,
    },
    relatedRecord: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "BorrowRecord",
      default: null,
    },
    dedupeKey: {
      type: String,
      default: null,
      index: true,
    },
  },
  { timestamps: true }
);

notificationSchema.index({ recipientType: 1, student: 1, createdAt: -1 });

export default mongoose.model("Notification", notificationSchema);
