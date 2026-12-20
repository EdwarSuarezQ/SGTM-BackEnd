import express from "express";
import {
  createAlmacen,
  listAlmacenes,
  getAlmacen,
  updateAlmacen,
  patchAlmacen,
  deleteAlmacen,
  almacenesStats,
} from "../controllers/almacen.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validateSchema } from "../middleware/validate.js";
import { almacenSchema, parcial } from "../schemas/modulos.schema.js";
import { ROLES } from "../libs/roles.js";

const router = express.Router();
const lectura = authorize(ROLES.ADMIN, ROLES.EMPLEADO);
const edicion = authorize(ROLES.ADMIN);
const soloAdmin = authorize(ROLES.ADMIN);

router.use(protect);

router
  .route("/")
  .get(lectura, listAlmacenes)
  .post(soloAdmin, validateSchema(almacenSchema), createAlmacen);

router.get("/stats/summary", lectura, almacenesStats);

router
  .route("/:id")
  .get(lectura, getAlmacen)
  .put(edicion, validateSchema(parcial(almacenSchema)), updateAlmacen)
  .patch(edicion, validateSchema(parcial(almacenSchema)), patchAlmacen)
  .delete(soloAdmin, deleteAlmacen);

export default router;
