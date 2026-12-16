# P008 · Informe de cierre — Casos de estudio (RONP Project Intelligence)

**Estado: entregado, pendiente de aprobación del propietario.** Este informe no declara P008 aprobado (§52).
El único caso de estudio implementado (RONP Dev Studio) está **en revisión**: su contenido no es público
hasta que el propietario lo autorice, y la build pública no lo incluye.

Rama `feature/p008-casos-estudio`, creada desde `feature/animaciones-interactivas` (2a78019, local, sin
subir). Commit local, sin subir.

---

## 1. Resumen ejecutivo

`/proyectos/:slug` deja de ser un estado temporal. Ahora es un **motor de casos de estudio guiado por datos**:
una sola página compone, en orden, las secciones que tienen contenido autorizado. No hay páginas escritas a
mano por proyecto.

Secciones disponibles:
1. Ruta de navegación y **Hero** del proyecto (identidad visual propia, estado, tecnologías, accesos).
2. **Navegación de secciones** fija, con anclas estables y sección activa marcada.
3. Resumen ejecutivo, Problema y solución.
4. **Feature Explorer**: categorías, búsqueda (desde 10 funcionalidades) y panel de detalle con dependencias.
5. **RONP Architecture Explorer**:
   - niveles C4 (contexto, contenedores, componentes), solo los que tienen datos;
   - contenedores que se expanden y contraen;
   - selección con resaltado de conexiones y panel de detalle;
   - zoom, desplazamiento, ajuste, centrado y restablecimiento; navegación con teclado;
   - versión en texto equivalente;
   - orientación automática (de izquierda a derecha o de arriba abajo, la que se lee mejor).
6. **Data Flow Explorer**: recorridos paso a paso (reproducir, pausar, anterior, siguiente, reiniciar), que
   el diagrama acompaña. Son explicaciones, nunca telemetría.
7. Tecnologías (enlazadas a Technology Universe), Interfaces (galería con filtro por tipo).
8. Decisiones técnicas (formato ADR), Retos de ingeniería, Seguridad, Rendimiento, Evolución, Evidencias.
9. Proyectos relacionados, anterior / siguiente e invitación a contacto.

Un proyecto **sin** caso de estudio autorizado muestra un estado **parcial**: su ficha validada del catálogo
(Hero, tecnologías, interfaces, relacionados) y un aviso «Caso de estudio en preparación». Nunca contenido
inventado.

**Verificación:**

| Comprobación | Resultado |
|---|---|
| `scripts/verificar.sh` | EXIT=0 |
| Pruebas de frontend | 179/179 (25 nuevas; 4 existentes actualizadas) |
| Pruebas de backend | 20/20 |
| Chromium real | 40/40 comprobaciones |
| axe-core en navegador (con contraste) | 8 análisis, 0 infracciones |
| Desborde horizontal | 0 en 9 anchos (2560 a 320 px) |
| Consola | sin errores ni advertencias |
| Build pública (`VITE_PUBLIC_RELEASE=true`) | sin caso de estudio, sin datos sintéticos, sin imágenes pendientes |
| Evidencias | 31 capturas reales |

**Problemas reales que encontró el navegador y se corrigieron:**
- nombres accesibles de los nodos que no contenían su texto visible (WCAG 2.5.3);
- el enlace «Caso de estudio» de la tarjeta, cuyo nombre accesible decía «Ver proyecto»;
- diagrama de componentes en una franja horizontal ilegible (62 %); ahora elige orientación y no baja de 80 %;
- etiquetas de conexión superpuestas entre sí y sobre nombres de nodos;
- el paso actual de un flujo quedaba fuera del visor; ahora el diagrama lo centra;
- cascada de carga (el explorador se pedía después del contenido); ahora se piden en paralelo;
- cabecera que se reordenaba al llegar el contenido;
- `scrollTo` ausente en navegadores antiguos;
- textos del caso de estudio en el paquete principal (de 490 a 511 kB); ahora viajan en el fragmento diferido.

## 2. Estado inicial del repositorio

