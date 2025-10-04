# HeyGen Avatar Demo

Este proyecto demuestra cómo usar el SDK de HeyGen Streaming Avatar con React y TypeScript.

## Configuración

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Configurar el token de API:**
   - Crea un archivo `.env` en la raíz del proyecto
   - Agrega tu token de HeyGen:
   ```
   VITE_HEYGEN_API_TOKEN=tu-token-aqui
   ```

3. **Ejecutar el proyecto:**
   ```bash
   npm run dev
   ```

## Estructura del código

El archivo `src/App.tsx` contiene:
- ✅ Importación correcta de `StreamingAvatar` y `TaskType`
- ✅ Validación del token de API
- ✅ Manejo de errores mejorado
- ✅ Limpieza de recursos con `useRef`
- ✅ Documentación en español según las reglas del proyecto

## Notas importantes

- Reemplaza `"MyAvatar"` con un nombre de avatar válido de tu cuenta HeyGen
- El token debe tener permisos para crear sesiones de avatar
- Revisa la consola del navegador para ver los logs de la sesión
