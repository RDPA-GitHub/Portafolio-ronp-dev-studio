# P002 · Informe de cierre: arquitectura, estructura del repositorio e inicialización técnica

Fecha: 14 dic 2026 · Implementador: Claude Code · Rama: `feature/p002-arquitectura-base` (local, creada desde `p001/identidad-visual`)

> **Estado: P002 COMPLETADO, PENDIENTE DE APROBACIÓN DEL PROPIETARIO.** No se declara aprobado.
> P000 y P001 tampoco se consideran aprobados: P002 se construyó sobre ellos sin cambiar su identidad visual.

## 1. Resumen ejecutivo

RONP Dev Studio ya tiene una base técnica **real, compilable, ejecutable y probada** en el Folio:

| Componente | Base | Contenido | Pruebas |
|---|---|---|---|
| Backend | Spring Boot 4.2 / Java 25 | Arquitectura hexagonal verificada automáticamente; seguridad cerrada por defecto; errores RFC 9457 con `requestId`; health check mínimo; perfiles por entorno | 20 |
| Frontend | React 19 / TypeScript 6 / Vite 8 | Tokens de P001 por capas; tema claro/oscuro/sistema sin destello; i18n por URL; cliente HTTP único; origen de contenido API/demo con la demo bloqueada en producción | 26 |

Hay además CI, plantillas de infraestructura y la documentación de arquitectura.

La API y el frontend se ejecutaron juntos de punta a punta, también por la VPN. **No se instaló ni modificó nada del servidor** y no se tocó ningún otro proyecto.

## 2. Estado real del repositorio (al iniciar)

- `main` = P000 (`8a588e5`, en GitHub).
- `p001/identidad-visual` = P001 (`cd88011`, en GitHub desde hoy), **pendiente de aprobación** y sin fusionar en `main`.
- Sin `frontend/`, `backend/` ni `infrastructure/`: solo documentación, recursos de marca y el prototipo aislado de P001.
- Decisiones de P000 y P001 pendientes: aprobación de P001 (D1–D9), REF-003/004/005, textos del hero y mención de UNBROKEN.
- Se preservaron todos los archivos. Solo cambiaron, de forma intencional:
  - el script de tokens del prototipo, que ahora usa la fuente única;
  - el formato de `docs/design/design-system/tokens.css`, con valores idénticos (§11);
  - README, CHANGELOG y CLAUDE.md.

## 3. Versiones seleccionadas

Verificadas en los registros oficiales el 14 dic 2026. Detalle en [ADR-0002](../../adr/0002-versiones-base.md).

| Pieza | Versión | Motivo |
|---|---|---|
| Java | 25 LTS (Temurin 25.0.5) | LTS vigente; JDK de usuario ya presente en el Folio |
| Spring Boot | 4.2.0 | GA desde el 19 nov; soporte más largo. Generado con Spring Initializr |
| Maven Wrapper / Maven | 3.3.4 / 3.10.2 | Maven 4 sigue en RC |
| React / React Router | 19.3.1 / 8.5.4 | Estables |
| Vite / Vitest | 8.4.3 / 5.1.2 | Estables |
| TypeScript | **6.0.3** (no 7.0) | `typescript-eslint` solo admite `<6.1` |
| ESLint | 10.17.0 | La serie 9 dejó de publicarse en julio de 2026 |
| Node (Folio / CI) | 22.23.5 / 22 (`.nvmrc`) | React Router 8 exige ≥ 22.22 |

## 4. Decisiones relevantes

