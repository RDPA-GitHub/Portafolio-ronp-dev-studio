# Sistema de diseño: Deep Ocean Studio

Versión 1.0 (P001) · Estado: **diseñado e implementado en el prototipo; pendiente de aprobación**

Interfaces tecnológicas premium, minimalistas y cinematográficas: fondo azul marino profundo, una sola fuente de luz azul, superficies de vidrio controlado y el isotipo R como protagonista.

## Documentos

| Documento | Contenido |
|---|---|
| [COLOR_SYSTEM.md](COLOR_SYSTEM.md) | Primitivos, semánticos por tema, estados, contrastes |
| [TYPOGRAPHY.md](TYPOGRAPHY.md) | Familias, escala fluida, reglas |
| [COMPONENT_CATALOG.md](COMPONENT_CATALOG.md) | Componentes, variantes, propiedades y estados |
| [MOTION_GUIDELINES.md](MOTION_GUIDELINES.md) | Duraciones, curvas, patrones, movimiento reducido |
| [ACCESSIBILITY.md](ACCESSIBILITY.md) | Objetivo WCAG 2.2 AA, criterios y estado |
| [RESPONSIVE_GUIDELINES.md](RESPONSIVE_GUIDELINES.md) | Cuadrícula, puntos de corte, reglas por componente |
| [DESIGN_TOKENS.json](DESIGN_TOKENS.json) | Tokens en formato W3C DTCG (generado) |
| [tokens.css](tokens.css) | Los mismos tokens como CSS Custom Properties (generado) |
| [contrast-report.json](contrast-report.json) | Contrastes medidos (generado) |
| [../branding/BRAND_GUIDELINES.md](../branding/BRAND_GUIDELINES.md) | Marca y logotipo |

## Principios

1. **Una luz, mucha profundidad**: un brillo azul ambiental (arriba a la derecha), superficies escalonadas y bordes de 1 px que captan la luz. Nada de degradados en todo.
2. **El isotipo manda**: el degradado de marca aparece en el logotipo, el apellido del hero, el botón primario y los indicadores de progreso. En el resto, el color es sobrio.
3. **Vidrio con moderación**: `surface-glass` + `blur(16px)` solo en navegación, tarjetas y paneles flotantes; nunca bajo texto largo.
4. **Verdad**: estados reales de los proyectos, sin cifras ni porcentajes inventados (sin barras de dominio de skills).
5. **Accesible por defecto**: contraste medido, foco visible, sin depender solo del color, movimiento reducido.
6. **Ligero**: CSS puro + React; sin librerías de UI ni de animación; fuentes autoalojadas; efectos solo con `transform` y `opacity`.

## Arquitectura de tokens

```
primitive  (valores crudos: --color-ocean-950, --space-4, --radius-lg, --motion-duration-micro…)
   ↓
semantic   (intención, un valor por tema: --color-background, --color-text-primary, --color-accent, --shadow-glow…)
   ↓
component  (por componente: --button-primary-bg, --card-radius, --input-border, --nav-pill-active-bg…)
```

- **Fuente única**: `docs/design/prototypes/design-studio/scripts/tokens.source.mjs`. `npm run tokens` genera `DESIGN_TOKENS.json`, `tokens.css` y el informe de contraste, y **falla si algún par no cumple**.
- Los componentes consumen **solo semánticos o de componente**: nunca valores hexadecimales ni dimensiones sueltas.
- **Temas**: claro por defecto (sin JS y sin preferencia); `prefers-color-scheme: dark` → oscuro; `data-theme="light|dark"` en `<html>` fuerza la elección del usuario. Un `[data-theme]` anidado crea un panel con otro tema (también los tokens de componente se redeclaran ahí).
- **Sin destello**: un script mínimo en el `<head>` aplica la preferencia guardada (`localStorage: rds-theme`) antes del primer pintado. «Sistema» no guarda nada y sigue al SO en vivo (también entre pestañas).
- Categorías: colors, typography (`--type-*`), spacing (`--space-*`, `--spacing-*`), sizing (`--size-*`), radius, shadows, borders, opacity, blur, motion, breakpoints, z-index.

## Estrategia para P002+

`tokens.css` se copia tal cual a `web/src/design/tokens.css` y los componentes del prototipo (`src/ds/`) se trasladan a `web/src/design/` como base de P003. Los breakpoints no pueden usarse como `var()` en las media queries: se reflejan en una constante TS (`breakpoints.ts`) y en las media queries con el valor literal documentado.

## Prototipo (Design Studio)

`docs/design/prototypes/design-studio/`: aplicación React + TypeScript + Vite **aislada y reversible** (no es la arquitectura definitiva del frontend). Ver su `README.md`.
