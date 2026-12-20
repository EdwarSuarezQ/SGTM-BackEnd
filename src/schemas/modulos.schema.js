import { z } from "zod";
import {
  textoRequerido,
  textoOpcional,
  numero,
  numeroOpcional,
  fecha,
  fechaOpcional,
  objectIdOpcional,
  enumOpcional,
  numeroEnLista,
  numeroEnListaOpcional,
  email,
} from "./comunes.js";

// Cada esquema lista los únicos campos que el cliente puede escribir.
// Los demás (usuarioId, createdAt, _id, ...) se descartan al validar.
// No se usan .default(): los valores por defecto los pone el modelo al crear,
// así un PUT o PATCH que no envía un campo no lo sobrescribe.

export const tareaSchema = z.object({
  titulo: textoRequerido(100, "El título"),
  descripcion: textoOpcional(500, "La descripción"),
  asignado: textoOpcional(100, "El nombre asignado"),
  asignadoId: objectIdOpcional("El personal asignado"),
  fecha: fechaOpcional("La fecha"),
  prioridad: enumOpcional(["alta", "media", "baja"], "La prioridad"),
  estado: enumOpcional(["pendiente", "en-progreso", "completada"], "El estado"),
  departamento: textoOpcional(100, "El departamento"),
});

export const facturaSchema = z.object({
  idFactura: textoRequerido(50, "El ID de factura").toUpperCase(),
  cliente: textoRequerido(100, "El cliente"),
  embarqueId: objectIdOpcional("El embarque"),
  fechaEmision: fecha("La fecha de emisión"),
  fechaVencimiento: fechaOpcional("La fecha de vencimiento"),
  monto: numero("El monto", { max: 9999999.99 }),
  estado: enumOpcional(["pagada", "pendiente", "vencida", "cancelada"], "El estado"),
  concepto: textoOpcional(500, "El concepto"),
  notas: textoOpcional(1000, "Las notas"),
});

export const almacenSchema = z.object({
  nombre: textoRequerido(100, "El nombre"),
  ubicacion: textoRequerido(200, "La ubicación"),
  capacidad: numero("La capacidad"),
  ocupacion: numeroOpcional("La ocupación", { max: 100 }),
  estado: enumOpcional(["operativo", "mantenimiento", "inoperativo"], "El estado"),
  proximoMantenimiento: fechaOpcional("La fecha de mantenimiento"),
  encargadoId: objectIdOpcional("El encargado"),
});

export const embarcacionSchema = z.object({
  nombre: textoRequerido(100, "El nombre"),
  imo: textoOpcional(20, "El IMO"),
  fecha: fecha("La fecha"),
  capacidad: textoRequerido(50, "La capacidad"),
  tipo: z.enum(["contenedor", "granel", "general", "cisterna"], { message: "El tipo no es válido" }),
  estado: enumOpcional(["pendiente", "en-transito", "en-ruta", "en-puerto"], "El estado"),
});

export const embarqueSchema = z.object({
  numeroGuia: textoRequerido(50, "El número de guía"),
  cliente: textoRequerido(100, "El cliente"),
  origen: textoRequerido(100, "El origen"),
  destino: textoRequerido(100, "El destino"),
  embarcacionId: objectIdOpcional("La embarcación"),
  rutaId: objectIdOpcional("La ruta"),
  almacenId: objectIdOpcional("El almacén"),
  supervisorId: objectIdOpcional("El supervisor"),
  fechaSalida: fecha("La fecha de salida"),
  fechaEstimada: fechaOpcional("La fecha estimada"),
  estado: enumOpcional(
    ["pendiente", "en-transito", "en-aduana", "entregado", "retrasado", "cancelado", "completado"],
    "El estado"
  ),
  tipoCarga: enumOpcional(
    ["seco", "refrigerado", "peligroso", "perecedero", "sobredimensionado"],
    "El tipo de carga"
  ),
  peso: numeroOpcional("El peso"),
  volumen: numeroOpcional("El volumen"),
  valorDeclarado: numeroOpcional("El valor declarado"),
  observaciones: textoOpcional(1000, "Las observaciones"),
});

export const rutaSchema = z.object({
  idRuta: textoRequerido(50, "El ID de ruta"),
  nombre: textoRequerido(100, "El nombre"),
  origen: textoRequerido(100, "El origen"),
  paisOrigen: textoRequerido(100, "El país de origen"),
  estadoOrigen: textoOpcional(100, "El estado de origen"),
  destino: textoRequerido(100, "El destino"),
  paisDestino: textoRequerido(100, "El país de destino"),
  estadoDestino: textoOpcional(100, "El estado de destino"),
  distancia: numeroOpcional("La distancia"),
  duracion: textoOpcional(50, "La duración"),
  tipo: z.enum(["internacional", "regional", "costera"], { message: "El tipo no es válido" }),
  estado: enumOpcional(["activa", "pendiente", "completada", "inactiva"], "El estado"),
  viajesAnio: numeroOpcional("Los viajes por año"),
});

export const personalSchema = z.object({
  nombre: textoRequerido(100, "El nombre"),
  email,
  puesto: textoRequerido(100, "El puesto"),
  departamento: textoRequerido(100, "El departamento"),
  tipoDocumento: numeroEnLista([1, 2, 3, 4], "El tipo de documento"),
  numeroDocumento: textoRequerido(30, "El número de documento"),
  estado: enumOpcional(["activo", "inactivo"], "El estado"),
  // Rol del usuario de sistema asociado: 1 admin, 2 empleado, 3 cliente.
  rol: numeroEnListaOpcional([1, 2, 3], "El rol"),
});

// PUT y PATCH aceptan cualquier subconjunto de los campos.
export const parcial = (schema) => schema.partial();