| ADR | Decisión |
|---|---|
| 0001 | `frontend/` + `backend/` + `infrastructure/` y paquete `com.ronp.devstudio` (P000 decía `web/` + `api/`) |
| 0002 | Versiones (§3) |
| 0003 | Hexagonal pragmática: `port/out` sí, `port/in` sin implementación alternativa no; ArchUnit; Spring Modulith diferido |
| 0004 | PostgreSQL entra en P012; la API arranca sin base de datos |
| 0005 | Rutas de la API según P002 y seguridad por **lista blanca** (toda ruta no declarada se deniega) |
| 0006 | Admin con sesión del mismo origen + CSRF + TOTP; sin JWT ni tokens en `localStorage` |
| 0007 | Frontend mínimo: TanStack Query, RHF, Zod, Zustand, Motion e i18next evaluadas y diferidas; idioma en la URL; anti-destello como archivo propio para una CSP sin `unsafe-inline` |

## 5. Arquitectura implementada

Vista lógica: Visitante → Nginx → frontend; frontend → `/api/v1` (mismo origen) → Spring Boot → adaptadores → PostgreSQL (desde P012). Diagrama en [ARCHITECTURE.md](../../architecture/ARCHITECTURE.md).

- **Backend**:
  - `shared` contiene seguridad, errores y observabilidad;
  - el primer módulo, `settings`, sirve de plantilla y recorre las tres capas: dominio con invariantes → caso de uso → puerto de salida → adaptador de configuración → controlador + DTO;
  - el ensamblado se hace en `infrastructure/configuration`.
- **Frontend**:
  - `app` contiene configuración validada, proveedores y router con carga diferida;
  - `components` (brand, ui, layout, feedback), `features/system`, `hooks`, `services` (api, content), `styles` (tokens, themes, global), `i18n`, `types` y `utils`.

## 6. Estructura de directorios

```
frontend/  design-tokens/ · public/ · scripts/ · src/{app,components,features,hooks,services,styles,i18n,types,utils} · tests/
backend/   mvnw · pom.xml · src/main/java/com/ronp/devstudio/{shared,modules/settings} · src/main/resources · src/test
infrastructure/  nginx/ · systemd/ · env/ · README.md
scripts/verificar.sh · .github/{workflows/ci.yml,dependabot.yml}
docs/  architecture/{ARCHITECTURE,FRONTEND_ARCHITECTURE,BACKEND_ARCHITECTURE,DEPENDENCIES}.md + evidencias/
       api/API_CONVENTIONS.md · infrastructure/FOLIO_DEPLOYMENT_PLAN.md · adr/0001–0007 · prompts/P002/
```

No se crearon carpetas vacías. Las secciones y módulos futuros están documentados, no prefabricados.

## 7. Archivos creados y modificados

- **Creados**:
  - `frontend/`: 67 archivos de código, configuración y pruebas, más 7 CSS de tokens generados y el `package-lock.json`;
  - `backend/`: 15 clases y un `package-info`, 4 clases de prueba, 4 YAML, `pom.xml` y el Maven Wrapper;
  - `infrastructure/`: 4 archivos;
  - raíz: `.editorconfig`, `.env.example`, `SECURITY.md`, `scripts/verificar.sh` y `.github/` (2);
  - `docs/`: 4 de arquitectura, 1 de API, 1 de infraestructura, 7 ADR y su índice, `P002.md`, este informe y 5 capturas.
- **Modificados**:
  - `.gitignore` (raíz);
  - `README.md`, `CHANGELOG.md` y `CLAUDE.md`;
  - `docs/design/design-system/{tokens.css, DESIGN_TOKENS.json}`, regenerados con valores idénticos;
  - `docs/design/prototypes/design-studio/scripts/{tokens.source.mjs, build-tokens.mjs}`, para usar la fuente única.
- **Eliminado**: `docs/adr/.gitkeep`, porque la carpeta ya tiene contenido.

## 8. Dependencias incorporadas

- **Frontend de producción**: React, React DOM, React Router, Lucide y 3 fuentes Fontsource.
- **Frontend de desarrollo**: Vite, TypeScript, ESLint + typescript-eslint, Prettier, Vitest, jsdom y Testing Library.
- **Backend**: starters de webmvc, security, validation y actuator; springdoc (solo API, sin UI); ArchUnit (pruebas).

