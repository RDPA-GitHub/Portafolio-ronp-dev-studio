# Arquitectura del backend

Java 25 (LTS) · Spring Boot 4.2.0 · Maven Wrapper (Maven 3.10.2) · paquete `com.ronp.devstudio`.
Monolito modular con arquitectura hexagonal **pragmática**.

## 1. Estructura (`backend/`)

```
src/main/java/com/ronp/devstudio/
├── DevStudioApplication.java
├── shared/                         transversal; NO depende de ningún módulo (regla ArchUnit)
│   ├── security/                   SecurityConfiguration (cerrado por defecto) + PublicEndpoints (lista blanca)
│   ├── exceptions/                 GlobalExceptionHandler + ProblemDetails (RFC 9457 + requestId)
│   └── observability/              RequestIdFilter (X-Request-Id → MDC → respuesta)
└── modules/
    └── settings/                   primer módulo, plantilla de los demás
        ├── domain/model/           PublicSettings (record con invariantes)
        ├── domain/exception/       InvalidSettingsException
        ├── application/port/out/   PublicSettingsSource
        ├── application/usecase/    GetPublicSettings
        └── infrastructure/
            ├── adapter/in/web/     PublicSettingsController + PublicSettingsResponse (DTO)
            ├── adapter/out/config/ SiteProperties + ConfigurationPublicSettingsSource
            └── configuration/      SettingsModuleConfiguration (ensambla beans)
src/main/resources/application{,-dev,-prod}.yml
src/test/resources/application-test.yml
src/test/java/…                     architecture/ · modules/settings/{domain,application}/ · api/
```

## 2. Capas y reglas (verificadas por `ArchitectureTest` en cada build)

| Regla | Motivo |
|---|---|
| `domain` no depende de Spring, Jakarta Persistence/Servlet, Jackson ni Hibernate | Reglas de negocio puras y probables sin contexto |
| `domain` no conoce `application` ni `infrastructure` | Dirección de dependencias hacia el centro |
| `application` no depende de frameworks ni de `infrastructure` | Los casos de uso se ensamblan en `infrastructure.configuration` |
| `adapter.in` no usa `adapter.out` | Los controladores pasan siempre por un caso de uso |
| Los módulos no dependen entre sí | La colaboración se diseñará explícitamente (puertos o eventos) |
| `shared` no depende de `modules` | Evita ciclos |

**Pragmatismo (ADR-0003)**:
- No se crea una interfaz `port/in` cuando tendría una sola implementación; el caso de uso es el puerto de entrada.
- Sí existe `port/out`, porque tiene un reemplazo real previsto: hoy la configuración, en P012 la persistencia.
- Los mapeadores son métodos `from(...)` en los DTO hasta que haya mapeos no triviales (`infrastructure/mapper/` en P012).
- Spring Modulith (P000) se difiere: ArchUnit cubre hoy los límites. Modulith se reevalúa cuando existan eventos entre módulos (por ejemplo, `audit`).

## 3. Módulos previstos

Se crean cuando se implementa su primer caso de uso; no hay paquetes vacíos.

| Módulo | Responsabilidad | Fase |
|---|---|---|
| `settings` | Configuración pública y del sitio | **P002** (lectura) · fase de identidad y administración (edición) |
| `profile` | Perfil profesional bilingüe, enlaces, CV | fase del perfil |
| `projects` | Proyectos, medios del proyecto, tecnologías, estado | fase de proyectos |
| `skills` | Categorías y skills | fase de skills |
| `experience` · `education` · `certifications` | Trayectoria | fase de trayectoria |
| `techlab` | Proyectos experimentales | fase de Tech Lab |
| `contact` | Mensajes, antispam, límite de envíos, notificación | fase de contacto |
| `media` | Subida, validación, recodificación, variantes | fase de medios |
| `identity` | Usuarios admin, sesión, TOTP, bloqueo | fase de identidad y administración |
| `administration` | Casos de uso del panel que orquestan módulos y la auditoría | fases de administración |

## 4. Configuración y perfiles

