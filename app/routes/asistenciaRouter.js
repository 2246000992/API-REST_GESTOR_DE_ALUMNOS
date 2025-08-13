/**
 * @openapi
 * components:
 *   schemas:
 *     Asistencia:
 *       type: object
 *       required:
 *         - estudiante
 *         - materia
 *         - fecha
 *         - presente
 *       properties:
 *         estudiante:
 *           type: string
 *           description: ID del estudiante
 *         materia:
 *           type: string
 *           description: ID de la materia
 *         fecha:
 *           type: string
 *           format: date
 *         presente:
 *           type: boolean
 *         observaciones:
 *           type: string
 */

/**
 * @openapi
 * /asistencia:
 *   get:
 *     summary: Obtener registros de asistencia
 *     tags: [Asistencia]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: estudiante
 *         schema:
 *           type: string
 *       - in: query
 *         name: materia
 *         schema:
 *           type: string
 *       - in: query
 *         name: fecha
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: presente
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: Lista de asistencias
 *   post:
 *     summary: Registrar asistencia
 *     tags: [Asistencia]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Asistencia'
 *     responses:
 *       201:
 *         description: Asistencia registrada exitosamente
 */

/**
 * @openapi
 * /asistencia/masiva:
 *   post:
 *     summary: Registrar asistencia masiva
 *     tags: [Asistencia]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - materia
 *               - fecha
 *               - asistencias
 *             properties:
 *               materia:
 *                 type: string
 *               fecha:
 *                 type: string
 *                 format: date
 *               asistencias:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     estudiante:
 *                       type: string
 *                     presente:
 *                       type: boolean
 *                     observaciones:
 *                       type: string
 *     responses:
 *       201:
 *         description: Asistencia masiva registrada
 */

const express = require("express")
const asistenciaController = require("../controllers/asistenciaController")
const authController = require("../controllers/authController")

const router = express.Router()

router.use(authController.proteger)

router.get("/", asistenciaController.obtenerTodas)
router.get("/estudiante/:estudianteId", asistenciaController.obtenerPorEstudiante)
router.get("/:id", asistenciaController.obtenerPorId)

router.post("/", authController.restringirA("admin", "docente"), asistenciaController.crear)
router.post("/masiva", authController.restringirA("admin", "docente"), asistenciaController.registrarMasiva)
router.put("/:id", authController.restringirA("admin", "docente"), asistenciaController.actualizar)
router.delete("/:id", authController.restringirA("admin"), asistenciaController.eliminar)

module.exports = router
