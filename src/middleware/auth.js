import { verifyToken as verifyJWT } from "../libs/jwt.js";
import { getRoleName } from "../libs/roles.js";
import User from "../models/User.js";
import ErrorResponse from "../utils/errorResponse.js";

const obtenerToken = (req) => {
  if (req.cookies?.token) return req.cookies.token;
  const { authorization } = req.headers;
  if (authorization?.startsWith("Bearer ")) return authorization.split(" ")[1];
  return null;
};

export const protect = async (req, res, next) => {
  const token = obtenerToken(req);
  if (!token) {
    return next(new ErrorResponse("No autorizado para acceder a esta ruta", 401));
  }

  try {
    const decoded = await verifyJWT(token);
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return next(new ErrorResponse("No autorizado para acceder a esta ruta", 401));
    }
    req.user = { ...user.toObject(), id: user._id.toString(), rol: getRoleName(user.rol) };
    next();
  } catch (error) {
    const message =
      error.message === "Token expirado"
        ? "Tu sesión ha expirado, por favor inicia sesión nuevamente"
        : "Token de autenticación inválido";
    next(new ErrorResponse(message, 401));
  }
};

// Uso en rutas: authorize("admin") o authorize("admin", "empleado").
export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.rol)) {
    return next(new ErrorResponse("No tienes permiso para realizar esta acción", 403));
  }
  next();
};
