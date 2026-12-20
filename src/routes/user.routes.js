import express from "express";
import { listUsers } from "../controllers/users.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { ROLES } from "../libs/roles.js";

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN));
router.get("/", listUsers);

export default router;
