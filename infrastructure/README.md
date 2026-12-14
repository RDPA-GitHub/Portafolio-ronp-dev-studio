# Infraestructura de RONP Dev Studio

Plantillas **de ejemplo** preparadas en P002. **Nada de esto está instalado** en el Folio: la instalación
(Nginx, systemd, PostgreSQL, directorios, usuario de sistema) se hace en P022 y requiere la autorización
y la contraseña de `sudo` del propietario. Plan completo: [docs/infrastructure/FOLIO_DEPLOYMENT_PLAN.md](../docs/infrastructure/FOLIO_DEPLOYMENT_PLAN.md).

| Archivo | Destino previsto |
|---|---|
| `nginx/ronp-dev-studio.conf.example` | `/etc/nginx/sites-available/ronp-dev-studio` |
| `systemd/ronp-dev-studio-api.service.example` | `/etc/systemd/system/ronp-dev-studio-api.service` |
| `env/api.env.example` | `/etc/ronp-dev-studio/api.env` (0640, fuera de Git) |

## Base de datos (P012)

Instancia PostgreSQL 18 existente del Folio (solo `127.0.0.1`). Base `ronp_dev_studio` exclusiva;
rol `ronp_dev_studio_migrator` (DDL, solo Flyway) y rol `ronp_dev_studio_app` (solo DML sobre su esquema);
ninguno superusuario ni con acceso a otras bases. Base `ronp_dev_studio_test` para pruebas de integración
(el Folio no tiene Docker, por eso no se usa Testcontainers). `ddl-auto` siempre en `validate`/`none`.

## Despliegue (P022)

Build reproducible → release nuevo en `/opt/ronp-dev-studio/releases/<fecha-commit>/{web,api}` →
respaldo de la base → migraciones Flyway → cambio atómico del enlace `current` → reinicio de la API →
verificación (`/actuator/health/readiness` local + página y `/api/v1/settings/public` por Nginx) →
rollback = volver `current` al release anterior (y restaurar el respaldo si hubo migración incompatible).

## Respaldos (P022)

`pg_dump` diario comprimido y cifrado de `ronp_dev_studio` + copia de `/var/lib/ronp-dev-studio/media`
hacia la carpeta de respaldos existente del Folio, con retención y **prueba de restauración** periódica
en una base aislada. Los releases anteriores se conservan (los últimos 5) para rollback inmediato.
