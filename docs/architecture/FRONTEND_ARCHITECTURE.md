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
│   ├── AppShell.tsx            proveedores globales + router (sin lógica de negocio ni estructura visual)
│   ├── navigation.ts           NAV_ITEMS: única lista de secciones (navegación, menú, pie, rutas)
│   ├── config/                 env.ts (VITE_* validadas) · profile.ts (perfiles aprobados + validación)
│   ├── providers/              AppProviders · ThemeProvider · contextos (tema, origen de contenido)
│   └── router/                 rutas por idioma (RootLayout → PublicLayout → páginas), carga diferida
├── components/
│   ├── brand/                  Isotipo (geometría de REF-001) · BrandLogo (logotipo horizontal + firma)
│   ├── layout/                 RootLayout · PublicLayout · Header · Navbar · MobileNavigation · Footer ·
│   │                           PageContainer · SectionContainer · BackToTop · NavigationProgress · ScrollManager
│   ├── ui/                     Button · IconButton · ThemeSwitcher (+ ThemeToggle) · LanguageSwitcher ·
│   │                           Segmented (estilos) · SocialLink
│   └── feedback/               StateMessage · LoadingState · ErrorState
├── features/
│   ├── home/                   inicio PROVISIONAL (P003; la portada definitiva es P004)
│   ├── sections/               páginas provisionales de cada sección (se reemplazan en su etapa)
│   └── system/                 /estado (diagnóstico), 404 y límite de errores de ruta
├── hooks/                      useTheme, useContentSource, useResource, useScrolledPast
├── services/
│   ├── api/                    httpClient (único punto de acceso HTTP) + ApiError
│   └── content/                ContentSource: implementación API y de demostración
├── styles/
│   ├── tokens/                 primitives · typography · spacing · motion · components (GENERADOS)
│   ├── themes/                 light · dark (GENERADOS: nivel semántico por tema)
│   └── global/                 reset · base · accessibility
├── i18n/                       config (idioma por URL, preferencia) + locales/{es,en}/common.ts
├── types/                      contratos de contenido (espejo de los DTO)
└── utils/                      storage seguro · cx · motion (volver arriba, movimiento reducido)
tests/                          setup, utilidades y pruebas (unit/)
```

Cada componente vive en su carpeta (`Header/Header.tsx` + `Header.module.css`), sin archivos índice.
Las páginas definitivas de cada sección (`features/about`, `skills`, `projects`…) y el `admin` se crean
cuando se implementa cada una, no antes.

## Layout y navegación (P003)

```
AppShell → AppProviders → RouterProvider
  RootLayout (idioma + lang del documento + ScrollManager)        ← común a todas las zonas
    PublicLayout: salto al contenido · Header · <main> · Footer · BackToTop
      límite de errores (RouteErrorPage, dentro del layout)
        /  /sobre-mi  /skills  /proyectos  /proyectos/:slug  /experiencia  /tech-lab  /contacto
        /estado (diagnóstico, fuera del menú)  /404  *
    (futuro) AdminLayout bajo /admin: otra rama de RootLayout, sin la navegación pública
