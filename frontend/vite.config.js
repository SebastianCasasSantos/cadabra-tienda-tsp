import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Las llamadas a /api/... se reenvían al backend (puerto 3001) quitando el prefijo /api.
export default defineConfig({
  plugins: [react()],
  test: { environment: 'jsdom', setupFiles: './tests/setup.js' },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.API_URL || 'http://localhost:3001',
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