- Rama base `feature/animaciones-interactivas` (2a78019), local, apilada sobre `feature/p007-proyectos`
  (66207b3, subida). Árbol limpio al empezar.
- `/proyectos/:slug` mostraba «Caso de estudio en preparación» con enlace a la vista previa (P007 §19).
- Sin bibliotecas de grafos (ADR-0007): las visualizaciones de P006 y P007 son React + SVG propios.

## 3. Alcance implementado

Todo el §50 dentro de P008: ruta dinámica, motor reutilizable, las 15 secciones, Architecture Explorer,
Data Flow Explorer, integración con Technology Universe y con la galería, contratos TypeScript, proveedor de
contenido, temas, i18n, responsive, pruebas, evidencias e informe.

**Fuera de alcance (§49), no implementado:** currículum, historial laboral, Tech Lab, formulario real de
contacto, backend de contenido, panel administrativo, PostgreSQL, telemetría de otros proyectos,
integraciones con agentes, monitoreo de infraestructura.

## 4. Referencias visuales analizadas

REF-027 a REF-032 **no se recibieron como archivos**: en `docs/design/references/` solo están REF-001,
REF-001b y REF-002. La dirección visual sigue el sistema de P001–P007 (Deep Ocean / Light Ocean, tokens,
componentes) y el §5 del prompt. Ver §34.

## 5. Componentes desarrollados

En `frontend/src/features/projects/detail/`:

| Componente | Función |
|---|---|
| `ProjectDetailPage` | Composición por datos, 404, estados (carga, error, parcial), SEO, `noindex` |
| `ProjectHero` | Ruta de navegación, identidad, estado, tecnologías, accesos internos, imagen compartida con la tarjeta |
| `ProjectSectionNavigation` | Barra fija con anclas, sección activa (IntersectionObserver) |
| `ProjectOverview`, `ProblemSolution` | Resumen ejecutivo; problema y solución |
| `FeatureExplorer` | Categorías, búsqueda, detalle, dependencias navegables |
| `ArchitectureExplorer` | Diagrama, niveles, expansión, zoom, teclado, orientación (fragmento propio) |
| `GraphNode` | Nodo memorizado (solo se repintan los que cambian) |
| `ArchitectureDetailPanel` | Detalle del nodo: responsabilidad, patrón, tecnologías, entradas y salidas, conexiones, seguridad, decisiones |
| `ArchitectureTextView` | Versión en texto equivalente del nivel visible |
| `DataFlowExplorer` | Lista de flujos y controles del recorrido |
| `CaseStudyTechnologies` | Tecnologías por estado, enlazadas a `/skills?tecnologia=` |
| `ProjectInterfaceGallery` | Filtro por tipo de imagen + `ProjectMediaGallery` (P007) |
| `TechnicalDecisions`, `EngineeringChallenges`, `SecurityOverview`, `PerformanceOverview`, `ProjectRoadmap`, `ProjectEvidence`, `ProjectDemo` | Secciones de contenido |
| `RelatedProjects`, `ProjectPager`, `ProjectContactCTA` | Continuidad |

Lógica pura: `lib/architectureGraph.ts` (motor del diagrama), `services/caseStudyContent.ts` (validación,
política, relacionados), `services/caseStudyProvider.ts`, `hooks/useCaseStudy.ts`.

## 6. Rutas implementadas

- `/proyectos/:slug` y `/en/proyectos/:slug`, cargadas de forma diferida.
- Slug inválido, inexistente, privado o excluido: «Página no encontrada». RONP Smart Key y RONP Ecosystem no
  están en el catálogo: dan 404 (comprobado en pruebas y en el navegador).
- Anclas estables en español: `#resumen`, `#problema`, `#funcionalidades`, `#arquitectura`, `#flujos`,
  `#tecnologias`, `#interfaces`, `#decisiones`, `#retos`, `#seguridad`, `#rendimiento`, `#evolucion`,
  `#evidencias`, `#demos`, `#relacionados`; `#decision-<id>` abre la decisión indicada.
- Technology Universe ahora lleva a `/proyectos/<slug>` (antes, a la vista previa).

## 7. Casos de estudio disponibles