Cada dependencia está justificada y las descartadas o diferidas se explican en [FRONTEND_ARCHITECTURE.md](../../architecture/FRONTEND_ARCHITECTURE.md) y [DEPENDENCIES.md](../../architecture/DEPENDENCIES.md).

## 9. Inventario de licencias

- **Frontend, lo que llega al navegador**: 13 paquetes, todos MIT, ISC u OFL-1.1.
- **Backend**: Apache-2.0 en su mayoría; Logback con licencia dual EPL/LGPL; EDL.
- **Herramientas de build**: `lightningcss` (MPL-2.0) y `caniuse-lite` (CC-BY-4.0), no distribuidas.
- **Costo**: ninguna licencia, servicio ni recurso de pago. GitHub Actions y Dependabot son gratuitos.

Detalle en [DEPENDENCIES.md](../../architecture/DEPENDENCIES.md).

## 10. Configuraciones preparadas

| Ámbito | Archivos |
|---|---|
| Backend | `application.yml` (común restrictivo) · `-dev` · `-prod` · `src/test/resources/application-test.yml` · variables `DEVSTUDIO_*` / `SPRING_*` |
| Frontend | `.env.example` · `.env.development` · `.env.production` (solo valores públicos) · `DEV_*` solo del servidor de desarrollo |
| Infraestructura | `infrastructure/env/api.env.example` · Nginx · systemd (plantillas) |
| Calidad | `.editorconfig` · `eslint.config.js` · `.prettierrc.json` · `tsconfig*.json` (estricto) |

## 11. Pruebas ejecutadas (reales)

| Suite | Resultado |
|---|---|
| Backend · dominio (`PublicSettingsTest`) | 4/4 |
| Backend · caso de uso (`GetPublicSettingsTest`, Mockito) | 1/1 |
| Backend · arquitectura (`ArchitectureTest`, 7 reglas ArchUnit) | 7/7 |
| Backend · integración HTTP + seguridad (`ApiSecurityAndContractTest`): contrato de `settings/public` y caché; health sin detalles; Actuator sensible cerrado; admin 401 en problem+json; rutas no declaradas denegadas; OpenAPI cerrado fuera de dev; POST sin CSRF 403; `X-Request-Id` válido respetado e inseguro reemplazado; cabeceras de seguridad | 8/8 |
| Frontend · configuración (`config.test.ts`): valores por defecto; demo prohibida en producción; valores inválidos | 4/4 |
| Frontend · cliente HTTP: mismo origen; Problem Details → ApiError con `requestId`; red; tiempo máximo; cancelación; CSRF solo en escrituras; JSON inválido | 8/8 |
| Frontend · tema: sistema; persistencia; sincronización entre pestañas | 3/3 |
| Frontend · i18n: claves idénticas es/en; idioma por URL; cambio de idioma; interpolación | 4/4 |
| Frontend · aplicación (router + proveedores + pantalla): API conectada; error con reintento; demo rotulada; `/en` con `lang="en"`; 404 por idioma; selector de tema; salto al contenido | 7/7 |
| Tokens: 100 pares de contraste WCAG; generados al día (`tokens:check`) | 100/100 · OK |
| Equivalencia de tokens con P001: mismas 359 declaraciones, más `--motion-duration-instant` anulada con movimiento reducido | OK |
| `npm audit` (producción y desarrollo) | 0 vulnerabilidades |

## 12. Resultados reales de compilación

`scripts/verificar.sh`, desde una instalación limpia (`npm ci`), terminó con **código de salida 0**:

| Componente | Resultado |
|---|---|
| Frontend: lint, formato y typecheck | Sin errores |
| Frontend: pruebas | 26/26 |
| Frontend: build | 1,1 s; JS 364 kB (120 kB gzip), CSS 11 kB gzip, página 404 en un fragmento aparte |
| Backend: `mvnw verify` | `BUILD SUCCESS`; 20/20 pruebas |
| Backend: jar | `ronp-dev-studio-api.jar` (30 MB) |

