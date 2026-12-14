import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

// Variables DEV_* (sin prefijo VITE_) solo existen en el servidor de desarrollo: nunca llegan al navegador.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // Salvaguarda: un build de producción jamás puede publicar datos de demostración.
  if (mode === 'production' && env.VITE_CONTENT_SOURCE !== 'api') {
    throw new Error(
      'Build de producción: VITE_CONTENT_SOURCE debe ser "api" (los datos de demostración no se publican).',
    );
  }

  const apiTarget = env.DEV_API_PROXY_TARGET ?? 'http://127.0.0.1:8330';
  const host = env.DEV_HOST ?? '127.0.0.1';
  const allowedHosts = (env.DEV_ALLOWED_HOSTS ?? '').split(',').filter(Boolean);
  // Mismo origen también en desarrollo: Vite reenvía /api a Spring Boot (sin CORS).
  const proxy = { '/api': { target: apiTarget, changeOrigin: false } };

  return {
    plugins: [react()],
    server: { host, port: 8322, strictPort: true, proxy, allowedHosts },
    preview: { host, port: 8323, strictPort: true, proxy, allowedHosts },
    build: { target: 'es2022', sourcemap: false },
    test: {
      environment: 'jsdom',
      // Margen para equipos cargados (el Folio comparte CPU con otros servicios).
      testTimeout: 15_000,
      setupFiles: ['./tests/setup.ts'],
      include: ['tests/**/*.test.{ts,tsx}'],
      restoreMocks: true,
    },
  };
});