| Proyecto | Estado |
|---|---|
| RONP Dev Studio | Caso completo, **en revisión**: todo el contenido `pending`; visible solo en vista previa |
| RONP Agent Center, RONP Gym, RONP Digital Task App, UNBROKEN QR Commerce | Estado parcial (sin contenido autorizado) |

El comportamiento dinámico con otros proyectos y con grafos grandes se valida con **fixtures sintéticos
solo de pruebas** (`dev/syntheticArchitecture.ts`). Eso valida el motor, no acredita casos reales (§51).

## 8. Contenido pendiente de autorización

- Todo el caso de RONP Dev Studio (textos, arquitectura, decisiones, retos, métricas, hitos con fechas).
- Las 5 evidencias del caso llevan `publicationAuthorized: false`: no se publicarían aunque el caso se
  aprobara, hasta que se autoricen una por una.
- Registrado en `docs/content/pendientes-validacion.md`.

## 9. Modelo de datos

`types/caseStudy.types.ts`. Todo registro extiende `CatalogRecord` (`verification` + `visible`).

- `ProjectCaseStudy`: visión general, problema y solución, categorías y funcionalidades, arquitecturas,
  decisiones, retos, controles de seguridad, métricas y notas de rendimiento, hitos, evidencias,
  demostraciones, orden de secciones opcional, `publicationStatus` (draft / inReview / published) y
  `visibility`.
- `ArchitectureModel`: etapa (propuesta, aprobada, implementada, desplegada, histórica), fecha de la versión,
  nodos, conexiones y flujos.
- `ArchitectureNode`: tipo (19), niveles, padre, responsabilidad, patrón, tecnologías (ids de P006), entradas,
  salidas, notas de seguridad públicas, decisiones, estado de implementación, evidencia.
- `ArchitectureEdge`: relación (12 tipos), dirección, protocolo conceptual (nunca puertos ni direcciones).
- `ArchitectureFlow`: nivel, tipo (conceptual / verificado), evidencia, pasos con la conexión recorrida.
- `PerformanceMetric`: distingue `measurement` (con fecha, entorno, metodología y condiciones) de
  `objective`.

**Validación** (`validateCaseStudy`): ids únicos por ámbito; proyecto y slug; tecnologías, medios,
decisiones, padres, conexiones y flujos coherentes; enlaces seguros; y un filtro de texto sensible (IP,
`localhost`, puertos, `.ts.net`, `.local`, `.internal`, rutas de servidor, cadenas con forma de secreto o
token).

**Política** (`resolveCaseStudy`): `null` si no es público, es borrador o es inpublicable, y en la build
pública si no está `published`. Filtra registros; un nodo oculto arrastra sus conexiones y flujos; las
evidencias sin autorización no salen en la build pública.

## 10. Architecture Explorer

- Diagrama propio React + SVG; nada se guarda con coordenadas: la distribución se calcula de las relaciones.
- Nodos como botones reales; un solo nodo tabulable (*roving tabindex*) y flechas para moverse.
- Selección: resalta conexiones y vecinos, atenúa el resto, abre el panel. Escape la quita.
- Visor con desplazamiento nativo: la rueda desplaza la página (sin secuestro, §39); Ctrl/⌘ + rueda hace
  zoom alrededor del cursor; arrastre con el ratón; teclas `+`, `−`, `0`.
- Ajuste automático al cambiar de nivel, versión, expansión o filtro, con un mínimo legible de 80 % (en
  pantallas pequeñas el diagrama se recorre desplazando).
- Filtro «Incluir lo planificado».
- Selector de versión de arquitectura (aparece cuando hay más de una).

## 11. Estrategia gráfica

- Capas por camino más largo, sin ciclos (DFS), orden por baricentro, «implementa» invertido para que el
  adaptador quede por fuera del puerto.
- Grupos compuestos (contenedor expandido con su distribución interna).
- **Dos orientaciones** (izquierda → derecha y arriba → abajo), calculadas en paralelo; se usa la que da
  más escala en el visor.
- Curvas cúbicas con flechas; lo planificado con trazo discontinuo; etiquetas solo en conexiones encendidas,
  desplazadas si chocan y por debajo de los nodos.

