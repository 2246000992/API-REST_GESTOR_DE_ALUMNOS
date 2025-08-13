const Asistencia = require("../models/asistenciaModel")

exports.obtenerTodas = async (req, res) => {
  try {
    const page = Number.parseInt(req.query.page) || 1
    const limit = Number.parseInt(req.query.limit) || 10
    const skip = (page - 1) * limit

    // Construir filtros
    const filtros = {}

    // Si es docente, solo mostrar asistencia de sus estudiantes
    if (req.usuario.tipoUsuario === "docente") {
      const Docente = require("../models/docentesModel")
      const Estudiante = require("../models/estudiantesModel")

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
        // Si no tiene perfil, no mostrar asistencias
        return res.status(200).json({
          status: "success",
          results: 0,
          totalPages: 0,
          currentPage: page,
          data: {
            asistencias: [],
          },
        })
      }
    }

    if (req.query.estudiante) filtros.estudiante = req.query.estudiante
    if (req.query.materia) filtros.materia = req.query.materia
    if (req.query.fecha) {
      const fecha = new Date(req.query.fecha)
      filtros.fecha = {
        $gte: new Date(fecha.setHours(0, 0, 0, 0)),
        $lt: new Date(fecha.setHours(23, 59, 59, 999)),
      }
    }
    if (req.query.presente !== undefined) {
      filtros.presente = req.query.presente === "true"
    }

    const asistencias = await Asistencia.find(filtros)
      .populate("estudiante", "nombre apellido matricula")
      .populate("materia", "nombre codigo")
      .populate("registradoPor", "nombre")
      .skip(skip)
      .limit(limit)
      .sort({ fecha: -1 })

    const total = await Asistencia.countDocuments(filtros)

    res.status(200).json({
      status: "success",
      results: asistencias.length,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: {
        asistencias,
      },
    })
  } catch (error) {
    console.error("Error en obtenerTodas asistencias:", error)
    res.status(500).json({
      status: "error",
      message: "Error al obtener asistencias",
      error: error.message,
    })
  }
}

exports.crear = async (req, res) => {
  try {
    const nuevaAsistencia = await Asistencia.create({
      ...req.body,
      registradoPor: req.usuario._id,
    })

    await nuevaAsistencia.populate([
      { path: "estudiante", select: "nombre apellido matricula" },
      { path: "materia", select: "nombre codigo" },
      { path: "registradoPor", select: "nombre" },
    ])

    res.status(201).json({
      status: "success",
      message: "Asistencia registrada exitosamente",
      data: {
        asistencia: nuevaAsistencia,
      },
    })
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({
        status: "error",
        message: "Ya existe un registro de asistencia para este estudiante, materia y fecha",
      })
    }

    res.status(400).json({
      status: "error",
      message: "Error al registrar asistencia",
      error: error.message,
    })
  }
}

exports.obtenerPorId = async (req, res) => {
  try {
    const asistencia = await Asistencia.findById(req.params.id)
      .populate("estudiante", "nombre apellido matricula")
      .populate("materia", "nombre codigo")
      .populate("registradoPor", "nombre")

    if (!asistencia) {
      return res.status(404).json({
        status: "error",
        message: "Registro de asistencia no encontrado",
      })
    }

    res.status(200).json({
      status: "success",
      data: {
        asistencia,
      },
    })
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error al obtener asistencia",
      error: error.message,
    })
  }
}

exports.actualizar = async (req, res) => {
  try {
    const asistencia = await Asistencia.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate([
      { path: "estudiante", select: "nombre apellido matricula" },
      { path: "materia", select: "nombre codigo" },
      { path: "registradoPor", select: "nombre" },
    ])

    if (!asistencia) {
      return res.status(404).json({
        status: "error",
        message: "Registro de asistencia no encontrado",
      })
    }

    res.status(200).json({
      status: "success",
      message: "Asistencia actualizada exitosamente",
      data: {
        asistencia,
      },
    })
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Error al actualizar asistencia",
      error: error.message,
    })
  }
}

exports.eliminar = async (req, res) => {
  try {
    const asistencia = await Asistencia.findByIdAndDelete(req.params.id)

    if (!asistencia) {
      return res.status(404).json({
        status: "error",
        message: "Registro de asistencia no encontrado",
      })
    }

    res.status(200).json({
      status: "success",
      message: "Registro de asistencia eliminado exitosamente",
    })
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error al eliminar asistencia",
      error: error.message,
    })
  }
}

// Obtener asistencia por estudiante
exports.obtenerPorEstudiante = async (req, res) => {
  try {
    const asistencias = await Asistencia.find({ estudiante: req.params.estudianteId })
      .populate("materia", "nombre codigo")
      .sort({ fecha: -1 })

    res.status(200).json({
      status: "success",
      results: asistencias.length,
      data: {
        asistencias,
      },
    })
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error al obtener asistencias del estudiante",
      error: error.message,
    })
  }
}

// Registrar asistencia masiva
exports.registrarMasiva = async (req, res) => {
  try {
    const { materia, fecha, asistencias } = req.body

    if (!materia || !fecha || !asistencias || !Array.isArray(asistencias)) {
      return res.status(400).json({
        status: "error",
        message: "Materia, fecha y lista de asistencias son requeridos",
      })
    }

    const registros = asistencias.map((item) => ({
      estudiante: item.estudiante,
      materia,
      fecha,
      presente: item.presente,
      observaciones: item.observaciones || "",
      registradoPor: req.usuario._id,
    }))

    const resultado = await Asistencia.insertMany(registros, { ordered: false })

    res.status(201).json({
      status: "success",
      message: `${resultado.length} registros de asistencia creados exitosamente`,
      data: {
        registros: resultado.length,
      },
    })
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Error al registrar asistencia masiva",
      error: error.message,
    })
  }
}