## 13. Evidencias de ejecución

| Evidencia | Resultado |
|---|---|
| `java -jar … --spring.profiles.active=dev` | Arranca en 8,9 s, escucha **solo en 127.0.0.1:8330** y no crea usuario ni contraseña generada |
| Perfil `prod` | Logs JSON (ECS) con `service.version`; OpenAPI → 401 (en dev → 200) |
| Respuestas | `/api/v1/settings/public` → 200 · `/api/v1/admin/me` → 401 · `/actuator/env` → 401 |
| Flujo completo | Vista previa del frontend (:8323) → proxy `/api` → API → 200 con la configuración |
| Sin API | El proxy responde 502 y la interfaz muestra «Sin conexión (respuesta 502)» con «Reintentar» |
| Desde la Mac por la VPN | Frontend :8323 → 200 · API :8330 → **inaccesible**, como debe ser |
| Capturas (`docs/architecture/evidencias/`) | `p002-inicio-oscuro`, `-claro`, `-sin-api`, `-en-movil`, `p002-no-encontrada` |

## 14. Health check

`GET /actuator/health` → `200 {"groups":["liveness","readiness"],"status":"UP"}`. También están `/liveness` y `/readiness`.

- Muestra los detalles «never»: sin componentes, disco ni conexiones.
- El resto de Actuator está cerrado: `access.default: none`.
- Nginx no lo publica (plantilla); se usa desde el propio servidor.

## 15. Controles de seguridad iniciales

**Implementados y probados**:
- lista blanca de endpoints públicos;
- admin autenticado (hoy siempre 401);
- el resto de las rutas, denegado;
- CSRF (patrón SPA) y cabecera CSRF en el cliente;
- sin login por formulario ni HTTP Basic, y sin usuario generado;
- errores sin detalles internos;
- `requestId` validado contra inyección en logs;
- cabeceras CSP, `X-Frame-Options`, `Referrer-Policy` y `nosniff`;
- cookies `HttpOnly`, `Secure` y `SameSite=Strict`;
- Actuator mínimo;
- API solo en localhost;
- `dangerouslySetInnerHTML` prohibido por lint;
- demo de contenido imposible en producción;
- sin secretos en Git (revisado, ver §21).

**Planificados**: CSP final, HSTS y `limit_req` (plantilla Nginx); sesión, TOTP y bloqueo (fase de identidad); medios seguros; auditoría.

## 16. Inventario del Folio

Hecho con consultas de solo lectura y sin interferencias (detalle en [FOLIO_DEPLOYMENT_PLAN.md](../../infrastructure/FOLIO_DEPLOYMENT_PLAN.md)):
- recursos: 4 CPU, 7,7 GB de RAM (~5 GB libres), disco al 13 %;
- herramientas: Java 25 (JRE del sistema + JDK de usuario), Node 22.23; sin Docker;
- servicios: Nginx con 9 sitios, PostgreSQL 18 local, otros servicios activos;
- puertos elegidos y libres: 8330, 8322 y 8323.

**No verificado** porque requiere `sudo`: las reglas actuales del firewall (se toma el inventario de P001) y la configuración completa de Nginx.

**Unidades temporales de usuario activas** (no instaladas):
- `ronp-dev-studio-api-dev`;
- `ronp-dev-studio-web-preview`;
- `ronp-design-studio-preview` (de P001).

## 17. Riesgos

