# P006 · Informe de cierre — Skills y RONP Technology Universe

**Estado: entregado, pendiente de aprobación del propietario.** Este informe no declara P006 aprobado ni
da por terminados los módulos posteriores.

Rama `feature/p006-skills` (creada desde `feature/p005-sobre-mi` f00372e), commit local sin subir.

---

## 1. Resumen ejecutivo

La ruta `/skills` deja de ser provisional. Incluye:

- **Héroe** compacto.
- **Explorador**, con:
  - búsqueda en vivo;
  - filtros combinables;
  - selector de vista;
  - **RONP Technology Universe** o Cuadrícula;
  - leyenda de conexiones;
  - panel de detalle;
  - versión en texto.
- **Tecnologías principales**.
- **Aplicación en proyectos**.
- **AI-Powered Engineering Ecosystem**.
- **Infraestructura y herramientas** (solo conceptos).
- **Invitación** a los proyectos.

La página está en ES/EN, con los temas Deep Ocean y Clear Ocean.

**Catálogo tecnológico.** Es tipado y compartido (`features/technology`), con:
- 9 especialidades;
- 74 tecnologías;
- 67 relaciones tipadas, 4 de ellas verificadas en un proyecto concreto;
- usos por proyecto, cada uno con su estado;
- validación de integridad.

**Estados de conocimiento.** Son cualitativos y configurables, sin porcentajes ni niveles. Todo el catálogo está en `pending`:
- en una publicación pública (`VITE_PUBLIC_RELEASE=true`) no se muestra nada hasta que se apruebe;
- incluso aprobado, el estado «pendiente de validación» nunca aparece como capacidad.

**Motor del universo.** Es propio (React + SVG + botones HTML), sin dependencias nuevas. Va en un fragmento diferido de 4,7 kB gzip.

**Verificación:**

| Comprobación | Resultado |
|---|---|
| `scripts/verificar.sh` | EXIT=0 |
| Pruebas de frontend | 119/119 (26 nuevas) |
| Pruebas de backend | 20/20 |
| Chromium real | 15/15 comprobaciones |
| axe-core en navegador | 9 análisis, 0 infracciones (tras corregir una infracción real, §24) |
| Desborde horizontal | 0 en 72 combinaciones |
| Consola | sin errores ni advertencias |

**Limitaciones medidas** (§25):
- en el Chromium sin GPU del Folio la fluidez de las transiciones es baja; el propio entorno pinta a unos 50 ms por cuadro en reposo;
- el LCP con CPU ×4 es de 5,8 s.

No se declaran FPS.

## 2. Estado inicial del repositorio

- **Rama de partida:** `feature/p005-sobre-mi` (f00372e, subida, CI verde), con el árbol limpio.
- **`/skills`:** era un marcador provisional (`SkillsRoute` en `features/sections/sections.lazy.tsx`).
- **Tecnologías existentes:**
  - el stack de la portada (P004): 8 tecnologías con íconos de Simple Icons en `features/home/data/techIcons.ts`;
  - las áreas de «Sobre mí» (P005), solo como texto.
- **Persistencia:** no había catálogo tecnológico ni persistencia en el backend (sin JPA, Flyway ni PostgreSQL).

## 3. Alcance implementado

Se implementaron las once secciones de §7, en el orden pedido. Cada punto obligatorio del prompt quedó así:

| Requisito | Resultado |
|---|---|
| Vista Universo | Sí |
| Vista Cuadrícula | Sí |
| Búsqueda | Sí |
| Filtros | Sí |
| Panel de detalle (lateral y hoja inferior) | Sí |
| Controles: acercar, alejar, encuadrar, restablecer, expandir todo, contraer todo | Sí |
| Teclado | Sí |
| Táctil | Sí |
| Persistencia de la vista | Sí |
| Estados de carga, error y vacío | Sí |
| Proveedor reemplazable por la API | Sí |
| SEO (título y descripción ES/EN) | Sí |
| Movimiento reducido | Sí |
| Pausa fuera de pantalla | Sí |
| Conjunto sintético de medición (solo desarrollo) | Sí |

