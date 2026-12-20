// Los roles se guardan como número en User.rol (ver modelo Role e initialSetup).
export const ROLES = Object.freeze({
  ADMIN: "admin",
  EMPLEADO: "empleado",
  CLIENTE: "cliente",
});

const NOMBRE_POR_ID = { 1: ROLES.ADMIN, 2: ROLES.EMPLEADO, 3: ROLES.CLIENTE };

export const getRoleName = (rolId) => NOMBRE_POR_ID[rolId] || ROLES.EMPLEADO;
