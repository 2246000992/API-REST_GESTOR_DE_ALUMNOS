const Solicitud = require("../models/solicitudesModel")
const Usuario = require("../models/usuariosModel")
const Estudiante = require("../models/estudiantesModel")
const Docente = require("../models/docentesModel")

exports.obtenerSolicitudes = async (req, res) => {
  try {
    const { page = 1, limit = 10, estado, tipo } = req.query
    const skip = (page - 1) * limit

    // Filtros
    const filtros = {}

    // Filtros según tipo de usuario
    if (req.usuario.tipoUsuario === "admin") {
      // Admin puede ver todas las solicitudes, pero principalmente las de docente-admin
      if (estado) filtros.estado = estado
      if (tipo) filtros.tipo = tipo
      // Si no se especifica tipo, mostrar principalmente solicitudes de docentes
      if (!tipo) filtros.tipo = "docente-admin"
    } else if (req.usuario.tipoUsuario === "docente") {
      // Docente ve solicitudes dirigidas a él (estudiante-docente) y sus propias solicitudes (docente-admin)
      filtros.$or = [
        { destinatario: req.usuario._id, tipo: "estudiante-docente" },
        { solicitante: req.usuario._id, tipo: "docente-admin" },
      ]
      if (estado) filtros.estado = estado
    } else {
      // Estudiantes solo ven sus propias solicitudes
      filtros.solicitante = req.usuario._id
      if (estado) filtros.estado = estado
      if (tipo) filtros.tipo = tipo
    }

    console.log("Filtros aplicados para solicitudes:", filtros)

    const solicitudes = await Solicitud.find(filtros)
      .populate("solicitante", "nombre correo tipoUsuario")
      .populate("destinatario", "nombre correo tipoUsuario")
      .sort({ fechaCreacion: -1 })
      .limit(limit * 1)
      .skip(skip)

    const total = await Solicitud.countDocuments(filtros)

    res.status(200).json({
      status: "success",
      results: solicitudes.length,
      data: {
        solicitudes,
        pagination: {
          page: Number.parseInt(page),
          limit: Number.parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    })
  } catch (error) {
    console.error("Error en obtenerSolicitudes:", error)
    res.status(500).json({
      status: "error",
      message: "Error al obtener solicitudes",
      error: error.message,
    })
  }
}

exports.crearSolicitud = async (req, res) => {
  try {
    const { tipo, destinatario, datos, mensaje } = req.body

    console.log("Creando solicitud:", { tipo, destinatario, datos, mensaje })

    // Validar tipo de solicitud
    if (!["estudiante-docente", "docente-admin"].includes(tipo)) {
      return res.status(400).json({
        status: "error",
        message: "Tipo de solicitud inválido",
      })
    }

    // Para solicitudes de docente-admin, buscar un administrador disponible
    if (tipo === "docente-admin") {
      const admin = await Usuario.findOne({ tipoUsuario: "admin", activo: true })
      if (!admin) {
        return res.status(404).json({
          status: "error",
          message: "No hay administradores disponibles",
        })
      }

      const nuevaSolicitud = await Solicitud.create({
        tipo,
        solicitante: req.usuario._id,
        destinatario: admin._id,
        datos,
        mensaje,
      })

      await nuevaSolicitud.populate([
        { path: "solicitante", select: "nombre correo tipoUsuario" },
        { path: "destinatario", select: "nombre correo tipoUsuario" },
      ])

      return res.status(201).json({
        status: "success",
        message: "Solicitud enviada al administrador",
        data: {
          solicitud: nuevaSolicitud,
        },
      })
    }

    // Para solicitudes estudiante-docente, validar que el destinatario existe y es docente
    if (tipo === "estudiante-docente") {
      if (!destinatario) {
        return res.status(400).json({
          status: "error",
          message: "Debe seleccionar un docente",
        })
      }

      // Buscar el docente por ID en la colección de docentes
      const docentePerfil = await Docente.findById(destinatario)
      if (!docentePerfil) {
        return res.status(404).json({
          status: "error",
          message: "Docente no encontrado",
        })
      }

      // Buscar el usuario asociado al docente
      let usuarioDocente = null
      if (docentePerfil.usuario) {
        usuarioDocente = await Usuario.findById(docentePerfil.usuario)
      } else {
        usuarioDocente = await Usuario.findOne({
          correo: docentePerfil.correo,
          tipoUsuario: "docente",
          activo: true,
        })
      }

      if (!usuarioDocente) {
        return res.status(404).json({
          status: "error",
          message: "Usuario docente no encontrado o inactivo",
        })
      }

      const nuevaSolicitud = await Solicitud.create({
        tipo,
        solicitante: req.usuario._id,
        destinatario: usuarioDocente._id,
        datos,
        mensaje,
      })

      await nuevaSolicitud.populate([
        { path: "solicitante", select: "nombre correo tipoUsuario" },
        { path: "destinatario", select: "nombre correo tipoUsuario" },
      ])

      return res.status(201).json({
        status: "success",
        message: "Solicitud enviada al docente",
        data: {
          solicitud: nuevaSolicitud,
        },
      })
    }

    // Fallback para otros tipos
    const nuevaSolicitud = await Solicitud.create({
      tipo,
      solicitante: req.usuario._id,
      destinatario,
      datos,
      mensaje,
    })

    res.status(201).json({
      status: "success",
      data: {
        solicitud: nuevaSolicitud,
      },
    })
  } catch (error) {
    console.error("Error creando solicitud:", error)
    res.status(400).json({
      status: "error",
      message: "Error al crear solicitud",
      error: error.message,
    })
  }
}

exports.responderSolicitud = async (req, res) => {
  try {
    const { id } = req.params
    const { accion, mensaje } = req.body

    if (!["aprobar", "rechazar"].includes(accion)) {
      return res.status(400).json({
        status: "error",
        message: "Acción debe ser 'aprobar' o 'rechazar'",
      })
    }

    const solicitud = await Solicitud.findById(id)
      .populate("solicitante", "nombre correo tipoUsuario")
      .populate("destinatario", "nombre correo tipoUsuario")

    if (!solicitud) {
      return res.status(404).json({
        status: "error",
        message: "Solicitud no encontrada",
      })
    }

    // Verificar permisos para responder
    const esDestinatario = solicitud.destinatario._id.toString() === req.usuario._id.toString()
    const esAdmin = req.usuario.tipoUsuario === "admin"
    const esDocente = req.usuario.tipoUsuario === "docente"

    // Solo el destinatario puede responder, o admin para solicitudes de docente
    if (!esDestinatario && !(esAdmin && solicitud.tipo === "docente-admin")) {
      return res.status(403).json({
        status: "error",
        message: "No tienes permisos para responder esta solicitud",
      })
    }

    // Verificar que la solicitud está pendiente
    if (solicitud.estado !== "pendiente") {
      return res.status(400).json({
        status: "error",
        message: "Esta solicitud ya ha sido respondida",
      })
    }

    // Actualizar solicitud
    solicitud.estado = accion === "aprobar" ? "aprobada" : "rechazada"
    solicitud.respuesta = {
      mensaje: mensaje || "",
      fecha: new Date(),
    }
    solicitud.fechaRespuesta = new Date()

    await solicitud.save()

    // Si se aprueba, crear el registro correspondiente
    if (accion === "aprobar") {
      try {
        if (solicitud.tipo === "estudiante-docente") {
          // Buscar el perfil del docente que aprobó
          const docentePerfil = await Docente.findOne({
            $or: [{ correo: req.usuario.correo }, { usuario: req.usuario._id }],
          })

          if (!docentePerfil) {
            throw new Error("Perfil de docente no encontrado")
          }

          // Crear el estudiante vinculado al docente
          const nuevoEstudiante = await Estudiante.create({
            ...solicitud.datos,
            usuario: solicitud.solicitante._id,
            docentes: [docentePerfil._id],
          })

          console.log("Estudiante creado y vinculado al docente:", nuevoEstudiante._id)
        } else if (solicitud.tipo === "docente-admin") {
          // Crear el perfil de docente
          const nuevoDocente = await Docente.create({
            ...solicitud.datos,
            usuario: solicitud.solicitante._id,
          })

          console.log("Docente creado:", nuevoDocente._id)
        }
      } catch (createError) {
        console.error("Error creando registro:", createError)
        // Revertir la aprobación si falla la creación
        solicitud.estado = "pendiente"
        solicitud.respuesta = undefined
        solicitud.fechaRespuesta = undefined
        await solicitud.save()

        return res.status(400).json({
          status: "error",
          message: "Error al crear el registro. La solicitud sigue pendiente.",
          error: createError.message,
        })
      }
    }

    res.status(200).json({
      status: "success",
      message: `Solicitud ${accion === "aprobar" ? "aprobada" : "rechazada"} exitosamente`,
      data: {
        solicitud,
      },
    })
  } catch (error) {
    console.error("Error respondiendo solicitud:", error)
    res.status(400).json({
      status: "error",
      message: "Error al responder solicitud",
      error: error.message,
    })
  }
}

exports.obtenerSolicitud = async (req, res) => {
  try {
    const solicitud = await Solicitud.findById(req.params.id)
      .populate("solicitante", "nombre correo tipoUsuario")
      .populate("destinatario", "nombre correo tipoUsuario")

    if (!solicitud) {
      return res.status(404).json({
        status: "error",
        message: "Solicitud no encontrada",
      })
    }

    // Verificar permisos
    const esDestinatario = solicitud.destinatario._id.toString() === req.usuario._id.toString()
    const esSolicitante = solicitud.solicitante._id.toString() === req.usuario._id.toString()
    const esAdmin = req.usuario.tipoUsuario === "admin"

    if (!esDestinatario && !esSolicitante && !esAdmin) {
      return res.status(403).json({
        status: "error",
        message: "No tienes permisos para ver esta solicitud",
      })
    }

    res.status(200).json({
      status: "success",
      data: {
        solicitud,
      },
    })
  } catch (error) {
    console.error("Error obteniendo solicitud:", error)
    res.status(400).json({
      status: "error",
      message: "Error al obtener solicitud",
      error: error.message,
    })
  }
}

exports.eliminarSolicitud = async (req, res) => {
  try {
    const solicitud = await Solicitud.findById(req.params.id)

    if (!solicitud) {
      return res.status(404).json({
        status: "error",
        message: "Solicitud no encontrada",
      })
    }

    // Solo el admin o el solicitante pueden eliminar
    const esSolicitante = solicitud.solicitante._id.toString() === req.usuario._id.toString()
    const esAdmin = req.usuario.tipoUsuario === "admin"

    if (!esSolicitante && !esAdmin) {
      return res.status(403).json({
        status: "error",
        message: "No tienes permisos para eliminar esta solicitud",
      })
    }

    await Solicitud.findByIdAndDelete(req.params.id)

    res.status(204).json({
      status: "success",
      data: null,
    })
  } catch (error) {
    console.error("Error eliminando solicitud:", error)
    res.status(400).json({
      status: "error",
      message: "Error al eliminar solicitud",
      error: error.message,
    })
  }
}

// Nuevo endpoint para solicitar cambio de rol de docente a admin
exports.solicitarCambioRol = async (req, res) => {
  try {
    // Solo docentes pueden solicitar cambio a admin
    if (req.usuario.tipoUsuario !== "docente") {
      return res.status(403).json({
        status: "error",
        message: "Solo los docentes pueden solicitar cambio de rol a administrador",
      })
    }

    const { mensaje } = req.body

    // Buscar un administrador disponible
    const admin = await Usuario.findOne({ tipoUsuario: "admin", activo: true })
    if (!admin) {
      return res.status(404).json({
        status: "error",
        message: "No hay administradores disponibles",
      })
    }

    // Verificar si ya existe una solicitud pendiente
    const solicitudExistente = await Solicitud.findOne({
      solicitante: req.usuario._id,
      tipo: "cambio-rol",
      estado: "pendiente",
    })

    if (solicitudExistente) {
      return res.status(400).json({
        status: "error",
        message: "Ya tienes una solicitud de cambio de rol pendiente",
      })
    }

    const nuevaSolicitud = await Solicitud.create({
      tipo: "cambio-rol",
      solicitante: req.usuario._id,
      destinatario: admin._id,
      datos: {
        rolActual: "docente",
        rolSolicitado: "admin",
        usuario: req.usuario._id,
      },
      mensaje,
    })

    await nuevaSolicitud.populate([
      { path: "solicitante", select: "nombre correo tipoUsuario" },
      { path: "destinatario", select: "nombre correo tipoUsuario" },
    ])

    res.status(201).json({
      status: "success",
      message: "Solicitud de cambio de rol enviada al administrador",
      data: {
        solicitud: nuevaSolicitud,
      },
    })
  } catch (error) {
    console.error("Error solicitando cambio de rol:", error)
    res.status(400).json({
      status: "error",
      message: "Error al solicitar cambio de rol",
      error: error.message,
    })
  }
}

// Endpoint para que admin apruebe cambio de rol
exports.aprobarCambioRol = async (req, res) => {
  try {
    const { id } = req.params
    const { accion, mensaje } = req.body

    // Solo admin puede aprobar cambios de rol
    if (req.usuario.tipoUsuario !== "admin") {
      return res.status(403).json({
        status: "error",
        message: "Solo los administradores pueden aprobar cambios de rol",
      })
    }

    const solicitud = await Solicitud.findById(id).populate("solicitante", "nombre correo tipoUsuario")

    if (!solicitud || solicitud.tipo !== "cambio-rol") {
      return res.status(404).json({
        status: "error",
        message: "Solicitud de cambio de rol no encontrada",
      })
    }

    if (solicitud.estado !== "pendiente") {
      return res.status(400).json({
        status: "error",
        message: "Esta solicitud ya ha sido procesada",
      })
    }

    // Actualizar solicitud
    solicitud.estado = accion === "aprobar" ? "aprobada" : "rechazada"
    solicitud.respuesta = {
      mensaje: mensaje || "",
      fecha: new Date(),
    }
    solicitud.fechaRespuesta = new Date()

    await solicitud.save()

    // Si se aprueba, cambiar el rol del usuario
    if (accion === "aprobar") {
      await Usuario.findByIdAndUpdate(solicitud.solicitante._id, {
        tipoUsuario: "admin",
      })

      console.log(`Usuario ${solicitud.solicitante.nombre} promovido a administrador`)
    }

    res.status(200).json({
      status: "success",
      message: `Solicitud de cambio de rol ${accion === "aprobar" ? "aprobada" : "rechazada"} exitosamente`,
      data: {
        solicitud,
      },
    })
  } catch (error) {
    console.error("Error aprobando cambio de rol:", error)
    res.status(400).json({
      status: "error",
      message: "Error al procesar cambio de rol",
      error: error.message,
    })
  }
}
