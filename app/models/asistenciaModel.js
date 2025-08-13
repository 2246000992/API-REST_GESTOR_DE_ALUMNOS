const mongoose = require("mongoose")

const asistenciaSchema = new mongoose.Schema({
  estudiante: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "estudiantes",
    required: [true, "El estudiante es obligatorio"],
  },
  materia: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "materias",
    required: [true, "La materia es obligatoria"],
  },
  fecha: {
    type: Date,
    required: [true, "La fecha es obligatoria"],
  },
  presente: {
    type: Boolean,
    required: [true, "El estado de asistencia es obligatorio"],
  },
  observaciones: {
    type: String,
    required: false,
  },
  registradoPor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "usuarios",
    required: [true, "El usuario que registra es obligatorio"],
  },
})

// Índice compuesto para evitar registros duplicados
asistenciaSchema.index({ estudiante: 1, materia: 1, fecha: 1 }, { unique: true })

const Asistencia = mongoose.model("asistencia", asistenciaSchema)

module.exports = Asistencia
