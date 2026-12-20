import dotenv from "dotenv";
import mongoose from "mongoose";
import { sembrarDemo } from "./libs/sembrarDemo.js";
import { createRoles, createDocumentTypes } from "./libs/initialSetup.js";

dotenv.config({ quiet: true });

const { MONGO_URI, DEMO_EMAIL, DEMO_PASSWORD } = process.env;

if (!MONGO_URI || !DEMO_EMAIL || !DEMO_PASSWORD) {
  console.error("Faltan variables en el .env: MONGO_URI, DEMO_EMAIL y DEMO_PASSWORD son obligatorias.");
  process.exit(1);
}

try {
  await mongoose.connect(MONGO_URI);
  await createRoles();
  await createDocumentTypes();
  const resumen = await sembrarDemo({ email: DEMO_EMAIL, password: DEMO_PASSWORD });
  console.info("Datos de demostración listos:", resumen);
} catch (error) {
  console.error("No se pudo completar el seed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
