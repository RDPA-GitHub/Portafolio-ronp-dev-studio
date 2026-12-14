# Accesibilidad

Objetivo: **WCAG 2.2 nivel AA**. **No se declara conformidad**: solo el contraste está medido; el resto está diseñado e implementado en el prototipo y se validará con axe, teclado y lector de pantalla (P005 en adelante y P019).

| Criterio | Cómo se aborda | Estado |
|---|---|---|
| 1.4.3 / 1.4.11 Contraste | Texto ≥ 4,5:1, componentes y foco ≥ 3:1 en ambos temas; medido por script, 100/100 pares | **Verificado** (tokens) |
| 2.1.1 Teclado | Todo alcanzable con Tab; Esc cierra diálogos; flechas en la galería; bloque de código enfocable | Implementado, falta prueba |
| 2.4.7 / 2.4.11 Foco visible | Contorno de 2 px con 3 px de separación (cian en oscuro, azul en claro); nunca se elimina | Implementado |
| 2.4.1 Saltar bloques | Enlace «Saltar al contenido» como primer elemento enfocable | Implementado |
| 1.3.1 Semántica | Landmarks, un `h1`, listas reales, `<dialog>`, `role="switch"`, `aria-current`, `aria-pressed` | Implementado |
| 4.1.2 Nombre y rol | Botones de ícono con `aria-label` y tooltip; decorados con `aria-hidden` | Implementado |
| 4.1.3 Mensajes de estado | Toasts en `aria-live="polite"`; errores de formulario con `role="alert"` | Implementado |
| 1.4.1 Uso del color | Estados con ícono + texto; enlaces subrayados | Implementado |
| 2.5.8 Tamaño del objetivo | Todos ≥ 24 px (mínimo AA). Botones md/lg, campos, casillas e interruptores ≥ 44 px; píldoras de navegación y chips 36 px; selectores segmentados 32 px | Implementado (P003: evaluar 44 px en móvil para segmentados) |
| 2.3.3 / movimiento | `prefers-reduced-motion` desactiva animaciones no esenciales | Implementado |
| 3.1.1 / 3.1.2 Idioma | `lang` en el documento y en el bloque cambiado | Implementado |
| 3.3.1 / 3.3.3 Errores | Mensajes concretos con ejemplo de corrección, ligados al campo | Implementado |
| 1.1.1 Texto alternativo | `alt` descriptivo en logotipos e imágenes; marcadores de galería rotulados como tales | Implementado |
| 1.4.10 Reflow | Sin desplazamiento horizontal de 320 a 1920 px | **Medido**: `scrollWidth` sin recortes en 7 anchos × 3 páginas (inicio, componentes, marca), 0 desbordamientos |

## Pendiente de validar (no bloquea P002)

- axe-core automatizado en todas las páginas (P005+).
- Pruebas manuales con VoiceOver (macOS/iOS) y NVDA.
- Zoom al 200 % y espaciado de texto (1.4.12).
- Contraste del texto sobre superficies de vidrio con fondos variables (se mide sobre el color base; revisar con capturas reales).
