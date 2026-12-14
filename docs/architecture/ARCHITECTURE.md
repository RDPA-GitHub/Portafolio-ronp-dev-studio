# Arquitectura de RONP Dev Studio

Versión P002 · 14 dic 2026 · Estado: **implementada la base; pendiente de aprobación del propietario**.
Reemplaza en lo técnico a [docs/p000/02-arquitectura.md](../p000/02-arquitectura.md); las diferencias están en los [ADR](../adr/).

## 1. Vista lógica

```mermaid
flowchart LR
  V[Visitante] -->|HTTPS| N[Nginx · Folio]
  A[Administrador] -->|HTTPS · sesión + CSRF| N
  O[Propietario] -->|Tailscale| S[(Administración del servidor)]
  N -->|estáticos| W[Frontend React<br/>/opt/ronp-dev-studio/current/web]
  N -->|/api/ · mismo origen| B[API Spring Boot<br/>127.0.0.1:8330]
  N -->|/media/ públicos · fase de medios| M[(Medios<br/>/var/lib/ronp-dev-studio/media)]
  B -->|adaptadores de persistencia · P012| P[(PostgreSQL 18<br/>127.0.0.1 · base propia)]
  B --> M
```

- **Mismo origen**: Nginx sirve el frontend y reenvía `/api/` a la API → sin CORS, cookies `SameSite=Strict`.
- **Nada expuesto directamente**: la API escucha solo en `127.0.0.1:8330`; PostgreSQL solo en `127.0.0.1`;
  `/actuator` y `/v3/api-docs` nunca se publican por Nginx.
- **Tailscale** es solo para la administración del propietario: los visitantes no necesitan VPN
  (la vía pública —dominio propio o Tailscale Funnel— se decide en P022).

## 2. Estructura del repositorio (monorepo)

```
ronp-dev-studio/
├── frontend/            React 19 + TypeScript 6 + Vite 8 (FRONTEND_ARCHITECTURE.md)
├── backend/             Java 25 + Spring Boot 4.2, Maven Wrapper (BACKEND_ARCHITECTURE.md)
├── infrastructure/      Plantillas Nginx / systemd / entorno (no instaladas)
├── scripts/verificar.sh Verificación completa con memoria acotada (igual que la CI)
├── docs/                p000 · design (P001) · architecture · api · infrastructure · adr · prompts
├── .github/             CI (validación, sin despliegue) y Dependabot
├── .editorconfig · .gitignore · .env.example · SECURITY.md · README.md · CHANGELOG.md · CLAUDE.md
```

No se crearon carpetas vacías: `tests/` de la raíz (E2E con Playwright) nace en fase de pruebas E2E.

## 3. Principios aplicados

Monolito modular · hexagonal pragmática en el backend · funcionalidades aisladas en el frontend ·
API First (contrato OpenAPI generado y convenciones en [API_CONVENTIONS.md](../api/API_CONVENTIONS.md)) ·
configuración externalizada · cerrado por defecto · YAGNI: cada dependencia entra cuando la usa una
funcionalidad real ([DEPENDENCIES.md](DEPENDENCIES.md)).

## 4. Contenido y persistencia

- El frontend obtiene el contenido mediante la interfaz `ContentSource` con dos implementaciones:
  **API real** y **datos de demostración** (solo desarrollo, rotulados en pantalla). El build de producción
  falla si se configura la demo, y en producción un fallo de la API muestra un error controlado, nunca datos simulados.
