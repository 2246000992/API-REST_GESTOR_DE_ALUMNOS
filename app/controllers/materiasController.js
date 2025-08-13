const Materia = require("../models/materiasModel")
const Docente = require("../models/docentesModel")
const Estudiante = require("../models/estudiantesModel")

exports.obtenerTodas = async (req, res) => {
  try {
    const page = Number.parseInt(req.query.page) || 1
    const limit = Number.parseInt(req.query.limit) || 10
    const skip = (page - 1) * limit

    const filtros = { activa: true }

    // Si es docente, solo mostrar sus materias
    if (req.usuario.tipoUsuario === "docente") {
      const docentePerfil = await Docente.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      })

      if (docentePerfil) {
        filtros.docente = docentePerfil._id
      } else {
        return res.status(200).json({
          status: "success",
          results: 0,
          totalPages: 0,
          currentPage: page,
          data: { materias: [] },
        })
      }
    }
    // Si es estudiante, solo mostrar materias de su grado y de sus docentes
    else if (req.usuario.tipoUsuario === "estudiante") {
      const estudiantePerfil = await Estudiante.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      }).populate("docentes")

      if (estudiantePerfil) {
        const docentesIds = estudiantePerfil.docentes.map((d) => d._id)
        filtros.$or = [
          { grado: estudiantePerfil.grado }, // Materias de su grado
          { docente: { $in: docentesIds } }, // Materias de sus docentes
        ]
      } else {
        return res.status(200).json({
          status: "success",
          results: 0,
          totalPages: 0,
          currentPage: page,
          data: { materias: [] },
        })
      }
    }

    if (req.query.nombre) {
      filtros.nombre = { $regex: req.query.nombre, $options: "i" }
    }
    if (req.query.grado) {
      filtros.grado = req.query.grado
    }
    if (req.query.codigo) {
      filtros.codigo = { $regex: req.query.codigo, $options: "i" }
    }

    const materias = await Materia.find(filtros)
      .populate("docente", "nombre apellido especialidad")
      .skip(skip)
      .limit(limit)
      .sort({ nombre: 1 })

    const total = await Materia.countDocuments(filtros)

    res.status(200).json({
      status: "success",
      results: materias.length,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      data: {
        materias,
      },
    })
  } catch (error) {
    console.error("Error en obtenerTodas materias:", error)
    res.status(500).json({
      status: "error",
      message: "Error al obtener materias",
      error: error.message,
    })
  }
}

exports.crear = async (req, res) => {
  try {
    const nuevaMateria = await Materia.create(req.body)
    await nuevaMateria.populate("docente", "nombre apellido especialidad")

    res.status(201).json({
      status: "success",
      message: "Materia creada exitosamente",
      data: {
        materia: nuevaMateria,
      },
    })
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Error al crear materia",
      error: error.message,
    })
  }
}

exports.obtenerPorId = async (req, res) => {
  try {
    const materia = await Materia.findById(req.params.id).populate("docente", "nombre apellido especialidad")

    if (!materia) {
      return res.status(404).json({
        status: "error",
        message: "Materia no encontrada",
      })
    }

    // Si es docente, verificar si la materia le pertenece
    if (req.usuario.tipoUsuario === "docente") {
      const docentePerfil = await Docente.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      })

      if (!docentePerfil || materia.docente._id.toString() !== docentePerfil._id.toString()) {
        return res.status(403).json({
          status: "error",
          message: "No tienes permiso para ver esta materia",
        })
      }
    }

    res.status(200).json({
      status: "success",
      data: {
        materia,
      },
    })
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error al obtener materia",
      error: error.message,
    })
  }
}

exports.actualizar = async (req, res) => {
  try {
    const materia = await Materia.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate("docente", "nombre apellido especialidad")

    if (!materia) {
      return res.status(404).json({
        status: "error",
        message: "Materia no encontrada",
      })
    }

    // Si es docente, verificar si la materia le pertenece
    if (req.usuario.tipoUsuario === "docente") {
      const docentePerfil = await Docente.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      })

      if (!docentePerfil || materia.docente._id.toString() !== docentePerfil._id.toString()) {
        return res.status(403).json({
          status: "error",
          message: "No tienes permiso para actualizar esta materia",
        })
      }
    }

    res.status(200).json({
      status: "success",
      message: "Materia actualizada exitosamente",
      data: {
        materia,
      },
    })
  } catch (error) {
    res.status(400).json({
      status: "error",
      message: "Error al actualizar materia",
      error: error.message,
    })
  }
}

exports.eliminar = async (req, res) => {
  try {
    const materia = await Materia.findByIdAndUpdate(req.params.id, { activa: false }, { new: true })

    if (!materia) {
      return res.status(404).json({
        status: "error",
        message: "Materia no encontrada",
      })
    }

    res.status(200).json({
      status: "success",
      message: "Materia eliminada exitosamente",
    })
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error al eliminar materia",
      error: error.message,
    })
  }
}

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
      activa: true,
      $or: [
        { nombre: { $regex: q, $options: "i" } },
        { codigo: { $regex: q, $options: "i" } },
        { descripcion: { $regex: q, $options: "i" } },
      ],
    }

    // Si es docente, solo mostrar sus materias
    if (req.usuario.tipoUsuario === "docente") {
      const docentePerfil = await Docente.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      })

      if (docentePerfil) {
        filtros.docente = docentePerfil._id
      } else {
        return res.status(200).json({
          status: "success",
          results: 0,
          data: { materias: [] },
        })
      }
    }
    // Si es estudiante, solo mostrar materias de su grado y de sus docentes
    else if (req.usuario.tipoUsuario === "estudiante") {
      const estudiantePerfil = await Estudiante.findOne({
        $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
      }).populate("docentes")

      if (estudiantePerfil) {
        const docentesIds = estudiantePerfil.docentes.map((d) => d._id)
        filtros.$and = [
          filtros,
          {
            $or: [{ grado: estudiantePerfil.grado }, { docente: { $in: docentesIds } }],
          },
        ]
      } else {
        return res.status(200).json({
          status: "success",
          results: 0,
          data: { materias: [] },
        })
      }
    }

    const materias = await Materia.find(filtros).populate("docente", "nombre apellido").limit(20)

    res.status(200).json({
      status: "success",
      results: materias.length,
      data: {
        materias,
      },
    })
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Error en la búsqueda",
      error: error.message,
    })
  }
}
