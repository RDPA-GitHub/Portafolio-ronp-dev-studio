# Lenguaje de movimiento

Preciso y sereno, como un instrumento: el movimiento explica cambios, nunca decora por decorar.

## Tokens

| Token | Valor | Uso |
|---|---|---|
| `--motion-duration-instant` | 80 ms | Cambios casi inmediatos |
| `--motion-duration-micro` (`--motion-fast`) | 150 ms | Microinteracciones (120–180 ms) |
| `--motion-duration-component` (`--motion-base`) | 240 ms | Componentes (200–300 ms) |
| `--motion-duration-panel` (`--motion-slow`) | 320 ms | Modales, drawers y cambio de tema (250–400 ms) |
| `--motion-duration-page` | 420 ms | Aparición progresiva y páginas (350–500 ms) |
| `--motion-duration-ambient` | 14 s+ | Ambiente (anillo 48 s, flotación 8–9 s) |
| `--motion-easing-standard` | `cubic-bezier(.2,0,0,1)` | Cambios de estado |
| `--motion-easing-out` | `cubic-bezier(.16,1,.3,1)` | Entradas |
| `--motion-easing-in` | `cubic-bezier(.4,0,1,1)` | Salidas |
| `--motion-easing-inout` | `cubic-bezier(.65,0,.35,1)` | Ambiente continuo |

Con `prefers-reduced-motion: reduce`, todas las duraciones pasan a 0,01 ms desde los tokens y además se desactivan explícitamente la flotación, el anillo, el cursor parpadeante, el skeleton y el desplazamiento suave.

## Patrones

| Patrón | Implementación |
|---|---|
| Entrada del hero | Keyframe al cargar (opacidad + 12 px), escalonado 60–340 ms. **El `h1` no se anima** (es el candidato a LCP) |
| Aparición al hacer scroll | `.reveal` + `IntersectionObserver`, una sola vez, 420 ms |
| Botones | Brillo y halo en hover (150 ms); press: 1 px abajo y escala 0,985; el ícono se desplaza |
| Tarjetas | −3 px, borde de luz, sombra elevada y flecha +3 px (240 ms) |
| Navegación | Píldora que se desliza hasta la sección activa (240 ms); no se anima en la primera colocación |
| Logotipo | Flotación de 10 px (8 s, alternada) y anillo que gira (48 s). En móvil, sin flotación |
| Tema | Clase temporal `theme-transition`: solo colores, 320 ms |
| Modal / drawer / toast | Fundido + desplazamiento corto (320 / 320 / 240 ms); fondo con desenfoque |
| Galería | Fundido cruzado de 240 ms |
| Carga | Skeleton con brillo, spinner, barra indeterminada |
| Fondo ambiental | Luz radial + rejilla de puntos + ondas SVG, **estáticos** |

## Reglas

- Solo `transform` y `opacity` (composición en GPU); `width` solo en el indicador de navegación y la barra de progreso.
- Sin scroll hijacking, parallax agresivo, destellos ni animaciones que bloqueen el contenido o la navegación.
- Sin librerías de animación: CSS + React. **Sin WebGL ni Three.js** en P001: si más adelante se propone un logo 3D, deberá demostrar su valor y medirse su costo (LCP/INP) antes de adoptarlo.
