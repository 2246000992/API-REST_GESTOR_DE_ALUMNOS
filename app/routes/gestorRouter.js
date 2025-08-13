/**
 * @openapi
 * /alumnos:
 *   get:
 *     summary: Obtener lista de alumnos
 *     description: Devuelve todos los alumnos registrados
 *     responses:
 *       200:
 *         description: Lista de alumnos encontrada
 *       204:
 *         description: No hay alumnos para mostrar
 *       404:
 *         description: Error al buscar los alumnos
 *   post:
 *     summary: Guardar nuevo alumno
 *     description: Registra un nuevo alumno en la base de datos
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nombre:
 *                 type: string
 *               especialidad:
 *                 type: string
 *               matricula:
 *                 type: integer
 *               grado:
 *                 type: integer               
 *               
 *     responses:
 *       200:
 *         description: Alumno guardado exitosamente
 *       404:
 *         description: Error al guardar el alumno
 */

/**
 * @openapi
 * /alumnos/{key}/{value}:
 *   get:
 *     summary: Buscar un alumno
 *     description: Busca un alumno por un campo específico
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema:
 *           type: string
 *         description: Campo para buscar (ej. id, nombre)
 *       - in: path
 *         name: value
 *         required: true
 *         schema:
 *           type: string
 *         description: Valor a buscar
 *     responses:
 *       200:
 *         description: Alumno encontrado
 *       204:
 *         description: Alumno no encontrado
 *       404:
 *         description: Error al buscar
 *   delete:
 *     summary: Eliminar un alumno
 *     description: Elimina un alumno usando un campo específico
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: value
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Alumno eliminado correctamente
 *       204:
 *         description: Alumno no encontrado
 *       404:
 *         description: Error al eliminar
 *   put:
 *     summary: Actualizar alumno
 *     description: Actualiza los datos de un alumno
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: value
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nombre:
 *                 type: string
 *               especialidad:
 *                 type: string
 *               matricula:
 *                 type: integer
 *               grado:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Alumno actualizado correctamente
 *       404:
 *         description: Alumno no encontrado
 *       400:
 *         description: Error al actualizar
 */


const express = require ('express')
const router = express.Router()
const alumnoController = require ('../controllers/alumnoController')
const alumno = require('../models/alumnosModel')


router.get('/alumnos', alumnoController.buscarTodo)
.post('/alumnos', alumnoController.guardaralumno)
.get('/alumnos/:key/:value', alumnoController.buscaralumno, alumnoController.mostraralumno)
.delete('/alumnos/:key/:value', alumnoController.buscaralumno, alumnoController.eliminaralumno)
.put('/alumnos/:key/:value', alumnoController.buscaralumno, alumnoController.actualizaralumno)

module.exports=router
