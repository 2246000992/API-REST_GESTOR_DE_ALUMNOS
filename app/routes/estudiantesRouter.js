/**
 * @openapi
 * components:
 *   schemas:
 *     Estudiante:
 *       type: object
 *       required:
 *         - nombre
 *         - apellido
 *         - correo
 *         - matricula
 *         - grado
 *         - fechaNacimiento
 *       properties:
 *         nombre:
 *           type: string
 *         apellido:
 *           type: string
 *         correo:
 *           type: string
 *           format: email
 *         matricula:
 *           type: string
 *         grado:
 *           type: number
 *           minimum: 1
 *           maximum: 12
 *         fechaNacimiento:
 *           type: string
 *           format: date
 *         telefono:
 *           type: string
 *         direccion:
 *           type: string
 */

/**
 * @openapi
 * /estudiantes:
 *   get:
 *     summary: Obtener estudiantes (según permisos del usuario)
 *     tags: [Estudiantes]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Número de página
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Elementos por página
 *       - in: query
 *         name: nombre
 *         schema:
 *           type: string
 *         description: Filtrar por nombre
 *       - in: query
 *         name: grado
 *         schema:
 *           type: integer
 *         description: Filtrar por grado
 *     responses:
 *       200:
 *         description: Lista de estudiantes según permisos
 *       403:
 *         description: Sin permisos para ver estudiantes
 *   post:
 *     summary: Crear nuevo estudiante (solo admin y docentes)
 *     tags: [Estudiantes]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Estudiante'
 *     responses:
 *       201:
 *         description: Estudiante creado exitosamente
 *       403:
 *         description: Sin permisos para crear estudiantes
 */

/**
 * @openapi
 * /estudiantes/mi-perfil:
 *   get:
 *     summary: Obtener mi perfil de estudiante
 *     tags: [Estudiantes]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Perfil del estudiante
 *       403:
 *         description: Solo para estudiantes
 *       404:
 *         description: Perfil no encontrado
 */

const express = require("express")
const estudiantesController = require("../controllers/estudiantesController")
const authController = require("../controllers/authController")

const router = express.Router()

// Proteger todas las rutas
router.use(authController.proteger)

// Ruta específica para que estudiantes obtengan su perfil
router.get("/mi-perfil", authController.restringirA("estudiante"), estudiantesController.obtenerMiPerfil)

// Rutas generales
router.get("/", estudiantesController.obtenerTodos)
router.get("/buscar", estudiantesController.buscar)
router.get("/:id", estudiantesController.obtenerPorId)

// Rutas restringidas para creación, actualización y eliminación
router.post("/", authController.restringirA("admin", "docente"), estudiantesController.crear)
router.put("/:id", estudiantesController.actualizar) // Control de acceso interno
router.delete("/:id", authController.restringirA("admin"), estudiantesController.eliminar)

module.exports = router
