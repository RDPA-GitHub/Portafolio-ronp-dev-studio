# Arquitectura del frontend

React 19.3 + TypeScript 6.0 (estricto) + Vite 8 + React Router 8 · CSS Modules + CSS Custom Properties.
Sin Next.js, sin librerías de UI ni de animación.

## Estructura (`frontend/`)

```
design-tokens/          FUENTE ÚNICA de tokens (tokens.source.mjs) + generador (build.mjs)
public/                 theme-init.js (anti-destello), robots.txt; branding/ se copia desde docs (npm run brand)
scripts/sync-brand.mjs  copia favicon, íconos y Open Graph aprobados en P001
src/
├── app/
│   ├── config/env.ts           configuración validada (VITE_*)
│   ├── providers/              AppProviders · ThemeProvider · contextos (tema, origen de contenido)
│   └── router/                 rutas por idioma, carga diferida, errores de ruta
├── components/
│   ├── brand/                  Isotipo (geometría maestra de REF-001)
│   ├── ui/                     ThemeSelector, LanguageSelector (base funcional; diseño final en P003)
│   ├── layout/                 LocaleLayout (idioma, salto al contenido, <main>) → Header/Footer en P003
│   └── feedback/               StateMessage (vacío, error, no encontrado)
├── features/system/            Pantalla técnica temporal, 404 y error de ruta
├── hooks/                      useTheme, useContentSource, useResource
├── services/
│   ├── api/                    httpClient (único punto de acceso HTTP) + ApiError
│   └── content/                ContentSource: implementación API y de demostración
├── styles/
│   ├── tokens/                 primitives · typography · spacing · motion · components (GENERADOS)
│   ├── themes/                 light · dark (GENERADOS: nivel semántico por tema)
│   └── global/                 reset · base · accessibility
├── i18n/                       config (idioma por URL) + locales/{es,en}/common.ts
├── types/                      contratos de contenido (espejo de los DTO)
└── utils/                      storage seguro
tests/                          setup, utilidades y pruebas (unit/)
```

Las carpetas de las secciones (`features/home`, `about`, `skills`, `projects`, `experience`, `tech-lab`,
`contact`, `admin`) se crean cuando se implementa cada una (fases de cada sección), no antes.

## Reglas

- **Componentes visuales sin lógica de negocio**: obtienen datos con hooks (`useResource` + `useContentSource`).
- **Un solo cliente HTTP** (`services/api/httpClient.ts`): mismo origen, `credentials: 'same-origin'`, tiempo
  máximo, errores normalizados (`ApiError`: `http` / `network` / `timeout` / `parse`, con `requestId`) y token
  CSRF en escrituras. Las pantallas nunca llaman a `fetch`.
- **Origen de contenido inyectable**: la pantalla depende de `ContentSource`; demo ↔ API sin reescribir la interfaz.
  Datos de demostración: solo marca aprobada, rotulados «Datos de demostración», **prohibidos en producción**
  (doble barrera: `vite.config.ts` y `env.ts`).
- **Estilos solo con tokens**: ningún color, tamaño o duración literal en los componentes.
- **TypeScript estricto** (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`); `any` prohibido por lint.
- **Sin rutas absolutas del equipo**: rutas relativas y variables de entorno.
- **Público vs. administración**: el admin vivirá bajo `/admin` con carga diferida (`lazyPage`), excluido del
  prerender, sin compartir estado con la parte pública.

## Sistema de diseño

`npm run tokens` genera desde `design-tokens/tokens.source.mjs`:
- `src/styles/tokens/*.css` (primitivos, tipografía, espaciado, movimiento, componentes);
- `src/styles/themes/{light,dark}.css` (semánticos por tema; claro predeterminado, oscuro por sistema o forzado);
- `docs/design/design-system/{DESIGN_TOKENS.json, tokens.css, contrast-report.json}`.

Además, falla si un par de contraste baja del mínimo WCAG. `npm run build` ejecuta `tokens:check`, que falla
si algún archivo generado no está al día. Los valores son los de P001 (verificado: mismas 359 declaraciones,
más `--motion-duration-instant` anulada con movimiento reducido).

**Tema**: `ThemeProvider` (claro / oscuro / sistema), persistido en `localStorage` (`rds-theme`), sincronizado
con el SO y entre pestañas, con transición breve solo de colores. El primer pintado lo resuelve
`public/theme-init.js` (script síncrono en `<head>`): sin destello y compatible con una CSP sin `unsafe-inline`.

## Decisiones sobre dependencias (evaluadas y diferidas)

| Librería | Decisión | Cuándo se reevalúa |
|---|---|---|
| TanStack Query | **Diferida**. `useResource` (30 líneas) basta para una consulta | Cuando haya varias consultas compartidas, caché o el admin con mutaciones (primeras secciones con datos o el admin) |
| React Hook Form + Zod | **Diferidas** | Formulario de contacto (fase de contacto) y admin |
| Zustand | **Descartada** por ahora: tema e idioma caben en contexto/URL | Solo si aparece estado global complejo |
| Motion | **Descartada**: el sistema de movimiento de P001 es CSS | Solo con una animación que CSS no resuelva |
| i18next | **Diferida**: diccionarios tipados propios (error de compilación si falta una clave) | Plurales complejos o carga por idioma |
| Playwright | **Diferida** a fase de pruebas E2E (E2E y regresión visual; el Folio ya tiene Chromium) | fase de pruebas E2E |
| eslint-plugin-jsx-a11y | **No compatible** con ESLint 10 (su fork tiene solo la versión 0.2) | Accesibilidad con axe-core en las pruebas de componentes (P003) |

## Rendimiento (base medida)

Build de P002: JS principal 364 kB (**120 kB gzip**: React DOM + React Router + geometría del isotipo),
CSS 11 kB gzip y la página 404 en un fragmento aparte. Fuentes autoalojadas con subconjuntos por alfabeto.
Presupuesto y optimización (fragmento de proveedores, precarga de fuentes latinas, SVGO del isotipo) en fase de rendimiento.

## Comandos

```bash
cd frontend
npm ci                 # dependencias exactas del lockfile
npm run dev            # http://127.0.0.1:8322 (proxy /api → 127.0.0.1:8330)
npm run verify         # lint + formato + pruebas + build
npm run preview        # sirve dist/ en :8323 (con el mismo proxy)
npm run tokens         # regenerar tokens tras editar design-tokens/tokens.source.mjs
```

Para abrir el servidor de desarrollo por la VPN: `DEV_HOST=0.0.0.0 DEV_ALLOWED_HOSTS=<nombre> npm run dev`
(en `.env.development.local`, que no se versiona).
