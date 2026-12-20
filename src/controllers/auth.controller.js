import User from "../models/User.js";
import { createAccessToken, verifyToken as verifyJWT } from "../libs/jwt.js";
import ErrorResponse from "../utils/errorResponse.js";
import { getRoleName } from "../libs/roles.js";
import { DEMO_EMAIL } from "../config.js";

const iniciarSesion = async (res, user) => {
  const token = await createAccessToken({ id: user._id });
  res.cookie("token", token, {
    expires: new Date(Date.now() + 12 * 60 * 60 * 1000),
    httpOnly: true,
    secure: true,
    sameSite: "none",
  });
  res.status(200).json({
    success: true,
    token,
    user: {
      _id: user._id,
      nombre: user.nombre,
      email: user.email,
      rol: getRoleName(user.rol),
      esDemo: Boolean(DEMO_EMAIL) && user.email === DEMO_EMAIL,
    },
  });
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.matchPassword(password))) {
      return next(new ErrorResponse("Credenciales inválidas", 401));
    }
    await iniciarSesion(res, user);
  } catch (err) {
    next(err);
  }
};

export const loginDemo = async (req, res, next) => {
  try {
    const user = DEMO_EMAIL ? await User.findOne({ email: DEMO_EMAIL }) : null;
    if (!user) {
      return next(new ErrorResponse("La cuenta demo no está disponible.", 404));
    }
    await iniciarSesion(res, user);
  } catch (err) {
    next(err);
  }
};

export const logout = (req, res) => {
  res.cookie("token", "", {
    expires: new Date(0),
    httpOnly: true,
    secure: true,
    sameSite: "none",
  });
  return res.sendStatus(200);
};
export const verifyToken = async (req, res) => {
  try {
    let { token } = req.cookies;
    if (!token && req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        valid: false,
        message: "Token no proporcionado",
      });
    }

    const decoded = await verifyJWT(token);
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({
        success: false,
        valid: false,
        message: "Usuario no encontrado",
      });
    }

    res.json({
      success: true,
      valid: true,
      user: {
        id: user._id,
        nombre: user.nombre,
        email: user.email,
        rol: getRoleName(user.rol), 
        esDemo: Boolean(DEMO_EMAIL) && user.email === DEMO_EMAIL,
      },
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      valid: false,
      message: error.message || "Token inválido",
    });
  }
};
export const updateProfile = async (req, res, next) => {
  try {
    const { nombre, email } = req.body;
    const userId = req.user._id;
    if (email) {
      const emailExists = await User.findOne({ email, _id: { $ne: userId } });
      if (emailExists) {
        return next(new ErrorResponse("El correo ya está en uso", 400));
      }
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { nombre, email },
      { new: true, runValidators: true }
    ).select("-password");
    if (!user) {
      return next(new ErrorResponse("Usuario no encontrado", 404));
    }

    res.json({
      success: true,
      message: "Perfil actualizado correctamente",
      user: {
        _id: user._id,
        nombre: user.nombre,
        email: user.email,
        rol: getRoleName(user.rol),
      },
    });
  } catch (err) {
    next(err);
  }
};
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user._id;

    const user = await User.findById(userId).select("+password");
    if (!user) {
      return next(new ErrorResponse("Usuario no encontrado", 404));
    }
    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return next(new ErrorResponse("La contraseña actual es incorrecta", 401));
    }
    user.password = newPassword;
    await user.save();
    res.json({
      success: true,
      message: "Contraseña actualizada correctamente",
    });
  } catch (err) {
    next(err);
  }
};

