const mongoose = require('mongoose');

const alumnoEschema = new mongoose.Schema({
    nombre: {
        type: String,
        required: true
    },
    especialidad:{
        type:String,
        required:true
    },
    matricula:{
        type:Number,
        required:true
    },
    grado:{
        type:Number,
        required:true
    }
    
    })

    const alumno = mongoose.model('alumnos', alumnoEschema)

    module.exports = alumno
