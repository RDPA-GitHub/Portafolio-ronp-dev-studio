# P005 — Informe de cierre · Sobre mí, perfil y trayectoria profesional

> Estado: **entregado, pendiente de aprobación del propietario.** Este informe no declara P005 aprobado
> ni da por terminados módulos posteriores.

## 1. Resumen ejecutivo

`/sobre-mi` (y `/en/sobre-mi`) deja de ser una página provisional y pasa a ser la página real «Sobre mí».
Tiene diez bloques: cabecera editorial, perfil profesional, mapa de evolución tecnológica, Professional
DNA interactivo, áreas de especialización, filosofía de ingeniería, metodología interactiva, visión RONP,
objetivos profesionales y contacto. Funciona en español e inglés y en los temas Deep Ocean (oscuro) y
Clear/Light Ocean (claro).

- **Contenido.** Se apoya en contratos tipados con estado de verificación y una política de publicación.
  Todo el texto profesional es una propuesta pendiente de aprobación. Se ve en la vista previa, pero una
  publicación pública (`VITE_PUBLIC_RELEASE=true`) lo oculta hasta aprobarlo.
- **Perfil compartido.** El perfil es ahora una identidad común a la portada y a Sobre mí.

Resultados:

- **Verificación completa:** `scripts/verificar.sh` termina con EXIT=0.
  - Frontend: 93/93 pruebas (26 nuevas).
  - Lint y formato limpios; TypeScript sin errores; build correcto.
  - Backend: 20/20 pruebas.
- **Navegador real:** 22/24 comprobaciones correctas. Las dos fallas son el LCP con CPU limitada, la misma
  causa documentada en P004.

## 2. Estado inicial del repositorio

- **Rama base:** `feature/p004-landing` (4272c34), subida y con CI en verde. El árbol estaba limpio.
- **Rama de trabajo:** se creó `feature/p005-sobre-mi`.
- **Situación de partida:** `/sobre-mi` mostraba `SectionPlaceholderPage` («En construcción»).
- **Aprobaciones:** P000–P004 siguen pendientes de aprobación. No se modificó ninguna decisión aprobada.

## 3. Alcance implementado

- Ruta `sobre-mi` con su página en un fragmento propio (`AboutPage.lazy`), navegación SPA e indicador
  activo de P003.
- Los diez bloques de §7, con su contenido en `data/` y los textos de interfaz en `i18n/`.
- Contratos y política de publicación (§18).
- Metadatos SEO propios en ambos idiomas.
- Pruebas de componentes, integración y accesibilidad, verificación en navegador y evidencias.
- Refactor para reutilizar sin duplicar:
  - `AmbientBackground` pasó a `components/decor/`;
  - `HomeContactCTA` pasó a ser el componente genérico `components/sections/ContactCTA`, con una acción
    secundaria opcional;
  - `useSceneActivity` y `useDocumentMeta` pasaron a `hooks/`;
  - la identidad profesional pasó a `features/profile/`.

## 4. Referencias visuales analizadas

**REF-013 a REF-016 no están en el repositorio ni se recibieron.** Solo existen REF-001, REF-001b y REF-002,
y no se afirma haber analizado imágenes ausentes.

Por eso la dirección artística se tomó del texto de §5 («Engineering Identity»: editorial, líneas de
conexión, diagramas discretos, sin aspecto de currículum ni de dashboard), del sistema de diseño de P001 y
de la portada de P004.

## 5. Componentes desarrollados

