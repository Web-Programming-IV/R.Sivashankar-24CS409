import { Router } from "express";
import { authenticate, requireRole } from "../middleware/auth.js";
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

router.get("/meta/categories", authenticate, getCategories);
router.get("/export/csv", authenticate, requireRole("admin"), exportBooksCsv);
router.get("/lookup/qr", authenticate, lookupBookByQR);
router.get("/", authenticate, getBooks);
router.get("/:id", authenticate, getBookById);
router.post("/", authenticate, requireRole("admin"), createBook);
router.put("/:id", authenticate, requireRole("admin"), updateBook);
router.delete("/:id", authenticate, requireRole("admin"), deleteBook);

export default router;
