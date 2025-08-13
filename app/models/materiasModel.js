const mongoose = require("mongoose")

const materiaSchema = new mongoose.Schema({
  nombre: {
    type: String,
    required: [true, "El nombre de la materia es obligatorio"],
    trim: true,
  },
  codigo: {
    type: String,
    required: [true, "El código es obligatorio"],
    unique: true,
    uppercase: true,
  },
  descripcion: {
    type: String,
    required: false,
  },
  creditos: {
    type: Number,
    required: [true, "Los créditos son obligatorios"],
    min: 1,
    max: 10,
  },
  docente: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "docentes",
    required: [true, "El docente es obligatorio"],
  },
  grado: {
    type: Number,
    required: [true, "El grado es obligatorio"],
    min: 1,
    max: 12,
  },
  activa: {
    type: Boolean,
    default: true,
  },
  fechaCreacion: {
    type: Date,
    default: Date.now,
  },
})

const Materia = mongoose.model("materias", materiaSchema)

module.exports = Materia
