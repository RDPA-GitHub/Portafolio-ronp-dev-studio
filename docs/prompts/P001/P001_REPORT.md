# P001 · Informe de cierre: identidad visual, branding y sistema de diseño

Fecha: 14 dic 2026 · Implementador: Claude Code · Rama: `p001/identidad-visual` (local, sin push)

> **Estado: P001 COMPLETADO, PENDIENTE DE APROBACIÓN DEL PROPIETARIO.** No se declara aprobado.

## 1. Resumen ejecutivo

Quedó definida e implementada en un prototipo navegable la identidad **Deep Ocean Studio**:
- isotipo R vectorizado directamente desde REF-001, que coincide con el original en un 98,8 %;
- 21 variantes del logo en SVG y sus exportaciones PNG;
- sistema de tokens de tres niveles con temas claro y oscuro independientes y contraste medido (100 de 100 pares cumplen);
- tipografía libre y autoalojada;
- catálogo completo de componentes con sus estados;
- concepto de la página de inicio con componentes reales, probado en 7 resoluciones.

El prototipo se puede ver en el Folio (solo por LAN o VPN, puerto 8321) y queda documentado en `docs/design/`.

## 2. Estado de ejecución

| Ámbito | Diseñado | Implementado (prototipo) | Probado / medido | Pendiente de aprobación |
|---|---|---|---|---|
| Geometría del isotipo | ✔ | ✔ | ✔ coincidencia de silueta 0,988 | ✔ |
| Variantes del logo | ✔ | ✔ 21 SVG + 43 PNG + ICO | ✔ revisión visual | ✔ |
| Sistema cromático | ✔ | ✔ | ✔ 100/100 contrastes | ✔ |
| Tipografía | ✔ | ✔ | revisión visual | ✔ |
| Espaciado, cuadrícula, elevación | ✔ | ✔ | revisión visual | ✔ |
| Componentes (40+) | ✔ | ✔ | revisión visual en ambos temas; compila con TS estricto | ✔ |
| Temas claro, oscuro y sistema | ✔ | ✔ persistencia, sincronía con el SO, sin destello | capturas con preferencia clara y oscura | ✔ |
| Movimiento | ✔ | ✔ | revisión visual; movimiento reducido implementado, sin prueba manual | ✔ |
| Responsive | ✔ | ✔ | ✔ capturas en 7 anchos + medición de desbordamiento (0 de 21) | ✔ |
| Accesibilidad | ✔ | ✔ | parcial: contraste y reflujo medidos; teclado y lector de pantalla **sin probar** | — |
| Rendimiento (LCP, INP, CLS) | estrategia definida | parcial | **no medido** (se mide en la implementación, como pide P001) | — |

## 3. Referencias visuales analizadas

| Referencia | Estado |
|---|---|
| REF-001 · logotipo original | **Analizada**. Geometría de 2 piezas; degradado original rojo → magenta → índigo. Base del vector maestro |
| REF-002 · propuesta inicial | **Analizada** en P000 (`docs/p000/04`) y usada como composición principal |
| REF-003 · identidad corporativa | **No recibida.** No se analizó |
| REF-004 · portafolio en modo oscuro | **No recibida.** No se analizó |
| REF-005 · portafolio en modo claro | **No recibida.** No se analizó |

Al recibir REF-003, REF-004 y REF-005 se guardan en `docs/design/references/`, se comparan con el prototipo y se ajusta. Si hay diferencias de geometría, prevalece REF-001.

## 4. Decisiones de identidad visual

