const Estudiante = require("../models/estudiantesModel")
const Docente = require("../models/docentesModel")

// Obtener todos los estudiantes con paginación y filtros
exports.obtenerTodos = async (req, res) => {
  try {
    const page = Number.parseInt(req.query.page) || 1
    const limit = Number.parseInt(req.query.limit) || 10
    const skip = (page - 1) * limit

    // Construir filtros
    const filtros = { activo: true }

    // CONTROL DE ACCESO POR ROL
    if (req.usuario.tipoUsuario === "estudiante") {
      // Los estudiantes NO pueden ver otros estudiantes
      return res.status(403).json({
        status: "error",
        message: "Los estudiantes no pueden acceder a la lista de otros estudiantes",
      })
    } else if (req.usuario.tipoUsuario === "docente") {
      // Docentes solo ven sus estudiantes vinculados
      const docentePerfil = await Docente.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      })

      if (docentePerfil) {
        filtros.docentes = docentePerfil._id
      } else {
        return res.status(200).json({
          status: "success",
          results: 0,
          totalPages: 0,
          currentPage: page,
          data: {
            estudiantes: [],
          },
        })
      }
    }
    // Los administradores pueden ver todos los estudiantes (sin filtros adicionales)

    if (req.query.nombre) {
      filtros.nombre = { $regex: req.query.nombre, $options: "i" }
    }
    if (req.query.grado) {
      filtros.grado = req.query.grado
    }
    if (req.query.matricula) {
      filtros.matricula = { $regex: req.query.matricula, $options: "i" }
    }

    const estudiantes = await Estudiante.find(filtros)
      .populate("docentes", "nombre apellido especialidad")
      .skip(skip)
      .limit(limit)
      .sort({ nombre: 1 })

    const total = await Estudiante.countDocuments(filtros)

    res.status(200).json({
      status: "success",
      results: estudiantes.length,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: {
        estudiantes,
      },
    })
  } catch (error) {
    console.error("Error en obtenerTodos estudiantes:", error)
    res.status(500).json({
      status: "error",
      message: "Error al obtener estudiantes",
      error: error.message,
    })
  }
}

// Crear nuevo estudiante
exports.crear = async (req, res) => {
  try {
    // Solo admin y docentes pueden crear estudiantes
    if (!["admin", "docente"].includes(req.usuario.tipoUsuario)) {
      return res.status(403).json({
        status: "error",
        message: "No tienes permisos para crear estudiantes",
      })
    }

    const nuevoEstudiante = await Estudiante.create(req.body)

    res.status(201).json({
      status: "success",
      message: "Estudiante creado exitosamente",
      data: {
        estudiante: nuevoEstudiante,
      },
    })
  } catch (error) {
    console.error("Error creando estudiante:", error)
    res.status(400).json({
      status: "error",
      message: "Error al crear estudiante",
      error: error.message,
    })
  }
}

// Obtener estudiante por ID
exports.obtenerPorId = async (req, res) => {
  try {
    const estudiante = await Estudiante.findById(req.params.id).populate("docentes", "nombre apellido especialidad")

    if (!estudiante) {
      return res.status(404).json({
        status: "error",
        message: "Estudiante no encontrado",
      })
    }

    // CONTROL DE ACCESO POR ROL
    if (req.usuario.tipoUsuario === "estudiante") {
      // Los estudiantes solo pueden ver su propia información
      if (!estudiante.usuario || estudiante.usuario.toString() !== req.usuario._id.toString()) {
        return res.status(403).json({
          status: "error",
          message: "Solo puedes acceder a tu propia información",
        })
      }
    } else if (req.usuario.tipoUsuario === "docente") {
      // Los docentes solo pueden ver estudiantes vinculados a ellos
      const docentePerfil = await Docente.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      })

      if (!docentePerfil || !estudiante.docentes.some((d) => d._id.toString() === docentePerfil._id.toString())) {
        return res.status(403).json({
          status: "error",
          message: "Solo puedes acceder a información de tus estudiantes vinculados",
        })
      }
    }
    // Los administradores pueden ver cualquier estudiante

    res.status(200).json({
      status: "success",
      data: {
        estudiante,
      },
    })
  } catch (error) {
    console.error("Error obteniendo estudiante:", error)
    res.status(500).json({
      status: "error",
      message: "Error al obtener estudiante",
      error: error.message,
    })
  }
}

