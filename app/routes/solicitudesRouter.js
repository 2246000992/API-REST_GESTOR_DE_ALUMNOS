/**
 * @openapi
 * components:
 *   schemas:
 *     Solicitud:
 *       type: object
 *       required:
 *         - tipo
 *         - destinatario
 *         - datos
 *       properties:
 *         tipo:
 *           type: string
 *           enum: [estudiante-docente, docente-admin, cambio-rol]
 *         destinatario:
 *           type: string
 *           description: ID del usuario destinatario
 *         datos:
 *           type: object
 *           description: Datos del estudiante o docente a crear
 *         mensaje:
 *           type: string
 *           description: Mensaje adicional de la solicitud
 */

/**
 * @openapi
 * /solicitudes:
 *   get:
 *     summary: Obtener solicitudes
 *     tags: [Solicitudes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: tipo
 *         schema:
 *           type: string
 *           enum: [estudiante-docente, docente-admin, cambio-rol]
 *       - in: query
 *         name: estado
 *         schema:
 *           type: string
 *           enum: [pendiente, aprobada, rechazada]
 *     responses:
 *       200:
 *         description: Lista de solicitudes
 *   post:
 *     summary: Crear nueva solicitud
 *     tags: [Solicitudes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Solicitud'
 *     responses:
 *       201:
 *         description: Solicitud creada exitosamente
 */

/**
 * @openapi
 * /solicitudes/cambio-rol:
 *   post:
 *     summary: Solicitar cambio de rol a administrador
 *     tags: [Solicitudes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               mensaje:
 *                 type: string
 *                 description: Mensaje para el administrador
 *     responses:
 *       201:
 *         description: Solicitud de cambio de rol enviada
 */

/**
 * @openapi
 * /solicitudes/{id}/cambio-rol:
 *   put:
 *     summary: Aprobar o rechazar cambio de rol
 *     tags: [Solicitudes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - accion
 *             properties:
 *               accion:
 *                 type: string
 *                 enum: [aprobar, rechazar]
 *               mensaje:
 *                 type: string
 *     responses:
 *       200:
 *         description: Cambio de rol procesado exitosamente
 */

const express = require("express")
const solicitudesController = require("../controllers/solicitudesController")
const authController = require("../controllers/authController")

const router = express.Router()

// Todas las rutas requieren autenticación
router.use(authController.proteger)

router.route("/").get(solicitudesController.obtenerSolicitudes).post(solicitudesController.crearSolicitud)

// Ruta específica para solicitar cambio de rol
router.post("/cambio-rol", authController.restringirA("docente"), solicitudesController.solicitarCambioRol)

router.route("/:id").get(solicitudesController.obtenerSolicitud).delete(solicitudesController.eliminarSolicitud)

router.put("/:id/responder", solicitudesController.responderSolicitud)

// Ruta específica para aprobar cambio de rol
router.put("/:id/cambio-rol", authController.restringirA("admin"), solicitudesController.aprobarCambioRol)

module.exports = router
