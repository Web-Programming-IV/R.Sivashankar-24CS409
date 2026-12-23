import { Router } from "express";
import { body } from "express-validator";
import { authenticate, requireRole } from "../middleware/auth.js";
import { handleValidationErrors } from "../middleware/validateMiddleware.js";
import {
  getCategories,
  exportBooksCsv,
  lookupBookByQR,
  getBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
} from "../controllers/bookController.js";

const router = Router();

const createBookValidation = [
  body("title").trim().notEmpty().withMessage("Book title is required."),
  body("author").trim().notEmpty().withMessage("Author name is required."),
  body("isbn").trim().notEmpty().withMessage("ISBN is required."),
  body("category").trim().notEmpty().withMessage("Category is required."),
  body("totalQuantity")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Total quantity must be at least 1."),
];

const updateBookValidation = [
  body("title").optional().trim().notEmpty().withMessage("Book title cannot be empty."),
  body("author").optional().trim().notEmpty().withMessage("Author name cannot be empty."),
  body("isbn").optional().trim().notEmpty().withMessage("ISBN cannot be empty."),
  body("category").optional().trim().notEmpty().withMessage("Category cannot be empty."),
  body("totalQuantity")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Total quantity must be at least 1."),
];

router.get("/meta/categories", authenticate, getCategories);
router.get("/export/csv", authenticate, requireRole("admin"), exportBooksCsv);
router.get("/lookup/qr", authenticate, lookupBookByQR);
router.get("/", authenticate, getBooks);
router.get("/:id", authenticate, getBookById);
router.post("/", authenticate, requireRole("admin"), createBookValidation, handleValidationErrors, createBook);
router.put("/:id", authenticate, requireRole("admin"), updateBookValidation, handleValidationErrors, updateBook);
router.delete("/:id", authenticate, requireRole("admin"), deleteBook);

export default router;
