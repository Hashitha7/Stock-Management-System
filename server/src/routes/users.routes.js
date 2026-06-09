import { Router } from "express";
import auth from "../middleware/auth.js";
import role from "../middleware/role.js";
import {
	changeOwnPassword,
	createUser,
	listUsers,
	resetPassword,
	updateUser
} from "../controllers/users.controller.js";

const router = Router();

router.get("/", auth, role("admin"), listUsers);
router.post("/", auth, role("admin"), createUser);
router.patch("/me/password", auth, changeOwnPassword);
router.patch("/:id", auth, role("admin"), updateUser);
router.patch("/:id/password", auth, role("admin"), resetPassword);

export default router;
