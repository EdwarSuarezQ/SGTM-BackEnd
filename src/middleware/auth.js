import { verifyToken as verifyJWT } from "../libs/jwt.js";
import { getRoleName } from "../libs/roles.js";
import User from "../models/User.js";
import ErrorResponse from "../utils/errorResponse.js";
import { DEMO_EMAIL } from "../config.js";

const METODOS_LECTURA = ["GET", "HEAD", "OPTIONS"];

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

  let decoded;
  try {
    decoded = await verifyJWT(token);
  } catch (error) {
    const message =
      error.message === "Token expirado"
        ? "Tu sesión ha expirado, por favor inicia sesión nuevamente"
        : "Token de autenticación inválido";
    return next(new ErrorResponse(message, 401));
  }

  let user;
  try {
    user = await User.findById(decoded.id).select("-password");
  } catch (error) {
    return next(error);
  }
  if (!user) {
    return next(new ErrorResponse("No autorizado para acceder a esta ruta", 401));
  }

  req.user = { ...user.toObject(), id: user._id.toString(), rol: getRoleName(user.rol) };
  if (DEMO_EMAIL && user.email === DEMO_EMAIL && !METODOS_LECTURA.includes(req.method)) {
    return next(new ErrorResponse("La cuenta demo es de solo lectura.", 403));
  }
  next();
};

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.rol)) {
    return next(new ErrorResponse("No tienes permiso para realizar esta acción", 403));
  }
  next();
};
