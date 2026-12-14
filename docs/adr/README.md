# Registro de decisiones de arquitectura (ADR)

Formato breve: contexto → decisión → consecuencias. Una decisión nueva que cambie otra la reemplaza explícitamente.
Las decisiones técnicas previas están en [docs/p000/03-decisiones-tecnicas.md](../p000/03-decisiones-tecnicas.md) (D-01…D-18).

| ADR | Decisión | Estado |
|---|---|---|
| [0001](0001-monorepo-frontend-backend.md) | Monorepo `frontend/` + `backend/` + `infrastructure/`; paquete `com.ronp.devstudio` | Propuesta (P002) |
| [0002](0002-versiones-base.md) | Java 25 + Spring Boot 4.2 + Maven Wrapper; TypeScript 6.0; ESLint 10 | Propuesta (P002) |
| [0003](0003-hexagonal-pragmatica.md) | Hexagonal pragmática verificada con ArchUnit | Propuesta (P002) |
| [0004](0004-persistencia-en-p012.md) | PostgreSQL entra en P012; la API arranca sin base de datos | Propuesta (P002) |
| [0005](0005-rutas-api-y-lista-blanca.md) | Rutas de la API según P002 y seguridad por lista blanca | Propuesta (P002) |
| [0006](0006-sesion-mismo-origen.md) | Admin con sesión del mismo origen + CSRF, no JWT | Propuesta (P002) |
| [0007](0007-frontend-minimo.md) | Frontend sin librerías de estado, formularios ni i18n por ahora; idioma en la URL | Propuesta (P002) |
