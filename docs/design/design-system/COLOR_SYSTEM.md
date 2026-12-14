# Sistema cromático

Fuente: `tokens.source.mjs`. Contrastes medidos en cada generación: **100 de 100 pares cumplen** (`contrast-report.json`). Texto ≥ 4,5:1; componentes de interfaz y foco ≥ 3:1 (WCAG 2.2, 1.4.3 y 1.4.11).

## Semánticos

| Token | Oscuro | Claro | Uso |
|---|---|---|---|
| `--color-background` | `#050D19` | `#F5F8FC` | Fondo principal |
| `--color-background-secondary` | `#081524` | `#EDF3FA` | Secciones alternas, pie |
| `--color-surface` | `#0C1C30` | `#FFFFFF` | Superficie principal (inputs, paneles) |
| `--color-surface-elevated` | `#122740` | `#F8FAFD` | Superficie elevada, toasts |
| `--color-surface-glass` | `rgb(12 28 48 / .62)` | `rgb(255 255 255 / .72)` | Vidrio (con blur) |
| `--color-border` | `#203A55` | `#D9E4F0` | Bordes decorativos |
| `--color-border-strong` | `#5B7594` | `#6B819A` | Bordes de controles (≥ 3:1) |
| `--color-text-primary` | `#F4F8FF` | `#0B1728` | Texto principal |
| `--color-text-secondary` | `#A8BCD2` | `#405670` | Texto secundario |
| `--color-text-tertiary` | `#7891AC` | `#526B84` | Texto auxiliar y metadatos |
| `--color-accent` | `#008BFF` | `#0057D9` | Azul primario (íconos, gráficos, bordes activos) |
| `--color-accent-emphasis` | `#06D5F5` | `#006AAD` | Énfasis (sobretítulos, íconos destacados) |
| `--color-text-link` | `#3AA0FF` | `#0057D9` | Enlaces (siempre subrayados) |
| `--color-action-primary` → `-end` | `#0066E0` → `#0057D9` | `#0057D9` → `#123BBF` | Fondo del botón primario (degradado vertical) |
| `--color-focus` | `#67E8F9` | `#0057D9` | Anillo de foco de teclado |
| `--color-success` | `#34D399` | `#047857` | Éxito |
| `--color-warning` | `#FBBF24` | `#A14A08` | Advertencia |
| `--color-error` | `#F87171` | `#B91C1C` | Error |
| `--color-info` | `#38BDF8` | `#0369A1` | Información |
| `--color-*-subtle` | 12 % del color | 7–8 % del color | Fondos de avisos |
| `--color-state-hover / active / selected` | velos de 8 / 12 / 18 % | 5 / 10 / 12 % | Estados interactivos |
| `--color-disabled-bg / text` | `#122740` / `#4A6380` | `#EDF3FA` / `#8FA4BB` | Deshabilitado (exento de contraste, pero distinguible) |
| `--color-loading-base / highlight` | `#122740` / `#203A55` | `#EDF3FA` / `#D9E4F0` | Skeletons |

Degradados: `--gradient-brand` (marca, 5 paradas), `--gradient-text` (apellido del hero), `--gradient-action` (botón primario).

## Ajustes respecto de la propuesta de P001 (por contraste)

| Propuesta | Problema medido | Ajuste |
|---|---|---|
| Botón primario oscuro `#008BFF` con texto blanco | 3,42:1 (no alcanza 4,5:1) | Fondo `#0066E0 → #0057D9` (5,28–6,24:1). `#008BFF` sigue siendo el azul primario para gráficos, íconos y bordes |
| Énfasis claro `#0075BE` | 4,38:1 sobre `#EDF3FA` | `#006AAD` (≥ 5,13:1) |
| Advertencia clara (sin valor en el prompt) | `#B45309` daba 4,50:1 sobre `#EDF3FA` (límite) | `#A14A08` (≥ 5,37:1) |
| Bordes `#203A55` / `#D9E4F0` | 1,3–1,7:1: no sirven para delimitar controles | Se mantienen para decoración; los controles usan `--color-border-strong` (≥ 3:1) |
| Cian `#06D5F5` en el tema claro | 1,7:1 sobre blanco | Solo en el tema oscuro; en claro el énfasis es `#006AAD` |

## Reglas

- El modo claro está diseñado aparte: superficies blancas con sombras azuladas suaves, acentos más profundos y el isotipo en su variante clara. No es una inversión del oscuro.
- Ningún estado se comunica solo con color: siempre ícono y/o texto.
- Colores de marcas tecnológicas (naranja Java, verde Spring…) solo aparecen en el hover de las tarjetas de tecnología, nunca como color de la interfaz.
