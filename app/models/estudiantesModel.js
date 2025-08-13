const mongoose = require("mongoose")

const estudianteSchema = new mongoose.Schema({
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
  matricula: {
    type: String,
    required: [true, "La matrícula es obligatoria"],
    unique: true,
  },
  grado: {
    type: Number,
    required: [true, "El grado es obligatorio"],
    min: 1,
    max: 12,
  },
  fechaNacimiento: {
    type: Date,
    required: [true, "La fecha de nacimiento es obligatoria"],
  },
  telefono: {
    type: String,
    required: false,
  },
  direccion: {
    type: String,
    required: false,
  },
  // Múltiples docentes supervisores
  docentes: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: "docentes",
    },
  ],
  // Usuario asociado
  usuario: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "usuarios",
  },
  activo: {
    type: Boolean,
    default: true,
  },
  fechaRegistro: {
    type: Date,
    default: Date.now,
  },
})

const Estudiante = mongoose.model("estudiantes", estudianteSchema)

module.exports = Estudiante
