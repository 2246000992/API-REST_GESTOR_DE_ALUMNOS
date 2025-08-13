const Usuario = require("../models/usuariosModel")

exports.buscarUsuarios = async (req, res) => {
  try {
    const { q } = req.query

    if (!q) {
      return res.status(400).json({
        status: "error",
        message: "Parámetro de búsqueda requerido",
      })
    }

    // Permitir que docentes busquen administradores para enviar solicitudes
    if (req.usuario.tipoUsuario === "docente" && q === "admin") {
      const admins = await Usuario.find({ tipoUsuario: "admin", activo: true }).select("-contraseña").limit(20)

      return res.status(200).json({
        status: "success",
        results: admins.length,
        data: {
          usuarios: admins,
        },
      })
    }

    // Solo admin puede buscar usuarios en general
    if (req.usuario.tipoUsuario !== "admin") {
      return res.status(403).json({
        status: "error",
        message: "No tienes permisos para buscar usuarios",
      })
    }

    const filtros = {
      $or: [
        { nombre: { $regex: q, $options: "i" } },
        { correo: { $regex: q, $options: "i" } },
        { tipoUsuario: { $regex: q, $options: "i" } },
      ],
    }

    const usuarios = await Usuario.find(filtros).select("-contraseña").limit(20)

    res.status(200).json({
      status: "success",
      results: usuarios.length,
      data: {
        usuarios,
      },
    })
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Error al buscar usuarios",
      error: error.message,
    })
  }
}

exports.obtenerUsuarios = async (req, res) => {
  try {
    const { page = 1, limit = 10, tipoUsuario } = req.query
    const skip = (page - 1) * limit

    // Solo admin puede ver todos los usuarios
    if (req.usuario.tipoUsuario !== "admin") {
      return res.status(403).json({
        status: "error",
        message: "No tienes permisos para ver usuarios",
      })
    }

    const filtros = {}
    if (tipoUsuario) filtros.tipoUsuario = tipoUsuario

    const usuarios = await Usuario.find(filtros)
      .select("-contraseña")
      .sort({ fechaCreacion: -1 })
      .limit(limit * 1)
      .skip(skip)

    const total = await Usuario.countDocuments(filtros)

    res.status(200).json({
      status: "success",
      results: usuarios.length,
      data: {
        usuarios,
        pagination: {
          page: Number.parseInt(page),
          limit: Number.parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    })
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Error al obtener usuarios",
      error: error.message,
    })
  }
}
