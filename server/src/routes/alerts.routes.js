import { Router } from "express";
import auth from "../middleware/auth.js";
import { listLowStockAlerts } from "../controllers/alerts.controller.js";

const router = Router();

router.get("/low-stock", auth, listLowStockAlerts);

export default router;