No se implementaron (todos son opcionales):
- las vistas **Radar** y **Arquitectura**;
- la **pantalla completa**.

## 4. Referencias visuales analizadas

| Referencia | Situación |
|---|---|
| REF-017 a REF-021 | **No están disponibles** en el repositorio ni se entregaron; no se analizaron |
| REF-001 y REF-001b | Disponibles (identidad); se respetaron el isotipo y su geometría |
| REF-002 | Disponible (portada) |

## 5. Estrategia gráfica seleccionada

**Opción elegida: React + SVG + HTML, con motor propio.** Cómo está construido:
- los nodos son `<button>` reales, posicionados con `transform`;
- las conexiones son trazos SVG en coordenadas de pantalla;
- un estado de encuadre `{scale, x, y}`;
- disposición radial por sectores (§10);
- transiciones con requestAnimationFrame, que solo corren mientras dura el cambio.

**Ventajas frente a una biblioteca de grafos:**
- accesibilidad nativa: foco, nombre accesible y lector de pantalla;
- temas por tokens CSS;
- ninguna dependencia ni licencia nueva;
- fragmento de 12,6 kB (4,7 kB gzip);
- control total sobre la rueda: no se secuestra el desplazamiento de la página.

**Descartadas:**
- **Canvas o WebGL:** su accesibilidad es más costosa y, para unas 80 tecnologías, no se justifica.
- **Simulación de fuerzas:** produce posiciones inestables entre visitas, y el prompt pide no codificar significado en la distancia.

## 6. Justificación de dependencias

No se añadió ninguna. Se reutilizan:
- `lucide-react` 1.91.0 (ISC; ya estaba): importación selectiva de unos 30 íconos;
- los trazados de Simple Icons (CC0; ya estaban en P004).

## 7. Componentes desarrollados

**Catálogo compartido (`features/technology`):**
- `TechnologyGlyph` y `CategoryGlyph`;
- `useTechnologyCatalog`;
- `technologyCatalog` (`validateCatalog` y `resolveCatalog`);
- `technologyContentProvider`.

**Skills (`features/skills`):**
- `SkillsPage` (+ `.lazy`);
- `SkillsHero`;
- `TechnologyExplorer`;
- `TechnologyUniverse` (fragmento propio);
- `TechnologyGrid` (+ `Highlight`);
- `TechnologyDetailPanel`;
- `ConnectionLegend` (+ `relationStyles`);
- `StatusBadge`;
- `FeaturedTechnologies`;
- `ProjectApplications`;
- `AIEcosystem`;
- `InfrastructureTools`.

**Lógica pura (`features/skills/lib`):**
- `filtering`;
- `graph`;
- `layout`;
- `explorerState`.

**Hook:** `useSkillsExplorer`, el estado único compartido por todo el explorador.

**Común:** `services/content/publication.ts`, con `VerificationStatus` e `isPublishable`, ahora compartidos por P005 y P006.

## 8. Catálogo tecnológico

Hay 74 tecnologías. Son el inventario de §9.1–9.9, más algunos conceptos que el propio prompt menciona:
- APIs REST;
- diseño de interfaces y sistemas de diseño;
- seguridad de APIs y redes privadas;
- LLM y skills.

**Tipos:** las entidades de §24 son `Technology`, `TechnologyCategory`, `TechnologyRelationship`, `TechnologyKnowledgeStatus`, `TechnologyProject` y `TechnologyProjectAssociation`. Las vistas resueltas, el grafo (`TechnologyGraphNode`/`Edge`), `TechnologyFilter` y la preferencia de vista van aparte.

**Integridad.** `validateCatalog` comprueba:
- ids duplicados;
- especialidades, tecnologías y proyectos inexistentes;
- autorrelaciones;
- relaciones y usos duplicados;
- especialidades vacías;
- URLs de documentación que no sean https o que lleven credenciales.

Una prueba exige una lista vacía.