- PostgreSQL entra en **P012** (ADR-0004). Hasta entonces la API arranca sin base de datos.
  Plan de entidades y relaciones: [BACKEND_ARCHITECTURE.md §6](BACKEND_ARCHITECTURE.md#6-persistencia-planificada-p012).

## 5. Seguridad

| Superficie | Control (estado) |
|---|---|
| Recursos públicos | Nginx con CSP `script-src 'self'` sin `unsafe-inline` (el script anti-destello es un archivo propio), HSTS, `nosniff`, `frame-ancestors 'none'` (plantilla) |
| API pública | Lista blanca explícita de GET públicos (`PublicEndpoints`); todo lo demás 401/403 (**implementado y probado**) |
| Portal y API administrativa | `/api/v1/admin/**` exige autenticación (**implementado**: hoy siempre 401, no hay usuarios). Sesión del mismo origen + CSRF + TOTP en fase de identidad y administración (ADR-0006) |
| CSRF | Patrón SPA de Spring Security (cookie `XSRF-TOKEN` → cabecera `X-XSRF-TOKEN`); el cliente HTTP ya envía la cabecera en escrituras (**implementado y probado**) |
| XSS | React escapa por defecto; `dangerouslySetInnerHTML` prohibido por lint; CSP |
| SQL injection | Solo JPA/JDBC parametrizado (P012); el usuario de la app sin DDL |
| Rate limiting | `limit_req` en Nginx (plantilla) + límite por endpoint en contacto y login (fases de contacto y login) |
| Sesiones | Cookie `HttpOnly; Secure; SameSite=Strict` (configurado); nada sensible en `localStorage` (solo tema) |
| CORS | No habilitado: mismo origen también en desarrollo (proxy de Vite) |
| Enumeración y fuerza bruta | Mensajes de login genéricos, bloqueo progresivo y TOTP (fase de identidad y administración) |
| Errores | RFC 9457 sin trazas ni mensajes internos + `requestId` (**implementado y probado**) |
| Actuator | Solo `health` sin detalles; resto cerrado (**probado**: `/actuator/env` → 401) |
| Secretos | Fuera de Git (`/etc/ronp-dev-studio/api.env`); variables `VITE_*` documentadas como públicas |
| Dependencias | Versiones fijas, lockfile, `npm audit` (0 vulnerabilidades), Dependabot |
| Auditoría | Tabla `audit_event` de solo inserción (P012/fase de identidad y administración) |
| Medios | Ver §6 |

## 6. Archivos y multimedia (fase de medios)

- Almacenamiento local en `/var/lib/ronp-dev-studio/media/{public,private}`, **fuera de Git y de la raíz web**;
  metadatos en PostgreSQL (`media_asset`), binarios en disco.
- Identificador UUID como nombre de archivo (nunca el nombre original); ruta resuelta y normalizada
  dentro de la carpeta base (sin *path traversal*).
- Lista blanca por **contenido** (firma del archivo), no por extensión: JPEG, PNG, WebP, AVIF, PDF; **sin SVG subidos**.
  Tamaño máximo por tipo; imágenes recodificadas (elimina EXIF y cargas ocultas) con variantes AVIF/WebP.
- Públicos servidos por Nginx desde `media/public` con caché larga; privados solo a través de la API con sesión.
- Eliminación lógica primero y física después (con registro de auditoría); incluidos en el respaldo diario.

## 7. SEO con React + Vite (P017)

Sin Next.js. Estrategia: **prerender en build** de cada ruta pública por idioma (HTML estático con
título, descripción, canonical, `hreflang`, Open Graph y JSON-LD), hidratado después por React.
Rutas semánticas por idioma (`/proyectos/<slug>`, `/en/projects/<slug>`), `sitemap.xml` y `robots.txt`
generados en el build, y **404 real** para rutas inexistentes (Nginx sirve la página 404 prerenderizada).
Hoy el sitio está en construcción: `robots.txt` bloquea todo y el HTML lleva `noindex`.

## 8. Internacionalización

Idioma en la URL (`/` español, `/en/…` inglés), diccionarios tipados de **textos de interfaz** en
`frontend/src/i18n/locales/` y contenido profesional multilingüe desde la API (cada registro con su
versión `es`/`en`; fallback al español si falta la traducción, nunca traducciones inventadas).
Fechas y números con `Intl` según el idioma activo.

## 9. Observabilidad

| Necesidad | Implementación |
|---|---|
| Identificador de solicitud | `X-Request-Id` (Nginx `$request_id` → API → respuesta y errores) (**implementado**) |
| Logs estructurados | JSON ECS hacia journald en `prod`; patrón legible con `requestId` en `dev` (**implementado**) |
| Health check | `/actuator/health`, `/liveness`, `/readiness` sin detalles, solo localhost (**implementado**) |
| Errores del frontend | Consola en P002; registro centralizado en fase de observabilidad |
| Disponibilidad y métricas | Integración con el monitoreo existente del propietario (ronp-monitor) en fase de observabilidad; sin herramientas pesadas |
| Auditoría de negocio | `audit_event` (P012/fase de identidad y administración) |

## 10. Pruebas y calidad

| Capa | Hoy (P002) | Después |
|---|---|---|
| Backend | 20 pruebas: dominio, caso de uso, **reglas de arquitectura (ArchUnit)**, integración HTTP + seguridad | Persistencia contra `ronp_dev_studio_test` (P012), seguridad del admin (fase de identidad y administración) |
| Frontend | 26 pruebas (Vitest + Testing Library): configuración, cliente HTTP, tema, i18n, router + pantalla | Componentes (P003+), accesibilidad con axe (P003+), E2E Playwright (fase de pruebas E2E) |
| Calidad | ESLint (strictTypeChecked) + Prettier + TS estricto + `tokens:check` | — |
| CI | GitHub Actions: frontend y backend completos, sin despliegue | Artefactos de release (P022) |

## 11. Referencias visuales

| Ref. | Estado en P002 |
|---|---|
| REF-001, REF-002 | Disponibles (`docs/design/references/`); usadas en P001 |
| REF-003, REF-004, REF-005 | **No recibidas** (tampoco una lámina consolidada). No se analizaron |
| REF-006 (arquitectura lógica) | **No recibida**. La vista lógica de §1 se construyó a partir del texto de P002 (§7) y no pretende reproducir esa imagen |

La arquitectura del frontend (componentes React reales + tokens) permite implementar fielmente las láminas
cuando lleguen: los ajustes visuales se hacen en tokens y componentes, sin cambiar la estructura.
