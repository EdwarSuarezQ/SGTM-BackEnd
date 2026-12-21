import Embarque from "../models/Embarque.js";
import Embarcacion from "../models/Embarcacion.js";
import Ruta from "../models/Ruta.js";
import Almacen from "../models/Almacen.js";

import Personal from "../models/Personal.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { ROLES } from "../libs/roles.js";

const filtroEmbarquesPropios = async (user) => {
  const personal = await Personal.findOne({ usuarioId: user._id }).select("_id");
  return personal ? { supervisorId: personal._id } : { usuarioId: user._id };
};

export const createEmbarque = async (req, res, next) => {
  try {
    if (req.body.embarcacionId) {
      const embarcacion = await Embarcacion.findById(req.body.embarcacionId);
      if (!embarcacion) {
        return res.status(400).json({
          success: false,
          message: "La embarcación seleccionada no existe",
        });
      }
    }

    if (req.body.rutaId) {
      const ruta = await Ruta.findById(req.body.rutaId);
      if (!ruta) {
        return res.status(400).json({
          success: false,
          message: "La ruta seleccionada no existe",
        });
      }
    }

    if (req.body.almacenId) {
      const almacen = await Almacen.findById(req.body.almacenId);
      if (!almacen) {
        return res.status(400).json({
          success: false,
          message: "El almacén seleccionado no existe",
        });
      }
    }

    if (req.body.supervisorId) {
      const supervisor = await Personal.findById(req.body.supervisorId);
      if (!supervisor) {
        return res.status(400).json({
          success: false,
          message: "El supervisor seleccionado no existe",
        });
      }
    }

    const embarqueData = {
      ...req.body,
      usuarioId: req.user._id
    };

    const embarque = new Embarque(embarqueData);
    await embarque.save();
    return res.status(201).json({
      success: true,
      message: "Embarque creado exitosamente",
      data: embarque,
    });
  } catch (error) {
    next(error);
  }
};

export const listEmbarques = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      sort = "-fechaSalida",
      estado,
      cliente,
      search,
      myShipments, 
    } = req.query;

    const filters = {};

    if (estado) filters.estado = estado;
    if (cliente) filters.cliente = { $regex: escapeRegex(cliente), $options: "i" };

    if (search) {
      filters.$or = [
        { numeroGuia: { $regex: escapeRegex(search), $options: "i" } },
        { cliente: { $regex: escapeRegex(search), $options: "i" } },
        { destino: { $regex: escapeRegex(search), $options: "i" } },
      ];
    }

    if (myShipments === "true" || req.user.rol !== ROLES.ADMIN) {
      Object.assign(filters, await filtroEmbarquesPropios(req.user));
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [items, total] = await Promise.all([
      Embarque.find(filters)
        .populate("supervisorId", "nombre") 
        .populate("usuarioId", "nombre email") 
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit)),
      Embarque.countDocuments(filters),
    ]);
    return res.status(200).json({
      success: true,
      data: {
        items,
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getEmbarque = async (req, res, next) => {
  try {
    const filtro = { _id: req.params.id };
    if (req.user.rol !== ROLES.ADMIN) Object.assign(filtro, await filtroEmbarquesPropios(req.user));
    const embarque = await Embarque.findOne(filtro)
      .populate("embarcacionId", "nombre")
      .populate("rutaId", "idRuta nombre")
      .populate("almacenId", "nombre")
      .populate("supervisorId", "nombre");
    if (!embarque) {
      return res.status(404).json({
        success: false,
        message: "Embarque no encontrado",
      });
    }

    return res.status(200).json({
      success: true,
      data: embarque,
    });
  } catch (error) {
    next(error);
  }
};

export const updateEmbarque = async (req, res, next) => {
  try {
    const embarque = await Embarque.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!embarque) {
      return res.status(404).json({
        success: false,
        message: "Embarque no encontrado",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Embarque actualizado exitosamente",
      data: embarque,
    });
  } catch (error) {
    next(error);
  }
};

export const patchEmbarque = async (req, res, next) => {
  try {
    const embarque = await Embarque.findById(req.params.id);
    if (!embarque) {
      return res.status(404).json({
        success: false,
        message: "Embarque no encontrado",
      });
    }

    Object.assign(embarque, req.body);
    await embarque.save();
    return res.status(200).json({
      success: true,
      message: "Embarque actualizado exitosamente",
      data: embarque,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteEmbarque = async (req, res, next) => {
  try {
    const embarque = await Embarque.findByIdAndDelete(req.params.id);
    if (!embarque) {
      return res.status(404).json({
        success: false,
        message: "Embarque no encontrado",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Embarque eliminado exitosamente",
      data: {},
    });
  } catch (error) {
    next(error);
  }
};

export const getEstadisticas = async (req, res, next) => {
  try {
    const matchStage =
      req.user.rol === ROLES.ADMIN ? {} : await filtroEmbarquesPropios(req.user);
    const stats = await Embarque.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          totalPeso: { $sum: "$peso" },
          avgPeso: { $avg: "$peso" },
          pendientes: {
            $sum: { $cond: [{ $eq: ["$estado", "pendiente"] }, 1, 0] },
          },
          enTransito: {
            $sum: { $cond: [{ $eq: ["$estado", "en-transito"] }, 1, 0] },
          },
          enAduana: {
            $sum: { $cond: [{ $eq: ["$estado", "en-aduana"] }, 1, 0] },
          },
          entregados: {
            $sum: { $cond: [{ $eq: ["$estado", "entregado"] }, 1, 0] },
          },
        },
      },
    ]);
    const result = stats.length > 0 ? stats[0] : {
      total: 0,
      totalPeso: 0,
      avgPeso: 0,
      pendientes: 0,
      enTransito: 0,
      enAduana: 0,
      entregados: 0
    };

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
