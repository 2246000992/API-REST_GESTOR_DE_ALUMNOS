const mongoose = require("mongoose")

const calificacionSchema = new mongoose.Schema({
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
  calificacion: {
    type: Number,
    required: [true, "La calificación es obligatoria"],
    min: [0, "La calificación mínima es 0"],
    max: [100, "La calificación máxima es 100"],
  },
  periodo: {
    type: String,
    required: [true, "El período es obligatorio"],
    enum: {
      values: ["Primer Parcial", "Segundo Parcial", "Examen Final"],
      message: "El período debe ser: Primer Parcial, Segundo Parcial o Examen Final",
    },
  },
  observaciones: {
    type: String,
    required: false,
  },
  fecha: {
    type: Date,
    default: Date.now,
  },
})

// Índice compuesto para evitar calificaciones duplicadas
calificacionSchema.index({ estudiante: 1, materia: 1, periodo: 1 }, { unique: true })

const Calificacion = mongoose.model("calificaciones", calificacionSchema)

module.exports = Calificacion