**Compatibilidad con la portada:** el stack de P004 y las 8 tecnologías principales existen en el catálogo, y una prueba lo verifica. `techIcons.ts` se movió a `features/technology/data/`.

**Nombres y textos:**
- los nombres oficiales no se traducen;
- los conceptos tienen `localizedName`;
- las descripciones van en es/en y las redacté en P006, por lo que están **pendientes de aprobación**.

## 9. Clasificación profesional

Los estados se configuran en `KNOWLEDGE_STATUSES` (orden y si son publicables), sin porcentajes ni «experto»:

| Estado | Asignación |
|---|---|
| Aplicación profesional verificada | Ninguna todavía: no hay evidencia confirmada |
| Aplicada en proyectos propios | 44 tecnologías, todas con evidencia en este repositorio, RONP Agent Center o el laboratorio propio |
| Pendiente de validación | 23 tecnologías que el propietario listó sin evidencia a la vista |
| En aprendizaje | React Native, su CLI e integración con APIs (P005: móvil = aprendizaje continuo) |
| Planificada | Swift e iOS nativo; PostgreSQL también como planificada para P012 |
| En investigación | Arquitectura orientada a eventos e integración de LLM |

**Pendientes de validación:** PHP, Laravel, Composer, Livewire, Python, Spring Data JPA, Hibernate, PostgreSQL, MySQL, MariaDB, SQL, Flyway, modelado, normalización, optimización, HTTPS/TLS, autenticación, autorización, sesiones, secretos, auditoría, electrónica y sistemas embebidos.

El estado no influye en la posición en el mapa (hay prueba). Se muestra siempre con ícono + texto, nunca solo con color.

## 10. Sistema de nodos

**Núcleo:** isotipo con su geometría intacta, «RONP Technology Universe» y halo. El halo late suavemente, se pausa fuera de pantalla y se detiene con movimiento reducido.

**Especialidad:** cada nodo tiene:
- ícono;
- nombre corto visible;
- color semántico (`--color-category-<id>`);
- conteo calculado según los filtros;
- indicador +/− y `aria-expanded`.

**Tecnología:** una píldora con ícono y nombre:
- el ícono es el logotipo incorporado, un monograma o un ícono genérico;
- el borde es discontinuo si está pendiente de validación.

**Disposición:**
- las especialidades van en un anillo que crece hasta que ninguna se monta (hay prueba: distancia > 120);
- las tecnologías van en arcos concéntricos dentro del sector de su especialidad;
- una especialidad expandida gana sector y se encuadra;
- al entrar, todo está contraído para que la vista sea legible de un vistazo.

## 11. Relaciones tecnológicas

Hay 8 tipos y 67 relaciones; cada una es dirigida o no dirigida:

| Tipo | Ejemplo |
|---|---|
| Depende de | Spring Boot → Java |
| Se integra con | |
| Complementa | |
| Forma parte de la arquitectura | |
| Pruebas | |
| Despliegue | Nginx → React/Spring Boot |
| Seguridad | |
| Automatización | Maven → Spring Boot, Flyway → PostgreSQL |

**Verificadas en proyecto (4):**
- React → Spring Boot (este portafolio);
- GitHub Actions → backend y frontend (este portafolio);
- Claude Code → orquestación multiagente (RONP Agent Center).

**Dibujo:**
- cada tipo tiene un **patrón de trazo propio**, su nombre en la leyenda y flecha en las dirigidas; no depende solo del color;
- las conexiones hacia una especialidad contraída se **agregan en su nodo** y solo se dibujan al resaltar, así no hay nodos huérfanos.

## 12. Interacciones

**Con puntero:**
- pasar el puntero o enfocar resalta el nodo y sus vecinos y atenúa el resto (si se selecciona una especialidad, no se atenúa nada);
- clic en una especialidad: la selecciona y la expande o contrae, con transición y reencuadre;
- clic en una tecnología: abre el detalle.

**Rueda:** desplaza la **página**. Solo con Ctrl o ⌘ hace zoom; el listener no es pasivo únicamente para ese caso.

