const mongoose = require("mongoose")

const docenteSchema = new mongoose.Schema({
  nombre: {
    type: String,
    required: [true, "El nombre es obligatorio"],
    trim: true,
  },
  apellido: {
    type: String,
    required: [true, "El apellido es obligatorio"],
    trim: true,
  },
  correo: {
    type: String,
    required: [true, "El correo es obligatorio"],
    unique: true,
    lowercase: true,
  },
  telefono: {
    type: String,
    required: [true, "El teléfono es obligatorio"],
  },
  especialidad: {
    type: String,
    required: [true, "La especialidad es obligatoria"],
  },
  cedula: {
    type: String,
    required: [true, "La cédula es obligatoria"],
    unique: true,
  },
  fechaIngreso: {
    type: Date,
    required: [true, "La fecha de ingreso es obligatoria"],
  },
  activo: {
    type: Boolean,
    default: true,
  },
})

const Docente = mongoose.model("docentes", docenteSchema)

module.exports = Docente
