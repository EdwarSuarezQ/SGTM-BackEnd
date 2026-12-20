import express from "express";
import {
  createTarea,
  listTareas,
  getTarea,
  updateTarea,
  patchTarea,
  deleteTarea,
  tareasStats,
} from "../controllers/tareas.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validateSchema } from "../middleware/validate.js";
import { tareaSchema, parcial } from "../schemas/modulos.schema.js";
import { ROLES } from "../libs/roles.js";

const router = express.Router();
const lectura = authorize(ROLES.ADMIN, ROLES.EMPLEADO);
const edicion = authorize(ROLES.ADMIN, ROLES.EMPLEADO);
const soloAdmin = authorize(ROLES.ADMIN);

router.use(protect);

router
  .route("/")
  .get(lectura, listTareas)
  .post(soloAdmin, validateSchema(tareaSchema), createTarea);

router.get("/stats/summary", lectura, tareasStats);

router
  .route("/:id")
  .get(lectura, getTarea)
  .put(edicion, validateSchema(parcial(tareaSchema)), updateTarea)
  .patch(edicion, validateSchema(parcial(tareaSchema)), patchTarea)
  .delete(soloAdmin, deleteTarea);

export default router;
