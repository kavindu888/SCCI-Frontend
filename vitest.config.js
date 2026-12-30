import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Component tests (tests/component): React in jsdom. The plain-logic tests in tests/unit stay on `node --test`.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  test: { environment: 'jsdom', include: ['tests/component/**/*.test.jsx'], setupFiles: ['tests/component/setup.js'] },
});
