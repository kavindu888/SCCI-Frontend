import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Demo setup: the app is served on ONE port and forwards /api to the backend. Used with `--mode demo`
// (see .env.demo). Both the dev and preview servers listen on localhost only: the proxy would otherwise expose
// the API to everyone on the network.
const apiProxy = { '/api': { target: process.env.DEMO_API_TARGET ?? 'http://localhost:5000', changeOrigin: true } };

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  server: {
    port: 5173,
    proxy: apiProxy,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  },
  preview: { port: 8080, strictPort: true, proxy: apiProxy },
});
