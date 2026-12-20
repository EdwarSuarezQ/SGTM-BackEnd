import dotenv from "dotenv";

dotenv.config({ quiet: true });

const requeridas = ["MONGO_URI", "JWT_SECRET"];
const faltantes = requeridas.filter((nombre) => !process.env[nombre]);

if (faltantes.length > 0) {
  console.error(
    `Faltan variables de entorno: ${faltantes.join(", ")}. Revisa tu .env (ver .env.example).`
  );
  process.exit(1);
}

export const config = {
  port: process.env.PORT || 4000,
  mongoUri: process.env.MONGO_URI,
  corsOrigin: process.env.CORS_ORIGIN || "",
  nodeEnv: process.env.NODE_ENV || "development",
};

export const JWT_SECRET = process.env.JWT_SECRET;
export const JWT_EXPIRE = process.env.JWT_EXPIRE || "12h";
export const DEMO_EMAIL = process.env.DEMO_EMAIL;

export default {
  ...config,
  JWT_SECRET,
  JWT_EXPIRE,
};
