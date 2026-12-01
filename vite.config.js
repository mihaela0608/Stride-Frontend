import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath } from 'node:url'

const page = (name) => fileURLToPath(new URL(`./${name}.html`, import.meta.url))

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Всички заявки към /api отиват към Spring Boot. Така няма CORS и проблеми със сесията.
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: true },
    },
  },
  build: {
    rollupOptions: {
      input: {
        index: page('index'),
        login: page('login'),
        register: page('register'),
        profile: page('profile'),
        dashboard: page('dashboard'),
      },
    },
  },
})