## 12. Niveles arquitectónicos

Contexto (personas, sistema, sistemas externos), Contenedores (SPA, API, proxy y base de datos planificados)
y Componentes (módulos de la SPA y piezas hexagonales de la API). Solo se ofrecen los niveles con datos. En
Componentes, cada contenedor se expande o contrae; contraído, sus conexiones se agregan («N conexiones»).

## 13. Nodos y conexiones

Caso RONP Dev Studio: 24 nodos y 30 conexiones. Estados reales: lo construido como «Implementado» o
«Probado»; el proxy, PostgreSQL, Flyway, la persistencia y el administrador como «Planificado».

## 14. Flujos de comunicación

4 flujos:
- carga de una página (componentes, verificado);
- consulta de la configuración pública (componentes, verificado por la prueba de contrato y las del cliente
  HTTP);
- ruta no autorizada (componentes, verificado por `ApiSecurityAndContractTest`);
- integración continua (contexto).

Al elegir uno, el diagrama cambia a su nivel, abre los contenedores y resalta el recorrido. El tramo del
paso actual se anima en el sentido de la comunicación (al revés si el paso va contra la flecha), y el
componente actual se centra. Reproducción cada 2,2 s, con pausa automática si la pestaña se oculta. Con
movimiento reducido, sin animación.

## 15. Panel de detalle

Lateral en escritorio (fijo al desplazar) e inferior en móvil, en el flujo de lectura (comprobado en el
navegador). Incluye: tipo, nombre, contenedor, estado, descripción, responsabilidad, patrón, tecnologías
(a Skills), entradas y salidas, conexiones navegables (relación · protocolo · estado), notas de seguridad,
decisiones (abren la decisión y se desplazan a ella), fuente y «ver sus N componentes» / «volver al
contenedor».

## 16. Feature Explorer

16 funcionalidades en 5 categorías, con estado real (las de P009–P017, «Planificado»). Chips por categoría,
búsqueda desde 10 funcionalidades, contador anunciado, detalle con módulo, beneficio, dependencias
navegables, evidencia y miniaturas.

## 17. Integración tecnológica

Las tecnologías vienen del catálogo de P006 (ids validados), agrupadas por estado en el proyecto
(implementadas, planificadas, por confirmar). Cada una enlaza a `/skills?tecnologia=<id>` e indica qué
componentes la usan y qué otros proyectos también (coincidencia, no dependencia).

## 18. Galería de interfaces

Amplía `ProjectMediaGallery` de P007 con un filtro por tipo (captura real, prototipo, composición). Las
imágenes conservan el rótulo de su naturaleza; no se presentan prototipos como capturas.

## 19. Decisiones técnicas

7 decisiones con fuente: D-02 (React + Vite sin Next.js; `docs/p000/03-decisiones-tecnicas.md`) y ADR
0001, 0003–0007 (fecha 2026-12-14 del repositorio). Formato ADR: contexto, problema, alternativas, decisión,
justificación, consecuencias, estado.

## 20. Retos de ingeniería

4 retos reales del proyecto: contenido privado fuera de la build pública, rótulos honestos del ecosistema,
LCP afectado por el barrido de luz (medido y corregido el 16 dic) y erosión de la arquitectura (ArchUnit).

## 21. Seguridad

10 controles públicos (seguridad cerrada por defecto, lista blanca de lectura, CSRF, cabeceras, Problem
Details sin trazas, `requestId`, actuator cerrado, dependencias auditadas en CI, contenido pendiente fuera de
la build pública; sesión y HTTPS como «Planificado»). Sin configuraciones internas ni vulnerabilidades; no
se afirma que el sistema sea completamente seguro.

## 22. Rendimiento

**En el caso de estudio**: 3 mediciones reales ya registradas (LCP de P004, filtro de P007, animaciones del
16 dic), con fecha, entorno y metodología, más 1 objetivo (LCP < 2,5 s) rotulado como objetivo. Ninguna
cifra inventada (§26).

**De la propia página** (Chromium headless del Folio sin GPU, vista previa de la build, contexto nuevo por
medición, 5 cargas; mediana):

