import express from "express";
import {
  createRuta,
  listRutas,
  getRuta,
  updateRuta,
  patchRuta,
  deleteRuta,
  rutasStats,
} from "../controllers/rutas.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validateSchema } from "../middleware/validate.js";
import { rutaSchema, parcial } from "../schemas/modulos.schema.js";
import { ROLES } from "../libs/roles.js";

const router = express.Router();
const lectura = authorize(ROLES.ADMIN, ROLES.EMPLEADO);
const edicion = authorize(ROLES.ADMIN);
const soloAdmin = authorize(ROLES.ADMIN);

router.use(protect);

router
  .route("/")
  .get(lectura, listRutas)
  .post(soloAdmin, validateSchema(rutaSchema), createRuta);

router.get("/stats/summary", lectura, rutasStats);

router
  .route("/:id")
  .get(lectura, getRuta)
  .put(edicion, validateSchema(parcial(rutaSchema)), updateRuta)
  .patch(edicion, validateSchema(parcial(rutaSchema)), patchRuta)
  .delete(soloAdmin, deleteRuta);

export default router;
