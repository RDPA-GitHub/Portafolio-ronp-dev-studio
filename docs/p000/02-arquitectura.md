# 02 · Arquitectura propuesta

## 1. Vista general

- **Monorepo** con dos aplicaciones: `web/` (React) y `api/` (Spring Boot), más `deploy/` y `docs/`.
- **Sitio público** = SPA React **prerenderizada en el build** (HTML estático por ruta pública e idioma) e hidratada en el navegador. Esto da SEO y un LCP rápido sin Next.js.
- **API** = monolito modular Spring Boot con arquitectura hexagonal; REST versionada bajo `/api/v1`.
- **Admin** = rutas `/admin/*` de la misma SPA, cargadas de forma diferida (code splitting), excluidas del prerender y de los buscadores.
- **Datos** = PostgreSQL 18 ya instalado en el Folio, con base y rol propios.

## 2. Backend: monolito modular hexagonal

Módulos de dominio (*bounded contexts*), cada uno con sus capas internas:

| Módulo | Responsabilidad |
|---|---|
| `profile` | Perfil, textos bilingües, enlaces, CV |
| `portfolio` | Proyectos, medios de proyecto, categorías, estado |
| `skills` | Skills, categorías, relación con proyectos |
| `career` | Experiencia, formación, certificaciones |
| `contact` | Mensajes, antispam, notificación |
| `media` | Subida, validación, recodificación y variantes de imágenes |
| `identity` | Usuarios admin, autenticación, roles, TOTP |
| `audit` | Registro de cambios administrativos (escucha eventos de los demás módulos) |
| `site` | Configuración general, visibilidad de secciones, SEO, disparo de republicación |
| `shared` | Tipos comunes (IDs, texto bilingüe, errores, tiempo) sin lógica de negocio |

Estructura interna por módulo:

```
modules/portfolio/
  domain/            modelo y reglas puras (sin Spring ni JPA)
  application/       casos de uso + puertos (port/in, port/out)
  adapter/in/web/    controladores REST v1, DTO, validación
  adapter/out/persistence/   JPA/JDBC + mapeos
  config/            ensamblado de beans del módulo
```

Reglas que se verifican con pruebas (ArchUnit + Spring Modulith):
- `domain` no depende de Spring, JPA ni de otros módulos.
- Un módulo solo usa otro a través de su API pública (puertos o eventos), nunca sus clases internas.
- Los controladores no acceden a repositorios directamente.

**Spring Modulith** (Apache-2.0) se usa para verificar los límites entre módulos y para publicar eventos de dominio (por ejemplo, `audit` y la republicación del sitio escuchan eventos).

## 3. API REST v1 (borrador)

Pública (solo lectura, cacheable, sin sesión):
```
GET  /api/v1/public/profile?lang=es
GET  /api/v1/public/projects?category=&tech=&status=
GET  /api/v1/public/projects/{slug}
GET  /api/v1/public/skills
GET  /api/v1/public/career
GET  /api/v1/public/tech-lab
GET  /api/v1/public/cv            (PDF vigente)
GET  /api/v1/public/media/{id}/{variant}
POST /api/v1/public/contact       (con antispam y límite de envíos)
GET  /api/v1/public/contact/challenge   (desafío ALTCHA)
```
Administrativa (sesión + CSRF + rol):
```
POST /api/v1/admin/auth/login | logout     GET /api/v1/admin/auth/me
CRUD /api/v1/admin/{projects|skills|experience|education|certifications|media|messages}
PUT  /api/v1/admin/profile | settings | cv
GET  /api/v1/admin/audit
POST /api/v1/admin/site/publish
```
Errores en formato RFC 9457 (`application/problem+json`). Contrato documentado con springdoc-openapi, expuesto **solo** en desarrollo.

## 4. Frontend

```
web/src/
  app/          enrutador, proveedores (tema, idioma, consulta de datos), layout
  design/       tokens CSS, tema claro/oscuro, componentes base
  features/     home, about, skills, projects, career, techlab, contact, admin/*
  shared/       cliente API tipado, i18n, utilidades, hooks
  assets/       logo SVG, fuentes autoalojadas
```
- Estado del servidor: TanStack Query. Formularios: React Hook Form + Zod (mismo esquema para validar en el cliente).
- Tipos de la API generados desde OpenAPI (`openapi-typescript`) para que front y back no se desalineen.
- Rutas por idioma: `/` (es) y `/en/...` (en), con `hreflang`.

## 5. Recomendación sobre PostgreSQL