| Medida | CPU ×1 | CPU ×4 | `/proyectos` (misma medición) |
|---|---|---|---|
| LCP (elemento) | 1,76 s («Experiencia») | 8,86 s (insignia «En revisión») | 1,96 s / 6,57 s |
| Aparición del h1 | 1,20 s | 4,29 s | 1,29 s / 5,39 s |
| Explorador listo | 2,74 s | 9,41 s | — |
| Clic en un nodo → pintado | 132 ms | 466 ms | — |
| CLS | 0,0002 | 0,0002 | — |

- Toda la web entra con una animación de opacidad (`page-in`), así que el h1 nunca cuenta como LCP: el LCP
  cae en un elemento menor (el enlace «Experiencia» del menú, igual que en `/proyectos`). Por eso se informa
  también cuándo aparece el h1 y cuándo está listo el explorador.
- Con CPU ×4, el LCP cae en la insignia «En revisión», que aparece al llegar el contenido.

**Grafos sintéticos** (`?bench=N`, solo desarrollo, React sin minificar: peor que producción):

| Nodos | Cambio de nivel → pintado | Selección (mediana de 6) | Zoom | Vista en texto |
|---|---|---|---|---|
| 10 | 126 ms | 115 ms | 66 ms | 117 ms |
| 25 | 392 ms | 154 ms | 100 ms | 200 ms |
| 50 | 385 ms | 160 ms | 145 ms | 417 ms |
| 100 | 680 ms | 264 ms | 141 ms | 652 ms |
| 200 | 1309 ms | 344 ms | 289 ms | 1124 ms |

La selección se memorizó (`GraphNode`): con 200 nodos pasó de ~880 ms a ~340 ms (mediana). La primera
selección sigue siendo lenta porque cambia el estado de todos los nodos.

**Paquetes**: paquete principal 490 kB (163 kB gzip), igual que antes de P008; página del caso 66 kB (19 kB gzip) + CSS 24 kB (5 kB gzip); explorador 35 kB (11 kB gzip) + CSS 20 kB (4 kB gzip); contenido del caso de RONP Dev Studio 64 kB (19 kB gzip). Los tres se descargan solo al abrir un caso de estudio, en paralelo.

## 23. Roadmap

Hitos P000–P017 con su estado real: P000–P007 «pendiente de validación» (entregados, sin aprobar), P008 «en
curso», P009–P017 «planificado». Las fechas son las de los commits. Sin porcentajes (§27): la cantidad de
prompts no se presenta como avance.

## 24. Evidencias

5 evidencias del caso (pruebas, repositorio, documentación, medición), con su estado de verificación. Todas
`publicationAuthorized: false`.

## 25. Demostraciones

Soporte implementado (`ProjectDemo`: tipo, enlace seguro, aviso de datos sintéticos). **Ninguna demostración
autorizada**: la sección no aparece (nunca vacía).

## 26. Proyectos relacionados

Relaciones confirmadas primero (+100), luego familia (+10), categorías (+5 c/u) y tecnologías implementadas
en común (+1 c/u). Excluye el actual (prueba). Hasta 3. Tarjetas de P007; la vista previa abre la galería.

## 27. Navegación

- Ruta de navegación con regreso a la galería **conservando sus filtros** (`?tecnologia=react`, comprobado en
  el navegador).
- **Transición compartida** tarjeta → Hero con `<ViewTransition>` de React (nombre único por proyecto). Sin
  la API, navegación normal; con movimiento reducido, sin desplazamiento.
- Barra de secciones, anterior / siguiente circular, enlaces desde Skills.

## 28. Modo oscuro

Deep Ocean con la identidad del proyecto (`--project-*`) en el resplandor del Hero, el acento del diagrama
y la invitación final. axe sin infracciones (con contraste).

## 29. Modo claro

Light Ocean: mismos componentes, sin valores fijos de color. axe sin infracciones (incluye el explorador con
nodo seleccionado, en inglés).

## 30. Internacionalización

