import Tarea from "../models/Tarea.js";
import Embarque from "../models/Embarque.js";
import Embarcacion from "../models/Embarcacion.js";
import Almacen from "../models/Almacen.js";
import Factura from "../models/Factura.js";
import Ruta from "../models/Ruta.js";
import Personal from "../models/Personal.js";
import { leerRango, filtroRango } from "../libs/rangoFechas.js";

const agrupar = async (Model, filtro, campo, sumar = {}) => {
  const grupos = await Model.aggregate([
    { $match: filtro },
    {
      $group: {
        _id: `$${campo}`,
        cantidad: { $sum: 1 },
        ...Object.fromEntries(
          Object.entries(sumar).map(([nombre, origen]) => [nombre, { $sum: { $ifNull: [`$${origen}`, 0] } }])
        ),
      },
    },
  ]);
  const base = Object.fromEntries(
    Model.schema.path(campo).enumValues.map((valor) => [valor, { cantidad: 0, ...Object.fromEntries(Object.keys(sumar).map((n) => [n, 0])) }])
  );
  for (const { _id, ...valores } of grupos) {
    if (_id in base) base[_id] = valores;
  }
  return base;
};

const cantidades = (grupos) =>
  Object.fromEntries(Object.entries(grupos).map(([clave, valores]) => [clave, valores.cantidad]));

const total = (grupos) => Object.values(grupos).reduce((suma, g) => suma + g.cantidad, 0);

export const getResumenEstadisticas = async (req, res, next) => {
  try {
    const rango = leerRango(req.query);
    if (rango.error) {
      return res.status(400).json({ success: false, message: rango.error });
    }

    const filtroTareas = filtroRango("fecha", rango);
    const filtroEmbarques = filtroRango("fechaSalida", rango);
    const filtroFacturas = filtroRango("fechaEmision", rango);

    const [
      tareasEstado,
      tareasPrioridad,
      tareasVencidas,
      embarquesEstado,
      facturasEstado,
      embarcacionesEstado,
      almacenesEstado,
      ocupacion,
      rutasEstado,
      personalEstado,
    ] = await Promise.all([
      agrupar(Tarea, filtroTareas, "estado"),
      agrupar(Tarea, filtroTareas, "prioridad"),
      Tarea.countDocuments({
        $and: [filtroTareas, { fecha: { $lt: new Date() } }, { estado: { $ne: "completada" } }],
      }),
      agrupar(Embarque, filtroEmbarques, "estado", { peso: "peso", valorDeclarado: "valorDeclarado" }),
      agrupar(Factura, filtroFacturas, "estado", { monto: "monto" }),
      agrupar(Embarcacion, {}, "estado"),
      agrupar(Almacen, {}, "estado"),
      Almacen.aggregate([{ $group: { _id: null, promedio: { $avg: "$ocupacion" } } }]),
      agrupar(Ruta, {}, "estado"),
      agrupar(Personal, {}, "estado"),
    ]);

    const sumaEmbarques = (campo) =>
      Object.values(embarquesEstado).reduce((suma, g) => suma + g[campo], 0);
    const montoFacturas = (estados) =>
      estados.reduce((suma, estado) => suma + facturasEstado[estado].monto, 0);

    return res.status(200).json({
      success: true,
      data: {
        periodo: { desde: rango.inicio, hasta: rango.fin },
        tareas: {
          total: total(tareasEstado),
          porEstado: cantidades(tareasEstado),
          porPrioridad: cantidades(tareasPrioridad),
          vencidas: tareasVencidas,
        },
        embarques: {
          total: total(embarquesEstado),
          porEstado: cantidades(embarquesEstado),
          pesoTotal: sumaEmbarques("peso"),
          valorDeclarado: sumaEmbarques("valorDeclarado"),
        },
        facturas: {
          total: total(facturasEstado),
          porEstado: cantidades(facturasEstado),
          montoPorEstado: Object.fromEntries(
            Object.entries(facturasEstado).map(([estado, g]) => [estado, g.monto])
          ),
          facturado: montoFacturas(["pagada", "pendiente", "vencida"]),
          cobrado: montoFacturas(["pagada"]),
          porCobrar: montoFacturas(["pendiente", "vencida"]),
        },
        embarcaciones: {
          total: total(embarcacionesEstado),
          porEstado: cantidades(embarcacionesEstado),
        },
        almacenes: {
          total: total(almacenesEstado),
          porEstado: cantidades(almacenesEstado),
          ocupacionPromedio: Math.round(ocupacion[0]?.promedio ?? 0),
        },
        rutas: {
          total: total(rutasEstado),
          porEstado: cantidades(rutasEstado),
        },
        personal: {
          total: total(personalEstado),
          porEstado: cantidades(personalEstado),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};
