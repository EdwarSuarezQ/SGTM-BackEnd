import express from "express";
import {
  createPersonal,
  listPersonal,
  getPersonal,
  updatePersonal,
  patchPersonal,
  deletePersonal,
  personalStats,
} from "../controllers/personal.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validateSchema } from "../middleware/validate.js";
import { personalSchema, parcial } from "../schemas/modulos.schema.js";
import { ROLES } from "../libs/roles.js";

const router = express.Router();
const lectura = authorize(ROLES.ADMIN);
const edicion = authorize(ROLES.ADMIN);
const soloAdmin = authorize(ROLES.ADMIN);

router.use(protect);

router
  .route("/")
  .get(lectura, listPersonal)
  .post(soloAdmin, validateSchema(personalSchema), createPersonal);

router.get("/stats/summary", lectura, personalStats);

router
  .route("/:id")
  .get(lectura, getPersonal)
  .put(edicion, validateSchema(parcial(personalSchema)), updatePersonal)
  .patch(edicion, validateSchema(parcial(personalSchema)), patchPersonal)
  .delete(soloAdmin, deletePersonal);

export default router;
