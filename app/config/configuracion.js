module.exports = {
  PORT: process.env.PORT || 4000,
  DB: process.env.DB || "mongodb://localhost:27017/gestor_escolar",
  JWT_SECRET: process.env.JWT_SECRET || "mi_clave_secreta_super_segura_2024",
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || "30d",
  FRONTEND_URL: process.env.FRONTEND_URL || "*",
}