Interfaz y contenido es/en. Los textos del caso de estudio viven en `detail/i18n/` (misma forma obligada por
tipos en ambos idiomas) y viajan en el fragmento diferido, no en el paquete principal. Fechas con formato
local (es-CL / en-GB).

## 31. Responsive

Sin desborde en 2560, 1920, 1440, 1280, 1024, 768, 390, 360 y 320 px. En móvil: Hero con el título antes de
la imagen, panel de detalle debajo del diagrama, barra de secciones desplazable, flujos en una columna.

## 32. Accesibilidad

- Diagrama con alternativa en texto equivalente; nodos como botones con nombre «Nombre, Tipo, Estado».
- Teclado completo: un nodo tabulable, flechas, Escape, `+`/`−`/`0`; foco visible.
- `aria-pressed` en filtros, niveles, vistas y flujos; posición del recorrido en `aria-live`;
  `aria-current="step"`.
- Movimiento reducido: sin animaciones CSS en curso (comprobado en el navegador).
- axe-core: 8 análisis en navegador sin infracciones; 2 análisis en jsdom.
- `forced-colors`: selección y conexión encendida con `Highlight`.

## 33. Evidencias visuales

`docs/design/evidence/P008/` (31 capturas reales de la vista previa local, con los nombres del §47
más algunas adicionales), `resultados-navegador.json`, `grafos-sinteticos.json` y los scripts.

## 34. Comparación con referencias

Sin REF-027–032 no hay comparación visual posible: se registra como impedimento. Las coincidencias con la
dirección del §5 (exploración por capas, panel lateral, estética de consola técnica) se apoyan en el sistema
existente. Diferencias justificadas: sin parallax ni efectos intensos (§39); diagrama calculado (no
ilustrado).

## 35. Pruebas ejecutadas y resultados

`tests/unit/caseStudy.test.tsx`, 25 pruebas:
- **Modelo (7)**: integridad del caso frente a P006/P007; texto sensible; referencias rotas; política
  (pública vs vista previa, privado, borrador); nodo oculto; proveedor (incluye `__proto__`); relacionados.
- **Motor (7)**: niveles disponibles; contenedores y filtro de planificado; grupos y agregación; orientación
  vertical; conexiones y flechas; zoom y ajuste; grafos sintéticos 10–200 nodos sin superposición.
- **Página (5)**: secciones, título SEO y `noindex`; 404 (incluye Smart Key y Ecosystem); inglés;
  relacionados y regreso; funcionalidades.
- **Interacción (6)**: selección, panel y Escape; niveles, contraer/expandir, filtro y texto; zoom y
  restablecer; teclado; flujo con temporizadores simulados; axe.

## 36. Pruebas de regresión

Suite completa 179/179. Se actualizaron 4 pruebas por el cambio de comportamiento: estado parcial (2), enlace
desde Skills al caso y opciones de filtro («Con caso de estudio» aparece ahora que hay uno en la vista
previa). P003–P007 sin regresiones.

## 37. Resultado de lint

ESLint sin errores ni advertencias (`npx eslint src tests`). Prettier aplicado. Stylelint no forma parte del
proyecto (no hay configuración): no se ejecutó.

## 38. Resultado de TypeScript check

`tsc --noEmit`: sin errores.

## 39. Resultado del build

`npm run build` correcto, sin advertencias de tamaño. Build pública (`VITE_PUBLIC_RELEASE=true`): 0 WebP, 0
fragmentos de caso de estudio, 0 datos sintéticos, 0 textos del caso.

## 40. Dependencias incorporadas

Ninguna. `package.json` y el lockfile no cambian.

## 41. Inventario de licencias

Sin cambios. Iconos de lucide-react (ISC), ya incorporado.

## 42. Archivos creados o modificados

**Nuevos** (`frontend/src/features/projects/detail/`, 45 archivos):
- `ProjectDetailPage.tsx` + CSS; `types/caseStudy.types.ts`; `data/caseStudies.ts`,
  `data/ronp-dev-studio.caseStudy.ts`; `dev/syntheticArchitecture.ts`; `hooks/useCaseStudy.ts`;
  `i18n/caseStudy.{es,en}.ts`, `i18n/useCaseStudyText.ts`; `lib/architectureGraph.ts`, `lib/presentation.ts`;
  `services/caseStudyContent.ts`, `services/caseStudyProvider.ts`.
