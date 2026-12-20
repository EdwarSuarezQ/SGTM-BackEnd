import express from "express";
import {
  createEmbarcacion,
  listEmbarcaciones,
  getEmbarcacion,
  updateEmbarcacion,
  patchEmbarcacion,
  deleteEmbarcacion,
  getEmbarcacionesStats,
} from "../controllers/embarcaciones.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validateSchema } from "../middleware/validate.js";
import { embarcacionSchema, parcial } from "../schemas/modulos.schema.js";
import { ROLES } from "../libs/roles.js";

const router = express.Router();
const lectura = authorize(ROLES.ADMIN, ROLES.EMPLEADO);
const edicion = authorize(ROLES.ADMIN);
const soloAdmin = authorize(ROLES.ADMIN);

router.use(protect);

router
  .route("/")
  .get(lectura, listEmbarcaciones)
  .post(soloAdmin, validateSchema(embarcacionSchema), createEmbarcacion);

router.get("/stats/general", lectura, getEmbarcacionesStats);

router
  .route("/:id")
  .get(lectura, getEmbarcacion)
  .put(edicion, validateSchema(parcial(embarcacionSchema)), updateEmbarcacion)
  .patch(edicion, validateSchema(parcial(embarcacionSchema)), patchEmbarcacion)
  .delete(soloAdmin, deleteEmbarcacion);

export default router;