```

- **Rutas iguales en ambos idiomas** (`/proyectos` y `/en/proyectos`); traducir las rutas se evalúa con el SEO (P017).
- **Encabezado responsive solo con CSS** (sin medir en JS): ≥ 1300 px navegación completa (8 secciones desde «Aplicaciones útiles»); 768–1299 px menú +
  idioma + tema; < 768 px marca compacta + alternar tema + menú; < 360 px marca + menú. Firma «by Ronald Peña»
  donde hay espacio. Fijo arriba, transparente sobre el inicio y con superficie translúcida al desplazarse
  (respaldo opaco sin `backdrop-filter`). El cambio se detecta con `IntersectionObserver` (sin escuchar `scroll`).
- **Menú móvil**: `<dialog>` modal nativo (foco atrapado, fondo inerte, Escape) con salida animada, cierre al
  navegar o al pasar a escritorio, foco devuelto al botón y fondo sin desplazamiento (`html:has(dialog[open])`).
- **Desplazamiento**: `ScrollRestoration` (nueva página arriba, atrás/adelante restaura, anclas bajo el encabezado
  con `scroll-padding-top`); al cambiar de página el foco pasa a `<main>`, y tras cambiar de idioma vuelve al
  selector usado. Sin `scroll-behavior` global: solo «volver arriba» es suave (y no con movimiento reducido).
- **Idioma**: la URL manda; la preferencia (`rds-locale`) solo se aplica al entrar por `/` (redirige a `/en` antes
  de crear el router, sin pintar la otra versión). Valores guardados inválidos se ignoran; un idioma no soportado
  en la URL cae en la 404 en español. Los diccionarios son tipados: una clave faltante no compila.
- **Perfiles profesionales** (`app/config/profile.ts`): vacíos hasta que se aprueben; solo `https` al dominio
  oficial o `mailto` simple; sin perfiles, no se muestra nada (ni enlaces vacíos).
- **Cambio de tema con barrido circular** (como el panel de monitoreo de la Pi): View Transitions API; el tema
  nuevo se revela en un círculo que nace en el botón pulsado y crece hasta la esquina más lejana (450 ms,
  `cubic-bezier(.4, 0, .2, 1)`). Un anillo sombreado (elemento propio con radio animado `--sweep-r`) acompaña
  el borde: cian con sombra hacia oscuro, halo luminoso hacia claro. Sin la API o con movimiento reducido,
  cambio sin barrido.
- **Eslogan por idioma**: `t.meta.slogan` («Diseñando ideas. Construyendo soluciones.» / «Engineering ideas.
  Building solutions.»); nunca escrito a mano en componentes.
- **Movimiento**: `transform` y `opacity`; duraciones de los tokens (micro 120–180 ms, componentes 240 ms, panel
  320 ms, página 420 ms), que valen ~0 con `prefers-reduced-motion`.

## Portada (P004)

```
features/home/
├── HomePage.tsx              compone Hero → tecnologías → principios → proyectos → explorar → contacto
├── components/               HeroSection · HeroIntroduction · HeroBrandVisual · AmbientBackground ·
│                             ProfessionalActions · ScrollIndicator · TechnologyStack · TechIcon ·
│                             EngineeringPillars · FeaturedProjects · PortfolioExplore
├── data/                     homeContent.ts (es/en) · featuredProjects.ts · techIcons.ts (Simple Icons, CC0)
├── services/                 homeContentProvider.ts (contrato; hoy local, mañana la API)
├── hooks/                    useHomeContent · usePointerDepth
└── types/                    home.types.ts (HeroContent, FeaturedTechnology, EngineeringPillar, …)
```

- **Contenido separado de la presentación**: los textos profesionales viven en `data/` (por idioma) y
  los de interfaz en `i18n/locales`. El proveedor local es síncrono para que el Hero pinte en el
  primer cuadro; el remoto cumplirá el mismo contrato y se precargará en el loader de la ruta. En
  producción, un error de la API se muestra como error: **nunca** se cae en silencio al contenido local.
- **Escena (nivel A: CSS + SVG, sin WebGL)**: isotipo original (`Isotipo`, geometría intacta), halo,
  órbitas, rejilla, ondas y dos piezas técnicas ilustrativas. Todo `aria-hidden`. Colores por tema con
  tokens propios (`hero-*`, `mesh-line`, `code-*`).
- **Movimiento**: entrada ≤ 0,5 s solo del contenido secundario (el h1, elemento LCP, no se anima);
  órbitas, halo y flotación lentos; `useSceneActivity` los pausa fuera de pantalla o con la pestaña
  oculta; `usePointerDepth` (solo mouse, nunca táctil ni con movimiento reducido) mueve capas vía
  `--depth-x/y`, a lo más una vez por cuadro. Con `prefers-reduced-motion` no corre ninguna animación.
- **Luz y recorridos** (16 dic 2026): barridos, destellos, pulsos y conteos solo con CSS/SVG
  (`docs/design/animaciones-interactivas.md`). El barrido del h1 va en una capa `::after` para no repintar el
  texto LCP; los bucles largos se pausan fuera de pantalla y tienen control de pausa.
- **CV**: `PROFILE_CV` en `app/config/profile.ts`; en `null` el botón queda deshabilitado con
  «Disponible próximamente» (nunca un PDF vacío ni un enlace roto). Gestión definitiva: P009.
- **SEO inicial**: título y descripción por idioma (`<title>` de React 19 + `useDocumentMeta`, que
  actualiza las etiquetas de `index.html` sin duplicarlas); Open Graph con imagen relativa hasta P017.

## Sobre mí (P005)

```
features/profile/             identidad profesional compartida (nombre, formación, roles, descripción):
                              una sola fuente para la portada y Sobre mí
