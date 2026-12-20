import express from "express";
import { exportCollection } from "../controllers/export.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { ROLES } from "../libs/roles.js";

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN));
router.get("/:recurso", exportCollection);

export default router;
