# Cuentas de usuario, aplicaciones bloqueadas e historial por usuario

Estado: implementado el 29 dic 2026 en `feature/cuentas-y-apps`, **pendiente de aprobación**.
Pedido: «para las aplicaciones se debe crear un usuario y tener registro por cada usuario […] el historial no me lo
embasures, se crea un nuevo proyecto y si se guarda ahí se queda grabado el historial por usuario […] las
aplicaciones deben estar bloqueadas hasta que se loguee un usuario».

## Decisiones (conversación del 29 dic)

| Tema | Decisión |
|---|---|
| Base de datos | PostgreSQL dedicado (ADR-0004): base `ronp_dev_studio`, esquema `devstudio`, rol de migración separado del rol de la aplicación (solo DML), Flyway. |
| Registro | Correo + contraseña, con verificación por correo y recuperación de contraseña. |
| Plan | El dueño (correos en `DEVSTUDIO_OWNER_EMAILS`) tiene rol `OWNER` y plan `owner` (uso libre, límite 2000 proyectos por app). El resto: plan `free` (200 por app). La columna `plan` deja listo el cobro futuro. |
| Historial | Solo lo que el usuario guarda con «Guardar». Un proyecto nuevo (plantilla, en blanco, importado, copia) vive en pantalla hasta guardarlo. No hay autoguardado ni borradores en `localStorage`. |
| Tasas de cambio | Fuentes abiertas consultadas por el backend con caché de 1 h: open.er-api.com (≈160 monedas, base USD) y mindicador.cl (CLP, UF, UTM). El navegador nunca llama a terceros. |

## Backend (módulos hexagonales)

- `identity`: registro sin enumeración de correos (siempre 202), token de un solo uso (32 bytes aleatorios,
  guardado como SHA-256; verificación 24 h, recuperación 1 h), ingreso con sesión de servidor (cookie HttpOnly,
  id rotado al ingresar, CSRF rotado), Argon2id, bloqueo tras 5 intentos durante 15 min, tiempo igualado con un
  hash ficticio, límites por IP (ingreso 20 y correos 6 cada 15 min), cambio de contraseña que invalida las
  demás sesiones (`credentials_version` + `SessionValidationFilter`), eliminación de la cuenta con contraseña
  (borra en cascada sus proyectos).
- `workspace`: `/api/v1/apps/{app}/projects` (listar, leer, crear, actualizar con versión → 409 si cambió en otra
  pestaña, eliminar). Cada consulta filtra por el usuario de la sesión: otro usuario recibe 404. Contenido JSON
  (objeto) de hasta 1 MiB.
- `rates`: `GET /api/v1/rates` (con sesión), última copia buena si las fuentes fallan (`stale: true`).
- Correo: SMTP si hay `spring.mail.host`; si no, bandeja local (`~/.local/share/ronp-dev-studio/outbox`, archivos 600)
  con aviso en producción.

Migración: `backend/src/main/resources/db/migration/V1__cuentas_y_proyectos.sql`.

## Frontend

- `features/account`: `AuthProvider` (consulta `/auth/session`), páginas `/cuenta/ingresar`, `/cuenta/registro`,
  `/cuenta/verificar`, `/cuenta/recuperar`, `/cuenta/restablecer` y `/cuenta` (perfil, plan, seguridad, eliminar).
  El código de los enlaces del correo viaja en el fragmento (`#token=`), se borra de la URL al leerlo y la
  confirmación exige un clic (los antivirus que abren enlaces no activan cuentas). La ruta de regreso
  (`?volver=`) solo acepta rutas internas.
- Encabezado: «Ingresar» o el avatar con el menú de la cuenta.
- Bloqueo: el catálogo muestra «Requiere cuenta» y «Ingresar para abrir»; cada aplicación muestra una pantalla de
  bloqueo con «Ingresar» y «Crear cuenta». El servidor también exige sesión (401).
- `features/workspace`: `useSavedProject` + `ProjectBar` (estado Nuevo · sin guardar / Cambios sin guardar /
  Guardado, Guardar, Ctrl/⌘+S, Guardar copia, Nuevo, «Mis …») + `ProjectsDialog` (buscar, abrir, eliminar).
  Aviso del navegador al salir con cambios sin guardar.
- Diagramas de flujo y Markdown a PDF usan esa barra; el historial local anterior (`rds-app-diagramas`,
  `rds-app-markdown-pdf`) ya no se lee ni se escribe (los datos viejos quedan en cada navegador, sin usarse).

## Puesta en marcha (requiere al propietario)

1. Crear base y roles: `sudo bash infrastructure/postgres/crear-base.sh` (idempotente; escribe
   `~/.config/ronp-dev-studio/db.env` con permisos 600; no toca `pg_hba.conf` ni reinicia PostgreSQL).
2. Definir `DEVSTUDIO_OWNER_EMAILS` (correo del dueño) y `DEVSTUDIO_PUBLIC_URL` en el entorno del servicio.
3. Para correos reales: `spring.mail.host/port/username/password` y `DEVSTUDIO_MAIL_FROM` (por variables de entorno,
   nunca en el repositorio).

## Verificación

- Backend: 48 pruebas (PostgreSQL real; incluye aislamiento entre usuarios, versiones y eliminación en cascada).
- Frontend: pruebas de cuentas, bloqueo e historial con servicios falsos en memoria.
- Navegador (API real + PostgreSQL temporal): 15/15 en `docs/design/evidence/cuentas-y-apps/`.
