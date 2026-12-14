import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Prototipo aislado de P001. `base: './'` permite servir el build desde cualquier ruta.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { host: '0.0.0.0', port: 8321, strictPort: true },
  preview: { host: '0.0.0.0', port: 8321, strictPort: true },
  build: { target: 'es2022', sourcemap: false },
});