| Componente | Función |
|---|---|
| `AboutHero` | h1, etiqueta, presentación con el nombre resaltado, descripción, acciones y «Sigue explorando» (Skills, Experiencia, Tech Lab); fondo ambiental con pausa fuera de pantalla |
| `PersonalPortrait` | Foto autorizada o composición de identidad |
| `ProfessionalProfile` | Dos áreas: formación y especialización a la izquierda (fija en escritorio), relato a la derecha |
| `EngineeringJourney` | Siete etapas, horizontal desde 1280 px y vertical debajo |
| `ProfessionalDNA` | Diagrama radial SVG + botones, panel descriptivo y versión en texto |
| `SpecializationAreas` | Seis áreas con naturaleza (ícono + texto) y contenidos |
| `EngineeringPhilosophy` | Lista editorial numerada 01–06 (no una cuadrícula de tarjetas) |
| `DevelopmentMethodology` | Pestañas WAI-ARIA con panel e indicador de ciclo |
| `RonpVision` | Isotipo, nombre, firma «por Ronald Peña», declaración, eslogan, accesos a Proyectos y Tech Lab |
| `ProfessionalObjectives` | Ocho objetivos con borde discontinuo y etiqueta «Objetivo» |
| `ContactCTA` (compartido) | Contacto + «Ver proyectos» |
| `AboutIcon` | Íconos lucide con importación selectiva |

Reutilizados: PublicLayout, Header, Footer, Isotipo, Button/ButtonLink, PageContainer, SectionContainer,
ThemeProvider, i18n, tokens y la animación de entrada.

## 6. Contenido profesional utilizado

Se usaron exclusivamente los textos propuestos por el propietario en P005:

- §8: cabecera;
- §10: los tres párrafos del perfil;
- §11: las etapas;
- §12: los nodos;
- §13: las áreas y sus contenidos candidatos;
- §14: los principios;
- §15: la metodología;
- §16: la visión;
- §17: los objetivos.

De P004 se reutilizaron la identidad (Ingeniero Electrónico · Backend & Full-Stack Developer) y el texto
de contacto.

Redacté textos breves nuevos, marcados como pendientes:

- las descripciones de etapas y nodos;
- las relaciones del DNA;
- los resúmenes de cada fase;
- la nota «identidad profesional y tecnológica personal».

No hay universidad, años, empleadores, cargos, clientes, certificaciones, premios ni cifras. Una prueba lo
verifica.

## 7. Contenido pendiente de aprobación

- Todo el contenido profesional de la página, en las filas `about.*` de `docs/content/pendientes-validacion.md`.
- Además: `perfil.fotografia`.
- Cada registro lleva `verification: 'pending'` y `source: 'owner-p005'` (o `owner-p004`).

## 8. Tratamiento de fotografía profesional

- No hay fotografía autorizada, así que `PROFILE_PORTRAIT = null`.
- Se usa una composición de identidad: monograma «RP» con el degradado de marca, el isotipo original sin
  cambios de forma, trazos de circuito y un anillo punteado de giro lento.
- Lleva `role="img"` con texto alternativo. No se generó ningún rostro ni se usaron imágenes de terceros.
- En móvil la composición se reduce a una franja 16:9 para priorizar la presentación.
- Para incorporar la foto:
  1. exportarla sin EXIF, en WebP/AVIF y con variantes;
  2. completar `PROFILE_PORTRAIT` (src, srcSet, width, height, alt, focus), o enviarla desde la API.
- El componente ya la soporta (prueba incluida).

## 9. Engineering Journey

- Se presenta como «Mapa de evolución tecnológica», con la aclaración explícita «No es una cronología
  laboral»: la trayectoria detallada queda para Experiencia (P009).
- Siete etapas numeradas («Etapa n»), sin fechas.
- Horizontal desde 1280 px y vertical debajo, con línea de degradado e ícono por etapa.
- El nodo reacciona al pasar el puntero.

## 10. Professional DNA

**Estructura**

- Centro «RONP · Identidad de ingeniería» (EN: «Engineering Identity»).
- Ocho nodos y catorce relaciones; cada nodo tiene además su radio hacia el centro.

**Interacción**

- Al seleccionar un nodo, sus líneas se resaltan con acento y más grosor, y sus nodos relacionados reciben
  un borde de acento.
- El nodo activo lleva relleno de marca, halo y escala: el estado no depende solo del color.
- El panel `aria-live` muestra el título, la descripción y la lista «Se conecta con».
- Teclado: Tab, flechas, Inicio y Fin. Táctil verificado.

**Adaptación y accesibilidad**

- Por debajo de 700 px pasa a una cuadrícula de 2 columnas (1 columna bajo 360 px) y oculta las líneas.
- Versión en texto equivalente en `<details>`.
- Sin niveles ni porcentajes.

