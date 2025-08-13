/**
 * @openapi
 * components:
 *   schemas:
 *     Materia:
 *       type: object
 *       required:
 *         - nombre
 *         - codigo
 *         - creditos
 *         - docente
 *         - grado
 *       properties:
 *         nombre:
 *           type: string
 *         codigo:
 *           type: string
 *         descripcion:
 *           type: string
 *         creditos:
 *           type: number
 *           minimum: 1
 *           maximum: 10
 *         docente:
 *           type: string
 *           description: ID del docente
 *         grado:
 *           type: number
 *           minimum: 1
 *           maximum: 12
 */

/**
 * @openapi
 * /materias:
 *   get:
 *     summary: Obtener todas las materias
 *     tags: [Materias]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de materias
 *   post:
 *     summary: Crear nueva materia
 *     tags: [Materias]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Materia'
 *     responses:
 *       201:
 *         description: Materia creada exitosamente
 */

const express = require("express")
const materiasController = require("../controllers/materiasController")
const authController = require("../controllers/authController")

const router = express.Router()

router.use(authController.proteger)

router.get("/", materiasController.obtenerTodas)
router.get("/buscar", materiasController.buscar)
router.get("/:id", materiasController.obtenerPorId)

router.post("/", authController.restringirA("admin", "docente"), materiasController.crear)
router.put("/:id", authController.restringirA("admin", "docente"), materiasController.actualizar)
router.delete("/:id", authController.restringirA("admin"), materiasController.eliminar)

module.exports = router
