import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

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
  }
})
