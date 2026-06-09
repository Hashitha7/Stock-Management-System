import { Router } from "express";
import auth from "../middleware/auth.js";
import role from "../middleware/role.js";
import {
  createPurchase,
  listPurchases
} from "../controllers/purchases.controller.js";

const router = Router();

router.get("/", auth, listPurchases);
router.post("/", auth, role("admin", "user"), createPurchase);

export default router;
