# RONP Dev Studio

> Engineering ideas. Building solutions.

Portafolio profesional de ingeniería y desarrollo de software de **Ronald Peña**.

| | |
|---|---|
| Nombre técnico | `ronp-dev-studio` |
| Identidad visual | Deep Ocean Studio |
| Estado | **P007 entregado, pendiente de aprobación**: galería de proyectos RONP Project Showcase ([informe](docs/prompts/P007/P007_REPORT.md)). P006 ([informe](docs/prompts/P006/P006_REPORT.md)), P005 ([informe](docs/prompts/P005/P005_REPORT.md)), P004 ([informe](docs/prompts/P004/P004_REPORT.md)), P003 ([informe](docs/prompts/P003/P003_REPORT.md)), P001 y P002 pendientes de aprobación ([P001](docs/prompts/P001/P001_REPORT.md) · [P002](docs/prompts/P002/P002_REPORT.md)) |
| Infraestructura | Servidor HP Folio (Arch Linux) |
| Frontend | React 19 + TypeScript 6 + Vite 8 + React Router 8 (sin Next.js) |
| Backend | Java 25 + Spring Boot 4.2: monolito modular con arquitectura hexagonal |
| Persistencia | PostgreSQL 18 (instancia local del Folio, base dedicada) + Flyway, desde P012 |
| Implementa | Claude Code |
| Audita | Codex (auditoría independiente, P020) |

## Estructura

| Carpeta | Contenido |
|---|---|
| [`frontend/`](frontend/) | Aplicación React ([arquitectura](docs/architecture/FRONTEND_ARCHITECTURE.md)) |
| [`backend/`](backend/) | API Spring Boot hexagonal ([arquitectura](docs/architecture/BACKEND_ARCHITECTURE.md)) |
| [`infrastructure/`](infrastructure/README.md) | Plantillas Nginx/systemd/entorno (no instaladas) |
| [`docs/`](docs/architecture/ARCHITECTURE.md) | Arquitectura, API, infraestructura, ADR, diseño y prompts |

## Comandos (en el Folio)

```bash
scripts/verificar.sh                                   # todo: lint, formato, pruebas y build (igual que la CI)

cd backend && export JAVA_HOME=$HOME/.local/jdk/temurin-25
./mvnw verify                                          # compila + pruebas + jar
./mvnw spring-boot:run                                 # API en 127.0.0.1:8330 (perfil dev)

cd frontend && npm ci
npm run dev                                            # http://127.0.0.1:8322 (proxy /api → :8330)
npm run verify                                         # lint + formato + pruebas + build
npm run tokens                                         # regenerar design tokens
```

Health check: `curl -s 127.0.0.1:8330/actuator/health`. Convenciones de la API: [API_CONVENTIONS.md](docs/api/API_CONVENTIONS.md).
Ramas: `main` estable, `feature/*`, `fix/*`, `hotfix/*`; commits con Conventional Commits; push solo con autorización.

## Documentación

Todo el plan está en [`docs/p000/`](docs/p000/00-documento-maestro.md):

| # | Documento |
|---|---|
| 00 | [Documento maestro](docs/p000/00-documento-maestro.md) |
| 01 | [Alcance funcional](docs/p000/01-alcance-funcional.md) |
| 02 | [Arquitectura propuesta y estructura del repositorio](docs/p000/02-arquitectura.md) |
| 03 | [Inventario de decisiones técnicas](docs/p000/03-decisiones-tecnicas.md) |
| 04 | [Estrategia UI/UX y análisis de referencias](docs/p000/04-estrategia-ui-ux.md) |
| 05 | [Plan maestro P000–P024](docs/p000/05-plan-maestro.md) |
| 06 | [Inventario de riesgos](docs/p000/06-riesgos.md) |
| 07 | [Criterios de aceptación](docs/p000/07-criterios-aceptacion.md) |
| 08 | [Estrategia de pruebas](docs/p000/08-estrategia-pruebas.md) |
| 09 | [Estrategia de despliegue e infraestructura](docs/p000/09-despliegue.md) |
| 10 | [Bloqueantes y decisiones pendientes](docs/p000/10-bloqueantes-y-pendientes.md) |
| 11 | [Informe de cierre de P000](docs/p000/11-informe-cierre-p000.md) |

El contenido personal pendiente de validar está en [`docs/content/pendientes-validacion.md`](docs/content/pendientes-validacion.md).
Identidad y sistema de diseño: [guía de marca](docs/design/branding/BRAND_GUIDELINES.md) · [sistema de diseño](docs/design/design-system/DESIGN_SYSTEM.md) · [Design Studio](docs/design/prototypes/design-studio/README.md). Prompts e informes por fase: [docs/prompts/](docs/prompts/).

Las referencias visuales están en [`docs/design/references/`](docs/design/references/README.md).

## Licencia

Código y contenido © Ronald Peña. Todos los derechos reservados, salvo que se indique otra cosa más adelante.
