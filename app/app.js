const express = require("express")
const cors = require("cors")
const helmet = require("helmet")
const rateLimit = require("express-rate-limit")
const mongoSanitize = require("express-mongo-sanitize")
const xss = require("xss-clean")

const app = express()

// Importar rutas
const authRouter = require("./routes/authRouter")
const estudiantesRouter = require("./routes/estudiantesRouter")
const docentesRouter = require("./routes/docentesRouter")
const materiasRouter = require("./routes/materiasRouter")
const calificacionesRouter = require("./routes/calificacionesRouter")
const asistenciaRouter = require("./routes/asistenciaRouter")
const solicitudesRouter = require("./routes/solicitudesRouter")
const usuariosRouter = require("./routes/usuariosRouter")

// Swagger
const swaggerUi = require("swagger-ui-express")
const swaggerJsdoc = require("swagger-jsdoc")

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "API Gestor Escolar",
      version: "1.0.0",
      description: "API REST completa para gestión escolar con autenticación JWT y CRUD completo",
      contact: {
        name: "Soporte API",
        email: "soporte@gestorscolar.com",
      },
    },
    servers: [
      {
        url: "http://localhost:4000",
        description: "Servidor de desarrollo",
      },
      {
        url: "http://10.10.31.91:4000",
        description: "Servidor de red local",
      },
      {
        url: "https://api.gestorscolar.com",
        description: "Servidor de producción",
      },
    ],
  },
  apis: ["./app/routes/*.js"],
}

const swaggerSpec = swaggerJsdoc(options)

// CORS PRIMERO - antes que cualquier otro middleware
app.use(
  cors({
    origin: (origin, callback) => {
      // Permitir requests sin origin (aplicaciones móviles, Postman, etc.)
      if (!origin) return callback(null, true)

      // Lista de orígenes permitidos
      const allowedOrigins = [
        "http://localhost:8080",
        "http://localhost:3000",
        "http://127.0.0.1:8080",
        "http://10.10.31.91:8080",
        "file://",
        "null", // Para archivos locales
      ]

      // Permitir todos los orígenes en desarrollo
      if (process.env.NODE_ENV !== "production") {
        return callback(null, true)
      }

      if (allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true)
      } else {
        callback(null, true) // Permitir por ahora para desarrollo
      }
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept", "Origin"],
    exposedHeaders: ["Content-Length", "X-Foo", "X-Bar"],
  }),
)

// Manejar preflight requests
app.options("*", cors())

// Middlewares de seguridad (después de CORS)
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  }),
)

// Rate limiting (más permisivo para desarrollo)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 1000, // más requests para desarrollo
  message: "Demasiadas peticiones desde esta IP, intenta de nuevo en 15 minutos.",
  standardHeaders: true,
  legacyHeaders: false,
})
app.use("/auth", limiter)

// Body parser
app.use(express.json({ limit: "10kb" }))
app.use(express.urlencoded({ extended: true, limit: "10kb" }))

// Sanitización de datos
app.use(mongoSanitize())
app.use(xss())

// Middleware de logging para debug
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path} - Origin: ${req.get("Origin")}`)
  next()
})

// Documentación Swagger
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec))

// Rutas principales
app.use("/auth", authRouter)
app.use("/estudiantes", estudiantesRouter)
app.use("/docentes", docentesRouter)
app.use("/materias", materiasRouter)
app.use("/calificaciones", calificacionesRouter)
app.use("/asistencia", asistenciaRouter)
app.use("/solicitudes", solicitudesRouter)
app.use("/usuarios", usuariosRouter)

// Ruta raíz
app.get("/", (req, res) => {
  res.json({
    message: "🎓 API Gestor Escolar v1.0.0",
    status: "✅ Funcionando correctamente",
    documentation: "/api-docs",
    server: `${req.protocol}://${req.get("host")}`,
    endpoints: {
      auth: "/auth",
      estudiantes: "/estudiantes",
      docentes: "/docentes",
      materias: "/materias",
      calificaciones: "/calificaciones",
      asistencia: "/asistencia",
      solicitudes: "/solicitudes",
      usuarios: "/usuarios",
    },
  })
})

// Manejo de rutas no encontradas
app.all("*", (req, res) => {
  console.log(`Ruta no encontrada: ${req.method} ${req.originalUrl}`)
  res.status(404).json({
    status: "error",
    message: `No se puede encontrar ${req.originalUrl} en este servidor`,
    availableRoutes: [
      "/auth",
      "/estudiantes",
      "/docentes",
      "/materias",
      "/calificaciones",
      "/asistencia",
      "/solicitudes",
      "/usuarios",
    ],
  })
})

// Manejo global de errores
app.use((err, req, res, next) => {
  console.error("Error:", err.stack)

  // Error de validación de Mongoose
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map((val) => val.message)
    return res.status(400).json({
      status: "error",
      message: "Datos de entrada inválidos",
      errors,
    })
  }

  // Error de duplicado (MongoDB)
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0]
    return res.status(400).json({
      status: "error",
      message: `Ya existe un registro con este ${field}`,
    })
  }

  // Error de JWT
  if (err.name === "JsonWebTokenError") {
    return res.status(401).json({
      status: "error",
      message: "Token inválido",
    })
  }

  if (err.name === "TokenExpiredError") {
    return res.status(401).json({
      status: "error",
      message: "Token expirado",
    })
  }

  // Error genérico
  res.status(err.statusCode || 500).json({
    status: "error",
    message: err.message || "Error interno del servidor",
  })
})

module.exports = app
