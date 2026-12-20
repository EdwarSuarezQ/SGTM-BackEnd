import { readFile } from "node:fs/promises";
import User from "../models/User.js";
import Embarcacion from "../models/Embarcacion.js";
import Ruta from "../models/Ruta.js";
import Almacen from "../models/Almacen.js";
import Personal from "../models/Personal.js";
import Embarque from "../models/Embarque.js";
import Factura from "../models/Factura.js";
import Tarea from "../models/Tarea.js";

const RUTA_DATOS = new URL("../data/demo.json", import.meta.url);

const enDias = (dias) => {
  const fecha = new Date();
  fecha.setUTCHours(17, 0, 0, 0);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha;
};

const guardar = (Model, filtro, datos) =>
  Model.findOneAndUpdate(
    filtro,
    { $set: { ...datos, updatedAt: new Date() } },
    { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
  );

const indexar = (documentos, campo) =>
  Object.fromEntries(documentos.map((doc) => [doc[campo], doc]));

const sembrarUsuario = async ({ email, password }, datos) => {
  let usuario = await User.findOne({ email });
  if (!usuario) usuario = new User({ email });
  usuario.set({ nombre: datos.nombre, rol: datos.rol, password });
  await usuario.save();
  return usuario;
};

export const sembrarDemo = async ({ email, password }) => {
  if (!email || !password) {
    throw new Error("Faltan DEMO_EMAIL y DEMO_PASSWORD en el .env");
  }

  const datos = JSON.parse(await readFile(RUTA_DATOS, "utf-8"));
  const usuario = await sembrarUsuario({ email, password }, datos.usuario);

  const embarcaciones = indexar(
    await Promise.all(
      datos.embarcaciones.map(({ fechaDias, ...e }) =>
        guardar(Embarcacion, { nombre: e.nombre }, { ...e, fecha: enDias(fechaDias) })
      )
    ),
    "nombre"
  );

  const rutas = indexar(
    await Promise.all(datos.rutas.map((r) => guardar(Ruta, { idRuta: r.idRuta }, r))),
    "idRuta"
  );

  const almacenes = indexar(
    await Promise.all(
      datos.almacenes.map(({ mantenimientoDias, ...a }) =>
        guardar(Almacen, { nombre: a.nombre }, { ...a, proximoMantenimiento: enDias(mantenimientoDias) })
      )
    ),
    "nombre"
  );

  const personal = indexar(
    await Promise.all(
      datos.personal.map((p) => guardar(Personal, { numeroDocumento: p.numeroDocumento }, p))
    ),
    "numeroDocumento"
  );

  const embarques = indexar(
    await Promise.all(
      datos.embarques.map(({ embarcacion, ruta, almacen, supervisor, salidaDias, llegadaDias, ...e }) =>
        guardar(
          Embarque,
          { numeroGuia: e.numeroGuia },
          {
            ...e,
            embarcacionId: embarcaciones[embarcacion]._id,
            rutaId: rutas[ruta]._id,
            almacenId: almacenes[almacen]._id,
            supervisorId: personal[supervisor]._id,
            usuarioId: usuario._id,
            fechaSalida: enDias(salidaDias),
            fechaEstimada: enDias(llegadaDias),
          }
        )
      )
    ),
    "numeroGuia"
  );

  const facturas = await Promise.all(
    datos.facturas.map(({ embarque, emisionDias, vencimientoDias, ...f }) =>
      guardar(
        Factura,
        { idFactura: f.idFactura },
        {
          ...f,
          embarqueId: embarques[embarque]._id,
          usuarioId: usuario._id,
          fechaEmision: enDias(emisionDias),
          fechaVencimiento: enDias(vencimientoDias),
        }
      )
    )
  );

  const tareas = await Promise.all(
    datos.tareas.map(({ asignado, fechaDias, ...t }) => {
      const persona = personal[asignado];
      return guardar(
        Tarea,
        { titulo: t.titulo },
        {
          ...t,
          asignadoId: persona._id,
          asignado: persona.nombre,
          departamento: persona.departamento,
          fecha: enDias(fechaDias),
        }
      );
    })
  );

  return {
    usuario: usuario.email,
    embarcaciones: Object.keys(embarcaciones).length,
    rutas: Object.keys(rutas).length,
    almacenes: Object.keys(almacenes).length,
    personal: Object.keys(personal).length,
    embarques: Object.keys(embarques).length,
    facturas: facturas.length,
    tareas: tareas.length,
  };
};
