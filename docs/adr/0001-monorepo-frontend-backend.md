# ADR-0001 · Monorepo `frontend/` + `backend/` + `infrastructure/`

**Contexto.** P000 (D-01) proponía `web/` y `api/` con el paquete `dev.ronp.studio` (marcado como pendiente).
P002 define `frontend/`, `backend/` e `infrastructure/`, y sugiere `com.ronp.devstudio`. Ninguna carpeta existía aún.

**Decisión.** Se adopta la estructura de P002 (la indicación más reciente del propietario) y el paquete
`com.ronp.devstudio`. Se mantiene un único repositorio (D-01 sigue vigente en lo esencial).

**Consecuencias.** Los nombres de carpeta de `docs/p000` quedan como históricos; la referencia vigente es
`docs/architecture/`. El prototipo de P001 sigue aislado en `docs/design/prototypes/`.
