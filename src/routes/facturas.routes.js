import express from "express";
import {
  createFactura,
  listFacturas,
  getFactura,
  updateFactura,
  patchFactura,
  deleteFactura,
  facturasStats,
} from "../controllers/facturas.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validateSchema } from "../middleware/validate.js";
import { facturaSchema, parcial } from "../schemas/modulos.schema.js";
import { ROLES } from "../libs/roles.js";

const router = express.Router();
const lectura = authorize(ROLES.ADMIN, ROLES.EMPLEADO, ROLES.CLIENTE);
const edicion = authorize(ROLES.ADMIN);
const soloAdmin = authorize(ROLES.ADMIN);

router.use(protect);

router
  .route("/")
  .get(lectura, listFacturas)
  .post(soloAdmin, validateSchema(facturaSchema), createFactura);

router.get("/stats/summary", lectura, facturasStats);

router
  .route("/:id")
  .get(lectura, getFactura)
  .put(edicion, validateSchema(parcial(facturaSchema)), updateFactura)
  .patch(edicion, validateSchema(parcial(facturaSchema)), patchFactura)
  .delete(soloAdmin, deleteFactura);

export default router;
