const mongoose = require('mongoose');
const config = require('./configuracion');

module.exports ={
    conection : null,
    connect :() => {
        if (this.conection ) return this.conection
        return mongoose.connect(config.DB)
        .then (conn =>{
            console.log('La conexion se realizó de manera correcta');
        })
        .catch(e => {console.log('error en la conexion', e)})
    }
}
