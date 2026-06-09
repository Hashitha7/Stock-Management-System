import { Router } from "express";
import auth from "../middleware/auth.js";
import role from "../middleware/role.js";
import {
  createSupplier,
  deleteSupplier,
  listSuppliers,
  updateSupplier
} from "../controllers/suppliers.controller.js";

const router = Router();

router.get("/", auth, listSuppliers);
router.post("/", auth, role("admin", "user"), createSupplier);
router.put("/:id", auth, role("admin", "user"), updateSupplier);
router.delete("/:id", auth, role("admin", "user"), deleteSupplier);

export default router;
