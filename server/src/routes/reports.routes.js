import { Router } from "express";
import auth from "../middleware/auth.js";
import role from "../middleware/role.js";
import {
  getOperationalReport,
  getStockReport
} from "../controllers/reports.controller.js";

const router = Router();

router.get("/operational", auth, role("admin", "user"), getOperationalReport);
router.get("/stock", auth, role("admin", "user"), getStockReport);

export default router;
