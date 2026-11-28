import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Vite configuration for KaamGawah — Bolti Passbook.
 * Proxies /api requests to FastAPI on 127.0.0.1:8000 during local development
 * and emits single-origin static assets into dist/ for production serving.
 */
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
  },
});
