import { Router } from "express";
import auth from "../middleware/auth.js";
import role from "../middleware/role.js";
import {
  createSale,
  listSales
} from "../controllers/sales.controller.js";

const router = Router();

router.get("/", auth, listSales);
router.post("/", auth, role("admin", "user"), createSale);

export default router;
