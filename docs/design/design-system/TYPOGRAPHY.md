# Sistema tipográfico

## Familias (máximo tres)

| Rol | Familia | Licencia | Paquete |
|---|---|---|---|
| Encabezados y marca | **Manrope** (variable 200–800) | SIL OFL 1.1 | `@fontsource-variable/manrope` |
| Lectura y componentes | **Inter** (variable 100–900) | SIL OFL 1.1 | `@fontsource-variable/inter` |
| Contenido técnico | **JetBrains Mono** (variable 100–800) | SIL OFL 1.1 | `@fontsource-variable/jetbrains-mono` |

Evaluada y descartada: **Space Grotesk** (OFL). Tiene carácter, pero sus formas excéntricas (G, a, t) compiten con el isotipo y envejecen rápido en títulos largos. Queda como alternativa si se quiere un tono más experimental.

Autoalojadas en WOFF2 (sin Google Fonts ni otros CDN): privacidad, sin terceros y caché propia. Los subconjuntos por alfabeto se descargan solo si la página los usa (`unicode-range`). En P018: `font-display: swap`, `preload` del subconjunto latino de Manrope e Inter y fuentes de respaldo con métricas ajustadas (`size-adjust`) para evitar CLS.

Rasgos de Inter activados: `cv11` (a de un piso), `ss01`, `ss03`.

## Escala (tokens `--type-<nivel>-{size,line,weight,tracking,family}`)

Fluida entre 320 y 1440 px con `clamp()`.

| Nivel | Tamaño | Interlineado | Peso | Tracking | Familia |
|---|---|---|---|---|---|
| display | clamp(2.75rem, 1.6rem + 4.6vw, 5.5rem) → 44–88 px | 1.02 | 800 | −0.035em | Manrope |
| h1 | clamp(2.25rem, 1.6rem + 2.8vw, 3.75rem) → 36–60 px | 1.08 | 800 | −0.03em | Manrope |
| h2 | clamp(1.875rem, 1.45rem + 1.9vw, 3rem) → 30–48 px | 1.12 | 750 | −0.025em | Manrope |
| h3 | clamp(1.5rem, 1.3rem + 1vw, 2.125rem) → 24–34 px | 1.2 | 700 | −0.02em | Manrope |
| h4 | clamp(1.25rem, 1.15rem + .5vw, 1.5rem) → 20–24 px | 1.3 | 700 | −0.01em | Manrope |
| h5 | 18 px | 1.4 | 650 | 0 | Manrope |
| h6 | 16 px | 1.4 | 650 | 0.01em | Manrope |
| subtitle | clamp(1.125rem, 1.05rem + .4vw, 1.375rem) → 18–22 px | 1.5 | 500 | −0.005em | Inter |
| body-lg | 18 px | 1.7 | 400 | 0 | Inter |
| body | 16 px | 1.65 | 400 | 0 | Inter |
| body-sm (secundario) | 14 px | 1.6 | 400 | 0 | Inter |
| label | 13 px | 1.3 | 600 | 0.01em | Inter |
| overline | 12 px, mayúsculas | 1.3 | 600 | 0.16em | Inter |
| button | 15 px | 1 | 600 | 0.005em | Inter |
| code | 14 px | 1.65 | 450 | 0 | JetBrains Mono |
| meta | 12 px | 1.5 | 500 | 0.02em | JetBrains Mono |

## Reglas

- Un solo `h1` por página; la jerarquía visual sigue la semántica (no se elige un `h3` por su tamaño).
- Títulos con `text-wrap: balance`; párrafos con `text-wrap: pretty`; medida de lectura ≤ 68 ch (`--size-content-prose`).
- Cuerpo mínimo de 16 px en formularios (evita el zoom automático en iOS).
- El degradado de texto (`.t-gradient`) se reserva al apellido del hero y a lo sumo un acento por página.
- Mayúsculas espaciadas solo en sobretítulos, etiquetas de metadatos y la segunda línea del logotipo.