| Archivo | Contenido |
|---|---|
| `application.yml` | Común y **restrictivo**: `127.0.0.1:8330`, Problem Details, errores sin detalles, cookies seguras, Actuator solo `health`, OpenAPI apagado, hilos virtuales, cierre ordenado |
| `application-dev.yml` | OpenAPI en `/v3/api-docs`, logs DEBUG con `requestId`, cookie sin `Secure` (http local) |
| `application-test.yml` | Puerto aleatorio, sin servicios externos |
| `application-prod.yml` | Logs JSON (ECS) hacia journald |

Las variables de entorno sobrescriben todo (`DEVSTUDIO_SERVER_PORT`, `SPRING_DATASOURCE_*`…).
Los secretos solo vienen del `EnvironmentFile` de systemd. Sin perfil, la aplicación arranca con la configuración restrictiva.

## 5. Seguridad inicial (`shared/security`)

- `GET /api/v1/settings/public`, `GET /api/v1/visits/summary` y `GET /actuator/health{,/liveness,/readiness}` públicos; `POST /api/v1/visits` anónimo y sin CSRF (`PublicEndpoints.ANONYMOUS_WRITE`, sin sesión; ver `contador-visitas.md`); OpenAPI solo si está habilitado (dev).
- `/api/v1/admin/**` → autenticación obligatoria (hoy siempre 401). Cualquier otra ruta → **denegada**.
- CSRF activo (patrón SPA); sin login por formulario, sin HTTP Basic, sin usuario generado.
- 401/403 en `application/problem+json` con `requestId`.
- Cabeceras: CSP `default-src 'none'; frame-ancestors 'none'`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `nosniff`.

## 6. Persistencia planificada (P012)

**Decisión (ADR-0004)**: PostgreSQL se justifica por la administración dinámica, los mensajes de contacto, los
metadatos de medios y la auditoría. No entra en P002 porque ningún caso de uso lo necesita aún.

Entidades conceptuales y relaciones preliminares (el esquema, las restricciones y los índices se definen en P012):

| Entidad | Responsabilidad | Relaciones |
|---|---|---|
| `admin_user` | Credenciales (hash), TOTP, estado, bloqueo | 1–N `audit_event` (actor) |
| `professional_profile` | Perfil bilingüe (una fila por idioma o columnas `*_es/*_en`) | — |
| `project` | Proyecto, slug único, estado real, visibilidad, orden | N–M `technology` vía `project_technology`; 1–N `project_media` |
| `project_media` | Medio asociado a un proyecto, orden, texto alternativo | N–1 `project`, N–1 `media_asset` |
| `technology` | Tecnología (nombre, ícono, categoría) | N–M `project` |
| `project_technology` | Tabla de unión | — |
| `skill_category` / `skill` | Skills agrupadas | `skill` N–1 `skill_category`; N–M `technology` (opcional) |
| `professional_experience` | Experiencia (fechas, cargo, descripción bilingüe) | N–M `technology` |
| `education` / `certification` | Formación y certificaciones verificables | — |
| `tech_lab_project` | Proyectos experimentales | N–M `technology` |
| `contact_message` | Mensaje recibido, estado de lectura, retención limitada | — |
| `media_asset` | Metadatos del archivo (UUID, MIME, tamaño, hash, visibilidad, variantes) | 1–N `project_media` |
| `site_setting` | Clave/valor tipado (reemplaza a la fuente de configuración actual) | — |
| `audit_event` | Registro de solo inserción (actor, acción, entidad, diferencias, fecha) | N–1 `admin_user` |

Reglas: base `ronp_dev_studio` exclusiva, rol de aplicación solo DML, rol de migración separado, Flyway
(`V001__…`), `ddl-auto=validate`, consultas parametrizadas, sin compartir tablas con otras aplicaciones del Folio.
Las pruebas de persistencia usarán `ronp_dev_studio_test`, porque el Folio no tiene Docker y no se puede usar Testcontainers.

## 7. Comandos

```bash
cd backend
export JAVA_HOME=$HOME/.local/jdk/temurin-25      # JDK de usuario del Folio (el Java del sistema es solo JRE)
MAVEN_OPTS=-Xmx768m ./mvnw verify                 # compila + 20 pruebas + jar
./mvnw spring-boot:run                            # perfil dev en 127.0.0.1:8330
java -Xmx256m -jar target/ronp-dev-studio-api.jar --spring.profiles.active=prod
curl -s 127.0.0.1:8330/actuator/health            # {"groups":["liveness","readiness"],"status":"UP"}
```
