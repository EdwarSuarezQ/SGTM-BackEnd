import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";

let mongo;
let app;
let sembrarDemo;
let modelos;
const DEMO = { email: "demo@sgtm.com", password: "clave-demo-prueba" };

const contar = async () =>
  Object.fromEntries(
    await Promise.all(
      Object.entries(modelos).map(async ([nombre, Model]) => [nombre, await Model.countDocuments()])
    )
  );

const tokenDemo = async () => (await request(app).post("/api/auth/login-demo")).body.token;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri();
  process.env.JWT_SECRET = "secreto-de-prueba";
  process.env.DEMO_EMAIL = DEMO.email;

  ({ default: app } = await import("../src/app.js"));
  ({ sembrarDemo } = await import("../src/libs/sembrarDemo.js"));
  modelos = {
    usuarios: (await import("../src/models/User.js")).default,
    embarcaciones: (await import("../src/models/Embarcacion.js")).default,
    rutas: (await import("../src/models/Ruta.js")).default,
    almacenes: (await import("../src/models/Almacen.js")).default,
    personal: (await import("../src/models/Personal.js")).default,
    embarques: (await import("../src/models/Embarque.js")).default,
    facturas: (await import("../src/models/Factura.js")).default,
    tareas: (await import("../src/models/Tarea.js")).default,
  };
  await mongoose.connect(process.env.MONGO_URI);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe("Seed de datos de demostración", () => {
  test("exige el correo y la contraseña del demo", async () => {
    await expect(sembrarDemo({ email: DEMO.email })).rejects.toThrow("DEMO_PASSWORD");
  });

  test("llena todos los módulos y vincula las relaciones", async () => {
    const resumen = await sembrarDemo(DEMO);
    expect(resumen).toMatchObject({ usuario: DEMO.email, embarcaciones: 4, rutas: 4, almacenes: 3, personal: 5, embarques: 6, facturas: 6, tareas: 6 });

    const embarque = await modelos.embarques.findOne({ numeroGuia: "DEMO-GU-002" }).populate("embarcacionId rutaId almacenId supervisorId");
    expect(embarque.embarcacionId.nombre).toBe("Pacífico Express");
    expect(embarque.rutaId.idRuta).toBe("RT-002");
    expect(embarque.supervisorId.numeroDocumento).toBe("DEMO-1002");

    const tarea = await modelos.tareas.findOne({ titulo: /contenedores refrigerados/ });
    expect(tarea.asignado).toBe("Andrés Valencia");
  });

  test("se puede repetir sin duplicar ni borrar otros datos", async () => {
    await modelos.embarcaciones.create({ nombre: "Barco real", fecha: new Date(), capacidad: "100 t", tipo: "general" });
    const antes = await contar();
    await sembrarDemo(DEMO);
    expect(await contar()).toEqual(antes);
    expect(await modelos.embarcaciones.exists({ nombre: "Barco real" })).toBeTruthy();
  });

  test("actualiza la contraseña del demo si cambia", async () => {
    await sembrarDemo({ ...DEMO, password: "otra-clave-demo" });
    const res = await request(app).post("/api/auth/login").send({ email: DEMO.email, password: "otra-clave-demo" });
    expect(res.status).toBe(200);
    expect(res.body.user.esDemo).toBe(true);
  });
});

describe("Cuenta demo", () => {
  test("entra sin enviar credenciales y es admin", async () => {
    const res = await request(app).post("/api/auth/login-demo");
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ email: DEMO.email, rol: "admin", esDemo: true });
  });

  test("ve el dashboard con datos", async () => {
    const res = await request(app).get("/api/estadisticas/resumen").set("Authorization", `Bearer ${await tokenDemo()}`);
    expect(res.status).toBe(200);
    expect(res.body.data.embarques.total).toBeGreaterThan(0);
    expect(res.body.data.facturas.total).toBeGreaterThan(0);
  });

  test.each([
    ["post", "/api/embarcaciones"],
    ["delete", "/api/rutas/000000000000000000000000"],
    ["put", "/api/auth/profile"],
    ["put", "/api/auth/change-password"],
  ])("es de solo lectura: %s %s → 403", async (metodo, ruta) => {
    const res = await request(app)[metodo](ruta).set("Authorization", `Bearer ${await tokenDemo()}`).send({});
    expect(res.status).toBe(403);
    expect(res.body.message).toBe("La cuenta demo es de solo lectura.");
  });

  test("sin usuario demo en la base → 404", async () => {
    await modelos.usuarios.deleteOne({ email: DEMO.email });
    const res = await request(app).post("/api/auth/login-demo");
    expect(res.status).toBe(404);
  });
});
