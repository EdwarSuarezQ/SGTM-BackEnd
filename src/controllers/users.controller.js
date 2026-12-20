import User from "../models/User.js";
import { escapeRegex } from "../utils/escapeRegex.js";

export const listUsers = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 10,
      rol,
      q, 
    } = req.query;

    const filters = {};

    if (rol) filters.rol = rol;

    if (q) {
      filters.$or = [
        { nombre: { $regex: escapeRegex(q), $options: "i" } },
        { email: { $regex: escapeRegex(q), $options: "i" } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [items, total] = await Promise.all([
      User.find(filters)
        .select("-password")
        .sort("-createdAt")
        .skip(skip)
        .limit(parseInt(limit)),
      User.countDocuments(filters),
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
