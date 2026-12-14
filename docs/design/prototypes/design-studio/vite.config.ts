import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Prototipo aislado de P001. `base: './'` permite servir el build desde cualquier ruta.
// Hosts extra permitidos (p. ej. el nombre VPN del servidor) por variable de entorno, para no
// dejar nombres de infraestructura en el repositorio: DS_ALLOWED_HOSTS="host1,host2".
const allowedHosts = (process.env.DS_ALLOWED_HOSTS ?? '').split(',').map((h) => h.trim()).filter(Boolean);

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { host: '0.0.0.0', port: 8321, strictPort: true, allowedHosts },
  preview: { host: '0.0.0.0', port: 8321, strictPort: true, allowedHosts },
  build: { target: 'es2022', sourcemap: false },
});