features/about/
├── AboutPage.tsx (+ .lazy)   fragmento propio; compone Hero → perfil → evolución → DNA → áreas →
│                             filosofía → metodología → visión → objetivos → contacto
├── components/               AboutHero · PersonalPortrait · ProfessionalProfile · EngineeringJourney ·
│                             ProfessionalDNA · SpecializationAreas · EngineeringPhilosophy ·
│                             DevelopmentMethodology · RonpVision · ProfessionalObjectives · AboutIcon
├── data/aboutContent.ts      textos profesionales es/en (propuestas de P005, todas «pending»)
├── services/                 aboutContentProvider.ts: filtra por estado de verificación y ordena
├── hooks/useAboutContent.ts
└── types/about.types.ts      AboutContent, ProfessionalProfile, ProfilePortrait, EngineeringJourneyItem,
                              ProfessionalDNANode/Connection, SpecializationArea, EngineeringPrinciple,
                              DevelopmentMethodologyStep, BrandVision, ProfessionalObjective, AboutCTA
components/decor/AmbientBackground · components/sections/ContactCTA · hooks/useSceneActivity ·
hooks/useDocumentMeta        compartidos por la portada y Sobre mí (movidos desde features/home)
```

- **Estado de verificación** por registro (`verified` · `pending` · `devOnly` · `unpublishable`) con
  `id`, `order`, `visible` y `source`. Política en `app/config/contentPolicy.ts`: en desarrollo y vista
  previa se ve lo pendiente; `devOnly` nunca entra en producción; `unpublishable` nunca sale; con
  `VITE_PUBLIC_RELEASE=true` (publicación pública, P017) **solo lo verificado**: lo pendiente no aparece
  como hecho confirmado. Un bloque sin contenido publicable no se muestra.
- **Fotografía**: `PROFILE_PORTRAIT` en `app/config/profile.ts` (null). Sin foto autorizada se usa una
  composición de identidad (monograma RP, isotipo, trazos de circuito) con texto alternativo; nunca un
  rostro generado. Con foto: `<img>` con dimensiones, `srcset` y punto focal, sin tocar el componente.
- **Professional DNA**: SVG (radios y conexiones) + botones HTML con `aria-pressed`; flechas/Inicio/Fin;
  panel `aria-live`; nodo activo con relleno y marca (no solo color); cuadrícula bajo 700 px; versión
  en texto (`<details>`). Sin niveles ni porcentajes.
- **Metodología**: patrón WAI-ARIA Tabs (tabindex itinerante, activación automática), horizontal desde
  1024 px y vertical debajo; indicador de ciclo Evolucionar → Entender.
- **Movimiento**: aparición por desplazamiento con CSS `animation-timeline: view()` (sin JavaScript ni
  estados ocultos: sin soporte o con movimiento reducido todo se ve desde el inicio); la cabecera usa
  `useSceneActivity` para pausar su decoración fuera de pantalla.

## Skills y Technology Universe (P006)

```
features/technology/          CATÁLOGO TECNOLÓGICO COMPARTIDO (una sola fuente para portada, Skills,
│                             proyectos, casos de estudio, Tech Lab y el futuro panel administrativo)
├── types/technology.types.ts Technology, TechnologyCategory, TechnologyKnowledgeStatus,
│                             TechnologyRelationship, TechnologyProject(Association), vistas resueltas
├── data/                     technologyCategories · technologies · technologyRelationships ·
│                             technologyProjects · knowledgeStatuses (configurable) · techIcons (CC0)
├── services/                 technologyCatalog.ts: validateCatalog (ids, duplicados, huérfanos, URLs)
│                             y resolveCatalog (política de publicación + idioma);
│                             technologyContentProvider.ts: origen local | api (mismo contrato)
├── hooks/useTechnologyCatalog.ts   estados loading · error (con reintento) · empty · ready
└── components/TechnologyGlyph      logotipo incorporado, monograma o ícono genérico (decorativo)
features/skills/
├── SkillsPage.tsx (+ .lazy)  héroe compacto → explorador → principales → proyectos → IA →
│                             infraestructura → invitación
├── components/               SkillsHero · TechnologyExplorer · TechnologyUniverse (fragmento propio) ·
│                             TechnologyGrid · TechnologyDetailPanel · ConnectionLegend · StatusBadge ·
│                             FeaturedTechnologies · ProjectApplications · AIEcosystem · InfrastructureTools
├── lib/                      filtering (búsqueda normalizada, facetas O/Y) · graph (TechnologyGraphNode/
│                             Edge) · layout (disposición, encuadre, zoom) · explorerState (reductor y
│                             persistencia validada)
├── hooks/useSkillsExplorer.ts      estado ÚNICO compartido por búsqueda, filtros, vistas y detalle
└── dev/syntheticCatalog.ts   SOLO desarrollo: `/skills?bench=N` (25–400 nodos) para medir
services/content/publication.ts     VerificationStatus + isPublishable compartidos (P005 y P006)
```

- **Datos y presentación separados**: el catálogo no guarda coordenadas, zoom ni estados visuales; el
  grafo y su disposición se derivan en `features/skills/lib`. La validación (`validateCatalog`) se prueba
  y la usará la API (P012) antes de publicar.
- **Publicación**: todo el catálogo está en `pending`. En publicación pública (`VITE_PUBLIC_RELEASE=true`)
  nada pendiente aparece; y aun aprobado, el estado «pendiente de validación» nunca se muestra como
  capacidad (`KNOWLEDGE_STATUSES[].publicRelease`). Relaciones y usos solo se publican si sus dos
  extremos se publican (sin huérfanos).
- **Motor del universo**: propio (React + SVG + botones HTML), sin dependencias nuevas; se descarga en
  un fragmento aparte solo al mostrar la vista Universo. Nodos con transform (sin reflujo); transiciones
  por requestAnimationFrame solo mientras duran, instantáneas con movimiento reducido; halo pausado
  fuera de pantalla. Rueda: solo con Ctrl/⌘ (la página sigue desplazándose); arrastre con ratón/lápiz;
  táctil: un dedo en horizontal y pellizco (touch-action: pan-y). Teclado: Tab recorre nodos, Enter
  selecciona/expande, +/−/0/flechas.
- **Disposición**: núcleo, anillo de especialidades (crece para que ninguna se monte) y arcos de
  tecnologías por sector; una especialidad expandida gana sector y se encuadra. El estado de
  conocimiento no influye en la posición. Conexiones hacia una especialidad contraída se agregan en su
  nodo y solo se dibujan al resaltar.
- **Conexiones**: 8 tipos con patrón de trazo propio y nombre en la leyenda (no solo color); flecha en
  las dirigidas.
- **Vistas**: Universo y Cuadrícula (Radar y Arquitectura, opcionales, no se implementaron). Comparten
  filtros y selección; la preferencia de vista va en `localStorage` (`rds-skills-view`), el estado de
  exploración en `sessionStorage` (`rds-skills-explorer`, validado al leer). Sin preferencia, menos de
  768 px abre en Cuadrícula.
- **Detalle**: panel lateral pegado (≥1024 px) u hoja inferior (<1024 px) con foco que entra y vuelve,
  Escape para cerrar. Documentación oficial solo https, `noopener noreferrer`.
- **Accesibilidad**: nodos como botones con nombre, `aria-expanded`/`aria-pressed`; anuncios `aria-live`;
  equivalente textual completo (`<details>` «ver el universo como lista») y la Cuadrícula.
- **Tokens nuevos**: `--color-category-<id>` (9, contraste ≥ 4,5:1 en ambos temas, en los controles de
  `build.mjs`), `--color-graph-edge`, `--color-graph-edge-strong` (≥ 3:1), `--color-graph-node`.

## Proyectos y RONP Project Showcase (P007)

```
features/projects/            CATÁLOGO DE PROYECTOS COMPARTIDO (portada, Skills, galería y P008)
├── types/project.types.ts    Project, ProjectMedia, ProjectRelationship, ProjectFamily, ProjectLink,
│                             ProjectBranding, estados de desarrollo/despliegue/publicación, vistas
├── data/                     projectCategories · projects · projectRelationships (vacío: ninguna
│                             confirmada) · projectMedia + projectMedia.captures (capturas pendientes)
├── media/ronp-dev-studio/    capturas WebP 1440/720 importadas como módulos
├── services/                 projectCatalog.ts: validateProjectCatalog (integridad, URLs y medios
│                             seguros) y resolveProjectCatalog (política + idioma + tecnologías de P006);
│                             projectContentProvider.ts: origen local | api (mismo contrato)
├── hooks/                    useProjectCatalog (loading · error con reintento · empty · ready) ·
│                             useProjectGallery (estado ÚNICO en la URL, validado contra el catálogo)
├── lib/                      filtering (índice, O/Y, orden, URL) · ecosystem (disposición) · branding
├── components/               ProjectsHero · FeaturedShowcase · ProjectGallery (tandas de 24) ·
│                             ProjectCard · ProjectSearch · ProjectFilters · ProjectViewSwitcher ·
│                             ProjectPreview · ProjectMediaGallery · ProjectVisual · ProjectStatus ·
│                             ProjectTechnologyStack · ProjectEcosystem (fragmento propio) ·
│                             ProjectTechnologyMatrix · ProjectEmptyState · Highlight
├── ProjectsPage.tsx (+ .lazy)      cabecera → destacados → galería → matriz → invitación
├── ProjectDetailPage.tsx (+ .lazy) /proyectos/:slug temporal para P008 (noindex)
└── dev/syntheticProjects.ts  SOLO desarrollo: `/proyectos?bench=N`
```

- **Fuente única**: `technology/data/technologyProjects.ts` se deriva de `PROJECTS`; la portada usa
  `localFeaturedProjects`. Las tecnologías de un proyecto se resuelven contra el catálogo de P006 (no se
  duplican registros).
- **Publicación**: proyectos, medios y enlaces en `pending`. En publicación pública
  (`VITE_PUBLIC_RELEASE=true`) los datos pendientes se eliminan en compilación y `vite.config.ts`
  (`excludePendingContent`) sustituye `projectMedia.captures` por una lista vacía: ni datos ni imágenes
  llegan al paquete. Solo `publicationStatus: published` y aprobado se muestra; los medios requieren además
  `publicationAuthorized`.
- **Estado en la URL** (`q`, `categoria`, `tecnologia`, `estado`, `tipo`, `demo`, `caso`, `destacados`,
  `orden`, `vista`, `proyecto`): `replace` + `preventScrollReset` + `flushSync` (requiere
  `RouterProvider` de `react-router/dom`); valores desconocidos se descartan.
- **Vista previa**: portal con `role="dialog"`, resto del `body` `inert`, foco al título, Tab atrapado,
  Escape/fondo cierran y el foco vuelve a quien la abrió (al desmontar, tras quitar `inert`).
- **Ecosistema**: sin relaciones confirmadas no se dibujan conexiones entre proyectos: familia + tecnologías
  compartidas (continuo = implementada, discontinuo = planificada/por confirmar); lista en móvil y versión
  en texto.
- **Grillas**: columnas `minmax(0, 1fr)` y `min-width: 0` en contenedores de tiras desplazables; el
  contenedor desplazable de la tabla es `position: relative` (los textos ocultos no escapan).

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
| eslint-plugin-jsx-a11y | **No compatible** con ESLint 10 (su fork tiene solo la versión 0.2) | Sustituido desde P003 por **axe-core** en las pruebas (jsdom) y en la verificación en navegador |

## Rendimiento (base medida)

Build de P002: JS principal 364 kB (**120 kB gzip**: React DOM + React Router + geometría del isotipo),
CSS 11 kB gzip y la página 404 en un fragmento aparte. Build de P003 (layout completo): JS principal 388 kB
(**128 kB gzip**, +8 kB), CSS 15 kB gzip; secciones provisionales, diagnóstico y 404 en fragmentos aparte. Fuentes autoalojadas con subconjuntos por alfabeto.
Build de P004 (portada completa): JS principal 430 kB (**145 kB gzip**, +17 kB: portada en ambos idiomas e
íconos de tecnologías), CSS 78 kB (19 kB gzip). LCP medido en Chromium del Folio: 1,3 s sin limitación; 3,1 s
con CPU ×2 y red de 1,6 Mb/s; 5,0 s con CPU ×4. Causa: renderizado en el cliente (el primer pintado espera
al JS). Mitigación prevista: prerender en P017. CLS 0 en las tres condiciones.
Build de P005: JS principal 436 kB (**147 kB gzip**, +2 kB: textos de interfaz es/en y perfil compartido);
«Sobre mí» en su propio fragmento (44 kB, 13 kB gzip + CSS 5 kB gzip). LCP en /sobre-mi (carga directa):
1,6 s sin limitación; 3,8 s con CPU ×2 y red de 1,6 Mb/s; 6,5 s con CPU ×4 (misma causa que P004 más la
descarga del fragmento). CLS 0.
Build de P006: JS principal 451 kB (**151 kB gzip**, +4 kB: textos es/en de Skills); Skills en su fragmento
(77 kB, 23 kB gzip + CSS 5 kB gzip) y el motor del universo en otro (13 kB, 5 kB gzip + CSS 2 kB gzip), que
solo se descarga con la vista Universo. LCP en /skills (carga directa, Chromium headless del Folio sin GPU):
1,8 s sin limitación y 5,8 s con CPU ×4; CLS 0,0002. En ese entorno el cuadro en reposo ya ronda 50 ms, por lo
que las cifras de fluidez no son representativas de un equipo con GPU (no se declaran FPS). Medición
sintética (`?bench=N`, modo desarrollo): ver docs/prompts/P006/P006_REPORT.md §25.
Build de P008: JS principal 490 kB (sin cambio: los textos del caso de estudio viajan en su fragmento);
página de caso de estudio en su fragmento (66 kB, 19 kB gzip + CSS 5 kB gzip), explorador de arquitectura en otro (35 kB, 11 kB gzip + CSS 4 kB gzip) y
el contenido de cada caso en el suyo (64 kB, 19 kB gzip), pedidos en paralelo. Medición en el Folio y grafos sintéticos
(`?bench=N` en `/proyectos/<slug>`, solo desarrollo): ver docs/prompts/P008/P008_REPORT.md §22.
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
