# P007 · Informe de cierre — Galería interactiva de proyectos (RONP Project Showcase)

**Estado: entregado, pendiente de aprobación del propietario.** Este informe no declara P007 aprobado. Los
casos de estudio de P008 **no** están hechos: la ruta `/proyectos/:slug` solo muestra un estado temporal
explícito.

Rama `feature/p007-proyectos` (creada desde `feature/p006-skills` 1b33181), commit local sin subir.

---

## 1. Resumen ejecutivo

La ruta `/proyectos` deja de ser provisional. En orden, contiene:

1. **Cabecera**: «Ideas convertidas en soluciones.», con indicadores calculados del catálogo (proyectos, categorías, tecnologías aplicadas).
2. **Proyectos destacados**: presentación de hasta 3 proyectos con navegación manual, sin reproducción automática.
3. **Galería**, que incluye:
   - buscador en vivo;
   - filtros combinados (O dentro de un grupo, Y entre grupos);
   - ordenamiento;
   - estado en la URL, compartible;
   - selector **Showcase / Ecosystem**;
   - tarjetas;
   - vista previa modal con galería multimedia.
4. **Matriz proyecto ↔ tecnología**.
5. **Invitación a contacto**.

**Catálogo de proyectos.** Es tipado y compartido (`features/projects`):
- la portada (FeaturedProjects) y Skills (Technology Universe) lo consumen como única fuente;
- las tecnologías de cada proyecto se toman del catálogo de P006 y no se duplican.

**Proyectos publicados en la vista previa.** Son 5: RONP Dev Studio, RONP Agent Center, RONP Gym, RONP Digital Task App y UNBROKEN QR Commerce (los dos últimos, agregados el 15 dic 2026 a pedido del propietario; UNBROKEN con la autorización del cliente que él comunicó).
- Todos están en `pending`: ninguno aparece en una publicación pública (`VITE_PUBLIC_RELEASE=true`), y en ese caso la build no incluye ni sus datos ni sus imágenes.
- RONP Smart Key y RONP Ecosystem quedan **fuera del paquete** hasta que el propietario lo autorice (§7, §8 y §40).

**Verificación:**

| Comprobación | Resultado |
|---|---|
| `scripts/verificar.sh` | EXIT=0 |
| Pruebas de frontend | 153/153 (34 nuevas) |
| Pruebas de backend | 20/20 |
| Chromium real | 35/35 comprobaciones (con 5 proyectos) |
| axe-core en navegador (con contraste) | 10 análisis, 0 infracciones |
| Desborde horizontal | 0 en 72 combinaciones (9 anchos × 2 temas × 2 idiomas × 2 vistas) |
| Consola | sin errores ni advertencias |
| Evidencias | 15 capturas reales |

**Problemas reales que encontró el navegador y se corrigieron** (§24 y §25):
- desborde a 1047 px en móvil;
- textos ocultos que escapaban de la tabla;
- casillas de filtro que no reflejaban el clic;
- foco que no volvía al cerrar la vista previa;
- etiqueta `robots` duplicada;
- galería que no escalaba con catálogos grandes.

**Limitación medida** (§25): en el Chromium sin GPU del Folio, desde el clic en un filtro hasta pintar pasan entre 200 y 280 ms (p50). Es el mismo entorno en el que P006 midió cuadros de unos 183 ms.

## 2. Estado inicial del repositorio

- Rama de partida: `feature/p006-skills`, en 1b33181, con P006 subido y CI verde (frontend y backend).
- Árbol limpio. Se creó `feature/p007-proyectos`.
- `/proyectos` y `/proyectos/:slug` eran páginas provisionales «En construcción» (P003).
- FeaturedProjects de la portada usaba una lista propia, `FEATURED_PROJECTS`.
- Skills tenía `PROJECT_PAGES` y un aviso de que las páginas de proyecto llegarían después.

## 3. Alcance implementado

**Página y rutas:**
- Página `/proyectos` completa, en ES/EN y con temas oscuro y claro.
- Ruta `/proyectos/:slug` preparada para P008:
  - estado temporal explícito y `noindex`;
  - slug inválido o inexistente → «Página no encontrada».

**Catálogo y datos:**
- Catálogo tipado con validación de integridad y seguridad de enlaces y medios.
- Proveedor `local | api` con estados de carga, error (con reintento) y vacío.
- Política de publicación de P005/P006 extendida a proyectos, medios y enlaces.

**Integraciones:**
- La portada consume el catálogo compartido.
- Integración en ambos sentidos con Technology Universe (§17).

**Rendimiento:**
- Catálogo sintético **solo de desarrollo** (`/proyectos?bench=N`).
- Carga progresiva de la galería en tandas de 24.

**Fuera de alcance:**
- Los casos de estudio (P008).
- La API real de proyectos (P012).
- Videos: no hay ninguno autorizado. El componente los admite, pero no se publica ninguno.

## 4. Referencias visuales analizadas

| Referencia | Estado |
|---|---|
| Infografía adjunta al prompt | Analizada como **propuesta conceptual**. Se tomaron de ella: la estructura cabecera → destacados → galería con filtros, las tarjetas con imagen, estado y tecnologías, la vista de ecosistema y la adaptación a móvil. No se usó como fondo ni como imagen. |
| REF-022 a REF-026 | **No se recibieron como archivos.** No se afirma haberlas analizado. |
| REF-001 a REF-021 | Se mantuvieron sus decisiones: logo intacto, Deep Ocean / Clear Ocean, layout de P003, cabecera de P006. |

