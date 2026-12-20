import express from "express";
import { getResumenEstadisticas } from "../controllers/estadisticas.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { ROLES } from "../libs/roles.js";

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN));
router.get("/resumen", getResumenEstadisticas);

export default router;