// Actualizar estudiante
exports.actualizar = async (req, res) => {
  try {
    const estudiante = await Estudiante.findById(req.params.id)

    if (!estudiante) {
      return res.status(404).json({
        status: "error",
        message: "Estudiante no encontrado",
      })
    }

    // CONTROL DE ACCESO POR ROL
    if (req.usuario.tipoUsuario === "estudiante") {
      // Los estudiantes solo pueden actualizar su propia información
      if (!estudiante.usuario || estudiante.usuario.toString() !== req.usuario._id.toString()) {
        return res.status(403).json({
          status: "error",
          message: "Solo puedes actualizar tu propia información",
        })
      }
    } else if (req.usuario.tipoUsuario === "docente") {
      // Los docentes solo pueden actualizar estudiantes vinculados a ellos
      const docentePerfil = await Docente.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      })

      if (!docentePerfil || !estudiante.docentes.some((d) => d.toString() === docentePerfil._id.toString())) {
        return res.status(403).json({
          status: "error",
          message: "Solo puedes actualizar información de tus estudiantes vinculados",
        })
      }
    }
    // Los administradores pueden actualizar cualquier estudiante

    const estudianteActualizado = await Estudiante.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate("docentes", "nombre apellido especialidad")

    res.status(200).json({
      status: "success",
      message: "Estudiante actualizado exitosamente",
      data: {
        estudiante: estudianteActualizado,
      },
    })
  } catch (error) {
    console.error("Error actualizando estudiante:", error)
    res.status(400).json({
      status: "error",
      message: "Error al actualizar estudiante",
      error: error.message,
    })
  }
}

// Eliminar estudiante (soft delete)
exports.eliminar = async (req, res) => {
  try {
    // Solo administradores pueden eliminar estudiantes
    if (req.usuario.tipoUsuario !== "admin") {
      return res.status(403).json({
        status: "error",
        message: "Solo los administradores pueden eliminar estudiantes",
      })
    }

    const estudiante = await Estudiante.findByIdAndUpdate(req.params.id, { activo: false }, { new: true })

    if (!estudiante) {
      return res.status(404).json({
        status: "error",
        message: "Estudiante no encontrado",
      })
    }

    res.status(200).json({
      status: "success",
      message: "Estudiante eliminado exitosamente",
    })
  } catch (error) {
    console.error("Error eliminando estudiante:", error)
    res.status(500).json({
      status: "error",
      message: "Error al eliminar estudiante",
      error: error.message,
    })
  }
}

// Buscar estudiantes
exports.buscar = async (req, res) => {
  try {
    const { q } = req.query

    if (!q) {
      return res.status(400).json({
        status: "error",
        message: "Parámetro de búsqueda requerido",
      })
    }

    const filtros = {
      activo: true,
      $or: [
        { nombre: { $regex: q, $options: "i" } },
        { apellido: { $regex: q, $options: "i" } },
        { matricula: { $regex: q, $options: "i" } },
        { correo: { $regex: q, $options: "i" } },
      ],
    }

    // CONTROL DE ACCESO POR ROL
    if (req.usuario.tipoUsuario === "estudiante") {
      // Los estudiantes solo pueden buscar su propia información
      const estudiantePerfil = await Estudiante.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      })

      if (estudiantePerfil) {
        filtros._id = estudiantePerfil._id
      } else {
        return res.status(200).json({
          status: "success",
          results: 0,
          data: { estudiantes: [] },
        })
      }
    } else if (req.usuario.tipoUsuario === "docente") {
      // Los docentes solo pueden buscar entre sus estudiantes vinculados
      const docentePerfil = await Docente.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      })

      if (docentePerfil) {
        filtros.docentes = docentePerfil._id
      } else {
        return res.status(200).json({
          status: "success",
          results: 0,
          data: { estudiantes: [] },
        })
      }
    }
    // Los administradores pueden buscar cualquier estudiante

    const estudiantes = await Estudiante.find(filtros).populate("docentes", "nombre apellido especialidad").limit(20)

    res.status(200).json({
      status: "success",
      results: estudiantes.length,
      data: {
        estudiantes,
      },
    })
  } catch (error) {
    console.error("Error en búsqueda de estudiantes:", error)
    res.status(500).json({
      status: "error",
      message: "Error en la búsqueda",
      error: error.message,
    })
  }
}

// Obtener información propia del estudiante
exports.obtenerMiPerfil = async (req, res) => {
  try {
    // Solo estudiantes pueden usar este endpoint
    if (req.usuario.tipoUsuario !== "estudiante") {
      return res.status(403).json({
        status: "error",
        message: "Este endpoint es solo para estudiantes",
      })
    }

    const estudiante = await Estudiante.findOne({
      $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
    }).populate("docentes", "nombre apellido especialidad")

    if (!estudiante) {
      return res.status(404).json({
        status: "error",
        message: "Perfil de estudiante no encontrado",
      })
    }

    res.status(200).json({
      status: "success",
      data: {
        estudiante,
      },
    })
  } catch (error) {
    console.error("Error obteniendo perfil de estudiante:", error)
    res.status(500).json({
      status: "error",
      message: "Error al obtener perfil",
      error: error.message,
    })
  }
}
