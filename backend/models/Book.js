import mongoose from "mongoose";

const bookSchema = new mongoose.Schema(
  {
    bookId: {
      type: String,
      required: [true, "Unique Book ID is required"],
      unique: true,
      uppercase: true,
      trim: true,
    },
    title: {
      type: String,
      required: [true, "Book title is required"],
      trim: true,
    },
    author: {
      type: String,
      required: [true, "Author name is required"],
      trim: true,
    },
    isbn: {
      type: String,
      required: [true, "ISBN is required"],
      unique: true,
      trim: true,
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
    },
    publisher: {
      type: String,
      trim: true,
      default: "Academic Press",
    },
    publicationYear: {
      type: Number,
      default: new Date().getFullYear(),
    },
    pages: {
      type: Number,
      default: 300,
    },
    shelfLocation: {
      type: String,
      trim: true,
      default: "A-101",
    },
    coverImage: {
      type: String,
      trim: true,
      default: "",
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    tags: {
      type: [String],
      default: [],
    },
    totalQuantity: {
      type: Number,
      required: true,
      min: [1, "Quantity must be at least 1"],
      default: 1,
    },
    availableQuantity: {
      type: Number,
      required: true,
      min: [0, "Available quantity cannot be negative"],
      default: 1,
    },
    timesBorrowed: {
      type: Number,
      default: 0,
      min: 0,
    },
    qrCodeData: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

bookSchema.virtual("status").get(function () {
  return this.availableQuantity > 0 ? "Available" : "Issued";
});

bookSchema.index({ title: "text", author: "text", category: "text", isbn: "text", tags: "text" });

export default mongoose.model("Book", bookSchema);
