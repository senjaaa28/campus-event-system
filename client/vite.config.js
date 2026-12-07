import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Semua request /api diteruskan ke backend Express, jadi browser hanya
// berbicara dengan satu origin (tanpa masalah CORS).
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
})
