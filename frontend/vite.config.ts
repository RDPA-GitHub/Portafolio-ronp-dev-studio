import react from '@vitejs/plugin-react';
import { loadEnv, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Publicación pública: el contenido pendiente de autorización no entra al paquete. Los módulos
 * `*.pending-content` (hoy, las capturas de proyectos) se sustituyen por una lista vacía, de modo que
 * ni su código ni sus imágenes se copian a la build.
 */
function excludePendingContent(publicRelease: boolean): Plugin {
  const EMPTY = '\0ronp-empty-pending-content';
  return {
    name: 'ronp-exclude-pending-content',
    enforce: 'pre',
    resolveId(source) {
      return publicRelease && source.endsWith('/projectMedia.captures') ? EMPTY : null;
    },
    load(id) {
      return id === EMPTY ? 'export const PENDING_CAPTURES = [];' : null;
    },
  };
}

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
    plugins: [react(), excludePendingContent(env.VITE_PUBLIC_RELEASE === 'true')],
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
