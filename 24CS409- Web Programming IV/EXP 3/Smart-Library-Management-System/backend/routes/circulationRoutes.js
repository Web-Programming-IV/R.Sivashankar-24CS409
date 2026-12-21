import { Router } from "express";
import { authenticate, requireRole } from "../middleware/auth.js";
import {
  getCirculationRecords,
  issueBook,
  returnBook,
  payFine,
  renewBook,
  syncReminders,
} from "../controllers/circulationController.js";

const router = Router();

router.get("/", authenticate, getCirculationRecords);
router.post("/issue", authenticate, requireRole("admin"), issueBook);
router.post("/:id/return", authenticate, requireRole("admin"), returnBook);
router.post("/:id/pay-fine", authenticate, requireRole("admin"), payFine);
router.post("/:id/renew", authenticate, renewBook);
router.post("/sync-reminders", authenticate, requireRole("admin"), syncReminders);

export default router;
