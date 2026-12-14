# 08 · Estrategia de pruebas

Enfoque: **pruebas esenciales con buena relación costo/beneficio**, todas ejecutables en el Folio y sin servicios de pago.

| Nivel | Herramienta | Qué cubre | Cuándo |
|---|---|---|---|
| Unidad (front) | Vitest + Testing Library | Componentes del design system, hooks (tema, idioma), esquemas Zod | Desde P003 |
| Unidad (back) | JUnit 5 + AssertJ | Reglas de dominio y casos de uso con puertos simulados (sin Spring) | Desde P006 |
| Arquitectura | ArchUnit + Spring Modulith `verify()` | Límites hexagonales y entre módulos | Desde P006, siempre |
| Integración (back) | Spring Boot Test + MockMvc contra **PostgreSQL local** (`ronp_dev_studio_test`) | Repositorios, migraciones de Flyway, seguridad (401/403/CSRF), validación, problem+json | Desde P006 |
| Contrato | OpenAPI generado + tipos TS; prueba que falla si el contrato cambia sin regenerar | Alineación front/back | Desde P007 |
| E2E | Playwright (Chromium del Folio) | Navegación, tema, idioma, filtros de proyectos, descarga del CV, contacto, login admin, CRUD de un proyecto | P019 (humo desde P005) |
| Accesibilidad | @axe-core/playwright | Todas las páginas públicas y el admin | Desde P005 |
| Visual | Capturas de Playwright del hero (oscuro/claro, 3 tamaños) | Regresiones del diseño aprobado | Desde P005 |
| Rendimiento | Lighthouse CI (local) | Presupuestos de §07 | P018 en adelante |
| Seguridad | `npm audit`, OWASP Dependency-Check, pruebas de subida maliciosa, límite de envíos, cabeceras | Dependencias y controles | P013, P022 |

Reglas:
- `./deploy/scripts/build.sh` ejecuta lint, pruebas unitarias, de arquitectura y la compilación; **no se despliega con fallas**.
- Las pruebas de integración limpian su base con Flyway `clean` **solo** en la base `_test` (protegido por configuración).
- No hay CI en la nube por ahora; el script local es la puerta de calidad. GitHub Actions gratis es opcional cuando se autorice el push.
