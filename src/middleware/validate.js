// Valida req.body con un esquema Zod y lo reemplaza por los datos ya validados,
// así los controladores solo reciben los campos permitidos.
export const validateSchema = (schema) => (req, res, next) => {
  const resultado = schema.safeParse(req.body ?? {});
  if (!resultado.success) {
    const errors = {};
    for (const issue of resultado.error.issues) {
      const campo = issue.path.join(".") || "body";
      errors[campo] ??= issue.message;
    }
    return res.status(400).json({ success: false, message: "Error de validación", errors });
  }
  req.body = resultado.data;
  next();
};