**Técnica**

- Solo SVG, CSS y React, sin motor gráfico.
- En la verificación, ningún nodo se solapa en ningún ancho, la letra es de al menos 12 px y cada nodo mide
  al menos 44 px.

## 11. Áreas de especialización

- Seis bloques: 3 columnas desde 1280 px, 2 columnas desde 768 px y 1 columna debajo.
- Cada bloque muestra su naturaleza con ícono y texto, y el texto accesible es «Naturaleza: …».
- Naturaleza **propuesta**, por confirmar:
  - Backend, Frontend, Arquitectura, Infraestructura y DevOps, e IA: «Aplicada en proyectos propios» (el
    propio repositorio y los proyectos RONP lo muestran);
  - Móvil: «Aprendizaje continuo», con borde discontinuo (opción conservadora: no consta un proyecto móvil
    publicado).
- Nunca aparece «experto».

## 12. Filosofía de ingeniería

- Seis principios en una lista editorial numerada a dos columnas, con ícono y título breve.
- En español los nombres se tradujeron (p. ej. «Ingeniería primero»), siguiendo la regla del propietario de
  que el texto visible siga el idioma activo. En inglés se mantienen los originales («Engineering First», …).
- Nota visible: «No son certificaciones ni garantías absolutas».

## 13. Metodología de desarrollo

- Siete fases (Entender → Evolucionar) con los puntos de §15.
- Usa el patrón Tabs: tabindex itinerante, flechas, Inicio y Fin, y activación automática.
- Disposición horizontal desde 1024 px y vertical debajo.
- La mejora continua se representa con el indicador «Evolucionar abre un nuevo ciclo: vuelve a Entender…».
  Ese indicador se resalta en la última fase, cuyo panel muestra además «↺ Entender».
- Nota: «no una certificación metodológica formal».

## 14. Visión RONP

Bloque diferenciado con borde de marca. Contiene:

- el isotipo, «RONP Dev Studio» y la firma «por Ronald Peña»;
- la declaración de §16 y el eslogan en el idioma activo;
- la nota de identidad personal;
- los accesos a Proyectos y Tech Lab, que hoy llevan a sus páginas provisionales de P003.

No menciona empresa, equipo, clientes ni servicios comerciales. Una prueba lo verifica.

## 15. Objetivos profesionales

- Los ocho objetivos de §17 aparecen bajo «Metas en evolución: … no logros alcanzados».
- Se distinguen por tres señales: borde discontinuo, etiqueta «Objetivo» con ícono de meta y ubicación
  separada de las capacidades.

## 16. Modo oscuro

- Deep Ocean de P001/P004: fondo azul noche, acentos cyan y líneas del DNA con `--color-hero-orbit`.
- Las conexiones activas usan `--color-accent-emphasis`, y la iluminación se limita a la cabecera, la
  visión y el contacto.
- Capturas: `desktop-dark`, `about-hero`, `professional-dna-dark`, `specialization-areas`.

## 17. Modo claro

- Paleta «Clear Ocean» propia, no una inversión del oscuro: fondo hielo, texto azul profundo, líneas suaves
  y sombras tintadas.
- Contraste verificado con axe en navegador real: 0 infracciones.
- Capturas: `desktop-light`, `about-hero-light`, `professional-dna-light`, `development-methodology`,
  `engineering-journey`.

## 18. Adaptación responsive

Se verificaron 13 anchos (2560, 1920, 1440, 1366, 1280, 1024, 900, 768, 600, 430, 390, 360 y 320 px), en
2 temas y en ES/EN:

- **Sin desborde horizontal.** La primera pasada detectó un desborde a 320 px en inglés en el llamado final
  (botón largo sin salto de línea). Se corrigió en `ContactCTA`: botones en columna y texto con salto bajo
  480 px. También beneficia a la portada, con regresión verificada.
- **Móvil horizontal 844×390:** sin desborde.
- **Móvil vertical:** la presentación va antes del retrato; el DNA en cuadrícula; la metodología y la
  evolución en vertical; áreas táctiles de al menos 24 px.

