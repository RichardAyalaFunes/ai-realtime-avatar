import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// export default defineConfig({
//   plugins: [react()],
//   server: {
//     fs: {
//       allow: ['..']
//     },
//     host: '0.0.0.0', // to allow external access in dev if needed
//     port: 5173,
//     allowedHosts: '*'
//     // allowedHosts: 'realtime-avatar-168977362446.us-west1.run.app'
//   },
//   preview: {
//     host: '0.0.0.0',
//     port: process.env.PORT ? parseInt(process.env.PORT) : 5173,
//     allowedHosts: ['realtime-avatar-168977362446.us-west1.run.app', '*']
//   },
//   assetsInclude: ['**/*.html']
// })

export default defineConfig({
  plugins: [react()],
  server: {
    fs: {
      allow: ['..']
    },
    // Allow all hosts in production (Cloud Run)
    allowedHosts: 'realtime-avatar-168977362446.us-west1.run.app'
  },
  preview: {
    // Allow all hosts for preview mode (used in production)
    host: '0.0.0.0',
    port: process.env.PORT ? parseInt(process.env.PORT) : 8080,
    allowedHosts: ['realtime-avatar-168977362446.us-west1.run.app', '*']
  },
  assetsInclude: ['**/*.html']
})