| ID | Riesgo | Mitigación |
|---|---|---|
| R-P2-01 | El JDK de usuario no lo actualiza el gestor de paquetes | Actualización manual documentada; la CI usa Temurin 25 oficial |
| R-P2-02 | TypeScript 6 quedará atrás de la 7 | Migrar cuando `typescript-eslint` la admita (ADR-0002) |
| R-P2-03 | Falta el lint de accesibilidad (jsx-a11y no admite ESLint 10) | axe-core en las pruebas de componentes desde P003 |
| R-P2-04 | JS inicial de 120 kB gzip | Presupuesto y fragmentación en la fase de rendimiento; SVGO del isotipo |
| R-P2-05 | Mockito carga su agente dinámicamente (aviso de la JVM; futuros JDK podrían bloquearlo) | Configurar Mockito como `-javaagent` en surefire cuando se actualice |
| R-P2-06 | Prerender (P017) con atributos `style` vs. CSP `style-src 'self'` | Evaluarlo en P017 (React aplica estilos por CSSOM en el navegador; el HTML prerenderizado sí los llevaría) |
| R-P2-07 | La numeración de P002 no coincide con el plan de P000 (por ejemplo, P003 = layout vs. design system) | Decisión pendiente §20.2 |
| R-P2-08 | Instancia de PostgreSQL compartida con otros proyectos | Base y roles propios con mínimo privilegio (P012) |

## 18. Bloqueantes reales

**Ninguno para empezar P003.** La aprobación de P001 sigue siendo necesaria antes de dar por definitivo el aspecto visual, pero P003 puede avanzar sobre los tokens actuales, que son reversibles.

## 19. No bloqueantes

REF-003, REF-004, REF-005 y REF-006 no recibidas; textos definitivos del sitio; vía pública y dominio (P022); creación de la base (P012, requiere `sudo`); pruebas con lector de pantalla y E2E.

## 20. Decisiones pendientes del propietario

1. **Aprobar P002** (y P001), o pedir cambios por número de ADR.
2. **Plan maestro**: la serie de prompts actual (P003 = layout y navegación, P012 = esquema de datos, P017 = SEO, P022 = despliegue) difiere de `docs/p000/05-plan-maestro.md`. ¿Actualizo el plan de P000 a la nueva numeración cuando la conozca?
3. **Push** de `feature/p002-arquitectura-base` a GitHub. El primer push activará la CI de GitHub Actions, que es gratuita y no despliega nada.
4. **Fusión**: propuesta de llevar `p001/identidad-visual` y luego P002 a `main` mediante Pull Request, al aprobarse.
5. Enviar REF-003 a REF-006 si existen.
6. Detener las vistas previas cuando ya no se necesiten (`systemctl --user stop …`).

## 21. Estado de Git

- Rama `feature/p002-arquitectura-base`, creada desde `p001/identidad-visual` (`cd88011`). P002 tiene un único commit, `feat:` (Conventional Commits).
- **Sin push.**
- Antes del commit se buscaron secretos y datos sensibles en lo versionado: IPs, tailnet, correos, tokens y `.env`.
- No se ejecutaron `reset --hard`, `clean` ni `force push`.

## 22. Recomendación para P003 (layout, navegación, encabezado y footer)

1. Partir de `frontend/src/components/layout/LocaleLayout.tsx`, que ya tiene el idioma, el salto al contenido y `<main>`:
   - añadir `Header` (logotipo, navegación con píldora activa del catálogo de P001, `ThemeSelector`, `LanguageSelector`, GitHub, LinkedIn);
   - añadir `Footer`;
   - añadir el menú móvil (hoja inferior con `<dialog>`).
2. Trasladar del prototipo (`docs/design/prototypes/design-studio/src/ds/`) los componentes que P003 necesite, sin las variantes `force` del catálogo, como CSS Modules sobre los tokens ya integrados.
3. Incorporar las pruebas de accesibilidad con axe-core en Vitest para cada componente de layout (cubre la falta de jsx-a11y).
4. Las rutas de secciones (`/sobre-mi`, `/proyectos`… y `/en/...`) pueden declararse en P003 como páginas de marcador accesibles, para que la navegación sea real.
5. Al terminar P003, la pantalla técnica de P002 (`features/system/InitPage`) se retira o pasa a una ruta interna de diagnóstico.