## 19. Internacionalización

- 53 textos `about.*` nuevos por idioma (el tipo `Messages` obliga a mantener la paridad).
- Contenido es/en con la misma estructura, verificada por prueba (ids, orden y naturaleza).
- El cambio de idioma conserva la página (`/en/sobre-mi`).
- Las marcas y nombres propios no se traducen.
- Las traducciones no agregan afirmaciones. Se ajustó la descripción SEO en inglés para no usar pronombres.

## 20. Accesibilidad

**Implementado**

- Un único h1 y jerarquía h2/h3; regiones con nombre.
- Foco visible en nodos, pestañas y enlaces.
- `aria-pressed` y `aria-live` en el DNA; patrón Tabs en la metodología.
- Texto equivalente del diagrama.
- Estados que no dependen solo del color.
- Movimiento reducido: ninguna animación en curso y nada atenuado.
- `forced-colors` en los textos con degradado.

**Resultados**

- axe en navegador real: **14 análisis, 0 infracciones**. Cubren oscuro/claro × 1440/390 × ES/EN, la
  interacción en ambos temas y la regresión de portada y sección.
- axe en jsdom: 0 infracciones.

Objetivo WCAG 2.2 AA. **No se declara conformidad completa**: falta una revisión manual con lector de
pantalla.

## 21. Rendimiento

| Condición (carga directa de /sobre-mi) | LCP | CLS |
|---|---|---|
| Sin limitación | 1 632 ms ✔ | 0 |
| CPU ×2 + red 1,6 Mb/s · 150 ms | 3 776 ms ✘ | 0 |
| CPU ×4 + red 1,6 Mb/s · 150 ms | 6 500 ms ✘ | 0 |

**Causa de las fallas:** la página se dibuja en el cliente, como en P004, y además descarga el fragmento de
la página después del JS principal. La mitigación prevista es el prerender en P017.

**Medidas aplicadas**

- La presentación (elemento LCP) no se anima.
- Íconos importados selectivamente; sin dependencias nuevas.
- SVG en línea y ligero; aparición sin JavaScript.

**Peso:** JS principal 147 kB gzip (+2 kB); fragmento «Sobre mí» 13 kB gzip + CSS 5 kB gzip.

## 22. Evidencias visuales

Capturas reales de la vista previa de producción, en Chromium del Folio, guardadas en
`docs/design/evidence/P005/`:

- `desktop-dark|light`, `tablet-dark|light` y `mobile-dark|light` (página completa);
- `about-hero`, `about-hero-light` y `about-hero-en-2560`;
- `professional-dna-dark|light|mobile`;
- `engineering-journey` y `engineering-journey-mobile`;
- `specialization-areas` y `specialization-areas-light`;
- `development-methodology` y `development-methodology-dark`;
- `ronp-vision` y `professional-objectives`.

También están ahí el script `verificacion-navegador.cjs` y `resultados-navegador.json`.

Notas de método:

- Las capturas se tomaron con movimiento reducido, para que el contenido bajo el pliegue no salga atenuado.
- En las capturas por sección, el encabezado fijo se dejó en posición relativa para que no tape la sección.

## 23. Comparación con las referencias

No es posible: REF-013–016 no están disponibles (ver §4). Se compara con la portada P004:

- **Coincide:** tokens, tipografías, isotipo, fondo ambiental y tono editorial.
- **Diferencias deliberadas:** la cabecera no repite la escena de código de P004; usa un título con
  degradado y la composición RP, más personal según §8.

## 24. Pruebas ejecutadas y resultados

- **Vitest:** 93/93 (10 archivos). `tests/unit/about.test.tsx` aporta 26 pruebas:
  - página, orden de secciones y perfil compartido;
  - ausencia de datos inventados;
  - mapa de evolución, áreas, principios, visión y objetivos;
  - DNA: selección, conexiones, teclado y versión en texto;
  - metodología: pestañas, teclado y ciclo;
  - navegación SPA, accesos, contacto, inglés, tema y axe;
  - fotografía con y sin foto;
  - política de contenido: dev, vista previa, publicación, `unpublishable`, `devOnly`, oculto, conexiones
    y paridad es/en.