**Recomendación: sí, PostgreSQL desde P006**, reutilizando la instancia **PostgreSQL 18 ya activa en el Folio** (escucha solo en `127.0.0.1`/`::1`), con:
- base `ronp_dev_studio` y rol `ronp_dev_studio_app` (dueño solo de su esquema, sin superusuario y sin acceso a otras bases);
- rol separado `ronp_dev_studio_migrator` para Flyway (DDL) y el de la app solo con DML;
- base `ronp_dev_studio_test` para las pruebas de integración (el Folio no tiene Docker, así que Testcontainers no se puede usar);
- `pg_dump` diario cifrado hacia la carpeta de respaldos existente.

**Necesidad demostrable**: los mensajes de contacto, la administración con auditoría, la visibilidad por elemento y la gestión de medios exigen escritura transaccional y consultas; con archivos JSON eso sería frágil y difícil de auditar. Si el propietario decidiera **no** tener admin, la alternativa sería contenido en archivos (Markdown/JSON en el repo) y un backend mínimo solo para el contacto; no se recomienda porque obliga a editar código para cambiar contenido.

Su creación requiere `sudo` (contraseña del propietario) → bloqueante de P006, no de P001.

## 6. Estructura propuesta del repositorio

```
ronp-dev-studio/
├─ README.md · CLAUDE.md · CHANGELOG.md
├─ web/                         React + TS + Vite
│  ├─ src/ (app, design, features, shared, assets)
│  ├─ public/ (robots.txt, favicon, manifest)
│  ├─ scripts/prerender.ts
│  └─ tests/ (unit con Vitest, e2e con Playwright)
├─ api/                         Spring Boot (Maven Wrapper)
│  ├─ mvnw · pom.xml
│  └─ src/main/java/dev/ronp/studio/
│     ├─ StudioApplication.java
│     ├─ shared/
│     └─ modules/{profile,portfolio,skills,career,contact,media,identity,audit,site}/
│     src/main/resources/db/migration/   (Flyway V001__…)
│     src/test/java/...                  (unidad, integración, ArchUnit, Modulith)
├─ deploy/
│  ├─ nginx/ronp-dev-studio.conf        (plantilla, se instala con autorización)
│  ├─ systemd/ronp-dev-studio-api.service
│  ├─ scripts/{build.sh,preparar.sh,instalar.sh,respaldo.sh,restaurar.sh}
│  └─ env/ronp-dev-studio.env.example  (sin secretos)
└─ docs/
   ├─ p000/ · adr/ · content/
   └─ design/{references,approved,wireframes,design-system}/
```
Paquete Java propuesto: `dev.ronp.studio` (`[[PENDIENTE]]` si se prefiere otro dominio invertido).

## 7. Seguridad (arquitectura)

| Amenaza / requisito | Control |
|---|---|
| HTTPS | Certificado de Tailscale (Funnel/Serve) o Let's Encrypt si hay dominio propio; HSTS en el dominio final |
| XSS | React escapa por defecto; prohibido `dangerouslySetInnerHTML` salvo Markdown saneado con DOMPurify; CSP estricta con nonce/hashes, sin `unsafe-inline` en scripts |
| CSRF | Sesión con cookie `HttpOnly; Secure; SameSite=Strict` + token CSRF de Spring Security (patrón cookie→cabecera) en el admin |
| SQL injection | Solo consultas parametrizadas (JPA/JDBC), nada de SQL concatenado |
| CORS | Mismo origen; CORS cerrado en producción y abierto solo al servidor de desarrollo de Vite |
| Rate limiting | Nginx `limit_req` (borde) + Bucket4j por IP/endpoint (contacto, login) |
| Fuerza bruta | Bloqueo progresivo por cuenta/IP y TOTP opcional |
| Secretos | Archivo `EnvironmentFile` root:600 fuera del repo; `.env.example` sin valores; nada en Git |
| Autorización | `OWNER`/`EDITOR` con `@PreAuthorize` en los casos de uso |
| Auditoría | Tabla `audit_event` de solo inserción (actor, acción, entidad, diferencias, IP, fecha) |
| Archivos | Lista blanca (JPEG/PNG/WebP/PDF), detección por contenido y no por extensión, recodificación de imágenes (elimina EXIF y cargas ocultas), tamaño máximo, nombre aleatorio, almacenados fuera de la raíz web, **sin SVG subidos** |
| Aislamiento | Usuario de sistema `ronp-dev-studio`, systemd endurecido (`ProtectSystem=strict`, `NoNewPrivileges`, `PrivateTmp`, `MemoryMax`) |
| Cabeceras | CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'` |
| Admin | No se indexa, y se recomienda que **solo** sea accesible por LAN/VPN (no por Funnel) |
| Registros | Logs JSON en journald, sin datos personales del formulario; rotación con la configuración de journald |
