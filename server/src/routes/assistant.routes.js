import { Router } from "express";
import auth from "../middleware/auth.js";
import role from "../middleware/role.js";
import { queryAssistant } from "../controllers/assistant.controller.js";

const router = Router();

router.post("/query", auth, role("admin", "user"), queryAssistant);

export default router;