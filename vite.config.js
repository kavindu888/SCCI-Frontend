import fs from 'node:fs';
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Demo setup: the app is served on ONE port and forwards /api to the backend. Used with `--mode demo`
// (see .env.demo). Both the dev and preview servers listen on localhost only: the proxy would otherwise expose
// the API to everyone on the network.
const apiProxy = { '/api': { target: process.env.DEMO_API_TARGET ?? 'http://localhost:5000', changeOrigin: true } };

// SEC-R1: the production security headers live in vercel.json. The local preview server sends the very same ones, so the
// browser tests can prove the Content-Security-Policy does not break the app.
const vercelConfig = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, 'vercel.json'), 'utf8'));
const securityHeaders = Object.fromEntries(
  (vercelConfig.headers?.find((h) => h.source === '/(.*)')?.headers ?? []).map((h) => [h.key, h.value]),
);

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
  preview: { port: 8080, strictPort: true, proxy: apiProxy, headers: securityHeaders },
});
