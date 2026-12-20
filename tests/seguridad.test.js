import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import request from "supertest";

let mongo;
let app;
let User;
let Personal;
let Tarea;
let Factura;
const tokens = {};
const ids = {};

const CLAVE = "clave-de-prueba";

const crearUsuario = async (nombre, rol) => {
  const user = await User.create({ nombre, email: `${nombre}@sgtm.com`, password: CLAVE, rol });
  const res = await request(app)
    .post("/api/auth/login")
    .send({ email: user.email, password: CLAVE });
  tokens[nombre] = res.body.token;
  return user;
};

const como = (nombre) => ({ Authorization: `Bearer ${tokens[nombre]}` });

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri();
  process.env.JWT_SECRET = "secreto-de-prueba";

  ({ default: app } = await import("../src/app.js"));
  ({ default: User } = await import("../src/models/User.js"));
  ({ default: Personal } = await import("../src/models/Personal.js"));
  ({ default: Tarea } = await import("../src/models/Tarea.js"));
  ({ default: Factura } = await import("../src/models/Factura.js"));
  await mongoose.connect(process.env.MONGO_URI);

  const admin = await crearUsuario("admin", 1);
  const empleado = await crearUsuario("empleado", 2);
  const cliente = await crearUsuario("cliente", 3);
  const otroEmpleado = await crearUsuario("otro", 2);
  ids.admin = admin._id;
  ids.cliente = cliente._id;

  const fichaBase = { puesto: "Operario", departamento: "Operaciones", tipoDocumento: 1 };
  const ficha = await Personal.create({
    ...fichaBase,
    nombre: "Empleado",
    email: empleado.email,
    numeroDocumento: "1001",
    usuarioId: empleado._id,
  });
  const fichaOtro = await Personal.create({
    ...fichaBase,
    nombre: "Otro",
    email: otroEmpleado.email,
    numeroDocumento: "1002",
    usuarioId: otroEmpleado._id,
  });

  const tareaBase = { descripcion: "Revisar", fecha: new Date(), departamento: "Operaciones" };
  ids.tareaPropia = (await Tarea.create({ ...tareaBase, titulo: "Propia", asignadoId: ficha._id, usuarioId: empleado._id }))._id;
  ids.tareaAjena = (await Tarea.create({ ...tareaBase, titulo: "Ajena", asignadoId: fichaOtro._id, usuarioId: otroEmpleado._id }))._id;

  const facturaBase = { cliente: "Naviera", fechaEmision: new Date(), monto: 100 };
  ids.facturaCliente = (await Factura.create({ ...facturaBase, idFactura: "F-1", usuarioId: cliente._id }))._id;
  ids.facturaAjena = (await Factura.create({ ...facturaBase, idFactura: "F-2", usuarioId: admin._id }))._id;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe("Autenticación", () => {
  test("el login devuelve token y el nombre del rol", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@sgtm.com", password: CLAVE });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.rol).toBe("admin");
  });

  test("contraseña incorrecta → 401 sin detalles", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@sgtm.com", password: "incorrecta" });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Credenciales inválidas");
  });

  test("cuerpo inválido → 400 con errores por campo", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "no-es-email" });
    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty("email");
    expect(res.body.errors).toHaveProperty("password");
  });

  test("sin token → 401", async () => {
    const res = await request(app).get("/api/tareas");
    expect(res.status).toBe(401);
  });

  test("no existe registro público", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ nombre: "X", email: "x@x.com", password: "123456" });
    expect(res.status).toBe(404);
  });
});

describe("Rutas solo para admin", () => {
  const soloAdmin = [
    "/api/users",
    "/api/export/facturas",
    "/api/export/personal",
    "/api/estadisticas/resumen",
    "/api/personal",
  ];

  test.each(soloAdmin)("%s rechaza a empleado y cliente", async (ruta) => {
    for (const rol of ["empleado", "cliente"]) {
      const res = await request(app).get(ruta).set(como(rol));
      expect(res.status).toBe(403);
    }
  });

  test.each(soloAdmin)("%s responde al admin", async (ruta) => {
    const res = await request(app).get(ruta).set(como("admin"));
    expect(res.status).toBe(200);
  });

  test("/api/users no devuelve contraseñas", async () => {
    const res = await request(app).get("/api/users").set(como("admin"));
    expect(JSON.stringify(res.body)).not.toContain("password");
  });
});

describe("Escritura en catálogos", () => {
  const embarcacion = { nombre: "Pacífico", fecha: "2026-01-10", capacidad: "500 TEU", tipo: "contenedor" };

  test("un empleado no puede crear embarcaciones", async () => {
    const res = await request(app).post("/api/embarcaciones").set(como("empleado")).send(embarcacion);
    expect(res.status).toBe(403);
  });

  test("un cliente no puede leer embarcaciones", async () => {
    const res = await request(app).get("/api/embarcaciones").set(como("cliente"));
    expect(res.status).toBe(403);
  });

  test("el admin crea y los campos no permitidos se descartan", async () => {
    const res = await request(app)
      .post("/api/embarcaciones")
      .set(como("admin"))
      .send({ ...embarcacion, _id: "000000000000000000000000", createdAt: "2000-01-01", hack: true });
    expect(res.status).toBe(201);
    expect(res.body.data._id).not.toBe("000000000000000000000000");
    expect(res.body.data.hack).toBeUndefined();
  });

  test("datos inválidos → 400 con errores por campo", async () => {
    const res = await request(app)
      .post("/api/embarcaciones")
      .set(como("admin"))
      .send({ nombre: "", tipo: "submarino" });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.errors)).toEqual(expect.arrayContaining(["nombre", "tipo", "fecha"]));
  });
});

