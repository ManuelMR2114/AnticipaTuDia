/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ command, mode }) => {
  // Sin VITE_API_URL la web compilada llamaría a http://localhost:3000/api
  // (el valor por defecto de desarrollo). Mejor que el build falle.
  if (command === 'build' && !loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL) {
    throw new Error('Falta VITE_API_URL para compilar la web (ver .env.example)')
  }

  return {
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // HU-69/HU-67: los pictogramas de navegación y los avatares se precachean para usar la app sin conexión
      includeAssets: ['pictogramas/navegacion/*.png', 'avatares/*.png'],
      manifest: {
        name: 'AnticipaTuDía · Agenda Escolar',
        short_name: 'Agenda',
        description: 'Agenda escolar visual para organizar el día a día del alumnado.',
        lang: 'es',
        display: 'standalone',
        theme_color: '#ffffff',
        background_color: '#ffffff',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
  server: {
    proxy: { '/api': 'http://localhost:3000' },
  },
  test: {
    setupFiles: ['./src/test/setup.ts'],
    // Zona fija: los tests de fechas (UTC de la API -> hora local) no dependen de la máquina
    env: { TZ: 'Europe/Madrid' },
  },
  }
})