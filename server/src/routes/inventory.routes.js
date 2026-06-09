import { Router } from "express";
import auth from "../middleware/auth.js";
import role from "../middleware/role.js";
import {
  createInventoryItem,
  deleteInventoryItem,
  listInventory,
  updateInventoryItem
} from "../controllers/inventory.controller.js";

const router = Router();

router.get("/", auth, listInventory);
router.post("/", auth, role("admin", "user"), createInventoryItem);
router.put("/:id", auth, role("admin", "user"), updateInventoryItem);
router.delete("/:id", auth, role("admin", "user"), deleteInventoryItem);

export default router;
