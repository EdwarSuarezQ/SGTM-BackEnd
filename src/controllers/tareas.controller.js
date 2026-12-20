import Tarea from "../models/Tarea.js";
import Personal from "../models/Personal.js";
import { ROLES } from "../libs/roles.js";
import { escapeRegex } from "../utils/escapeRegex.js";

// Un empleado solo ve las tareas asignadas a su ficha de personal.
const filtroTareasPropias = async (user) => {
  const personal = await Personal.findOne({ usuarioId: user._id }).select("_id");
  return { asignadoId: personal ? personal._id : null };
};

const resolverAsignado = async (tareaData) => {
  if (!tareaData.asignadoId) return null;
  const personal = await Personal.findById(tareaData.asignadoId);
  if (!personal) return "El personal asignado no existe";
  tareaData.asignado = personal.nombre;
  if (personal.usuarioId) tareaData.usuarioId = personal.usuarioId;
  return null;
};

export const createTarea = async (req, res, next) => {
  try {
    const tareaData = { ...req.body };
    const errorAsignado = await resolverAsignado(tareaData);
    if (errorAsignado) {
      return res.status(400).json({ success: false, message: errorAsignado });
    }

    const tarea = await Tarea.create(tareaData);
    return res.status(201).json({
      success: true,
      message: "Tarea creada exitosamente",
      data: tarea,
    });
  } catch (err) {
    next(err);
  }
};

export const listTareas = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      sort = "-createdAt",
      q,
      estado,
      prioridad,
      departamento,
      myTasks, 
    } = req.query;

    const filter = {};

    if (q) {
      filter.$or = [
        { titulo: new RegExp(escapeRegex(q), "i") },
        { descripcion: new RegExp(escapeRegex(q), "i") },
        { asignado: new RegExp(escapeRegex(q), "i") },
      ];
    }

    if (estado) filter.estado = estado;
    if (prioridad) filter.prioridad = prioridad;
    if (departamento) filter.departamento = departamento;

    if (myTasks === "true" || req.user.rol !== ROLES.ADMIN) {
      Object.assign(filter, await filtroTareasPropias(req.user));
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [items, total] = await Promise.all([
      Tarea.find(filter)
        .populate('asignadoId', 'nombre email puesto departamento')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      Tarea.countDocuments(filter),
    ]);
    return res.status(200).json({
      success: true,
      data: {
        items,
        total,
        page: parseInt(page),
        limit: parseInt(limit),
      },
    });
  } catch (err) {
    next(err);
  }
};

const buscarTareaVisible = async (req) => {
  const filtro = { _id: req.params.id };
  if (req.user.rol !== ROLES.ADMIN) Object.assign(filtro, await filtroTareasPropias(req.user));
  return Tarea.findOne(filtro);
};

export const getTarea = async (req, res, next) => {
  try {
    const tarea = await buscarTareaVisible(req);
    if (!tarea) {
      return res.status(404).json({ success: false, message: "Tarea no encontrada" });
    }
    return res.status(200).json({ success: true, data: tarea });
  } catch (err) {
    next(err);
  }
};

// PUT y PATCH: el admin edita cualquier campo; un empleado solo cambia el estado
// de una tarea que tenga asignada.
const actualizarTarea = (mensaje) => async (req, res, next) => {
  try {
    const tarea = await buscarTareaVisible(req);
    if (!tarea) {
      return res.status(404).json({ success: false, message: "Tarea no encontrada" });
    }

    let tareaData = { ...req.body };
    if (req.user.rol !== ROLES.ADMIN) {
      if (!tareaData.estado) {
        return res.status(403).json({
          success: false,
          message: "Solo puedes cambiar el estado de la tarea",
        });
      }
      tareaData = { estado: tareaData.estado };
    }

    const errorAsignado = await resolverAsignado(tareaData);
    if (errorAsignado) {
      return res.status(400).json({ success: false, message: errorAsignado });
    }

    tarea.set({ ...tareaData, updatedAt: new Date() });
    await tarea.save();
    return res.status(200).json({ success: true, message: mensaje, data: tarea });
  } catch (err) {
    next(err);
  }
};

export const updateTarea = actualizarTarea("Tarea actualizada");
export const patchTarea = actualizarTarea("Tarea actualizada parcialmente");

export const deleteTarea = async (req, res, next) => {
  try {
    const tarea = await Tarea.findByIdAndDelete(req.params.id);
    if (!tarea) {
      return res.status(404).json({ success: false, message: "Tarea no encontrada" });
    }
    return res.status(200).json({ success: true, message: "Tarea eliminada", data: {} });
  } catch (err) {
    next(err);
  }
};

export const tareasStats = async (req, res, next) => {
  try {
    const matchStage =
      req.user.rol === ROLES.ADMIN ? {} : await filtroTareasPropias(req.user);
    const stats = await Tarea.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          pendientes: {
            $sum: { $cond: [{ $eq: ["$estado", "pendiente"] }, 1, 0] },
          },
          completadas: {
            $sum: { $cond: [{ $eq: ["$estado", "completada"] }, 1, 0] },
          },
          enProgreso: {
            $sum: { $cond: [{ $eq: ["$estado", "en-progreso"] }, 1, 0] },
          },
          altaPrioridad: {
            $sum: { $cond: [{ $eq: ["$prioridad", "alta"] }, 1, 0] },
          },
        },
      },
    ]);
    const result = stats.length > 0 ? stats[0] : {
      total: 0,
      pendientes: 0,
      completadas: 0,
      enProgreso: 0,
      altaPrioridad: 0
    };

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};