## 5. Componentes desarrollados

**Página y rutas:**
- `ProjectsPage`, con su versión diferida (`.lazy`).
- `ProjectDetailPage`, la ruta temporal para P008.

**Cabecera y destacados:**
- `ProjectsHero`.
- `FeaturedShowcase`, un carrusel accesible.

**Galería:**
- `ProjectGallery`, con carga progresiva y su esqueleto.
- `ProjectCard`, con su esqueleto.
- `ProjectEmptyState`.
- `ProjectSearch`.
- `ProjectFilters`: categorías, panel plegable, orden y chips activos.
- `ProjectViewSwitcher`.

**Vista previa y medios:**
- `ProjectPreview`, el diálogo modal.
- `ProjectMediaGallery`.
- `ProjectVisual`: captura real o composición de marca rotulada.
- `ProjectStatus`.
- `ProjectTechnologyStack`.
- `Highlight`.

**Ecosistema y matriz:**
- `ProjectEcosystem`, en un fragmento diferido.
- `ProjectTechnologyMatrix`.

**Lógica:**
- `useProjectCatalog`.
- `useProjectGallery`: estado en la URL.
- `lib/filtering`, `lib/ecosystem` y `lib/branding`.
- `services/projectCatalog`: validación y resolución.
- `services/projectContentProvider`.

## 6. Catálogo de proyectos

**Modelo** (`types/project.types.ts`):
- `Project`, `ProjectMedia`, `ProjectRelationship`, `ProjectFamily`, `ProjectCategory`, `ProjectLink`, `ProjectBranding` y `ProjectCatalogSource`;
- vistas resueltas `ProjectView` y `ProjectCatalog`.

**Datos:**
- **10 categorías**;
- **1 familia** («Proyectos propios»);
- **0 relaciones** entre proyectos (no hay ninguna confirmada);
- **4 medios**;
- **3 proyectos**.

**Validación** (`validateProjectCatalog`) detecta:
- ids o slugs duplicados o inválidos;
- categorías, familias, medios, proyectos o tecnologías inexistentes;
- medios de otro proyecto;
- autorrelaciones;
- enlaces inseguros: solo se admite https, sin credenciales, sin puerto y sin hosts internos (localhost, 10/8, 172.16/12, 192.168/16, 100.64/10, `.local`, `.lan`, `.internal`, `.ts.net`);
- medios de origen externo;
- proyectos privados;
- destacados sin orden.

## 7. Proyectos autorizados

Ninguno está aprobado todavía. Los cinco incluidos son los que el prompt permite mostrar o los que el propietario pidió agregar, con datos comprobados en sus repositorios en el Folio (solo lectura). Todos tienen `verification: pending` y `publicationStatus: inReview`:

| Proyecto | Desarrollo | Despliegue | Identidad | Fuente de los datos |
|---|---|---|---|---|
| RONP Dev Studio | En desarrollo | Vista previa privada | isotipo RONP, `#06D5F5 → #123BBF` | este repositorio |
| RONP Agent Center | En desarrollo | Uso interno | monograma AC, `#14D1E5 → #9A80F0` sobre `#0B1020` (colores de su propia interfaz) | registros del proyecto |
| RONP Gym | En desarrollo («fundación técnica») | Sin desplegar | monograma GY, `#1649D8 → #00AFDC` (colores de su marca) | su repositorio y su `avance.json` |
| RONP Digital Task App | En desarrollo (su certificación: «aún no apta» para producción) | Uso interno | monograma TA, `#F0063C → #A010D8` sobre `#1E033C` (colores de su ícono) | su repositorio (solo lectura) |
| UNBROKEN QR Commerce | En desarrollo (cierre funcional de Fase 1) | En pruebas (entorno interno sin datos reales) | monograma UB, plateado `#E2E6EA → #565D67` sobre `#111111` (colores de la marca del cliente) | su repositorio, README y PLANIFICACION (solo lectura) |

**RONP Agent Center.** No se afirma que todos los agentes ni las integraciones estén operativos.

**Prototipos visuales de RONP Agent Center y RONP Gym (15 dic 2026, a pedido del propietario):**
- Ambos siguen **en desarrollo** (estado visible en tarjeta, vista previa y ficha). Para mostrar cómo se proyectan, cada uno tiene 2 imágenes de tipo `visualPrototype`, rotuladas «Prototipo visual» en la interfaz y con la franja «Prototipo visual · datos de ejemplo · no es el producto final» dentro de la propia imagen: nunca se presentan como capturas.
- Son maquetas HTML propias renderizadas en Chromium (no fotos ni capturas de terceros), con las fuentes del portafolio y los colores de cada proyecto, y datos de ejemplo («Socia de ejemplo», «Agente de ejemplo»). No muestran cifras reales, cuotas, configuración ni nombres de agentes internos; los contadores del Atlas muestran «—».
- **RONP Gym** (paleta Deep Ocean de su repositorio, `#081321`/`#1649D8`/`#00AFDC`): panel Gym Admin («Hoy en el gimnasio», secciones de su mapa de pantallas P006 §13) y reserva de puesto en una sala de cycling con entrada por QR desde Gym Mobile (§14–§15). No se usaron sus capturas existentes: muestran la marca «RONP Ecosystem» (sin autorización) y pantallas vacías «Sección planificada».
- **RONP Agent Center** (`#14D1E5 → #9A80F0` sobre `#0B1020`): vista «Atlas de agentes» según su guía de adaptación RONP (motor de políticas, decisiones permitidas/en espera/detenidas, «¿por qué espera este agente?») y coordinación multiagente (tareas por agente, entregas y aprobación humana, costo adicional $0). La imagen de referencia de terceros de esa guía **no** se copió.
- Excluidos de la build pública como el resto del contenido pendiente. Evidencia: `prototypes-gallery.png`.

