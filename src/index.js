import { config } from "./config.js";
import app from "./app.js";
import { connectDB } from "./db.js";
import { createRoles, createDocumentTypes } from "./libs/initialSetup.js";

app.listen(config.port, () => {
  console.info(`Servidor escuchando en el puerto ${config.port}`);
});

connectDB().then(async () => {
  await createRoles();
  await createDocumentTypes();
});
