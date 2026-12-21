import { Router } from "express";
import { authenticate, requireRole } from "../middleware/auth.js";
import {
  getStudents,
  createStudent,
  getMyHistory,
  getStudentById,
  updateStudent,
  deleteStudent,
} from "../controllers/studentController.js";

const router = Router();

router.get("/", authenticate, requireRole("admin"), getStudents);
router.post("/", authenticate, requireRole("admin"), createStudent);
router.get("/me/history", authenticate, requireRole("student"), getMyHistory);
router.get("/:id", authenticate, getStudentById);
router.put("/:id", authenticate, requireRole("admin"), updateStudent);
router.delete("/:id", authenticate, requireRole("admin"), deleteStudent);

export default router;