**RONP Digital Task App.** Sin enlaces: el repositorio es privado y su demostración está en la red privada del propietario (no se publica ninguna dirección). **Capturas (15 dic 2026):** 2 capturas reales de su versión web en el Folio usando su propio «modo demostración» (usuario ficticio, datos solo en el navegador; se comprobó que no hubo ninguna llamada a la API): lista de tareas y detalle a tamaño de teléfono (390 px), y la pantalla de inicio de sesión. El propietario autorizó crear un usuario de demostración, pero no hizo falta: no se creó ninguna cuenta ni se escribió en su base de datos. La portada no se usó porque su saludo lleva un emoji y el Folio no tiene fuente de emoji (no se instaló nada). Evidencia: `task-app-card.png`.

**UNBROKEN QR Commerce:**
- Publicado con su nombre comercial y detalles por autorización del cliente, comunicada por el propietario.
- Familia propia: «Clientes» (no se presenta como producto propio ni como parte de RONP Ecosystem).
- Los pagos se describen como **simulados**: no se afirma que Mercado Pago esté integrado en producción (su validación en sandbox está pendiente).
- Sin enlaces, datos de clientes, RUT ni direcciones.
- **Capturas (ajuste del 15 dic 2026):** 3 capturas reales tomadas de su manual de usuario (`docs/user-manual/capturas`, 12 dic 2026), del software implementado en su entorno de PRUEBA con datos sintéticos: dashboard, catálogo de productos y compra desde el móvil (dos pantallas reales lado a lado, pago simulado). Se descartaron las de `docs/ui-ux/capturas` (prototipo de diseño de P003: «logo provisional», «vista de diseño, no escaneable» y nombres ficticios de personas) y la del detalle del QR (muestra una dirección `localhost`). WebP 1280×800 y 640×400; `publicationAuthorized: false` y excluidas de la build pública como las de Dev Studio. Evidencias: `unbroken-card.png`, `unbroken-detail.png`, `unbroken-preview.png`.

**RONP Gym:**
- Tecnologías implementadas: Java, Spring Boot, Maven, monolito modular, React, TypeScript, Vite y Git.
- Por confirmar: arquitectura hexagonal y APIs REST.
- Planificadas: React Native (CLI), PostgreSQL y MariaDB.

**Lo que no se publica:**
- porcentajes de avance;
- fechas, porque no hay fechas verificadas y por eso no se ofrece ordenar por actualización;
- clientes, precios y valoraciones.

## 8. Proyectos pendientes de validación

| Proyecto | Situación |
|---|---|
| UNBROKEN QR Commerce | **Incluido** (15 dic 2026) con la autorización del cliente comunicada por el propietario: nombre, detalles e imágenes (3 capturas reales del entorno de prueba). Textos y capturas en `pending`. |
| RONP Smart Key | Excluido: no hay datos confirmados ni autorización. No se afirma compatibilidad con cerraduras. |
| RONP Ecosystem | Excluido: no hay autorización. Hallazgo relevante: el repositorio de RONP Gym es en realidad el monorepo «RONP Ecosystem», y Gym es su producto prioritario. No se afirma que Agent Center, Smart Key ni UNBROKEN formen parte técnica de él. Ver §40. |

Además, **todo** lo que se muestra de los 5 proyectos está en `pending` (textos, estados, tecnologías, capturas y el enlace al repositorio). Está registrado en `docs/content/pendientes-validacion.md`.

## 9. Clasificación y estados

**Categorías.** Hay 10: SaaS, aplicaciones web, aplicaciones móviles, inteligencia artificial, automatización, IoT y hardware, infraestructura, comercio digital, herramientas de desarrollo y experimental.
- Los filtros solo muestran las que tienen proyectos.
- Un proyecto puede tener varias.

**Estados.** Son tres dimensiones separadas:
- **Desarrollo**: concepto, planificación, prototipo, en desarrollo, beta, producción, mantenimiento, archivado o «por confirmar».
- **Despliegue**: sin desplegar, vista previa privada, uso interno, pruebas, producción o «por confirmar».
- **Publicación**: borrador, en revisión, publicado o archivado. Solo «publicado» y aprobado llega a una publicación pública.

**Cómo se muestran.** Siempre con icono y texto, con la dimensión indicada para lectores de pantalla («Desarrollo: En desarrollo»). Nunca solo con color.

**Tipo de producto.** Hay 6 tipos (plataforma web, SaaS, app móvil, sistema de IA, herramienta de desarrollo, solución IoT), y es filtrable.

## 10. Presentación de proyectos destacados

**Qué muestra.** `FeaturedShowcase` presenta 1 a 3 proyectos según `featuredOrder`, con:
- las categorías;
- el nombre en grande;
- la propuesta de valor y la descripción;
- los estados y las tecnologías principales;
- las acciones «Vista previa» y «Ver proyecto». «Ver demo» solo aparece si existe una demo válida; hoy no hay ninguna.
- la imagen del proyecto o su composición de marca.

