import express from "express";
import mongoose from "mongoose";
import morgan from "morgan";
import helmet from "helmet";
import compression from "compression";
import { rateLimit } from "express-rate-limit";
import cookieParser from "cookie-parser";
import cors from "cors";
import { config } from "./config.js";
import authRoutes from "./routes/auth.routes.js";
import userRoutes from "./routes/user.routes.js";
import tareasRoutes from "./routes/tareas.routes.js";
import embarquesRoutes from "./routes/embarques.routes.js";
import rutasRoutes from "./routes/rutas.routes.js";
import personalRoutes from "./routes/personal.routes.js";
import almacenRoutes from "./routes/almacen.routes.js";
import embarcacionesRoutes from "./routes/embarcaciones.routes.js";
import facturasRoutes from "./routes/facturas.routes.js";
import estadisticasRoutes from "./routes/estadisticas.routes.js";
import exportRoutes from "./routes/export.routes.js";
import errorHandler from "./middleware/error.js";

const app = express();

app.set("trust proxy", 1);
app.set("query parser", "simple");

const origenesPermitidos = config.corsOrigin
  .split(",")
  .map((origen) => origen.trim())
  .filter(Boolean);

app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin: (origin, callback) => callback(null, !origin || origenesPermitidos.includes(origin)),
    credentials: true,
  })
);

if (config.nodeEnv !== "test") {
  app.use(morgan(config.nodeEnv === "production" ? "combined" : "dev"));
}
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

app.get("/api/health", async (req, res) => {
  try {
    await mongoose.connection.db.admin().ping();
    res.json({ status: "ok", db: "ok" });
  } catch {
    res.status(503).json({ status: "error", db: "sin conexión" });
  }
});

const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Demasiados intentos de inicio de sesión. Espera 15 minutos e inténtalo de nuevo.",
  },
});

app.use(["/api/auth/login", "/api/auth/login-demo"], limiteLogin);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/tareas", tareasRoutes);
app.use("/api/embarques", embarquesRoutes);
app.use("/api/rutas", rutasRoutes);
app.use("/api/personal", personalRoutes);
app.use("/api/almacen", almacenRoutes);
app.use("/api/embarcaciones", embarcacionesRoutes);
app.use("/api/facturas", facturasRoutes);
app.use("/api/estadisticas", estadisticasRoutes);
app.use("/api/export", exportRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({ success: false, message: "Ruta no encontrada" });
});
app.use(errorHandler);

export default app;
