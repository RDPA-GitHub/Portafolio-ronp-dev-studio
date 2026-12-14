# Changelog

## P000 · 2026-12-14
- Inicialización del repositorio, documentación de planificación (docs/p000) y referencias visuales.

## P001 · 2026-12-14 (pendiente de aprobación)
- Isotipo re-vectorizado desde REF-001 (IoU 0,988) y 21 variantes del logo (SVG + PNG + ICO + Open Graph).
- Design tokens de 3 niveles (DTCG + CSS) con temas claro/oscuro y contraste verificado (100/100).
- Documentación del sistema de diseño y guía de marca.
- Prototipo navegable «Design Studio» (React + TS + Vite), aislado, con concepto de inicio y catálogo de componentes.

## P002 · 2026-12-14 (pendiente de aprobación)
- Monorepo `frontend/` + `backend/` + `infrastructure/` con verificación completa (`scripts/verificar.sh`) y CI de GitHub Actions (sin despliegue).
- Backend Spring Boot 4.2 / Java 25: módulo `settings` hexagonal, seguridad cerrada por defecto, Problem Details con `requestId`, health check mínimo, perfiles dev/test/prod; 20 pruebas (incluye 7 reglas ArchUnit).
- Frontend React 19 / TS 6 / Vite 8: tokens de P001 por capas, tema claro/oscuro/sistema sin destello, i18n por URL, cliente HTTP único, origen de contenido API/demo (demo bloqueada en producción), pantalla técnica temporal; 26 pruebas.
- Fuente única de design tokens movida a `frontend/design-tokens/`; el prototipo de P001 la reutiliza.
- Documentación de arquitectura, convenciones de API, ADR 0001–0007, inventario de dependencias, plan de despliegue en el Folio y plantillas Nginx/systemd.