**Navegación:**
- solo manual: botones, puntos con nombre, flechas del teclado y deslizamiento táctil;
- **sin reproducción automática**, comprobado en el navegador: tras 6 s sigue en la misma diapositiva;
- posición «01 / 03» y anuncio `aria-live`.

**Carga.** Solo se monta la diapositiva activa, así que las imágenes de las demás no se descargan.

## 11. Galería

**Cuadrícula:**
- de 1 a 3 columnas: `auto-fill` con mínimo de 19 rem, y 3 columnas fijas desde 1280 px;
- el DOM sigue el orden visual;
- aparición escalonada, que se desactiva con movimiento reducido.

**Tarjeta.** Es un `<article>` con:
- la imagen o la composición de marca, con el rótulo «Captura real» o «Composición de marca»;
- las categorías y la insignia «Destacado»;
- el nombre, que es un botón dentro del `h3` que abre la vista previa y cuya área se extiende a toda la tarjeta;
- la descripción, con las coincidencias de la búsqueda resaltadas (`<mark>`);
- los estados;
- hasta 4 tecnologías y «+N». Una consulta de contenedor oculta una más en tarjetas estrechas.
- «Vista previa» y el enlace «Ver proyecto», aparte.

No hay controles anidados (comprobado en las pruebas).

**Estados de la tarjeta.** Están contemplados: normal, hover, foco visible, activo, carga (esqueleto), sin imagen e imagen que no carga. En este último caso se muestra la composición con el rótulo «Imagen no disponible».

**Carga progresiva.** Se muestran 24 tarjetas y un botón «Mostrar N proyectos más». Al pulsarlo, el foco pasa a la primera tarjeta nueva. Al cambiar la búsqueda, los filtros o el orden se vuelve a la primera tanda.

**Estados de la galería.** Hay estado vacío («Sin coincidencias», con la acción de limpiar), error con reintento y carga.

## 12. Vistas previas

**Apertura.** `ProjectPreview` se abre desde la tarjeta, desde los destacados, desde el ecosistema o desde la URL (`?proyecto=slug`, compartible).

**Comportamiento del diálogo:**
- es un diálogo modal (`role="dialog"`, `aria-modal`, con nombre) en un portal;
- el resto de la página queda `inert` y el desplazamiento se bloquea;
- el foco entra al título y no sale con Tab (comprobado con 40 tabulaciones);
- se cierra con Escape, con el botón y con un clic fuera;
- el foco vuelve al elemento que la abrió (comprobado en las pruebas y en Chromium);
- en móvil ocupa la pantalla completa (comprobado: 390 × 844).

**Contenido:**
- la galería multimedia;
- la propuesta, la descripción y el estado real;
- las tecnologías agrupadas por estado, cada una enlazada a su detalle en Skills;
- los enlaces externos solo si existen y son seguros (`noopener noreferrer`, con el aviso «se abre en otra pestaña»);
- el aviso de que el caso de estudio está en preparación;
- «Ver proyecto»;
- «Proyecto anterior / siguiente», dentro de los resultados visibles.

## 13. Recursos multimedia

**Capturas reales de RONP Dev Studio.** Son 4, en WebP:

| Captura | 1440 × 900 | 720 × 450 |
|---|---|---|
| Portada oscura | 60 kB | 22 kB |
| Technology Universe | 65 kB | 22 kB |
| Sobre mí | 66 kB | 26 kB |
| Portada clara | 65 kB | 23 kB |

- Se generaron desde evidencias reales de P004, P005 y P006. Revisé cada imagen antes de incluirla: no contienen URLs, IPs ni datos privados.
- Están marcadas `publicationAuthorized: false`.

**Agent Center y Gym.** No tienen capturas autorizadas. Se muestra una **composición de marca** con monograma y degradado, rotulada como tal, de modo que nunca pasa por una captura.

**Galería (`ProjectMediaGallery`):**
- anterior y siguiente; en los extremos la flecha desaparece;
- posición «Imagen n de N» (`aria-live`);
- miniaturas con `aria-current`;
- teclado: flechas, Inicio y Fin; también deslizamiento táctil;
- **vista ampliada**: Escape cierra primero la vista ampliada y luego el diálogo;
- texto alternativo y leyenda en ES/EN.

**Video.** Está soportado con `preload="none"`, controles y sin reproducción automática. **No se probó con un video real** porque no hay ninguno autorizado.

**Exclusión en la build pública.** Las capturas se importan como módulos desde `data/projectMedia.captures.ts`. En una publicación pública, `vite.config.ts` reemplaza ese módulo por una lista vacía. Comprobado: la build pública tiene **0 archivos `.webp`** y ninguna referencia a ellos.

## 14. Buscador y filtros

**Buscador:**
- en vivo, sin llamadas a la red (comprobado);
- no distingue acentos ni mayúsculas;
- busca en nombre, propuesta, descripción, categorías, tipo, tecnologías y etiquetas;
- Escape limpia, y el botón «Limpiar» devuelve el foco al campo;
- máximo de 80 caracteres.

**Filtros:**
- **Categorías**: botones `aria-pressed` siempre visibles, con su conteo. «Todos» quita el filtro.
- **Panel «Filtros»** (plegado por defecto, se abre si la URL trae filtros), con:
  - tecnología;
  - estado de desarrollo;
  - tipo de producto;
  - disponibilidad: destacados; «con demo» y «con caso de estudio» aparecen solo cuando existan.
