import { z } from "zod";
import { email } from "./comunes.js";

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "La contraseña es requerida"),
});

export const updateProfileSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(3, "El nombre debe tener al menos 3 caracteres")
    .max(50, "El nombre no puede tener más de 50 caracteres")
    .optional(),
  email: email.optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "La contraseña actual es requerida"),
  newPassword: z.string().min(6, "La nueva contraseña debe tener al menos 6 caracteres"),
});
