# HeyGen Avatar Voice Demo

Una aplicación React que permite interactuar con avatares de HeyGen usando entrada de voz. El usuario puede grabar audio, enviarlo a un webhook para procesamiento, y recibir una respuesta que se envía automáticamente al avatar.

## Características

- **Navegación de dos páginas**: Página de inicio con botón de conexión y página principal del avatar
- **Entrada de voz**: Grabación de audio usando el micrófono del usuario
- **Procesamiento de webhook**: Envío automático del audio a un webhook para transcripción/procesamiento
- **Integración con avatar**: El script generado se envía automáticamente al avatar en segundo plano
- **Interfaz de dos paneles**: Panel izquierdo para entrada de voz, panel derecho para el video del avatar

## Configuración

1. **Variables de entorno**: Crea un archivo `.env` basado en `.env.example`:
   ```bash
   VITE_HEYGEN_API_TOKEN=tu_token_de_heygen_aqui
   VITE_WEBHOOK_URL=https://tu-webhook-url.com/process-audio
   ```

2. **Instalación de dependencias**:
   ```bash
   npm install
   ```

3. **Ejecutar en desarrollo**:
   ```bash
   npm run dev
   ```

## Flujo de trabajo

1. **Conexión**: El usuario hace clic en "Conectar con Avatar" en la página de inicio
2. **Grabación**: En la página del avatar, el usuario hace clic en el botón de micrófono para comenzar a grabar
3. **Procesamiento**: Al detener la grabación, el usuario hace clic en "Procesar Audio"
4. **Webhook**: El audio se envía al webhook configurado
5. **Respuesta automática**: El script devuelto por el webhook se envía automáticamente al avatar

## Formato del webhook

El webhook debe aceptar un archivo de audio y devolver un JSON con el siguiente formato:

```json
{
  "script": "Texto que el avatar debe decir",
  "text": "Texto alternativo (opcional)",
  "response": "Respuesta alternativa (opcional)"
}
```

## Estructura del proyecto

- `src/App.tsx`: Componente principal con la lógica de navegación y grabación
- `src/components/HomePage.tsx`: Componente de la página de inicio
- `src/components/AvatarPage.tsx`: Componente de la página del avatar
- `src/utils/templateUtils.ts`: Utilidades para manejo de plantillas HTML
- `public/templates/`: Plantillas HTML separadas para mejor mantenibilidad
- `src/index.css`: Estilos y animaciones personalizadas
- `src/vite-env.d.ts`: Definiciones de tipos para variables de entorno

## Tecnologías utilizadas

- React 19
- TypeScript
- Web Audio API (MediaRecorder)
- HeyGen API
- LiveKit Client