- **Reglas**: dentro de un grupo, O; entre grupos, Y. Lo explica un texto visible y lo comprueban las pruebas.
- **Chips** de filtros activos, que se pueden quitar.
- Conteo «n de N proyectos» en una región `role="status"`.

**Estado en la URL.** Parámetros `q`, `categoria`, `tecnologia`, `estado`, `tipo`, `demo`, `caso`, `destacados`, `orden`, `vista` y `proyecto`:
- se reemplaza la entrada del historial, sin saltos de desplazamiento;
- se valida contra el catálogo: un valor desconocido o malicioso se descarta;
- se conserva al cambiar de idioma.

## 15. Ordenamiento

- Relevancia (por defecto), destacados primero y nombre (A–Z).
- **Por actualización: no se ofrece**, porque no hay fechas verificadas y no se inventan. El código lo habilita solo si **todos** los proyectos tienen fecha.

## 16. Vista Ecosystem

**Contenido.** No hay relaciones confirmadas entre proyectos, así que no se inventan conexiones. Lo dice un aviso visible: «No hay relaciones directas confirmadas…». La vista muestra:
- las **familias** «Proyectos propios» y «Clientes», cada una en un tramo continuo (dentro de ella, el proyecto que más comparte va al centro);
- las **tecnologías compartidas**, calculadas a partir de los usos de P006.
  - Trazo continuo: implementada en el proyecto.
  - Trazo discontinuo: planificada o por confirmar.
  - Leyenda con nombre, no solo color.

**Interacción:**
- los nodos de proyecto y de tecnología son botones (`aria-pressed`);
- el hover o el foco atenúan lo no relacionado;
- un panel lateral muestra el detalle: «Vista previa» o «Ver en Technology Universe»;
- Escape limpia la selección.

**Accesibilidad y adaptación:**
- versión en texto (`<details>`);
- en móvil (< 640 px), lista simplificada;
- los filtros también aplican: con un solo proyecto se explica que hacen falta dos.

**Carga y comprobaciones:**
- se descarga en un fragmento aparte (10,5 kB, 3,5 kB gzip) solo al elegir la vista;
- con 5 proyectos hay 21 tecnologías compartidas: el escenario dibuja solo las que caben sin montarse (hasta 3 filas, según el ancho real medido con `ResizeObserver`), ordenadas por cuántos proyectos las comparten; el resto se anuncia («Y N tecnologías compartidas más…») y está completo en la versión en texto y en el panel lateral;
- sin nodos superpuestos ni cortados a 1024, 1280, 1440 y 1920 px, en ambos temas (comprobado).

## 17. Integración con Technology Universe

**Una sola fuente.** `TECHNOLOGY_PROJECTS` (P006) ahora **se deriva** del catálogo de proyectos.

**De Skills a Proyectos:**
- el detalle de una tecnología enlaza «Ver proyectos con X» → `/proyectos?tecnologia=X#galeria`;
- cada proyecto enlaza a su vista previa (`/proyectos?proyecto=slug`);
- «Aplicación en proyectos» también enlaza a la vista previa.

**De Proyectos a Skills.** Las tecnologías de la vista previa, la matriz y el ecosistema enlazan a `/skills?tecnologia=X#universo`. Skills abre esa tecnología seleccionada, con su especialidad expandida, al cargar (comprobado en Chromium y en pruebas).

## 18. Integración con Home

- `FeaturedProjects` de la portada consume `localFeaturedProjects` del catálogo compartido.
- Muestra los mismos 3 destacados, en el mismo orden.
- Cada proyecto conserva su degradado, y Dev Studio usa el isotipo.
- La etiqueta «Pendiente» aparece solo si el proyecto está pendiente.
- La lista propia `FEATURED_PROJECTS` se eliminó.
- En una publicación pública la sección queda vacía, como se espera (comprobado en las pruebas).

## 19. Rutas preparadas para P008

**Qué muestra `/proyectos/:slug`:**
- el regreso a la galería;
- el nombre (`h1`), el resumen real, el estado y la imagen o composición;
- el aviso «Caso de estudio en preparación»;
- el enlace «Abrir vista previa».

**Indexación.** Se aplica `noindex` sin duplicar la etiqueta. Si el documento ya trae `robots` (vista previa privada), se le asegura `noindex` y se restaura al salir.

**Título.** `{nombre} | Proyectos | RONP Dev Studio`.

**Slug inválido.** Lleva a 404.

No se simula un caso de estudio.

## 20. Modo oscuro

- Deep Ocean.
- Superficies y bordes con los tokens de P001.
- Cada proyecto conserva su propio degradado y acento (variables `--project-*`); no se recolorea.
- Evidencias: `showcase-desktop-dark`, `project-preview-dark`, `ecosystem-dark`.

## 21. Modo claro

- Clear Ocean, con los mismos componentes y tokens.
- Contraste verificado por axe en navegador en la página, la vista previa y el ecosistema.
- Evidencias: `showcase-desktop-light`, `project-preview-light`, `ecosystem-light`, `showcase-mobile-light`.

## 22. Internacionalización

- Bloque `projects` completo en `es` y `en`: textos, estados, categorías, tipos, avisos y plurales («1 activo» / «2 activos»).
- Los nombres comerciales no se traducen.
- Cambiar de idioma conserva los filtros de la URL (probado).
- Se corrigió de paso el plural «1 activos» del contador de filtros de Skills (P006).