**Arrastre:**
- con ratón o lápiz desplaza el mapa;
- en táctil, un dedo en horizontal desplaza el mapa y en vertical la página (`touch-action: pan-y`); dos dedos hacen zoom;
- tras arrastrar, soltar no selecciona nada.

**Teclado:**
- Tab recorre los nodos y Enter o Espacio selecciona;
- `+` `−` `0` y las flechas, dentro del mapa;
- un nodo que recibe el foco fuera de la vista se trae al centro;
- Escape cierra el detalle.

**Lector de pantalla:** se anuncian la selección, la expansión y la contracción.

## 13. Controles de visualización

La barra de herramientas tiene:
- acercar y alejar, con el porcentaje visible;
- encuadrar todo;
- restablecer;
- expandir todo y contraer todo.

El zoom está limitado entre 0,35 y 2,4, y el desplazamiento nunca deja el contenido del todo fuera del área.

La pantalla completa (opcional) no se implementó.

## 14. Vista alternativa

**Cuadrícula.** Se agrupa por especialidad. Cada tarjeta es un botón con ícono, nombre (con lo buscado resaltado), descripción, estado y tipo.

**Comparte con el universo:** filtros, búsqueda y selección. «Ver en el universo» cambia de vista, expande y lleva el foco al nodo.

**Preferencia de vista:**
- se guarda en `localStorage` (`rds-skills-view`);
- sin preferencia, en pantallas de menos de 768 px se abre en Cuadrícula (verificado en navegador).

**Además:** hay una versión en texto completa (`<details>` «Ver el universo como lista») con las 74 tecnologías, sus estados y sus conexiones.

## 15. Buscador y filtros

**Búsqueda:**
- en vivo, sin acentos ni distinción de mayúsculas;
- abarca nombre, alias, especialidad, descripción, etiquetas, proyecto y tecnología relacionada;
- **no hace llamadas de red** (hay prueba);
- al buscar se despliegan las especialidades con coincidencias.

Incluye estado sin resultados, botón para limpiar (el foco vuelve al campo) y resaltado en la Cuadrícula.

**Filtros:** especialidad, estado, proyecto, tipo y conexiones.
- Se combinan con **O dentro de un grupo e Y entre grupos**, y con la búsqueda; la regla se explica en pantalla.
- El filtro de conexiones elige qué trazos dibujar y no oculta tecnologías.
- Muestran el conteo real, los filtros activos como chips que se pueden quitar y la opción de limpiar todo.
- El estado (búsqueda, filtros, selección, expansión) va en `sessionStorage` y se valida al leer. Sobrevive al cambio de idioma y de vista.

## 16. Panel de detalle

**Contenido de una tecnología:**
- ícono, nombre y especialidad;
- descripción;
- contexto de uso (estados);
- aplicación;
- especialidades adicionales;
- proyectos con su estado;
- tecnologías relacionadas, que se pueden abrir y llevan el nombre del tipo de relación;
- documentación oficial: solo https, se abre en otra pestaña con `noopener noreferrer` y lo avisa;
- «Ver en el universo».

**Especialidad:** descripción y sus tecnologías.

**Presentación:**
- desde 1024 px, panel lateral pegado;
- por debajo, hoja inferior: al abrirse recibe el foco, Escape la cierra y el foco vuelve a la tarjeta de origen (verificado en navegador).

## 17. Integración con proyectos

Por proyecto se distinguen los usos implementados, planificados, evaluados, descartados y por confirmar:

| Proyecto | Usos |
|---|---|
| RONP Dev Studio | Implementado según el repositorio; PostgreSQL, Flyway, Nginx y systemd planificados; Codex por confirmar |
| RONP Agent Center | Implementado según sus registros; Linux, GitHub y LLM por confirmar |
| RONP Gym | Todo por confirmar; React Native planificado |

**Excluidos:** UNBROKEN (proyecto de cliente), Smart Key y Ecosystem. No van ni como registros ocultos, porque el contenido local viaja en el JavaScript.

**Fichas:** las de proyecto no se enlazan hasta que existan en P007; se avisa en pantalla.

