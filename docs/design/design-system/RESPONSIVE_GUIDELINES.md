# Experiencia responsive

## Puntos de corte (`--breakpoint-*`)

`sm` 480 · `md` 768 · `lg` 1024 · `xl` 1280 · `2xl` 1440 · `3xl` 1920 px. Diseño *mobile-first* (`min-width`).

Resoluciones de referencia validadas con capturas reales del concepto de inicio (`docs/design/prototypes/evidencias/`): 1920, 1440, 1280, 1024, 768, 390 y 320 px.

## Cuadrícula

| Rango | Columnas | Medianil | Margen lateral | Navegación |
|---|---|---|---|---|
| < 768 | 4 | 16 px | `clamp(16px, 4vw, 48px)` | 64 px, botón de menú → hoja inferior |
| 768–1023 | 8 | 20 px | ídem | 64 px, herramientas + menú |
| ≥ 1024 | 12 | 24 px | ídem | 72 px (píldoras completas desde 1180 px) |

Ancho máximo de contenido: **1320 px** (centrado): en 1920 px el contenido no se dispersa. Prosa ≤ 68 ch. Espacio entre secciones: `clamp(64px, …, 128px)`.

## Reglas por elemento

| Elemento | Escritorio | Tablet | Móvil |
|---|---|---|---|
| Hero | 2 columnas: texto \| composición | 1 columna, composición arriba | 1 columna; solo isotipo + anillo (sin tarjetas técnicas, que tapaban el logo) |
| Logotipo | Horizontal | Horizontal | Horizontal compacto; isotipo solo si falta espacio |
| Tipografía | Fluida (`clamp`) | Fluida | Display mínimo 44 px |
| Tarjetas | 3 por fila | 2 por fila | 1 por fila; toda la tarjeta es táctil |
| Tecnologías | 6 en fila | 6 en fila | Cuadrícula 3 × 2 |
| Galerías | Imagen + miniaturas | ídem | Deslizar; miniaturas con scroll-snap |
| Formularios | 2–3 columnas | 2 columnas | 1 columna, controles de 52 px |
| Modales | Centrados, ≤ 560 px | ídem | Ancho completo − 16 px; menús en hoja inferior |
| Animaciones | Completas | Completas | Sin flotación (batería) |
| Riel de secciones | Visible desde 1280 px | Oculto | Oculto |
| Footer | 3 columnas | 1–2 columnas | 1 columna |

## Táctil

Objetivos táctiles ≥ 44 px en botones, campos y menú móvil (48 px por ítem); ninguno por debajo de 24 px (mínimo AA); nada depende del hover (toda la información del hover también está disponible con foco o al tocar); sin gestos ocultos.
