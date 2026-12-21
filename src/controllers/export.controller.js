import Tarea from "../models/Tarea.js";
import Embarque from "../models/Embarque.js";
import Embarcacion from "../models/Embarcacion.js";
import Almacen from "../models/Almacen.js";
import Personal from "../models/Personal.js";
import Ruta from "../models/Ruta.js";
import Factura from "../models/Factura.js";
import { leerRango, filtroRango } from "../libs/rangoFechas.js";

const recursos = {
  tareas: { Model: Tarea, campoFecha: "fecha", orden: { fecha: 1 } },
  embarques: {
    Model: Embarque,
    campoFecha: "fechaSalida",
    orden: { fechaSalida: -1 },
    relaciones: [
      ["embarcacionId", "nombre"],
      ["rutaId", "idRuta nombre"],
      ["almacenId", "nombre"],
      ["supervisorId", "nombre"],
    ],
  },
  embarcaciones: { Model: Embarcacion, campoFecha: "createdAt", orden: { nombre: 1 } },
  almacen: { Model: Almacen, campoFecha: "createdAt", orden: { nombre: 1 } },
  personal: { Model: Personal, campoFecha: "createdAt", orden: { nombre: 1 } },
  rutas: { Model: Ruta, campoFecha: "createdAt", orden: { idRuta: 1 } },
  facturas: {
    Model: Factura,
    campoFecha: "fechaEmision",
    orden: { fechaEmision: -1 },
    relaciones: [["embarqueId", "numeroGuia"]],
  },
};

export const exportCollection = async (req, res, next) => {
  try {
    const { recurso } = req.params;
    const config = Object.hasOwn(recursos, recurso) ? recursos[recurso] : null;

    if (!config) {
      return res.status(400).json({
        success: false,
        message: "Recurso de exportación no válido",
      });
    }

    const rango = leerRango(req.query);
    if (rango.error) {
      return res.status(400).json({ success: false, message: rango.error });
    }

    const filtro = filtroRango(config.campoFecha, rango);
    const { estado } = req.query;
    if (estado) {
      if (typeof estado !== "string" || !config.Model.schema.path("estado").enumValues.includes(estado)) {
        return res.status(400).json({ success: false, message: "Estado de filtro no válido" });
      }
      filtro.estado = estado;
    }

    let consulta = config.Model.find(filtro).select("-__v").sort(config.orden);
    for (const [campo, campos] of config.relaciones || []) {
      consulta = consulta.populate(campo, campos);
    }
    const items = await consulta.lean();

    return res.status(200).json({
      success: true,
      recurso,
      total: items.length,
      data: items,
    });
  } catch (err) {
    next(err);
  }
};
