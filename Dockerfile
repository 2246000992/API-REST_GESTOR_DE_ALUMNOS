# Usar Node oficial
FROM node:18

# Crear carpeta de trabajo en el contenedor
WORKDIR /app

# Copiar archivos del proyecto
COPY package*.json ./

# Instalar dependencias
RUN npm install

# Copiar el resto del proyecto
COPY . .

# Exponer el puerto en el que corre tu app
EXPOSE 4000

# Comando para ejecutar tu app
CMD ["npm", "start"]
