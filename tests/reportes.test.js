import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";

let mongo;
let app;
let token;
let embarqueId;

const como = () => ({ Authorization: `Bearer ${token}` });

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri();
  process.env.JWT_SECRET = "secreto-de-prueba";

  ({ default: app } = await import("../src/app.js"));
  const User = (await import("../src/models/User.js")).default;
  const Tarea = (await import("../src/models/Tarea.js")).default;
  const Factura = (await import("../src/models/Factura.js")).default;
  const Embarque = (await import("../src/models/Embarque.js")).default;
  const Embarcacion = (await import("../src/models/Embarcacion.js")).default;
  const Almacen = (await import("../src/models/Almacen.js")).default;
  await mongoose.connect(process.env.MONGO_URI);

  const admin = await User.create({ nombre: "admin", email: "admin@sgtm.com", password: "clave-de-prueba", rol: 1 });
  token = (await request(app).post("/api/auth/login").send({ email: admin.email, password: "clave-de-prueba" })).body.token;

  const tarea = { descripcion: "d", departamento: "Operaciones" };
  await Tarea.create([
    { ...tarea, titulo: "Vieja", fecha: new Date("2025-01-10"), estado: "pendiente" },
    { ...tarea, titulo: "Enero en curso", fecha: new Date("2026-01-15"), estado: "en-progreso", prioridad: "alta" },
    { ...tarea, titulo: "Enero lista", fecha: new Date("2026-01-20"), estado: "completada" },
  ]);
  const barco = await Embarcacion.create({ nombre: "Pacífico", fecha: new Date(), capacidad: "100", tipo: "granel", estado: "en-ruta" });
  await Almacen.create([
    { nombre: "A", ubicacion: "x", capacidad: 10, ocupacion: 40, estado: "operativo" },
    { nombre: "B", ubicacion: "y", capacidad: 10, ocupacion: 0, estado: "mantenimiento" },
  ]);
  const embarque = await Embarque.create({
    numeroGuia: "GU-1",
    cliente: "Cliente",
    origen: "Buenaventura",
    destino: "Callao",
    fechaSalida: new Date("2026-01-05"),
    fechaEstimada: new Date("2026-01-12"),
    peso: 1000,
    valorDeclarado: 5000,
    embarcacionId: barco._id,
  });
  embarqueId = embarque._id;
  const factura = { cliente: "Cliente", fechaEmision: new Date("2026-01-10") };
  await Factura.create([
    { ...factura, idFactura: "F-1", monto: 100, estado: "pagada", embarqueId },
    { ...factura, idFactura: "F-2", monto: 50, estado: "vencida" },
    { ...factura, idFactura: "F-3", monto: 30, estado: "cancelada" },
    { ...factura, idFactura: "F-4", monto: 70, estado: "pendiente", fechaEmision: new Date("2025-06-01") },
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe("Estadísticas", () => {
  it("cuenta todos los estados y suma los montos", async () => {
    const res = await request(app).get("/api/estadisticas/resumen").set(como());
    expect(res.status).toBe(200);
    const { tareas, facturas, almacenes, embarcaciones, embarques } = res.body.data;
    expect(tareas.total).toBe(3);
    expect(tareas.porEstado).toEqual({ pendiente: 1, "en-progreso": 1, completada: 1 });
    expect(tareas.vencidas).toBe(2);
    expect(facturas.porEstado).toEqual({ pagada: 1, pendiente: 1, vencida: 1, cancelada: 1 });
    expect(facturas.facturado).toBe(220);
    expect(facturas.cobrado).toBe(100);
    expect(facturas.porCobrar).toBe(120);
    expect(almacenes.porEstado).toEqual({ operativo: 1, mantenimiento: 1, inoperativo: 0 });
    expect(almacenes.ocupacionPromedio).toBe(20);
    expect(embarcaciones.porEstado["en-ruta"]).toBe(1);
    expect(embarques.valorDeclarado).toBe(5000);
  });

  it("filtra tareas, embarques y facturas por el rango de fechas", async () => {
    const res = await request(app)
      .get("/api/estadisticas/resumen")
      .query({ desde: "2026-01-01T00:00:00.000Z", hasta: "2026-01-31T23:59:59.999Z" })
      .set(como());
    expect(res.status).toBe(200);
    const { tareas, facturas, almacenes } = res.body.data;
    expect(tareas.total).toBe(2);
    expect(facturas.total).toBe(3);
    expect(facturas.porCobrar).toBe(50);
    expect(almacenes.total).toBe(2);
  });

  it("rechaza fechas inválidas o en desorden", async () => {
    const mala = await request(app).get("/api/estadisticas/resumen").query({ desde: "nada" }).set(como());
    expect(mala.status).toBe(400);
    const invertida = await request(app)
      .get("/api/estadisticas/resumen")
      .query({ desde: "2026-02-01", hasta: "2026-01-01" })
      .set(como());
    expect(invertida.status).toBe(400);
  });
});

describe("Exportación", () => {
  it("aplica el filtro de estado y de fechas", async () => {
    const res = await request(app)
      .get("/api/export/facturas")
      .query({ estado: "vencida", desde: "2026-01-01" })
      .set(como());
    expect(res.status).toBe(200);
    expect(res.body.data.map((f) => f.idFactura)).toEqual(["F-2"]);
  });

  it("incluye los nombres de los registros relacionados y no el campo __v", async () => {
    const embarques = await request(app).get("/api/export/embarques").set(como());
    expect(embarques.body.data[0].embarcacionId.nombre).toBe("Pacífico");
    expect(embarques.body.data[0]).not.toHaveProperty("__v");
    const facturas = await request(app).get("/api/export/facturas").query({ estado: "pagada" }).set(como());
    expect(facturas.body.data[0].embarqueId.numeroGuia).toBe("GU-1");
  });

  it("rechaza estados que no existen y recursos desconocidos", async () => {
    const estado = await request(app).get("/api/export/facturas").query({ estado: "inventado" }).set(como());
    expect(estado.status).toBe(400);
    const inyeccion = await request(app).get("/api/export/facturas?estado[$ne]=pagada").set(como());
    expect(inyeccion.status).toBe(200);
    expect(inyeccion.body.total).toBe(4);
    const recurso = await request(app).get("/api/export/constructor").set(como());
    expect(recurso.status).toBe(400);
  });
});
