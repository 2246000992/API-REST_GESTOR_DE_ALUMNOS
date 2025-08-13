const alumnoModel = require('../models/alumnosModel')

function buscarTodo(req,res){
    alumnoModel.find({})
    .then(alumnos =>{
        if (alumnos.length) {
            return res.status(200).send({alumnos})
            
        }
        return res.status(204).send({mensaje: "no hay informacion que mostrar"})
    })
    .catch(e=>{return res.status(404).send({mensaje: 'error al buscar la informacion ${e}'})})

    
}

function guardaralumno(req, res) {
    console.log(req.body)
    new alumnoModel (req.body).save ()
    .then (info => {
        return res.status(200).send({mensaje: "informacion guardada con exito",  info })
    })
    .catch (e => {return res.status(404).send ({mensaje: "error al guardar la informacion", e})})
}

function buscaralumno (req, res, next){
    let consulta = {}
    consulta [req.params.key] = req.params.value
    alumnoModel.find(consulta)
    .then(info=>{
        if(!info.length) return next()
            req.body.alumnos = info
            return next()
    })
    .catch(e =>{
        req.body.e = e
        next()
    })
}

function mostraralumno (req,res){
    if (req.body.e)  return res.status(404).send({mensaje: "error al nuscar la informacion",
        error:req.body.e})
        if (!req.body.alumnos) return res.status(204).send({mensaje: "no hay informacion que mostrar"})
         let alumnos = req.body.alumnos
         return res.status(200).send ({alumnos})
}

function eliminaralumno(req, res) {
    if (req.body.e) {
        return res.status(404).send({
            mensaje: "Error al buscar la informacion",
            error: req.body.e
        });
    }

    if (!req.body.alumnos || !req.body.alumnos.length) {
        return res.status(204).send({
            mensaje: "No hay informacion que mostrar"
        });
    }

    req.body.alumnos[0].deleteOne()
        .then(info => {
            return res.status(200).send({
                mensaje: "Informacion eliminada con exito",
                info
            });
        })
        .catch(e => {
            return res.status(404).send({
                mensaje: "Error al eliminar la informacion",
                e
            });
        });
}


 function actualizaralumno(req, res) {
    let consulta = {};
    consulta[req.params.key] = req.params.value;

    alumnoModel.findOneAndUpdate(consulta, req.body, { new: true })
    .then(info => {
        if (!info) return res.status(404).send({ mensaje: "No se encontró el alumno a actualizar" });
        return res.status(200).send({ mensaje: "alumno actualizado con éxito", info });
    })
    .catch(e => {
        return res.status(400).send({ mensaje: "Error al actualizar el alumno", error: e });
    });
}
    


module.exports ={
    buscarTodo,
    guardaralumno,
    buscaralumno,
    mostraralumno,
    eliminaralumno,
    actualizaralumno
}