## 23. Adaptación responsive

- **Anchos comprobados**: 2560, 1920, 1440, 1280, 1024, 768, 430, 390 y 320, en ambos temas, ambos idiomas y ambas vistas. Resultado: **0 desbordes en 72 combinaciones**. Móvil horizontal (844 × 390): sin desborde.
- **Móvil**:
  - tarjetas a ancho completo;
  - categorías en una tira desplazable;
  - vista previa a pantalla completa;
  - ecosistema como lista.
- **Corrección real**: a 390 px la página medía 1047 px. Las grillas sin columnas definidas crecían hasta el ancho mínimo de la cuadrícula de tarjetas y de la tira de categorías. Ahora usan `minmax(0, 1fr)` y `min-width: 0`.

## 24. Accesibilidad

**axe-core:**
- en Chromium, con reglas WCAG 2.0, 2.1 y 2.2 AA y contraste: **10 análisis, 0 infracciones** (página, vista previa y ecosistema en ambos temas; filtros abiertos; móvil; vista previa móvil; ruta temporal);
- en jsdom, sin contraste y con `label-content-name-mismatch`: 0.

**Teclado:**
- Tab en orden lógico;
- carrusel con flechas;
- galería multimedia con flechas, Inicio y Fin;
- diálogo con foco atrapado, Escape y foco devuelto;
- ecosistema con Escape.

**Lectores de pantalla:**
- estados con texto;
- `aria-live` en el carrusel, la posición de la imagen, el conteo y el panel del ecosistema;
- `aria-pressed` y `aria-expanded`;
- tabla con `caption` y encabezados `scope`.

**Movimiento reducido.** Comprobado: 0 elementos animados en la galería y el carrusel.

**Correcciones reales:**

| Problema | Corrección |
|---|---|
| Infracciones `landmark-*`: el diálogo usaba `<header>` y `<footer>` | contenedores neutros |
| El foco no volvía a la tarjeta: se intentaba devolver antes de quitar `inert` | ahora se devuelve al desmontar el diálogo |
| Las casillas de filtro no reflejaban el clic | la navegación con `flushSync` requería `RouterProvider` de `react-router/dom` |

## 25. Rendimiento

**Entorno:** Chromium headless **sin GPU** del Folio, con 4 CPU modestas. Las cifras **no representan un equipo con GPU**. Build de producción servida por la vista previa (:8323).

**Build (fragmentos de P007):**

| Fragmento | Tamaño | gzip |
|---|---|---|
| `ProjectsPage` (diferido) | 40,1 kB | 11,8 kB |
| CSS de `ProjectsPage` | 26,9 kB | 5,2 kB |
| `ProjectEcosystem` (solo con la vista Ecosystem) | 10,5 kB | 3,5 kB |
| `useProjectCatalog` (compartido) | 7,4 kB | 3,0 kB |
| `ProjectDetailPage` | 3,5 kB | 1,5 kB |
| JS principal | 483,6 kB | 161,9 kB |

El JS principal sumó +9 kB gzip respecto de P006 (+1,5 kB más con los textos de Digital Task App y UNBROKEN). Corresponde a los textos es/en de proyectos y al catálogo compartido, que usa la portada. `SkillsPage` bajó de 23,4 a 12,7 kB gzip porque el catálogo tecnológico pasó a un fragmento compartido.

**Imágenes:** la carga inicial de `/proyectos` descarga **una sola imagen**, la miniatura de 720 px de 21,7 kB. El resto es diferido.

**Carga directa de `/proyectos`:**

| Condición | LCP | CLS |
|---|---|---|
| Sin limitación | 1,5 a 2,2 s (5 corridas con 3 proyectos); con 5 proyectos, 1,8 y 2,2 s | 0,0002 |
| CPU ×4 | no registrado por el observador (no se inventa) | — |

**Filtrar (clic → cuadro pintado), 6 repeticiones:**

| Condición | Tiempos |
|---|---|
| Sin limitación | 152–342 ms (p50 entre 215 y 280 ms según la corrida; 2 corridas); con 5 proyectos, 164–495 ms |
| CPU ×4 | 480–944 ms; con 5 proyectos, 536–1473 ms |

El perfil atribuye la mayor parte al diseño y pintado nativo del entorno sin GPU (diseño de unos 30–100 ms por cuadro) y unos 40 ms a JS. Se memoizaron los destacados, la matriz y las tarjetas, sin cambio apreciable.

**Catálogo sintético** (solo desarrollo, `?bench=N`, servidor de desarrollo **sin minificar**). Búsqueda hasta pintar:

| Proyectos | Sin carga progresiva | Con carga progresiva (24) |
|---|---|---|
| 25 | 0,35–0,94 s | 0,43–1,2 s |
| 100 | 0,44–3,4 s | 0,43–1,7 s |
| 500 | 0,89–7,9 s | 0,43–1,6 s |

La carga progresiva se añadió por esta medición. La lógica pura de filtrado de 500 proyectos tarda menos de 100 ms (prueba unitaria).

**Consola:** sin errores ni advertencias en todo el recorrido.

**Correcciones reales de rendimiento y estabilidad:**
- carga progresiva;
- `position: relative` en el contenedor desplazable de la matriz: los textos ocultos ensanchaban la página a 537 px en móvil.

## 26. Evidencias visuales

