const Usuario = require("../models/usuariosModel")
const jwt = require("jsonwebtoken")
const { promisify } = require("util")

const JWT_SECRET = process.env.JWT_SECRET || "mi_clave_secreta_super_segura_2024"
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d"
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || "30d"

const generarToken = (id) => {
  return jwt.sign({ id }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN,
  })
}

const generarRefreshToken = (id) => {
  return jwt.sign({ id, type: "refresh" }, JWT_SECRET, {
    expiresIn: JWT_REFRESH_EXPIRES_IN,
  })
}

const enviarTokenRespuesta = (usuario, statusCode, res) => {
  const token = generarToken(usuario._id)
  const refreshToken = generarRefreshToken(usuario._id)

  // Remover contraseña de la salida
  usuario.contraseña = undefined

  res.status(statusCode).json({
    status: "success",
    token,
    refreshToken,
    data: {
      usuario,
    },
  })
}

exports.registro = async (req, res) => {
  try {
    const { nombre, correo, contraseña, tipoUsuario } = req.body

    // Validar datos de entrada
    if (!nombre || !correo || !contraseña) {
      return res.status(400).json({
        status: "error",
        message: "Nombre, correo y contraseña son obligatorios",
      })
    }

    // Verificar si el usuario ya existe
    const usuarioExistente = await Usuario.findOne({ correo })
    if (usuarioExistente) {
      return res.status(400).json({
        status: "error",
        message: "Ya existe un usuario con este correo",
      })
    }

    // Crear nuevo usuario
    const nuevoUsuario = await Usuario.create({
      nombre,
      correo,
      contraseña,
      tipoUsuario: tipoUsuario || "estudiante",
    })

    enviarTokenRespuesta(nuevoUsuario, 201, res)
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Error al registrar usuario",
      error: error.message,
    })
  }
}

exports.inicioSesion = async (req, res) => {
  try {
    const { correo, contraseña } = req.body

    // Verificar que correo y contraseña existan
    if (!correo || !contraseña) {
      return res.status(400).json({
        status: "error",
        message: "Por favor proporciona correo y contraseña",
      })
    }

    // Verificar si el usuario existe y la contraseña es correcta
    const usuario = await Usuario.findOne({ correo }).select("+contraseña")

    if (!usuario || !(await usuario.compararContraseña(contraseña))) {
      return res.status(401).json({
        status: "error",
        message: "Correo o contraseña incorrectos",
      })
    }

    // Verificar si el usuario está activo
    if (!usuario.activo) {
      return res.status(401).json({
        status: "error",
        message: "Tu cuenta ha sido desactivada. Contacta al administrador",
      })
    }

    // Si todo está bien, enviar token al cliente
    enviarTokenRespuesta(usuario, 200, res)
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Error al iniciar sesión",
      error: error.message,
    })
  }
}

exports.refrescarToken = async (req, res) => {
  try {
    const { refreshToken } = req.body

    if (!refreshToken) {
      return res.status(401).json({
        status: "error",
        message: "Token de refresco requerido",
      })
    }

    // Verificar refresh token
    const decoded = await promisify(jwt.verify)(refreshToken, JWT_SECRET)

    if (decoded.type !== "refresh") {
      return res.status(401).json({
        status: "error",
        message: "Token de refresco inválido",
      })
    }

    // Verificar si el usuario aún existe
    const usuario = await Usuario.findById(decoded.id)
    if (!usuario) {
      return res.status(401).json({
        status: "error",
        message: "El usuario ya no existe",
      })
    }

    // Generar nuevo token
    const nuevoToken = generarToken(usuario._id)

    res.status(200).json({
      status: "success",
      token: nuevoToken,
    })
  } catch (error) {
    res.status(401).json({
      status: "error",
      message: "Token de refresco inválido",
      error: error.message,
    })
  }
}

exports.proteger = async (req, res, next) => {
  try {
    // Obtener token y verificar si existe
    let token
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
      token = req.headers.authorization.split(" ")[1]
    }

    if (!token) {
      return res.status(401).json({
        status: "error",
        message: "No estás autenticado. Por favor inicia sesión para obtener acceso",
      })
    }

    // Verificar token
    const decoded = await promisify(jwt.verify)(token, JWT_SECRET)

    // Verificar si el usuario aún existe
    const usuarioActual = await Usuario.findById(decoded.id)
    if (!usuarioActual) {
      return res.status(401).json({
        status: "error",
        message: "El usuario perteneciente a este token ya no existe",
      })
    }

    // Verificar si el usuario está activo
    if (!usuarioActual.activo) {
      return res.status(401).json({
        status: "error",
        message: "Tu cuenta ha sido desactivada",
      })
    }

    // Otorgar acceso a la ruta protegida
    req.usuario = usuarioActual
    next()
  } catch (error) {
    res.status(401).json({
      status: "error",
      message: "Token inválido",
      error: error.message,
    })
  }
}

exports.restringirA = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.usuario.tipoUsuario)) {
      return res.status(403).json({
        status: "error",
        message: "No tienes permisos para realizar esta acción",
      })
    }
    next()
  }
}
