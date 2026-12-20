import mongoose from "mongoose";
import { config } from "./config.js";

const ESPERA_ENTRE_INTENTOS_MS = 5000;

export const connectDB = async () => {
  for (let intento = 1; ; intento++) {
    try {
      await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 10000 });
      console.info("MongoDB conectado");
      return;
    } catch (error) {
      console.error(`MongoDB: intento ${intento} fallido (${error.message}). Reintentando...`);
      await new Promise((resolver) => setTimeout(resolver, ESPERA_ENTRE_INTENTOS_MS));
    }
  }
};
