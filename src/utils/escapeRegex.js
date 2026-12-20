// Evita que el texto de búsqueda del usuario se interprete como expresión regular.
export const escapeRegex = (texto = "") =>
  String(texto).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
