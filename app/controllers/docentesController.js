const Docente = require("../models/docentesModel")
const Estudiante = require("../models/estudiantesModel")

exports.obtenerTodos = async (req, res) => {
  try {
    const page = Number.parseInt(req.query.page) || 1
    const limit = Number.parseInt(req.query.limit) || 10
    const skip = (page - 1) * limit

    console.log("Obteniendo docentes para usuario:", req.usuario.tipoUsuario)

    const filtros = { activo: true }

    // Si es estudiante, solo mostrar sus docentes
    if (req.usuario.tipoUsuario === "estudiante") {
      const estudiantePerfil = await Estudiante.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      }).populate("docentes")

      if (estudiantePerfil && estudiantePerfil.docentes.length > 0) {
        const docentesIds = estudiantePerfil.docentes.map((d) => d._id)
        filtros._id = { $in: docentesIds }
      } else {
        return res.status(200).json({
          status: "success",
          results: 0,
          totalPages: 0,
          currentPage: page,
          data: { docentes: [] },
        })
      }
    }

    if (req.query.nombre) {
      filtros.nombre = { $regex: req.query.nombre, $options: "i" }
    }
    if (req.query.especialidad) {
      filtros.especialidad = { $regex: req.query.especialidad, $options: "i" }
    }

    console.log("Filtros aplicados:", filtros)

    const docentes = await Docente.find(filtros).skip(skip).limit(limit).sort({ nombre: 1 })

    const total = await Docente.countDocuments(filtros)

    console.log("Docentes encontrados:", docentes.length)

    res.status(200).json({
      status: "success",
      results: docentes.length,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: {
        docentes,
      },
    })
  } catch (error) {
    console.error("Error en obtenerTodos docentes:", error)
    res.status(500).json({
      status: "error",
      message: "Error al obtener docentes",
      error: error.message,
    })
  }
}

exports.crear = async (req, res) => {
  try {
    const nuevoDocente = await Docente.create(req.body)

    res.status(201).json({
      status: "success",
      message: "Docente creado exitosamente",
      data: {
        docente: nuevoDocente,
      },
    })
  } catch (error) {
    console.error("Error creando docente:", error)
    res.status(400).json({
      status: "error",
      message: "Error al crear docente",
      error: error.message,
    })
  }
}

exports.obtenerPorId = async (req, res) => {
  try {
    const docente = await Docente.findById(req.params.id)

    if (!docente) {
      return res.status(404).json({
        status: "error",
        message: "Docente no encontrado",
      })
    }

    res.status(200).json({
      status: "success",
      data: {
        docente,
      },
    })
  } catch (error) {
    console.error("Error obteniendo docente:", error)
    res.status(500).json({
      status: "error",
      message: "Error al obtener docente",
      error: error.message,
    })
  }
}

exports.actualizar = async (req, res) => {
  try {
    const docente = await Docente.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    })

    if (!docente) {
      return res.status(404).json({
        status: "error",
        message: "Docente no encontrado",
      })
    }

    res.status(200).json({
      status: "success",
      message: "Docente actualizado exitosamente",
      data: {
        docente,
      },
    })
  } catch (error) {
    console.error("Error actualizando docente:", error)
    res.status(400).json({
      status: "error",
      message: "Error al actualizar docente",
      error: error.message,
    })
  }
}

exports.eliminar = async (req, res) => {
  try {
    const docente = await Docente.findByIdAndUpdate(req.params.id, { activo: false }, { new: true })

    if (!docente) {
      return res.status(404).json({
        status: "error",
        message: "Docente no encontrado",
      })
    }

    res.status(200).json({
      status: "success",
      message: "Docente eliminado exitosamente",
    })
  } catch (error) {
    console.error("Error eliminando docente:", error)
    res.status(500).json({
      status: "error",
      message: "Error al eliminar docente",
      error: error.message,
    })
  }
}

exports.buscar = async (req, res) => {
  try {
    const { q } = req.query

    console.log("Buscando docentes con término:", q, "para usuario:", req.usuario.tipoUsuario)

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
        { especialidad: { $regex: q, $options: "i" } },
        { correo: { $regex: q, $options: "i" } },
      ],
    }

    // Si es estudiante, solo mostrar sus docentes
    if (req.usuario.tipoUsuario === "estudiante") {
      const estudiantePerfil = await Estudiante.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      }).populate("docentes")

      if (estudiantePerfil && estudiantePerfil.docentes.length > 0) {
        const docentesIds = estudiantePerfil.docentes.map((d) => d._id)
        filtros._id = { $in: docentesIds }
      } else {
        return res.status(200).json({
          status: "success",
          results: 0,
          data: { docentes: [] },
        })
      }
    }

    console.log("Filtros de búsqueda aplicados:", filtros)

    const docentes = await Docente.find(filtros).limit(20)

    console.log("Docentes encontrados en búsqueda:", docentes.length)

    res.status(200).json({
      status: "success",
      results: docentes.length,
      data: {
        docentes,
      },
    })
  } catch (error) {
    console.error("Error en búsqueda de docentes:", error)
    res.status(500).json({
      status: "error",
      message: "Error en la búsqueda",
      error: error.message,
    })
  }
}

// Nuevo endpoint para obtener docentes disponibles para registro de estudiantes
exports.obtenerParaRegistro = async (req, res) => {
  try {
    console.log("Obteniendo docentes para registro de estudiante")

    // Para el registro, mostrar todos los docentes activos sin filtros
    const docentes = await Docente.find({ activo: true })
      .select("nombre apellido especialidad correo")
      .limit(100)
      .sort({ nombre: 1 })

    console.log("Docentes disponibles para registro:", docentes.length)

    res.status(200).json({
      status: "success",
      results: docentes.length,
      data: {
        docentes,
      },
    })
  } catch (error) {
    console.error("Error obteniendo docentes para registro:", error)
    res.status(500).json({
      status: "error",
      message: "Error al obtener docentes",
      error: error.message,
    })
  }
}
