# Dockerfile para producción - basado en el Dockerfile original
FROM node:22
WORKDIR /app

# Copiar archivos de dependencias primero para aprovechar cache de Docker
COPY package*.json ./

# Instalar TODAS las dependencias (incluyendo devDependencies para el build)
RUN npm install

# Copiar código fuente
COPY . .

# Construir aplicación para producción (saltando verificación de TypeScript)
RUN npx vite build

# Exponer puerto 8080 (estándar de Cloud Run)
EXPOSE 8080

# Comando para producción - servir archivos estáticos
CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "${PORT:-8080}"]
# CMD ["sh", "-c", "npm run preview -- --host 0.0.0.0 --port ${PORT:-5173}"]




# FROM node:22
# WORKDIR /app

# # Copy package.json only if it exists
# COPY package*.json ./ 

# # Run npm install only if package.json is present
# RUN if [ -f package.json ]; then npm install; fi

# COPY . .
# EXPOSE 5173
# CMD ["npm","run","dev","--","--host","0.0.0.0"]