describe("Tareas: cada empleado solo ve y cambia las suyas", () => {
  test("el listado del empleado solo trae sus tareas", async () => {
    const res = await request(app).get("/api/tareas").set(como("empleado"));
    expect(res.status).toBe(200);
    expect(res.body.data.items.map((t) => t.titulo)).toEqual(["Propia"]);
  });

  test("una tarea ajena responde 404 al leerla o editarla", async () => {
    const leer = await request(app).get(`/api/tareas/${ids.tareaAjena}`).set(como("empleado"));
    const editar = await request(app)
      .patch(`/api/tareas/${ids.tareaAjena}`)
      .set(como("empleado"))
      .send({ estado: "completada" });
    expect(leer.status).toBe(404);
    expect(editar.status).toBe(404);
    expect((await Tarea.findById(ids.tareaAjena)).estado).toBe("pendiente");
  });

  test("en una tarea propia solo cambia el estado", async () => {
    const res = await request(app)
      .patch(`/api/tareas/${ids.tareaPropia}`)
      .set(como("empleado"))
      .send({ estado: "completada", titulo: "Cambiado" });
    expect(res.status).toBe(200);
    const tarea = await Tarea.findById(ids.tareaPropia);
    expect(tarea.estado).toBe("completada");
    expect(tarea.titulo).toBe("Propia");
  });

  test("sin estado, el empleado no puede editar", async () => {
    const res = await request(app)
      .put(`/api/tareas/${ids.tareaPropia}`)
      .set(como("empleado"))
      .send({ titulo: "Cambiado" });
    expect(res.status).toBe(403);
  });

  test("el empleado no puede borrar ni crear tareas", async () => {
    const borrar = await request(app).delete(`/api/tareas/${ids.tareaPropia}`).set(como("empleado"));
    const crear = await request(app).post("/api/tareas").set(como("empleado")).send({ titulo: "Nueva" });
    expect(borrar.status).toBe(403);
    expect(crear.status).toBe(403);
  });

  test("un cliente no accede a tareas", async () => {
    const res = await request(app).get("/api/tareas").set(como("cliente"));
    expect(res.status).toBe(403);
  });
});

describe("Facturas: cada usuario solo ve las suyas", () => {
  test("el cliente solo lista sus facturas", async () => {
    const res = await request(app).get("/api/facturas").set(como("cliente"));
    expect(res.status).toBe(200);
    expect(res.body.data.items.map((f) => f.idFactura)).toEqual(["F-1"]);
  });

  test("una factura ajena responde 404", async () => {
    const res = await request(app).get(`/api/facturas/${ids.facturaAjena}`).set(como("cliente"));
    expect(res.status).toBe(404);
  });

  test("las estadísticas del cliente solo cuentan sus facturas", async () => {
    const res = await request(app).get("/api/facturas/stats/summary").set(como("cliente"));
    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(1);
  });
});

describe("Entradas maliciosas", () => {
  test("una búsqueda con caracteres de regex no rompe el servidor", async () => {
    const res = await request(app).get("/api/facturas?q=(((").set(como("admin"));
    expect(res.status).toBe(200);
  });

  test("los operadores de MongoDB en la URL no se interpretan", async () => {
    const res = await request(app).get("/api/facturas?estado[$ne]=pagada").set(como("cliente"));
    expect(res.status).toBe(200);
    expect(res.body.data.items.map((f) => f.idFactura)).toEqual(["F-1"]);
  });

  test("un ID mal formado → 400, no 500", async () => {
    const res = await request(app).get("/api/facturas/no-es-un-id").set(como("admin"));
    expect(res.status).toBe(400);
  });

  test("una ruta inexistente → 404 en JSON", async () => {
    const res = await request(app).get("/api/no-existe").set(como("admin"));
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});

describe("Robustez", () => {
  test("/api/health responde sin token y comprueba la base", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", db: "ok" });
  });

  test("helmet añade cabeceras de seguridad", async () => {
    const res = await request(app).get("/api/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  test("un origen no autorizado no recibe cabeceras CORS", async () => {
    const res = await request(app).get("/api/health").set("Origin", "https://sitio-ajeno.com");
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });

  test("el login se bloquea tras demasiados intentos", async () => {
    let ultima;
    for (let i = 0; i < 11; i++) {
      ultima = await request(app)
        .post("/api/auth/login")
        .send({ email: "admin@sgtm.com", password: "incorrecta" });
    }
    expect(ultima.status).toBe(429);
    expect(ultima.body.success).toBe(false);
  });
});
