const mongoose = require("mongoose")
const bcrypt = require("bcryptjs")

const usuarioSchema = new mongoose.Schema({
  nombre: {
    type: String,
    required: [true, "El nombre es obligatorio"],
    trim: true,
  },
  correo: {
    type: String,
    required: [true, "El correo es obligatorio"],
    unique: true,
    lowercase: true,
    validate: {
      validator: (email) => /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(email),
      message: "Por favor ingresa un correo válido",
    },
  },
  contraseña: {
    type: String,
    required: [true, "La contraseña es obligatoria"],
    minlength: [6, "La contraseña debe tener al menos 6 caracteres"],
    select: false, // No incluir en consultas por defecto
  },
  tipoUsuario: {
    type: String,
    required: true,
    enum: {
      values: ["admin", "docente", "estudiante"],
      message: "El tipo de usuario debe ser: admin, docente o estudiante",
    },
    default: "estudiante",
  },
  activo: {
    type: Boolean,
    default: true,
  },
  fechaCreacion: {
    type: Date,
    default: Date.now,
  },
})

// Encriptar contraseña antes de guardar
usuarioSchema.pre("save", async function (next) {
  // Solo ejecutar si la contraseña fue modificada
  if (!this.isModified("contraseña")) return next()

  // Hash de la contraseña con costo de 12
  this.contraseña = await bcrypt.hash(this.contraseña, 12)
  next()
})

// Método para comparar contraseñas
usuarioSchema.methods.compararContraseña = async function (contraseñaCandidata) {
  return await bcrypt.compare(contraseñaCandidata, this.contraseña)
}

const Usuario = mongoose.model("usuarios", usuarioSchema)

module.exports = Usuario
