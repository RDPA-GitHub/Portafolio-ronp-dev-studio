# Política de seguridad

## Reportar una vulnerabilidad

Si encuentras un problema de seguridad en RONP Dev Studio, **no abras un issue público**.
Usa el reporte privado de vulnerabilidades de GitHub (pestaña *Security* → *Report a vulnerability*)
de este repositorio. Indica pasos para reproducirlo y, si aplica, el `requestId` de la respuesta de error.

## Principios aplicados

- **Cerrado por defecto**: la API solo expone una lista explícita de endpoints públicos de lectura;
  todo lo demás responde 401/403. El panel administrativo exigirá sesión segura + CSRF (+ TOTP).
- **Mismo origen**: frontend y API detrás de Nginx; sin CORS abierto.
- **Sin secretos en Git** ni en variables `VITE_*` (son públicas). Secretos en `/etc/ronp-dev-studio/api.env`.
- **Errores sin detalles internos** (RFC 9457 + `requestId` para correlacionar con los logs).
- **Actuator** solo con `health`, sin detalles; nunca publicado por Nginx.
- **Dependencias** con versión fija, lockfile versionado, `npm audit` y Dependabot.
- **Datos personales**: no se registran en logs los contenidos del formulario de contacto.

Detalle de controles: [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md#seguridad).