Las capturas están en `docs/design/evidence/P007/`. Son reales: Chromium sobre la build de producción.

**Página y destacados:**
- `showcase-desktop-dark.png` y `showcase-desktop-light.png`;
- `showcase-tablet.png` (768 px);
- `showcase-mobile-dark.png` y `showcase-mobile-light.png` (390 px);
- `featured-project.png`.

**Tarjeta y vista previa:**
- `project-card.png`;
- `project-preview-dark.png` y `project-preview-light.png`;
- `project-media-gallery.png` (vista ampliada).

**Búsqueda y filtros:**
- `project-search.png`;
- `project-filters.png`.

**Ecosistema e integración:**
- `ecosystem-dark.png` y `ecosystem-light.png`;
- `technology-integration.png` (Skills con «Ver proyectos con Spring Boot»).

**Datos crudos:** `resultados-navegador.json` (comprobaciones, axe, desbordes, rendimiento) y `bench-sintetico.json`.

Las imágenes **dentro** de las capturas de Dev Studio son capturas reales del propio portafolio. Las de Agent Center y Gym son composiciones de marca rotuladas.

## 27. Comparación con referencias

**Respecto de la infografía conceptual, se mantiene:**
- la estructura cabecera → destacados → galería → ecosistema;
- las tarjetas con imagen, estado y tecnologías;
- los filtros por categoría como píldoras;
- la vista previa con galería;
- la adaptación a móvil.

**Diferencias deliberadas:**
- sin cifras ni porcentajes inventados;
- sin conexiones entre proyectos no confirmadas (el ecosistema se une por tecnologías);
- sin capturas falsas (composición de marca rotulada);
- no se muestran proyectos sin autorización.

REF-022 a REF-026 no estaban disponibles, así que no se comparó con ellas.

## 28. Pruebas ejecutadas y resultados

**`tests/unit/projects.test.tsx`: 33 pruebas, todas pasan.**

**Modelo:**
- integridad del catálogo y lo que detecta la validación;
- URLs seguras;
- ausencia de proyectos excluidos, IPs, nombres internos y tokens;
- política de publicación pública (pendientes, borradores, archivados, medios sin autorización, datos sintéticos);
- fuente única para Skills y la portada;
- tecnologías y estados desde P006.

**Lógica:**
- búsqueda sin acentos;
- O/Y entre filtros;
- orden;
- opciones solo con datos reales;
- URL de ida y vuelta, con valores hostiles descartados;
- 500 proyectos sintéticos en menos de 100 ms;
- ecosistema: aristas solo de usos reales, determinista.

**Página:**
- título, descripción y orden de los `h2`;
- indicadores calculados;
- carrusel manual sin reproducción automática;
- tarjetas: imagen liviana, composición, imagen que falla y controles no anidados;
- búsqueda sin red;
- filtros combinados, chips y orden;
- URL compartida e idioma;
- vista previa: foco, inercia, galería multimedia, enlaces, Escape y foco devuelto;
- Tab atrapado;
- Ecosystem;
- ruta de P008;
- inglés;
- axe ×3.

**Integración:**
- Skills ↔ Proyectos;
- `?tecnologia=`;
- error de API sin caer a datos locales, con reintento;
- estado vacío;
- carga progresiva con foco.

**Chromium real:** 35/35 comprobaciones (incluye ecosistema sin solapes ni nodos cortados a 1024, 1280 y 1920 px en ambos temas) (lista en `resultados-navegador.json`).

## 29. Pruebas de regresión

**Suite completa:** 152/152 pruebas de frontend (P003–P007) y 20/20 de backend.

**Pruebas de P003–P006 ajustadas a cambios reales:**
- la portada ahora espera los 3 destacados del catálogo;
- el *mock* del proveedor de la portada se actualizó;
- las pruebas del layout que usaban el marcador `/proyectos` ahora usan `/experiencia` (sigue provisional) y comprueban la ruta temporal y el 404.

**Skills:**
- la selección inicial por `?tecnologia=` es nueva y está probada;
- se corrigió el plural del contador.

## 30. Resultado de lint

`npx eslint src tests vite.config.ts` (strictTypeChecked, react-hooks 7, react-refresh): **0 problemas**.

## 31. Resultado de TypeScript check

`npx tsc -p tsconfig.json --noEmit`: **0 errores**.

## 32. Resultado del build

| Build | Resultado |
|---|---|
| `npm run build` | correcta, en unos 3 s |
| Build pública (`VITE_PUBLIC_RELEASE=true`) | correcta |

En la build pública, el contenido pendiente no está en el paquete:
- 0 imágenes `.webp`;
- 0 menciones de «RONP Gym» y «ronp-gym»;
- 0 referencias a capturas.

Las 6 menciones de «RONP Agent Center» que quedan provienen de los textos del catálogo tecnológico de P006, que se filtra en tiempo de ejecución. Ver §37.

`scripts/verificar.sh`: **EXIT=0**.

## 33. Dependencias incorporadas

Ninguna. Los iconos usados de lucide-react, que ya estaba incorporado, se importan de forma selectiva.

## 34. Inventario de licencias

Sin cambios.
- Las capturas WebP son obra propia: capturas del propio portafolio.
- Los monogramas y degradados son composición propia.
- No se usan marcas de terceros.

## 35. Archivos creados o modificados

**Creados:**

