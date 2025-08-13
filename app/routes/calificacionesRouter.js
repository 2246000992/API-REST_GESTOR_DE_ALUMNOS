/**
 * @openapi
 * components:
 *   schemas:
 *     Calificacion:
 *       type: object
 *       required:
 *         - estudiante
 *         - materia
 *         - calificacion
 *         - periodo
 *       properties:
 *         estudiante:
 *           type: string
 *           description: ID del estudiante
 *         materia:
 *           type: string
 *           description: ID de la materia
 *         calificacion:
 *           type: number
 *           minimum: 0
 *           maximum: 100
 *         periodo:
 *           type: string
 *           enum: [Primer Parcial, Segundo Parcial, Examen Final]
 *         observaciones:
 *           type: string
 */

/**
 * @openapi
 * /calificaciones:
 *   get:
 *     summary: Obtener todas las calificaciones
 *     tags: [Calificaciones]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: estudiante
 *         schema:
 *           type: string
 *         description: ID del estudiante
 *       - in: query
 *         name: materia
 *         schema:
 *           type: string
 *         description: ID de la materia
 *       - in: query
 *         name: periodo
 *         schema:
 *           type: string
 *           enum: [Primer Parcial, Segundo Parcial, Examen Final]
 *     responses:
 *       200:
 *         description: Lista de calificaciones
 *   post:
 *     summary: Registrar nueva calificación
 *     tags: [Calificaciones]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Calificacion'
 *     responses:
 *       201:
 *         description: Calificación registrada exitosamente
 */

/**
 * @openapi
 * /calificaciones/estudiante/{estudianteId}:
 *   get:
 *     summary: Obtener calificaciones por estudiante
 *     tags: [Calificaciones]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: estudianteId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Calificaciones del estudiante
 */

const express = require("express")
const calificacionesController = require("../controllers/calificacionesController")
const authController = require("../controllers/authController")

const router = express.Router()

router.use(authController.proteger)

router.get("/", calificacionesController.obtenerTodas)
router.get("/estudiante/:estudianteId", calificacionesController.obtenerPorEstudiante)
router.get("/:id", calificacionesController.obtenerPorId)

router.post("/", authController.restringirA("admin", "docente"), calificacionesController.crear)
router.put("/:id", authController.restringirA("admin", "docente"), calificacionesController.actualizar)
router.delete("/:id", authController.restringirA("admin"), calificacionesController.eliminar)

module.exports = router