## 18. Ecosistema de IA

Contenido:
- flujo en 5 pasos: requerimiento, implementación, auditoría, validación y aprobación;
- la supervisión humana es explícita;
- las tecnologías de IA del catálogo, cada una con su detalle.

**No incluye:** tokens, cuotas, configuraciones, prompts, direcciones ni datos de sesiones. No se activó ninguna API de pago.

## 19. Infraestructura

Seis conceptos:
- servidores Linux;
- contenedores;
- control de versiones con CI;
- acceso privado;
- automatización;
- laboratorio.

Más un enlace al Tech Lab.

**Sin datos privados:** no hay nombres de equipos, IP, puertos, topologías, usuarios ni configuración de VPN. Una prueba busca patrones de IP y puertos en la sección.

## 20. Modo oscuro

Usa el tema Deep Ocean y sus tokens. El escenario del mapa lleva:
- superficie hundida;
- halo;
- retícula de puntos (`grid-line`).

Cada nodo usa `--color-graph-node`. Hay evidencias en `universe-desktop-dark`, `technology-detail-dark` y `grid-dark`.

## 21. Modo claro

Clear Ocean, con los mismos componentes.

Para cumplir 4,5:1 sobre todos los fondos se oscureció un color:
- `category-devops` claro pasó de `#B45309` (4,42:1) a `#9A4A06`.

Hay evidencias en `universe-desktop-light`, `technology-detail-light` y `grid-light`.

**Tokens:** `build.mjs` controla ahora 180 pares de contraste, con 0 por debajo del mínimo. Incluye los 9 colores de especialidad (≥ 4,5:1) y `graph-edge-strong` (≥ 3:1).

## 22. Internacionalización

- Se añadieron unas 130 claves `skills.*` en es/en con la misma estructura; el tipo `Messages` obliga a que EN refleje a ES.
- La etiqueta del héroe se localizó: «Ecosistema tecnológico» / «Technology ecosystem».
- «AI-Powered Engineering Ecosystem» se conserva como nombre propio de la sección.
- El catálogo se resuelve por idioma; los nombres oficiales no se traducen.
- Los textos de P004 y P005 que decían que Skills «estará» disponible ahora dicen «está».

## 23. Adaptación responsive

- **Anchos verificados:** 2560, 1920, 1440, 1280, 1024, 768, 430, 390 y 320 px, con ambos temas, ES/EN y ambas vistas: **72 combinaciones sin desborde horizontal**.
- **Escenario del mapa:** alto fijo de `clamp(30rem, 70vh, 48rem)` (26–34 rem en móvil), lo que evita saltos de diseño.
- **Disposición:** más compacta por debajo de 700 px.
- **Áreas táctiles:** al menos 44 px en controles con puntero grueso.

## 24. Accesibilidad

**Objetivo:** WCAG 2.2 AA. No se declara conformidad total sin una auditoría manual con lectores de pantalla reales.

**Implementado:**
- los nodos son botones con nombre accesible, `aria-expanded` y `aria-pressed`;
- foco visible (contorno sólido, verificado);
- instrucciones del mapa enlazadas con `aria-describedby`;
- anuncios `aria-live`;
- la leyenda no depende del color;
- filtros con casillas reales y `fieldset`/`legend`;
- versión en texto y Cuadrícula como equivalentes del mapa;
- movimiento reducido;
- `forced-colors` en el mapa y la leyenda.

**Infracción real detectada y corregida:** axe en navegador real detectó `label-content-name-mismatch` (WCAG 2.5.3, «etiqueta en el nombre»): el `aria-label` de los nodos no empezaba con su texto visible.
- **Corrección:** el nombre accesible se forma con el texto visible más un complemento oculto, por ejemplo «Backend: Desarrollo backend, 11 tecnologías».
- Monogramas y conteos pasaron a dibujarse por CSS (`attr()`).
- La prueba de jsdom activa ahora esa regla para evitar que vuelva.

