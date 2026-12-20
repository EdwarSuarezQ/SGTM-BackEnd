import express from "express";
import {
  createEmbarque,
  listEmbarques,
  getEmbarque,
  updateEmbarque,
  patchEmbarque,
  deleteEmbarque,
  getEstadisticas,
} from "../controllers/embarques.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validateSchema } from "../middleware/validate.js";
import { embarqueSchema, parcial } from "../schemas/modulos.schema.js";
import { ROLES } from "../libs/roles.js";

const router = express.Router();
const lectura = authorize(ROLES.ADMIN, ROLES.EMPLEADO, ROLES.CLIENTE);
const edicion = authorize(ROLES.ADMIN);
const soloAdmin = authorize(ROLES.ADMIN);

router.use(protect);

router
  .route("/")
  .get(lectura, listEmbarques)
  .post(soloAdmin, validateSchema(embarqueSchema), createEmbarque);

router.get("/stats/estadisticas", lectura, getEstadisticas);

router
  .route("/:id")
  .get(lectura, getEmbarque)
  .put(edicion, validateSchema(parcial(embarqueSchema)), updateEmbarque)
  .patch(edicion, validateSchema(parcial(embarqueSchema)), patchEmbarque)
  .delete(soloAdmin, deleteEmbarque);

export default router;
