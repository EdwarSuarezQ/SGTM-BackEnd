import { config } from "../config.js";

// Manejador único de errores: traduce los errores conocidos a respuestas 4xx
// y nunca devuelve detalles internos al cliente.
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  let status = err.statusCode || 500;
  let message = err.statusCode ? err.message : "Error en el servidor";
  let errors;

  if (err.name === "ValidationError" && err.errors) {
    status = 400;
    message = "Error de validación";
    errors = Object.fromEntries(
      Object.entries(err.errors).map(([campo, e]) => [campo, e.message])
    );
  } else if (err.name === "CastError") {
    status = 400;
    message = `Valor inválido para ${err.path}`;
  } else if (err.code === 11000) {
    status = 400;
    const campo = Object.keys(err.keyPattern || err.keyValue || {})[0] || "valor";
    message = `El campo ${campo} ya está registrado`;
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "El cuerpo de la petición no es JSON válido";
  }

  if (status >= 500 && config.nodeEnv !== "test") {
    console.error(err);
  }

  res.status(status).json({ success: false, message, ...(errors && { errors }) });
};

export default errorHandler;
