const aFecha = (valor) => {
  if (valor === undefined || valor === "") return null;
  if (typeof valor !== "string") return undefined;
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? undefined : fecha;
};

export const leerRango = ({ desde, hasta }) => {
  const inicio = aFecha(desde);
  const fin = aFecha(hasta);
  if (inicio === undefined || fin === undefined) {
    return { error: "Las fechas del filtro no son válidas" };
  }
  if (inicio && fin && inicio > fin) {
    return { error: "La fecha inicial no puede ser posterior a la final" };
  }
  return { inicio, fin };
};

export const filtroRango = (campo, { inicio, fin }) => {
  if (!inicio && !fin) return {};
  const condicion = {};
  if (inicio) condicion.$gte = inicio;
  if (fin) condicion.$lte = fin;
  return { [campo]: condicion };
};
