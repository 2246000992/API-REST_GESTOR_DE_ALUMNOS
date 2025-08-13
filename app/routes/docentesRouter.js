/**
 * @openapi
 * components:
 *   schemas:
 *     Docente:
 *       type: object
 *       required:
 *         - nombre
 *         - apellido
 *         - correo
 *         - telefono
 *         - especialidad
 *         - cedula
 *         - fechaIngreso
 *       properties:
 *         nombre:
 *           type: string
 *         apellido:
 *           type: string
 *         correo:
 *           type: string
 *           format: email
 *         telefono:
 *           type: string
 *         especialidad:
 *           type: string
 *         cedula:
 *           type: string
 *         fechaIngreso:
 *           type: string
 *           format: date
 */

/**
 * @openapi
 * /docentes:
 *   get:
 *     summary: Obtener todos los docentes
 *     tags: [Docentes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: nombre
 *         schema:
 *           type: string
 *       - in: query
 *         name: especialidad
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lista de docentes
 *   post:
 *     summary: Crear nuevo docente
 *     tags: [Docentes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Docente'
 *     responses:
 *       201:
 *         description: Docente creado exitosamente
 */

const express = require("express")
const docentesController = require("../controllers/docentesController")
const authController = require("../controllers/authController")

const router = express.Router()

router.use(authController.proteger)

router.get("/", docentesController.obtenerTodos)
router.get("/buscar", docentesController.buscar)
router.get("/para-registro", docentesController.obtenerParaRegistro) // Nueva ruta para registro
router.get("/:id", docentesController.obtenerPorId)

router.post("/", authController.restringirA("admin"), docentesController.crear)
router.put("/:id", authController.restringirA("admin"), docentesController.actualizar)
router.delete("/:id", authController.restringirA("admin"), docentesController.eliminar)

module.exports = router
