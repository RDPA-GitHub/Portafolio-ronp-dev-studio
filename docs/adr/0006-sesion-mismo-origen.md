# ADR-0006 · Autenticación del admin: sesión del mismo origen

**Contexto.** El panel administrativo vive en el mismo origen que la API (Nginx). P002 pide no adoptar JWT sin necesidad.

**Decisión.** Sesión de servidor con cookie `HttpOnly; Secure; SameSite=Strict` + CSRF (patrón SPA de Spring
Security, ya activo) + TOTP para el administrador. Nada de tokens en `localStorage`. Contraseñas con Argon2id.

**Consecuencias.** Revocación inmediata (cerrar sesión invalida en el servidor), sin gestión de rotación de JWT.
Si en el futuro hubiera clientes de otro origen (por ejemplo, una app móvil), se reevaluaría.
