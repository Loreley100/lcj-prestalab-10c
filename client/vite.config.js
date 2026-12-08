import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

function normalizarBase(valor) {
  const base = valor && valor.trim() ? valor.trim() : '/prestamos/'
  return base.endsWith('/') ? base : `${base}/`
}

const base = normalizarBase(process.env.VITE_BASE_PATH)

export default defineConfig({
  plugins: [react()],
  base,
  server: {
    port: 5173,
    proxy: {
      '/prestamos-api': {
        target: 'http://localhost:8091',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.{test,spec}.{js,jsx}'],
  },
})
