import Factura from "../models/Factura.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { ROLES } from "../libs/roles.js";

// Las facturas de otros usuarios solo las ve el admin.
const filtroFacturasPropias = (user) =>
  user.rol === ROLES.ADMIN ? {} : { usuarioId: user._id };

export const createFactura = async (req, res, next) => {
  try {
    const factura = new Factura(req.body);
    await factura.save();
    return res.status(201).json({
      success: true,
      message: "Factura creada exitosamente",
      data: factura,
    });
  } catch (err) {
    next(err);
  }
};

export const listFacturas = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      sort = "-createdAt",
      q, 
      estado,
      cliente,
      fechaDesde,
      fechaHasta,
    } = req.query;

    const filters = filtroFacturasPropias(req.user);
    if (q) {
      filters.$or = [
        { idFactura: new RegExp(escapeRegex(q), "i") },
        { cliente: new RegExp(escapeRegex(q), "i") },
        { concepto: new RegExp(escapeRegex(q), "i") },
      ];
    }

    if (estado) filters.estado = estado;
    if (cliente) filters.cliente = new RegExp(escapeRegex(cliente), "i");
    if (fechaDesde || fechaHasta) {
      filters.fechaEmision = {};
      if (fechaDesde) filters.fechaEmision.$gte = fechaDesde;
      if (fechaHasta) filters.fechaEmision.$lte = fechaHasta;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [items, total] = await Promise.all([
      Factura.find(filters).sort(sort).skip(skip).limit(parseInt(limit)),
      Factura.countDocuments(filters),
    ]);
    return res.status(200).json({
      success: true,
      data: {
        items,
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getFactura = async (req, res, next) => {
  try {
    const factura = await Factura.findOne({
      _id: req.params.id,
      ...filtroFacturasPropias(req.user),
    });
    if (!factura) {
      return res.status(404).json({
        success: false,
        message: "Factura no encontrada",
      });
    }

    return res.status(200).json({
      success: true,
      data: factura,
    });
  } catch (err) {
    next(err);
  }
};

export const updateFactura = async (req, res, next) => {
  try {
    const factura = await Factura.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!factura) {
      return res.status(404).json({
        success: false,
        message: "Factura no encontrada",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Factura actualizada exitosamente",
      data: factura,
    });
  } catch (err) {
    next(err);
  }
};

export const patchFactura = async (req, res, next) => {
  try {
    const factura = await Factura.findById(req.params.id);
    if (!factura) {
      return res.status(404).json({
        success: false,
        message: "Factura no encontrada",
      });
    }

    Object.assign(factura, req.body);
    await factura.save();
    return res.status(200).json({
      success: true,
      message: "Factura actualizada parcialmente",
      data: factura,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteFactura = async (req, res, next) => {
  try {
    const factura = await Factura.findByIdAndDelete(req.params.id);
    if (!factura) {
      return res.status(404).json({
        success: false,
        message: "Factura no encontrada",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Factura eliminada exitosamente",
      data: {},
    });
  } catch (err) {
    next(err);
  }
};

export const facturasStats = async (req, res, next) => {
  try {
    const stats = await Factura.aggregate([
      { $match: filtroFacturasPropias(req.user) },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          pendientes: {
            $sum: { $cond: [{ $eq: ["$estado", "pendiente"] }, 1, 0] },
          },
          pagadas: {
            $sum: { $cond: [{ $eq: ["$estado", "pagada"] }, 1, 0] },
          },
          vencidas: {
            $sum: { $cond: [{ $eq: ["$estado", "vencida"] }, 1, 0] },
          },
          canceladas: {
            $sum: { $cond: [{ $eq: ["$estado", "cancelada"] }, 1, 0] },
          },

          totalFacturado: {
            $sum: {
              $cond: [{ $ne: ["$estado", "cancelada"] }, "$monto", 0],
            },
          },

          totalPagado: {
            $sum: {
              $cond: [{ $eq: ["$estado", "pagada"] }, "$monto", 0],
            },
          },

          totalPendiente: {
            $sum: {
              $cond: [{ $eq: ["$estado", "pendiente"] }, "$monto", 0],
            },
          },
        },
      },
    ]);
    const result = stats.length > 0 ? stats[0] : {
      total: 0,
      pendientes: 0,
      pagadas: 0,
      vencidas: 0,
      canceladas: 0,
      totalFacturado: 0,
      totalPagado: 0,
      totalPendiente: 0
    };

    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};
