# ADR-0007 · Frontend mínimo y explícito

**Contexto.** P002 lista librerías a evaluar (TanStack Query, Zustand, React Hook Form, Zod, Motion, i18next, Playwright).

**Decisión.** P002 incorpora solo React, React Router, Lucide y las fuentes. El resto se difiere hasta que una
funcionalidad lo necesite (tabla en FRONTEND_ARCHITECTURE.md). El idioma vive en la URL (`/`, `/en/...`) con
diccionarios tipados propios. El origen del contenido es inyectable (API ↔ demo) y la demo está bloqueada en producción.
El anti-destello de tema es un archivo propio (`theme-init.js`), no un script en línea, para permitir una CSP estricta.

**Consecuencias.** Bundle y superficie de dependencias mínimos. Incorporar una librería después es un cambio
local, porque el acceso a datos y el i18n están detrás de hooks y módulos propios.
