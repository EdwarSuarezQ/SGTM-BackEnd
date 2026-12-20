# SGTM · Backend

[![CI](https://github.com/EdwarSuarezQ/SGTM-BackEnd/actions/workflows/ci.yml/badge.svg)](https://github.com/EdwarSuarezQ/SGTM-BackEnd/actions/workflows/ci.yml)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose_8-47A248?logo=mongodb&logoColor=white)
![Render](https://img.shields.io/badge/Deploy-Render-46E3B7?logo=render&logoColor=black)

API REST del **Sistema de Gestión de Transporte Marítimo (SGTM)**. Administra embarcaciones, rutas, embarques, almacenes, personal, facturas y tareas de un puerto, con permisos distintos para administradores, empleados y clientes.

**[Ver la aplicación en vivo](https://sgtm.vercel.app)** · Pulsa **Entrar como demo** para probarla sin registrarte.

Interfaz: [SGTM-FrontEnd](https://github.com/EdwarSuarezQ/SGTM-FrontEnd-)

---

## Funcionalidades

- **Autenticación con JWT** en cookie `httpOnly` y en cabecera `Authorization`.
- **Tres roles** con permisos revisados en cada ruta:

  | Módulo | Administrador | Empleado | Cliente |
  |---|---|---|---|
  | Tareas | Todo | Ver y actualizar las suyas | — |
  | Embarques y facturas | Todo | Ver | Ver |
  | Rutas, embarcaciones y almacenes | Todo | Ver | — |
  | Personal, usuarios, estadísticas y exportación | Todo | — | — |

- **CRUD completo** con paginación, búsqueda y filtros en los siete módulos.
- **Estadísticas** para el panel y **exportación** de datos.
- **Cuenta demo de solo lectura:** `POST /api/auth/login-demo` entra sin pedir credenciales al visitante. Cualquier intento de modificar datos con ella devuelve 403.
- **Seguridad:** `helmet`, `compression`, límite de intentos en el login, validación con Zod y CORS restringido a los orígenes configurados.
- **`GET /api/health`** comprueba la conexión con la base de datos, para monitores como UptimeRobot.

## Tecnologías

| Área | Herramientas |
|---|---|
| Servidor | Node.js 22, Express 4 |
| Base de datos | MongoDB Atlas, Mongoose 8 |
| Autenticación | jsonwebtoken, bcryptjs, cookie-parser |
| Validación | Zod 4 |
| Seguridad | helmet, express-rate-limit, cors |
| Pruebas | Jest, Supertest, mongodb-memory-server |
| CI / despliegue | GitHub Actions, Render |

---

## Instalación local

Requisitos: Node.js 22 o superior y una base de MongoDB (local o Atlas).

```bash
git clone https://github.com/EdwarSuarezQ/SGTM-BackEnd.git
cd SGTM-BackEnd
npm install
cp .env.example .env
npm run seed
npm run dev
```

### Variables de entorno

Todas están documentadas en [`.env.example`](.env.example).

| Variable | Descripción |
|---|---|
| `PORT` | Puerto del servidor |
| `MONGO_URI` | Conexión a MongoDB, incluido el nombre de la base |
| `JWT_SECRET` | Clave para firmar los tokens |
| `JWT_EXPIRE` | Duración de la sesión |
| `CORS_ORIGIN` | URL del frontend; si son varias, sepáralas con comas |
| `NODE_ENV` | `development`, `production` o `test` |
| `DEMO_EMAIL` / `DEMO_PASSWORD` | Datos de la cuenta demo que crea `npm run seed` |

### Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Inicia el servidor y lo reinicia al guardar cambios |
| `npm start` | Inicia el servidor en modo producción |
| `npm run seed` | Crea la cuenta demo y datos de ejemplo en todos los módulos (no borra los existentes) |
| `npm test` | Ejecuta las pruebas con una base de datos en memoria |

GitHub Actions ejecuta `npm test` en cada push y pull request.

## Endpoints

| Ruta | Descripción |
|---|---|
| `GET /api/health` | Estado del servidor y de la base de datos |
| `POST /api/auth/login` · `login-demo` · `logout` | Sesión |
| `GET /api/auth/verify-token` | Comprueba la sesión actual |
| `PUT /api/auth/profile` · `change-password` | Perfil del usuario |
| `/api/tareas`, `/api/embarques`, `/api/rutas`, `/api/embarcaciones`, `/api/almacen`, `/api/personal`, `/api/facturas` | `GET` (lista y detalle), `POST`, `PUT /:id`, `DELETE /:id` |
| `/api/users` | Gestión de usuarios (solo administrador) |
| `/api/estadisticas` | Datos del panel y de estadísticas |
| `GET /api/export/:recurso` | Exportación de un módulo (solo administrador) |

## Estructura

```
src/
├── controllers/   # Lógica de cada módulo
├── data/          # Datos de ejemplo para el seed (JSON)
├── libs/          # Roles, tokens JWT, configuración inicial y carga de datos demo
├── middleware/    # Autenticación, permisos, validación y manejo de errores
├── models/        # Modelos de Mongoose
├── routes/        # Rutas de la API
├── schemas/       # Esquemas de Zod
├── utils/         # Respuestas de error y búsqueda segura
├── app.js         # Configuración de Express
├── config.js      # Lectura de variables de entorno
├── db.js          # Conexión a MongoDB
├── index.js       # Punto de entrada
└── seed.js        # Script de datos de ejemplo
tests/             # Pruebas de seguridad, permisos y cuenta demo
```

## Autor

**Edwar Suárez** · [GitHub](https://github.com/EdwarSuarezQ)

[Ver](https://sgtm.vercel.app)