`frontend/src/features/projects/`:
- tipos, datos, servicios, hooks, `lib/` y `dev/syntheticProjects.ts`;
- 16 componentes (15 con su CSS, más `Highlight.tsx`);
- `ProjectsPage` y `ProjectDetailPage`;
- `media/ronp-dev-studio/*.webp` (8 archivos);
- `data/projectMedia.captures.ts`.

Otros:
- `frontend/src/utils/text.ts`;
- `frontend/tests/unit/projects.test.tsx`;
- `docs/prompts/P007/` (P007.md y este informe);
- `docs/design/evidence/P007/` (15 PNG y 2 JSON).

**Modificados:**

| Área | Archivos |
|---|---|
| Configuración y rutas | `vite.config.ts` (exclusión de contenido pendiente), `app/AppShell.tsx` (`RouterProvider` de `react-router/dom`), `app/router/routes.tsx`, `features/sections/sections.lazy.tsx` |
| Portada | `home.types.ts`, `featuredProjects.ts`, `homeContent.ts`, `homeContentProvider.ts`, `FeaturedProjects.tsx` y su `.module.css` |
| Skills | `TechnologyDetailPanel` (`.tsx` y `.module.css`), `TechnologyExplorer.tsx`, `ProjectApplications.tsx`, `SkillsSections.module.css`, `useSkillsExplorer.ts`, `lib/filtering.ts` |
| Catálogo tecnológico | `technology/data/technologyProjects.ts` |
| Textos | `i18n/locales/{es,en}/common.ts` |
| Pruebas | `tests/renderApp.tsx`, `tests/setup.ts`, `home.test.tsx`, `home-content.test.tsx`, `layout.test.tsx` |
| Documentación | `README.md`, `CHANGELOG.md`, `docs/architecture/FRONTEND_ARCHITECTURE.md`, `docs/content/pendientes-validacion.md` |

## 36. Estado de Git

- Rama `feature/p007-proyectos`, un commit local sobre 1b33181.
- **Sin push**: se sube solo con autorización expresa.
- Árbol limpio tras el commit.

## 37. Riesgos

- **Rendimiento en el entorno sin GPU.** Filtrar tarda entre 200 y 280 ms hasta pintar. En equipos reales debería ser menor, pero no está medido. Mitigación prevista: el prerender (P017) y la medición en un equipo con GPU.
- **Textos de P006 en el paquete.** El catálogo tecnológico de P006 incluye textos que mencionan «RONP Agent Center» y se filtran en tiempo de ejecución, no en la compilación. No es información privada, pero si se decidiera no mostrar Agent Center, esos textos seguirían en el JS público. La solución es aplicar a P006 la misma exclusión en compilación que tiene P007.
- **Video sin probar.** El soporte de video no se ha probado con un archivo real.
- **Ecosistema con muchos proyectos.** La disposición está pensada para pocos proyectos. Con 6 o más habrá que revisarla (con 3 no hay superposición).
- **Enlace al repositorio.** El repositorio de GitHub es público, pero su publicación como enlace del portafolio está pendiente de confirmación.

## 38. Bloqueantes reales

Ninguno para continuar con P008.

## 39. Tareas no bloqueantes

- Medir en un equipo con GPU, y medir el LCP con CPU ×4 por otro método.
- Probar el video cuando exista uno autorizado.
- Aplicar la exclusión en compilación al catálogo tecnológico de P006.
- Si aparecen fechas verificadas, habilitar el orden por actualización.

## 40. Decisiones pendientes

1. **Aprobar o corregir los textos, estados y tecnologías** de RONP Dev Studio, RONP Agent Center, RONP Gym, RONP Digital Task App y UNBROKEN QR Commerce.
2. **Autorizar la publicación** de las 4 capturas de RONP Dev Studio y del enlace a su repositorio.
3. **UNBROKEN QR Commerce**: incluido con autorización y 3 capturas del entorno de prueba; falta aprobar las capturas elegidas y decidir si se destaca.
4. **RONP Smart Key**: datos y autorización.
5. **RONP Ecosystem**: si se presenta como proyecto propio. El repositorio de RONP Gym es el monorepo «RONP Ecosystem», con Gym como producto prioritario. Hay que confirmar si debe mostrarse como familia o relación (Gym → Ecosystem) y qué otros productos la integran. Hoy no se afirma ninguna relación.
6. **Prototipos de Agent Center y Gym**: aprobar o corregir las 4 maquetas. **Digital Task App**: aprobar sus 2 capturas (modo demostración) y decidir si se destaca.
7. **Las referencias REF-022 a REF-026**, si existen como archivos.

## 41. Recomendación concreta para continuar con P008

Construir los casos de estudio sobre la ruta ya preparada `/proyectos/:slug` (`ProjectDetailPage`):

1. **Contrato.** Agregar al catálogo un contrato `ProjectCaseStudy` con: problema, contexto, decisiones, arquitectura, resultados verificables y galería. Reutilizar `ProjectMedia` y la política de publicación.
2. **Primer caso.** Empezar por RONP Dev Studio: es el único con datos y capturas propias comprobables.
3. **Agent Center y Gym.** Solo cuando el propietario apruebe sus textos y medios (§40).
4. **Al publicar un caso:**
   - quitar `noindex` solo en él;
   - cambiar `caseStudyStatus` a `published`, lo que activa el filtro «Con caso de estudio» sin cambios de código.
5. **Antes de P008**, conviene resolver las decisiones 1, 2 y 5 de §40.
