# Catálogo de componentes

Implementados en el prototipo (`docs/design/prototypes/design-studio/src/ds/`, React + CSS Modules + tokens) y visibles en el Design Studio → «Componentes». **Diseñado + implementado en el prototipo**; las pruebas automatizadas llegan con P003/P019.

Estados estándar: **D** default · **H** hover · **A** active · **F** focus visible · **X** disabled · **L** loading · **E** error · **S** success. Para revisarlos sin interactuar, el prototipo acepta `force="hover|active|focus"`.

## Navegación

| Componente | Variantes / propiedades | Estados | Notas de accesibilidad |
|---|---|---|---|
| Navbar (`NavPills`) | `items`, `active`, `onSelect` | D H F + activo | `<nav>` con nombre; `aria-current="page"`; la píldora se desliza hasta el activo (sin animar en la carga inicial) |
| Menú móvil | Hoja inferior (`Drawer side="bottom"`) con navegación, tema, idioma y redes | abierto/cerrado | `<dialog>` nativo: foco atrapado, Esc cierra, el foco vuelve al botón |
| Indicador de sección | Riel vertical de puntos (≥ 1280 px) | D H + activo | Enlaces con `aria-label` y `aria-current` |
| Breadcrumbs | `items` | D H F | `<nav aria-label>` + `<ol>`; el último con `aria-current` |
| Selector de idioma | ES / EN (`Segmented`) | D H F + pulsado | `role="group"`, `aria-pressed`; cambia `lang` |
| Selector de tema | Claro / Oscuro / Sistema, compacto (solo íconos) o con texto | D H F + pulsado | Botones con nombre accesible y `title` |
| Footer | Logotipo, eslogan, navegación, redes, derechos | D H F | `<footer>` + `<nav aria-label="Pie de página">` |

## Acciones

| Componente | Variantes / propiedades | Estados |
|---|---|---|
| Button | `variant`: primary · secondary · outline · ghost; `size`: sm (36) · md (44) · lg (52); `iconStart`, `iconEnd`, `loading`, `status` | D H A F X L E S |
| Botón con ícono (`IconButton`) | Igual que Button, cuadrado; `label` obligatorio; tooltip | D H A F X |
| Botón de descarga | Button outline + ícono de descarga; opcional metadato (PDF · tamaño) | D H A F X L |
| Enlace (`TextLink`, `LinkArrow`) | Texto subrayado · enlace con flecha | D H F |
| Redes profesionales | IconButton GitHub / LinkedIn (abren en pestaña nueva con `rel="noreferrer"`) | D H A F |

Primario: degradado de acción + brillo interior; en hover, halo azul y el ícono se desplaza. Loading: spinner superpuesto, texto oculto visualmente pero anunciado («Cargando»), `aria-busy`.

## Contenedores

| Componente | Contenido | Estados |
|---|---|---|
| Tarjeta de proyecto (`ProjectCard`) | Ícono, categoría, nombre, descripción, tecnologías, **estado real**, acceso al detalle | D H F (toda la tarjeta es un único enlace: patrón «stretched link») |
| Tarjeta tecnológica (`TechCard`) | Ícono de marca monocromo (toma su color en hover) + nombre | D H |
| Tarjeta de experiencia | Ítem de la línea de tiempo | D + actual |
| Tarjeta de arquitectura | Panel con el visualizador | D H F |
| Tarjeta multimedia | Galería en tarjeta | D H F |
| Contenedor informativo (`Callout`) | `tone`: info · success · warning · error | ícono + título + texto |
| Glass card (`card`) | Vidrio + blur + borde de luz | D (H en la variante interactiva) |
| Sección destacada | Glass card con luz ambiental | D |

## Formularios

| Componente | Detalle | Estados |
|---|---|---|
| `Field` | Etiqueta visible, opcional/obligatorio, ayuda; error y éxito ligados con `aria-describedby`; error con `role="alert"` e ícono | D E S |
| Input | Alto 52 px, ícono opcional, `aria-invalid`, `data-valid` | D H F X E S |
| Textarea | Redimensionable en vertical | D H F X E |
| Select | Nativo con flecha propia | D H F X |
| Checkbox | Nativo estilizado, 20 px, área táctil ≥ 44 px | D F X E + marcado |
| Switch | `role="switch"` + `aria-checked` | D F X + activo |
| Estados de envío | listo → enviando (Button loading) → confirmado (Button success + toast) / error (toast de error) | — |

## Retroalimentación

| Componente | Detalle |
|---|---|
| Tooltip | En hover y foco; `role="tooltip"`; nunca contiene información imprescindible |
| Modal | `<dialog>` nativo, cierre con Esc, clic fuera o botón; foco atrapado y devuelto |
| Drawer | Lateral derecho o hoja inferior (móvil) |
| Toast | Región `aria-live="polite"`, máximo 3, 5 s, cierre manual; tonos info, success, warning, error |
| Skeleton | Brillo animado (estático con movimiento reducido), `aria-hidden` |
| Spinner | `role="status"` con texto |
| Progreso | Determinado (`aria-valuenow`) e indeterminado |
| Empty state / Error state | Ícono, título, texto y acción |

## Especializados

| Componente | Detalle |
|---|---|
| Timeline profesional | `<ol>` semántico, punto actual destacado, etiquetas de tecnología |
| Stack tecnológico | Lista de `TechCard` |
| Galería multimedia | Imagen principal + miniaturas con scroll-snap, flechas del teclado, fundido cruzado. Usa **marcadores abstractos** hasta tener capturas autorizadas |
| Filtros de proyectos | Chips conmutables (`aria-pressed`) dentro de un `role="group"` |
| Badges de tecnologías / estado | `Tag` (monoespaciada, con ícono) y `Badge` (con punto de estado + texto) |
| Visualizador de arquitectura | SVG interactivo (hover, foco y clic) con la arquitectura **real** de este proyecto; descripción en región `aria-live` |
| Bloque de código | Encabezado con archivo y lenguaje, botón copiar, resaltado por tokens, desplazable con teclado (`tabIndex=0`) |
| Panel de detalle de proyecto | Galería, problema, solución y ficha (categoría, estado real, tecnologías, enlace o repositorio solo si se autorizan) |

## Iconografía

- **Lucide** (ISC) para toda la interfaz: trazo 2 px, 16/20/24 px, `currentColor`, siempre `aria-hidden` si van acompañados de texto.
- **Simple Icons** (CC0) para marcas tecnológicas: uso nominativo, sin alterar las formas.
- **LinkedIn**: no está en Lucide ni en Simple Icons → glifo propio, genérico y monocromo («in»).
- Tabler Icons evaluada: comparable a Lucide; se prefiere Lucide por su integración tree-shakable con React. No se usan emojis.