- **Navegador:** 22/24 (fallan los dos LCP con CPU limitada; ver §21).

## 25. Pruebas de regresión

- Las 67 pruebas de P003/P004 siguen pasando sin cambios en sus aserciones.
- En navegador:
  - la portada y `/skills` sin infracciones de axe;
  - la portada a 320 px (ES y EN) sin desborde;
  - navegación portada → Sobre mí sin recarga, con enlace activo y título propio.

## 26. Resultado de lint

`eslint .` sin errores ni avisos y `prettier --check .` limpio, ambos dentro de `verificar.sh`.

## 27. Resultado de TypeScript check

`tsc -b` en modo estricto (exactOptionalPropertyTypes, noUncheckedIndexedAccess): sin errores.

## 28. Resultado del build

`vite build` correcto. `AboutPage.lazy` pesa 43,9 kB (13,4 kB gzip) y su CSS 26,3 kB (5,0 kB gzip). Tokens
verificados con `tokens:check`.

## 29. Dependencias incorporadas

Ninguna. Se reutilizan lucide-react (ISC), las fuentes autoalojadas y axe-core (solo desarrollo). No hay
scripts de seguimiento ni servicios externos.

## 30. Archivos creados o modificados

**Creados**

- `frontend/src/features/about/**`:
  - página y fragmento;
  - 11 componentes + AboutIcon;
  - datos, proveedor, hook y tipos.
- `features/profile/**`.
- `app/config/contentPolicy.ts`.
- `components/sections/ContactCTA/*`.
- `tests/unit/about.test.tsx`.
- `docs/prompts/P005/P005.md` y este informe.
- `docs/design/evidence/P005/*`.

**Movidos**

- `AmbientBackground` → `components/decor/`.
- `useSceneActivity` y `useDocumentMeta` → `hooks/`.
- `HomeContactCTA` → `components/sections/ContactCTA`.

**Modificados**

- Rutas, `sections.lazy`, `profile.ts` (`PROFILE_PORTRAIT`), `vite-env.d.ts` (`VITE_PUBLIC_RELEASE`).
- Locales es/en.
- Portada: imports y perfil compartido.
- `FRONTEND_ARCHITECTURE.md`, `CHANGELOG.md`, `README.md` y `pendientes-validacion.md`.

## 31. Estado de Git

- Rama `feature/p005-sobre-mi` (desde `feature/p004-landing`), con un commit local.
- **Sin push**: requiere autorización expresa.

## 32. Riesgos

- El LCP en equipos lentos depende del prerender de P017.
- Todo el contenido está pendiente: una publicación pública sin aprobaciones mostraría solo el título con
  el nombre y el DNA vacío. Es intencional, pero hay que aprobar antes de P017.
- `animation-timeline: view()` no está disponible en Firefox estable; ahí el contenido simplemente aparece
  sin animación.

## 33. Bloqueantes reales

Ninguno para continuar.

## 34. Tareas no bloqueantes

- Fotografía profesional autorizada.
- Revisión con lector de pantalla.
- Prerender (P017).
- Revisión de los textos redactados en P005 (descripciones de etapas y nodos, relaciones del DNA).

## 35. Decisiones pendientes

- Aprobación de P000–P005.
- Textos `about.*` y la naturaleza de cada área.
- Si los nombres de los principios van en inglés también en la versión en español.
- Texto en español del eslogan.
- Fotografía.
- Aprobaciones heredadas: CV, URLs de perfiles, tema por defecto, rutas `/en` traducidas.
- Permiso de UNBROKEN.
- REF-003–016.

## 36. Recomendación concreta para continuar con P006

Construir Skills (`/skills`) en `features/skills/` reutilizando:

- `SpecializationArea` y su campo `nature`, como base de la clasificación completa;
- `AboutIcon`/`techIcons`;
- `contentPolicy` con el mismo proveedor filtrado;
- `SectionContainer`.

Mantener las mismas reglas: sin barras ni porcentajes, la naturaleza de cada tecnología explícita, y los
enlaces desde «Sigue explorando» y desde Áreas de especialización.