- `components/`: ArchitectureExplorer (6 archivos), CaseStudyParts (15), FeatureExplorer, ProjectHero,
  ProjectSectionNavigation, RelatedProjects (con su CSS).
- `frontend/tests/unit/caseStudy.test.tsx`.
- `docs/prompts/P008/P008.md`, `docs/prompts/P008/P008_REPORT.md`, `docs/design/evidence/P008/` (31 capturas,
  4 JSON, 2 scripts).

**Modificados**: `ProjectDetailPage.lazy.ts`, `ProjectCard.tsx` (transición, filtros, nombre accesible),
`projects.ts` (Dev Studio con caso), `branding.ts`, `projectCatalog.ts` (sin cargador → «en preparación»),
`TechnologyDetailPanel.tsx`, `i18n/locales/{es,en}/common.ts`, `styles/global/base.css`, `utils/motion.ts`,
`tests/setup.ts`, `tests/unit/layout.test.tsx`, `tests/unit/projects.test.tsx`, `CHANGELOG.md`,
`docs/architecture/FRONTEND_ARCHITECTURE.md`, `docs/content/pendientes-validacion.md`.

**Eliminados**: `features/projects/ProjectDetailPage.tsx` y su CSS (estado temporal de P007).

## 43. Estado de Git

- Rama `feature/p008-casos-estudio`, un commit local sobre 2a78019. **Sin subir**: tampoco está subida su base
  `feature/animaciones-interactivas`.
- `package.json` y lockfile sin cambios.
- Servicios: solo se reinició la vista previa propia `ronp-dev-studio-web-preview` (:8323) para servir cada build;
  para los grafos sintéticos se levantó un servidor de desarrollo temporal en :8329, ya detenido. Ninguna
  instalación, cambio de Nginx, puerto, base de datos u otro proyecto (§49).

## 44. Riesgos

- El contenido del caso puede necesitar correcciones del propietario antes de publicarse.
- Conexiones que saltan capas pueden pasar por detrás de un nodo (p. ej., Visitante → SPA detrás del proxy
  planificado). Se mitiga ocultando lo planificado.
- En CPU lentas (×4) el contenido del caso tarda: el fragmento de datos (≈64 kB) y el render de todas las
  secciones. La prerenderización prevista (D-02) lo resolvería.
- Chromium de Linux sin diccionarios de guiones: palabras largas se cortan sin guion.

## 45. Bloqueantes reales

Ninguno técnico. Para publicar: la autorización del contenido del caso y de sus evidencias.

## 46. Tareas no bloqueantes

- REF-027–032 para la comparación visual.
- Casos de estudio de los demás proyectos cuando su contenido esté autorizado.
- Datos estructurados (JSON-LD) al publicar (hoy las páginas son `noindex`).
- Rutear conexiones que saltan capas alrededor de los nodos.
- Pruebas en Safari / iOS y en un equipo con GPU.

## 47. Decisiones pendientes

- Aprobar o corregir el contenido del caso de RONP Dev Studio y autorizar sus evidencias.
- Confirmar el estado «Caso de estudio disponible» de RONP Dev Studio en la galería (hoy, solo en la vista
  previa).
- Si los proyectos sin caso deben mostrar la página parcial o solo la vista previa.

## 48. Recomendación concreta para continuar con P009

P009 (Experiencia profesional, formación y currículum descargable) puede reutilizar sin cambios:
- el patrón contenido tipado + proveedor + política (`verification`, `visible`, build pública);
- `SectionContainer`, la barra de secciones con anclas y los estados de carga, error y parcial;
- la línea de tiempo de `ProjectRoadmap` para la trayectoria.

Antes de empezar, se necesitan los datos marcados «Falta» en `pendientes-validacion.md`: experiencia,
formación, certificaciones y el CV en PDF (es/en). Sin ellos, P009 solo puede entregar la estructura con
estados vacíos explícitos.
