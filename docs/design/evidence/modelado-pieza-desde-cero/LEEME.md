# Modelado 3D · pieza desde cero (31 dic 2026)

Verificación en Chromium real (WebGL por software) con la API simulada; sin cuentas ni datos reales.

1. `01-planos` — una pieza en blanco muestra los tres planos y pide elegir uno.
2. `02-menu-croquis` — clic derecho en el croquis: herramientas de dibujo.
3. `03-medidas-en-los-lados` — ancho y alto en su lado mientras se dibuja.
4. `04-extrusion` — vista previa de la extrusión (80 × 50 × 10 = 40 cm³).
5. `05-menu-pieza` — clic derecho sobre la pieza: croquis en la cara, editar, etc.
6. `06-poligono-sobre-la-cara` — polígono con la medida exacta de su lado y la pieza detrás.
7. `07-menu-pantalla-completa` — el menú visible en pantalla completa.
8. `08-unir-antes` y `09-unir-despues` — «Unir caras» en el ensamblaje.

Guion: `verificacion-modelado.cjs` (casos `pieza`, `menus` y `unir`, uno a la vez con `CASO=`).