**Resultados:**
- axe-core en Chromium (wcag2a/aa, 21a/aa, 22aa, con contraste): 9 análisis, 0 infracciones;
- axe en las pruebas de jsdom (sin contraste): 0 en Universo y Cuadrícula.

## 25. Rendimiento medido

**Entorno:** Chromium headless **sin GPU** del Folio. En reposo, este entorno ya entrega un cuadro cada 50 ms aproximadamente, así que las cifras de fluidez **no representan un equipo con GPU**. No se declaran FPS.

**Build de producción:**

| Fragmento | Tamaño | gzip |
|---|---|---|
| JS principal | 450,5 kB | 151,4 kB (+4 kB respecto de P005: textos es/en de Skills) |
| `SkillsPage` | 77,5 kB | 23,4 kB |
| CSS de `SkillsPage` | — | 4,8 kB |
| `TechnologyUniverse` | 12,6 kB | 4,7 kB (solo se descarga con la vista Universo) |
| CSS de `TechnologyUniverse` | — | 1,8 kB |

**Carga directa de `/skills` (vista previa de la build):**

| Condición | LCP | CLS | Expandir todo (74 tecnologías hasta pintar) |
|---|---|---|---|
| Sin limitación | 1,8 s | 0,0002 | 0,73 s |
| CPU ×4 | 5,8 s | 0,0002 | 2,5 s |

La causa del LCP es la misma que en P004 y P005 (renderizado en el cliente más el fragmento diferido); la mitigación prevista es el prerender en P017.

**Durante el zoom animado con todo expandido:**
- cuadros de unos 183 ms (p50) sin limitación;
- el perfil de CPU atribuye la mayor parte a pintado nativo, y unos 25–30 ms por cuadro a JS.

**Conjunto sintético** (`?bench=N`, **modo desarrollo de React**, que es más lento que producción):

| Nodos | Expandir hasta pintar | Cuadro p50 / p95 durante transiciones |
|---|---|---|
| 25 | 337 ms | 167 / 200 ms |
| 50 | 516 ms | 250 / 350 ms |
| 100 | 843 ms | 367 / 483 ms |
| 200 | 1463 ms | 717 / 983 ms |

**Conclusión honesta:** con el catálogo real (74 tecnologías) funciona, pero las transiciones con muchas tecnologías visibles **no son fluidas en este entorno**. El costo crece con los nodos.

**Mejora recomendada** (tarea no bloqueante, §39):
- durante pan y zoom, aplicar el encuadre por transform al conjunto en lugar de volver a renderizar;
- memorizar los nodos;
- medir en un equipo con GPU.

## 26. Evidencias visuales

En `docs/design/evidence/P006/`, todas capturas reales de la build en Chromium:

**Universo:**
- `universe-desktop-dark.png`;
- `universe-desktop-light.png`;
- `universe-tablet.png`;
- `universe-mobile.png`.

**Detalle y conexiones:**
- `technology-detail-dark.png`;
- `technology-detail-light.png`;
- `technology-detail-mobile.png` (adicional: hoja inferior);
- `category-expanded.png`;
- `technology-connections.png`.

**Cuadrícula:**
- `grid-dark.png`;
- `grid-light.png`;
- `grid-mobile.png`.

**Búsqueda y filtros:**
- `technology-search.png`;
- `technology-filters.png`.

**Resultados:** `resultados-navegador.json` contiene comprobaciones, axe, desbordes, rendimiento y la medición sintética.

## 27. Comparación con referencias

No se pudo comparar con REF-017–021 porque **no están disponibles**. La comparación queda pendiente hasta recibirlas.

Lo que sí se respetó:
- el isotipo y la paleta de P001;
- el lenguaje visual de P003–P005.

## 28. Pruebas ejecutadas

`tests/unit/skills.test.tsx` contiene 26 pruebas nuevas.

**Modelo de datos:**
- integridad;
- detección de errores de catálogo;
- ids compartidos con la portada;
- sin porcentajes, «experto», proyectos excluidos ni direcciones;
- política de publicación pública;
- traducción.

