import { z } from "zod";

// "" y null del formulario se tratan como "no enviado".
const vacioAIndefinido = (v) => (v === "" || v === null ? undefined : v);

export const texto = (max, nombre) =>
  z.string().trim().max(max, `${nombre} no puede tener más de ${max} caracteres`);

export const textoRequerido = (max, nombre) =>
  texto(max, nombre).min(1, `${nombre} es requerido`);

export const textoOpcional = (max, nombre) =>
  z.preprocess(vacioAIndefinido, texto(max, nombre).optional());

export const numero = (nombre, { min = 0, max } = {}) => {
  let n = z.coerce
    .number({ message: `${nombre} debe ser un número` })
    .min(min, `${nombre} no puede ser menor que ${min}`);
  if (max !== undefined) n = n.max(max, `${nombre} no puede ser mayor que ${max}`);
  return n;
};

export const numeroOpcional = (nombre, opciones) =>
  z.preprocess(vacioAIndefinido, numero(nombre, opciones).optional());

export const fecha = (nombre) =>
  z
    .union([z.string(), z.date()])
    .refine((v) => !isNaN(new Date(v).getTime()), `${nombre} no es una fecha válida`);

export const fechaOpcional = (nombre) =>
  z.preprocess(vacioAIndefinido, fecha(nombre).optional());

export const objectIdOpcional = (nombre) =>
  z.preprocess(
    vacioAIndefinido,
    z.string().regex(/^[0-9a-fA-F]{24}$/, `${nombre} no es válido`).optional()
  );

export const enumOpcional = (valores, nombre) =>
  z.preprocess(vacioAIndefinido, z.enum(valores, { message: `${nombre} no es válido` }).optional());

export const numeroEnLista = (valores, nombre) =>
  z.coerce.number().refine((v) => valores.includes(v), `${nombre} no es válido`);

export const numeroEnListaOpcional = (valores, nombre) =>
  z.preprocess(vacioAIndefinido, numeroEnLista(valores, nombre).optional());

export const email = z.string().trim().toLowerCase().email("Email inválido");
