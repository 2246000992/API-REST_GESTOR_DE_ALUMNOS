const express = require("express")
const usuariosController = require("../controllers/usuariosController")
const authController = require("../controllers/authController")

const router = express.Router()

// Todas las rutas requieren autenticación
router.use(authController.proteger)

router.get("/", usuariosController.obtenerUsuarios)
router.get("/buscar", usuariosController.buscarUsuarios)

module.exports = router
