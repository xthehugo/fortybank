import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // permite que otros dispositivos accedan
    allowedHosts: true, // acepta cualquier dominio para Cloudflare Tunnel
    port: 5173 
  }
})