**Lógica:**
- búsqueda normalizada;
- O/Y de los filtros;
- posición independiente del estado;
- sin superposición de especialidades;
- conexiones agregadas y sin huérfanos;
- encuadre y límites de zoom;
- lectura validada de preferencias.

**Proveedor:**
- un error de la API se muestra como error, sin caer en datos locales, y permite reintentar;
- estado vacío.

**Integración:**
- h1, título, meta y orden de secciones;
- 9 especialidades con conteo;
- expandir, seleccionar, detalle, relacionadas, documentación segura y Escape;
- controles, teclado, rueda con y sin Ctrl, expandir y contraer todo;
- búsqueda sin red, sin resultados y limpieza;
- filtros, chips y limpieza;
- Cuadrícula ↔ Universo, preferencia y estado de sesión;
- versión en texto;
- secciones inferiores;
- EN;
- axe en ambas vistas.

**Navegador:** 15 comprobaciones (§24–§25).
- En la primera pasada el arrastre falló porque el script usaba una caja del mapa tomada antes de desplazar la página.
- Repetido con la caja recalculada: ratón 224→384 px y táctil horizontal 51→211 px, sin selección al soltar.

## 29. Pruebas de regresión

Las 93 pruebas de P002–P005 siguen pasando: portada, Sobre mí, layout, i18n, tema, configuración, cliente HTTP y diagnóstico.

El total es **119/119**; en el backend, **20/20** (BUILD SUCCESS).

Cambios en la configuración de pruebas:
- `tests/setup.ts` precarga Skills;
- limpia `sessionStorage` entre pruebas;
- simula `scrollIntoView`, que jsdom no implementa.

## 30. Resultado de lint

`eslint .` (strictTypeChecked + react-hooks 7): **0 problemas**. Prettier: sin diferencias.

## 31. Resultado de TypeScript check

