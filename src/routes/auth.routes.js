import express from "express";
import {
  login,
  loginDemo,
  verifyToken,
  logout,
  updateProfile,
  changePassword,
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.js";
import { validateSchema } from "../middleware/validate.js";
import {
  loginSchema,
  updateProfileSchema,
  changePasswordSchema,
} from "../schemas/auth.schema.js";

const router = express.Router();

router.post("/login", validateSchema(loginSchema), login);
router.post("/login-demo", loginDemo);
router.post("/logout", logout);
router.get("/verify-token", verifyToken);
router.put("/profile", protect, validateSchema(updateProfileSchema), updateProfile);
router.put("/change-password", protect, validateSchema(changePasswordSchema), changePassword);

export default router;
