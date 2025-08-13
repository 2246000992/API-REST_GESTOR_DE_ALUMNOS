const Calificacion = require("../models/calificacionesModel")
const Docente = require("../models/docentesModel")
const Estudiante = require("../models/estudiantesModel")

exports.obtenerTodas = async (req, res) => {
  try {
    const page = Number.parseInt(req.query.page) || 1
    const limit = Number.parseInt(req.query.limit) || 10
    const skip = (page - 1) * limit

    // Construir filtros
    const filtros = {}

    // Si es docente, solo mostrar calificaciones de sus estudiantes
    if (req.usuario.tipoUsuario === "docente") {
      const docentePerfil = await Docente.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      })

      if (docentePerfil) {
        // Obtener IDs de estudiantes del docente
        const estudiantesDelDocente = await Estudiante.find({
          docentes: docentePerfil._id,
        }).select("_id")

        const estudiantesIds = estudiantesDelDocente.map((e) => e._id)
        filtros.estudiante = { $in: estudiantesIds }
      } else {
        // Si no tiene perfil, no mostrar calificaciones
        return res.status(200).json({
          status: "success",
          results: 0,
          totalPages: 0,
          currentPage: page,
          data: {
            calificaciones: [],
          },
        })
      }
    }

    if (req.query.estudiante) filtros.estudiante = req.query.estudiante
    if (req.query.materia) filtros.materia = req.query.materia
    if (req.query.periodo) filtros.periodo = req.query.periodo

    const calificaciones = await Calificacion.find(filtros)
      .populate("estudiante", "nombre apellido matricula")
      .populate("materia", "nombre codigo")
      .skip(skip)
      .limit(limit)
      .sort({ fecha: -1 })

    const total = await Calificacion.countDocuments(filtros)

    res.status(200).json({
      status: "success",
      results: calificaciones.length,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: {
        calificaciones,
      },
    })
  } catch (error) {
    console.error("Error en obtenerTodas calificaciones:", error)
    res.status(500).json({
      status: "error",
      message: "Error al obtener calificaciones",
      error: error.message,
    })
  }
}

exports.crear = async (req, res) => {
  try {
    const nuevaCalificacion = await Calificacion.create(req.body)
    await nuevaCalificacion.populate([
      { path: "estudiante", select: "nombre apellido matricula" },
      { path: "materia", select: "nombre codigo" },
    ])

    res.status(201).json({
      status: "success",
      message: "Calificación registrada exitosamente",
      data: {
        calificacion: nuevaCalificacion,
      },
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        status: "error",
        message: "Ya existe una calificación para este estudiante, materia y período",
      })
    }

    res.status(400).json({
      status: "error",
      message: "Error al registrar calificación",
      error: error.message,
    })
  }
}

exports.obtenerPorId = async (req, res) => {
  try {
    const calificacion = await Calificacion.findById(req.params.id)
      .populate("estudiante", "nombre apellido matricula")
      .populate("materia", "nombre codigo")

    if (!calificacion) {
      return res.status(404).json({
        status: "error",
        message: "Calificación no encontrada",
      })
    }

    // Si es docente, verificar que la calificación pertenezca a uno de sus estudiantes
    if (req.usuario.tipoUsuario === "docente") {
      const docentePerfil = await Docente.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      })

      if (docentePerfil) {
        const estudiantesDelDocente = await Estudiante.find({
          docentes: docentePerfil._id,
        }).select("_id")

        const estudiantesIds = estudiantesDelDocente.map((e) => e._id.toString())
        if (!estudiantesIds.includes(calificacion.estudiante.toString())) {
          return res.status(403).json({
            status: "error",
            message: "No tienes permiso para ver esta calificación",
          })
        }
      } else {
        return res.status(403).json({
          status: "error",
          message: "No tienes permiso para ver esta calificación",
        })
      }
    }

    res.status(200).json({
      status: "success",
      data: {
        calificacion,
      },
    })
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error al obtener calificación",
      error: error.message,
    })
  }
}

exports.actualizar = async (req, res) => {
  try {
    const calificacion = await Calificacion.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate([
      { path: "estudiante", select: "nombre apellido matricula" },
      { path: "materia", select: "nombre codigo" },
    ])

    if (!calificacion) {
      return res.status(404).json({
        status: "error",
        message: "Calificación no encontrada",
      })
    }

    // Si es docente, verificar que la calificación pertenezca a uno de sus estudiantes
    if (req.usuario.tipoUsuario === "docente") {
      const docentePerfil = await Docente.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      })

      if (docentePerfil) {
        const estudiantesDelDocente = await Estudiante.find({
          docentes: docentePerfil._id,
        }).select("_id")

        const estudiantesIds = estudiantesDelDocente.map((e) => e._id.toString())
        if (!estudiantesIds.includes(calificacion.estudiante.toString())) {
          return res.status(403).json({
            status: "error",
            message: "No tienes permiso para actualizar esta calificación",
          })
        }
      } else {
        return res.status(403).json({
          status: "error",
          message: "No tienes permiso para actualizar esta calificación",
        })
      }
    }

    res.status(200).json({
      status: "success",
      message: "Calificación actualizada exitosamente",
      data: {
        calificacion,
      },
    })
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Error al actualizar calificación",
      error: error.message,
    })
  }
}

exports.eliminar = async (req, res) => {
  try {
    const calificacion = await Calificacion.findByIdAndDelete(req.params.id)

    if (!calificacion) {
      return res.status(404).json({
        status: "error",
        message: "Calificación no encontrada",
      })
    }

    // Si es docente, verificar que la calificación pertenezca a uno de sus estudiantes
    if (req.usuario.tipoUsuario === "docente") {
      const docentePerfil = await Docente.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      })

      if (docentePerfil) {
        const estudiantesDelDocente = await Estudiante.find({
          docentes: docentePerfil._id,
        }).select("_id")

        const estudiantesIds = estudiantesDelDocente.map((e) => e._id.toString())
        if (!estudiantesIds.includes(calificacion.estudiante.toString())) {
          return res.status(403).json({
            status: "error",
            message: "No tienes permiso para eliminar esta calificación",
          })
        }
      } else {
        return res.status(403).json({
          status: "error",
          message: "No tienes permiso para eliminar esta calificación",
        })
      }
    }

    res.status(200).json({
      status: "success",
      message: "Calificación eliminada exitosamente",
    })
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error al eliminar calificación",
      error: error.message,
    })
  }
}

// Obtener calificaciones por estudiante
exports.obtenerPorEstudiante = async (req, res) => {
  try {
    const calificaciones = await Calificacion.find({ estudiante: req.params.estudianteId })
      .populate("materia", "nombre codigo")
      .sort({ fecha: -1 })

    res.status(200).json({
      status: "success",
      results: calificaciones.length,
      data: {
        calificaciones,
      },
    })
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error al obtener calificaciones del estudiante",
      error: error.message,
    })
  }
}
