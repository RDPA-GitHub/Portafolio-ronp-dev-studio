# Convenciones de la API REST

Base: **`/api/v1/`**, mismo origen que el frontend. JSON UTF-8. El contrato OpenAPI se genera desde el código
(springdoc) y solo se publica en el perfil `dev` (`GET /v3/api-docs`).

## Catálogo

Pública (solo lectura salvo el contacto y el registro anónimo de visitas, único `POST` sin CSRF: no usa sesión ni cookies). **Implementado en P002: solo `settings/public`**; el resto es planificación.

| Método y ruta | Fase |
|---|---|
| `GET /api/v1/settings/public` | **P002 ✔** |
| `POST /api/v1/visits` · `GET /api/v1/visits/summary` | **Contador de visitas ✔** (29 dic; ver `docs/architecture/contador-visitas.md`) |
| `GET /api/v1/profile` | fase del perfil |
| `GET /api/v1/projects` · `GET /api/v1/projects/{slug}` | fase de proyectos |
| `GET /api/v1/skills` | fase de skills |
| `GET /api/v1/experience` · `/education` · `/certifications` | fase de trayectoria |
| `GET /api/v1/tech-lab` | fase de Tech Lab |
| `POST /api/v1/contact` | fase de contacto |

Administrativa (sesión + CSRF + rol; hoy toda responde 401):
`/api/v1/admin/auth/` (login, logout, me, TOTP) · `/admin/profile/` · `/admin/projects/` · `/admin/skills/` ·
`/admin/experience/` · `/admin/media/` · `/admin/messages/` · `/admin/settings/`.

Las rutas de P002 sustituyen al borrador `/api/v1/public/...` de P000 (ADR-0005): lo público se distingue
por la lista blanca de seguridad, no por el prefijo.

## Métodos y códigos

| Método | Uso | Éxito |
|---|---|---|
| GET | Leer (sin efectos) | 200 · 304 si se usa ETag |
| POST | Crear o ejecutar una acción | 201 + `Location` (creación) · 202 (asíncrono) · 200 (acción con resultado) |
| PUT | Reemplazar un recurso completo | 200 o 204 |
| PATCH | Modificación parcial (JSON Merge Patch) | 200 |
| DELETE | Eliminar | 204 |

Errores: 400 (formato), 401 (sin sesión), 403 (sin permiso o CSRF), 404, 405, 409 (conflicto o versión),
413 (tamaño), 415 (tipo de contenido), 422 (validación de negocio), 429 (límite, con `Retry-After`), 500, 503.

## Recursos y DTO

- Rutas en plural, en minúsculas, separadas por guiones (`tech-lab`); identificadores públicos por `slug`; IDs internos UUID.
- **DTO de entrada y salida** por caso de uso (`record`); nunca entidades JPA en controladores.
- Propiedades en `camelCase`; nulos omitidos solo si el contrato lo dice; booleanos afirmativos (`featured`).
- Sin envoltorios genéricos (`{data: …}`): el recurso es el cuerpo. Las colecciones paginadas usan el formato de abajo.

## Paginación, orden y filtros

```
GET /api/v1/projects?page=0&size=12&sort=publishedAt,desc&category=web&tech=java
```
Respuesta paginada: `{ "items": [...], "page": 0, "size": 12, "totalItems": 37, "totalPages": 4 }`.
`size` máximo 50. Los campos de orden y filtro permitidos se declaran por endpoint (lista blanca): un campo
desconocido da 400, nunca se pasa al SQL.

## Fechas e idioma

- Instantes en ISO 8601 UTC (`2026-12-14T17:22:42Z`); fechas sin hora como `YYYY-MM-DD`; meses de trayectoria como `YYYY-MM`.
- El idioma del contenido se pide con `?lang=es|en`; si falta, se usa `Accept-Language`, y si no, `es`.
  Si una traducción no existe, se devuelve el español y la cabecera `Content-Language: es`.

## Errores (RFC 9457)

`Content-Type: application/problem+json`:

```json
{
  "type": "urn:problem-type:ronp-dev-studio:validation",
  "title": "Datos inválidos",
  "status": 400,
  "detail": "Revisa los campos indicados.",
  "requestId": "7f667376-03d5-406f-ad7c-53a1ed871f7b",
  "errors": [{ "field": "email", "message": "Debe ser un correo válido" }]
}
```

- `type` es un URN estable por categoría. Hoy existen `unauthorized`, `forbidden` e `internal-error`;
  los errores estándar de Spring usan `about:blank` con su título. Se añaden `validation`, `not-found`,
  `conflict` y `rate-limited` con sus módulos.
- Nunca se incluyen trazas, clases, SQL, rutas del servidor ni datos de otros usuarios.

## Trazabilidad

Cada respuesta lleva `X-Request-Id`. Se acepta el del cliente o el de Nginx si cumple `[A-Za-z0-9._-]{8,64}`;
si no, se genera un UUID. El mismo valor aparece en los logs (`requestId`) y en los errores.

## Caché

Lecturas públicas con `Cache-Control: public, max-age=…` según su volatilidad (`settings/public`: 5 min).
Respuestas del admin y con sesión: `no-store`.

## Versionado

Los cambios compatibles (campos nuevos) se hacen dentro de `v1`. Los incompatibles crean `v2` y conviven
con `v1` durante la transición.
