const mongoose = require("mongoose")

const solicitudSchema = new mongoose.Schema(
  {
    tipo: {
      type: String,
      required: [true, "El tipo de solicitud es obligatorio"],
      enum: ["estudiante-docente", "docente-admin", "cambio-rol"],
    },
    solicitante: {
      type: mongoose.Schema.ObjectId,
      ref: "usuarios",
      required: [true, "El solicitante es obligatorio"],
    },
    destinatario: {
      type: mongoose.Schema.ObjectId,
      ref: "usuarios",
      required: [true, "El destinatario es obligatorio"],
    },
    estado: {
      type: String,
      enum: ["pendiente", "aprobada", "rechazada"],
      default: "pendiente",
    },
    datos: {
      type: mongoose.Schema.Types.Mixed,
      required: [true, "Los datos de la solicitud son obligatorios"],
    },
    mensaje: {
      type: String,
      maxlength: [500, "El mensaje no puede exceder 500 caracteres"],
    },
    respuesta: {
      mensaje: String,
      fecha: Date,
    },
    fechaCreacion: {
      type: Date,
      default: Date.now,
    },
    fechaRespuesta: Date,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
)

// Índices
solicitudSchema.index({ destinatario: 1, estado: 1 })
solicitudSchema.index({ solicitante: 1 })
solicitudSchema.index({ fechaCreacion: -1 })
solicitudSchema.index({ tipo: 1, estado: 1 })

// Populate automático
solicitudSchema.pre(/^find/, function (next) {
  this.populate({
    path: "solicitante",
    select: "nombre correo tipoUsuario",
  }).populate({
    path: "destinatario",
    select: "nombre correo tipoUsuario",
  })
  next()
})

module.exports = mongoose.model("Solicitud", solicitudSchema)