| # | Decisión |
|---|---|
| D1 | **Geometría**: el vector del panel de monitoreo (heredado) solo coincidía en un 88 % con REF-001: el lóbulo era más ancho y la pierna suelta estaba desplazada. Se volvió a vectorizar desde REF-001 (máscara ×4 → potrace) → 98,8 %. Evidencia: `prototypes/evidencias/geometria-superposicion.png` |
| D2 | Degradado de 5 paradas (#67E8F9 → #123BBF) en diagonal, con variantes para fondo oscuro y claro |
| D3 | Logotipo: «RONP» Manrope 800 + «DEV STUDIO» espaciado en cian o azul. Firma: «by Ronald Peña» (cierra DP-02 de P000) |
| D4 | Paleta del prompt conservada con 3 ajustes por contraste (§6) |
| D5 | Manrope + Inter + JetBrains Mono (OFL), autoalojadas. Space Grotesk descartada |
| D6 | Hero: isotipo con anillo y luz + editor de código + tarjeta con la arquitectura real; sin personas, fotos ni WebGL. En móvil, solo el isotipo (cierra DP-03) |
| D7 | Movimiento solo con CSS (`transform` y `opacity`); sin librerías de animación ni Three.js. El `h1` del hero no se anima (LCP) |
| D8 | Iconos: Lucide para la interfaz, Simple Icons para tecnologías y un glifo propio para LinkedIn |
| D9 | Sin cifras («+8 años», «+15 proyectos»): franja cualitativa. Proyectos con stacks **verificados en sus repositorios** y estado real; UNBROKEN marcado «publicación por autorizar» |

## 5. Variantes de logotipo

Isotipo principal, para fondo oscuro, para fondo claro, monocromo blanco y monocromo oscuro; horizontal (×4), vertical (×4), con firma (×2), marca de agua (×2), favicon adaptable (SVG + ICO 16/32/48), íconos de app (180/192/512 + maskable) e imagen Open Graph 1200×630. El texto está convertido a trazos. Detalle, área de protección (1X), tamaños mínimos y usos incorrectos en `docs/design/branding/BRAND_GUIDELINES.md`.

## 6. Sistema cromático

Valores semánticos por tema en `COLOR_SYSTEM.md`. Ajustes por contraste:
- **Botón primario oscuro**: #008BFF con texto blanco da 3,42:1 → fondo #0066E0 → #0057D9 (5,28–6,24:1).
- **Énfasis claro**: #0075BE → #006AAD.
- **Advertencia clara**: #A14A08.
- **Bordes de controles**: `border-strong`, con ≥ 3:1.

## 7. Sistema tipográfico

16 niveles con escala fluida (`clamp`): display, h1–h6, subtítulo, texto destacado, principal y secundario, etiqueta, sobretítulo, botón, código y metadatos (`TYPOGRAPHY.md`).

## 8. Componentes definidos

- **Navegación**: navbar con indicador animado, menú móvil (hoja inferior), riel de secciones, breadcrumbs, selectores de idioma y de tema, footer.
- **Acciones**: 4 variantes × 8 estados; tamaños; botón con ícono; descarga; enlaces; redes profesionales.
- **Contenedores**: tarjetas de proyecto, tecnología, experiencia, arquitectura y multimedia; avisos; glass card; sección destacada.
- **Formularios**: campo, input, textarea, select, checkbox, switch, validación y estados de envío.
- **Retroalimentación**: tooltip, modal, drawer, toast, skeleton, spinner, progreso, estados vacío y de error.
- **Especializados**: timeline, stack, galería, filtros, badges, visualizador de arquitectura, bloque de código, panel de detalle.

Detalle en `COMPONENT_CATALOG.md`.

## 9. Design tokens

- **Niveles y categorías**: primitivos → semánticos (por tema) → componentes. Incluyen colors, typography, spacing, sizing, radius, shadows, borders, opacity, blur, motion, breakpoints y z-index.
- **Fuente única**: `tokens.source.mjs`. A partir de ella se generan `DESIGN_TOKENS.json` (W3C DTCG), `tokens.css` y `contrast-report.json`.
- **Temas**: `data-theme` y `prefers-color-scheme`, con soporte para temas anidados.

## 10. Prototipos generados

`docs/design/prototypes/design-studio/` es un prototipo React 19.3 + TypeScript 7 + Vite 8, aislado y reversible. Tiene 10 secciones:
- Revisión;
- Inicio (concepto), también a pantalla completa;
- Marca;
- Color;
- Tipografía;
- Espaciado;
- Componentes;
- Movimiento;
- Responsive (7 iframes reales);
- Accesibilidad.

Vista previa: `http://<folio-vpn>:8321/`. Es una unidad temporal de usuario, no un servicio instalado.

## 11. Validaciones realizadas

| Validación | Resultado |
|---|---|
| Coincidencia de silueta isotipo vs. REF-001 | IoU 0,9881 |
| Contraste WCAG de 100 pares (2 temas × 4 fondos × 12 roles + botones) | 100 cumplen, 0 fallan |
| Verificación de tipos (`tsc` estricto) y build de producción | Sin errores |
| Desbordamiento horizontal (320 a 1920 px; inicio, componentes, marca) | 0 de 21 combinaciones |
| Revisión visual con capturas | Se corrigieron 3 defectos: (1) el hero móvil tapaba el isotipo; (2) el indicador de navegación se animaba desde 0 al cargar; (3) los tokens de componente no seguían el tema en paneles anidados |
| Bundle del prototipo | JS de 390 kB (122 kB gzip): React, íconos y todo el catálogo. No representa al sitio final |
| Infraestructura | No se tocó Nginx, el firewall, PostgreSQL ni otros servicios. Solo hay una vista previa temporal en el puerto 8321: responde por la VPN (verificado desde la Mac, HTTP 200) y el firewall existente no la abre a la LAN |

**No validado todavía**: navegación con teclado de punta a punta, lector de pantalla, axe-core, zoom al 200 %, Core Web Vitals y dispositivos reales (iPhone, Android).

## 12. Evidencias visuales

`docs/design/prototypes/evidencias/` contiene 21 capturas reales con Chromium headless (`scripts/capturas.sh`): inicio en 1920, 1440 (claro y oscuro, también a página completa), 1280, 1024, 768, 390 (claro y oscuro) y 320; revisión, marca, color, tipografía, layout, componentes (claro y oscuro), movimiento y accesibilidad; más la superposición de geometría.

## 13. Inventario de licencias

| Recurso | Licencia | Uso |
|---|---|---|
| Manrope, Inter, JetBrains Mono (Fontsource) | SIL OFL 1.1 | Producto (autoalojadas) |
| Lucide (`lucide-react`) | ISC | Producto |
| Simple Icons | CC0 1.0 (las marcas siguen siendo de sus dueños: uso nominativo) | Producto |
| React, React DOM, Vite, plugin-react | MIT | Producto / build |
| TypeScript | Apache-2.0 | Build |
| opentype.js | MIT | Solo para generar los logos |
| potrace (npm) | GPL-2.0 | Solo herramienta de desarrollo; no se distribuye; su salida no queda sujeta a la GPL |
| Logo RONP, REF-001 y REF-002 | Propiedad de Ronald Peña | Producto |
| Glifo LinkedIn | Dibujo propio genérico | Producto |
| Fotografías e ilustraciones | Ninguna | — |

Sin compras ni servicios de pago.

## 14. Riesgos

| ID | Riesgo | Mitigación |
|---|---|---|
| R-P1-01 | Llegan REF-003/004/005 con una dirección distinta | El diseño está tokenizado: los ajustes de color, tipografía y composición son baratos |
| R-P1-02 | El vector trazado tiene ~27 KB de datos de trazo | Optimizar con SVGO en P018, verificando que la coincidencia siga ≥ 0,98 |
| R-P1-03 | Contraste del texto sobre vidrio con fondos variables | Medir sobre capturas reales en P019 |
| R-P1-04 | TypeScript 7 (compilador nativo) es reciente | Funcionó en el prototipo; reconfirmar con ESLint en P002 |
| R-P1-05 | El contenido provisional se confunde con el definitivo | Marcadores `[[PENDIENTE]]` y la etiqueta «contenido provisional» en el concepto |

## 15. Decisiones pendientes del propietario

1. **Aprobar P001** o pedir cambios por número (D1–D9) en una sola revisión.
2. Enviar **REF-003, REF-004 y REF-005**, si existen.
3. Validar los textos del hero (rol, tagline y descripción) y la lista de tecnologías.
4. Autorizar la mención de **UNBROKEN** (proyecto de cliente) o retirarla de los destacados.
5. **Push** de la rama `p001/identidad-visual` a GitHub.

## 16. Bloqueantes y no bloqueantes para P002

- **Bloqueante**: la aprobación de P001, o al menos de D1–D5, porque P002 traslada los tokens y la base del sistema de diseño.
- **No bloqueantes**: REF-003/004/005, los textos definitivos, la decisión sobre UNBROKEN y las pruebas de accesibilidad con lector de pantalla.

## 17. Archivos creados o modificados

- `docs/design/branding/BRAND_GUIDELINES.md` y `docs/design/branding/logos/{source,svg,png}/`.
- `docs/design/design-system/`: `DESIGN_SYSTEM.md`, `COLOR_SYSTEM.md`, `TYPOGRAPHY.md`, `COMPONENT_CATALOG.md`, `MOTION_GUIDELINES.md`, `ACCESSIBILITY.md`, `RESPONSIVE_GUIDELINES.md`, `DESIGN_TOKENS.json`, `tokens.css` y `contrast-report.json`.
- `docs/design/prototypes/design-studio/` (prototipo con sus scripts y README) y `docs/design/prototypes/evidencias/`.
- `docs/prompts/P000/P000.md`, `docs/prompts/P001/P001.md` y `docs/prompts/P001/P001_REPORT.md`.
- Actualizados: `README.md`, `CHANGELOG.md` y `docs/p000/10-bloqueantes-y-pendientes.md`.
- Sin cambios en `docs/design/references/`, porque no llegaron referencias nuevas. `approved/` queda vacía hasta la aprobación.

## 18. Recomendación para P002

Tras la aprobación, empezar P002 **reutilizando directamente** lo construido aquí:
1. Crear `web/` (Vite 8 + React 19.3 + TS 7 + React Router) y `api/` (Spring Boot 4.2 + Maven Wrapper), fijando versiones.
2. Copiar `tokens.css` a `web/src/design/` y conectar `tokens.source.mjs` como paso de build, para conservar una sola fuente.
3. Trasladar `src/ds/` como base de los componentes de P003, sin las variantes `force` de catálogo, junto con `useTheme` y el script anti-destello.
4. Configurar ESLint, Prettier, Vitest y los scripts `build`/`test` con límites de memoria.
5. Al aprobarse P001: copiar las capturas aprobadas a `docs/design/approved/` y detener la vista previa (`systemctl --user stop ronp-design-studio-preview`).