`tsc -p tsconfig.json` y `tsconfig.node.json` (estricto, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`): **0 errores**.

## 32. Resultado del build

`npm run build`, que incluye brand, `tokens:check` (180 pares) y typecheck, termina correctamente.

`scripts/verificar.sh` da **EXIT=0** con npm ci, lint, formato, pruebas, build y backend.

## 33. Dependencias incorporadas

Ninguna.

## 34. Inventario de licencias

No hay cambios respecto de P005.

| Recurso | Licencia | Notas |
|---|---|---|
| lucide-react | ISC | |
| Trazados de Simple Icons | CC0-1.0 | Son marcas de sus titulares: solo identifican la tecnología, sin alterarse ni sugerir respaldo |

Las tecnologías sin logotipo incorporado usan un monograma tipográfico o un ícono genérico. No se descargaron logotipos nuevos.

## 35. Archivos creados o modificados

**Creados — catálogo compartido (`frontend/src/features/technology/`):**
- `types/technology.types.ts`;
- `data/technologies.ts`, `technologyCategories.ts`, `technologyRelationships.ts`, `technologyProjects.ts`, `knowledgeStatuses.ts`;
- `services/technologyCatalog.ts`, `technologyContentProvider.ts`;
- `hooks/useTechnologyCatalog.ts`;
- `components/TechnologyGlyph/*`.

**Creados — página Skills (`frontend/src/features/skills/`):**
- `SkillsPage.tsx`, `SkillsPage.lazy.ts`, `SkillsPage.module.css`;
- `components/*` (12 componentes);
- `lib/*`;
- `hooks/useSkillsExplorer.ts`;
- `data/featuredTechnologies.ts`;
- `dev/syntheticCatalog.ts`.

**Creados — otros:**
- `frontend/src/services/content/publication.ts`;
- `frontend/tests/unit/skills.test.tsx`;
- `docs/prompts/P006/P006.md` y este informe;
- `docs/design/evidence/P006/*`.

**Movido:** `features/home/data/techIcons.ts` → `features/technology/data/techIcons.ts`.

**Modificados:**
- `routes.tsx` (`/skills` → `SkillsPage.lazy`);
- `sections.lazy.tsx` (sin `SkillsRoute`);
- tipos y servicio de Sobre mí (regla de publicación compartida);
- imports de la portada;
- i18n es/en;
- `design-tokens` (fuente y controles) y los temas y reportes generados;
- `tests/setup.ts`;
- documentación: `FRONTEND_ARCHITECTURE.md`, `CHANGELOG.md`, `README.md` y `docs/content/pendientes-validacion.md` (filas `tech.*` y `skills.textos`).

## 36. Estado de Git

- **Rama:** `feature/p006-skills`.
- **Commit:** uno local con todo lo anterior. **No subido**: el push requiere una nueva autorización del propietario.
- **Lo que no se hizo:** no se cambió Nginx, no se instaló nada en el Folio, no se reinició ningún servicio ajeno y no hubo despliegue público.
- **Procesos temporales:**
  - Reinicié solo mi unidad transitoria de vista previa `ronp-dev-studio-web-preview` (:8323), para servir la build nueva.
  - Para la medición sintética levanté y luego detuve un servidor de desarrollo temporal en 127.0.0.1:5199.

## 37. Riesgos

- **Fluidez** del universo con muchas tecnologías visibles en equipos sin GPU (§25).
- **LCP alto con CPU limitada** hasta el prerender (P017).
- **Textos y clasificaciones redactados en P006:** si se publicaran sin revisión, podrían no reflejar la realidad del propietario. La política de publicación ya los oculta en una publicación pública.
- **Logotipos de terceros:** uso nominativo, sin alteración. Se recomienda revisarlo antes de la publicación.
- **Enlaces de documentación oficial:** pueden cambiar; hay que verificarlos antes de publicar.

## 38. Bloqueantes reales

Ninguno para continuar el desarrollo.

Para **publicar**:
- la aprobación del catálogo y de los estados (`pendientes-validacion.md`);
- las referencias REF-017–021, si se quiere la comparación visual.

## 39. Tareas no bloqueantes

- **Optimizar las transiciones:** encuadre por transform del conjunto, nodos memorizados; luego medir en un equipo con GPU.
- **Vistas opcionales:** Radar y Arquitectura.
- **Pantalla completa.**
- **Fichas de proyecto (P007):** enlazarlas desde el detalle (`PROJECT_PAGES`).
- **Catálogo desde la API (P012):** mismo contrato, validando con `validateCatalog` antes de publicar.
- **Auditoría manual** con NVDA, VoiceOver y TalkBack.

## 40. Decisiones pendientes

**Del propietario (P006):**
- Aprobar o corregir el inventario de 74 tecnologías y sus descripciones.
- Aprobar o corregir los estados de §9; en particular:
  - ¿alguna tecnología tiene «aplicación profesional verificada»?
  - las 23 «pendientes de validación».
- Aprobar o corregir las 67 relaciones y los usos por proyecto, sobre todo los de RONP Gym y RONP Agent Center.
- ¿Se conservan «AI-Powered Engineering Ecosystem» y los nombres de tecnologías en inglés en la versión ES?
- Aportar REF-017–021.

**Siguen abiertas de P005:**
- los textos redactados;
- la naturaleza de las áreas;
- los nombres de los principios en inglés;
- REF-013–016.

**Aprobaciones pendientes:** P000–P006.

## 41. Recomendación concreta para continuar con P007

**P007 (galería de proyectos):**
1. Crear `features/projects` reutilizando `TECHNOLOGY_PROJECTS` y las asociaciones del catálogo como **única fuente** de las tecnologías de cada proyecto. No crear otro catálogo.
2. Añadir la ficha (`/proyectos/:slug`) y registrar los slugs publicados en `PROJECT_PAGES`. Así el detalle de Skills enlaza automáticamente.
3. Reutilizar `StatusBadge`, `TechnologyGlyph`, la política de publicación (`isPublishable`) y el patrón proveedor → hook → estados.
4. Pedir al propietario, antes de empezar, las capturas autorizadas y los textos de RONP Dev Studio, RONP Agent Center y RONP Gym.
