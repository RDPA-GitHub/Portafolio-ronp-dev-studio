# Guía de marca: RONP Dev Studio

Versión 1.0 (P001) · 14 dic 2026 · Estado: **pendiente de aprobación del propietario**

## 1. Arquitectura de marca

| Nivel | Elemento | Uso |
|---|---|---|
| 1 | **RONP Dev Studio** | Identidad tecnológica y comercial: logotipo, título del sitio, favicon, Open Graph |
| 2 | **Ronald Peña** | Identidad profesional del autor, fundador y desarrollador: hero, firma, pie, metadatos `author` |
| 3 | *Engineering ideas. Building solutions.* | Eslogan corporativo: Open Graph, pie, piezas de presentación |

Presentación profesional propuesta (pendiente de validar): Ingeniero Electrónico · Backend & Full-Stack Developer · Software Engineering & Digital Innovation.

Personalidad: ingeniería, precisión, innovación, profesionalismo, seguridad y calidad. Tono: claro, técnico sin jerga innecesaria, nunca exagerado. No se publican cifras, cargos, clientes ni certificaciones sin verificar.

## 2. Isotipo

- **Geometría maestra**: `logos/source/isotipo-geometria.svg`. Se vectorizó directamente desde REF-001 (potrace sobre una máscara limpia ampliada ×4). La coincidencia de silueta con el original es **IoU 0,988** (`docs/design/prototypes/evidencias/geometria-superposicion.png`). El vector anterior del panel de monitoreo coincidía solo en un 0,88: se reemplazó.
- Dos piezas: **cuerpo** (ala con punta afilada arriba a la izquierda, barra superior, lóbulo redondeado con contraforma abierta hacia la izquierda y pierna diagonal) y **pierna suelta** (paralelogramo diagonal separado por un canal de ancho constante).
- **La forma no se modifica jamás**: solo cambia el tratamiento cromático.

## 3. Color de marca

Degradado lineal diagonal (arriba-izquierda → abajo-derecha, en coordenadas del isotipo):

| Variante | Paradas |
|---|---|
| Principal | `#67E8F9` 0 % · `#06D5F5` 22 % · `#008BFF` 52 % · `#0057D9` 78 % · `#123BBF` 100 % |
| Fondo oscuro | `#67E8F9` 0 % · `#06D5F5` 28 % · `#008BFF` 62 % · `#0057D9` 100 % (la pierna no se pierde contra el fondo) |
| Fondo claro | `#0891B2` 0 % · `#0075BE` 35 % · `#0057D9` 70 % · `#123BBF` 100 % (el cian luminoso desaparece sobre blanco) |
| Monocromo | `#FFFFFF` (sobre fondos de color u oscuros) · `#0B1728` (sobre fondos claros) |

## 4. Logotipo

- **Horizontal**: isotipo + bloque de texto con «RONP» (Manrope 800, +0,04 em) y «DEV STUDIO» (Manrope 600, con espaciado calculado para igualar el ancho de «RONP»), con la segunda línea en cian (oscuro) o azul (claro). Separación isotipo–texto: 0,26 × altura del isotipo.
- **Vertical**: isotipo centrado sobre el mismo bloque de texto.
- **Con firma**: horizontal + separador + «by Ronald Peña».
- El texto está **convertido a trazos** en los SVG: no depende de fuentes instaladas.

## 5. Archivos (`logos/`)

| Archivo | Uso |
|---|---|
| `svg/ronp-isotipo-{principal,oscuro,claro,blanco,negro}.svg` | Isotipo |
| `svg/ronp-horizontal-{oscuro,claro,blanco,negro}.svg` | Logotipo horizontal |
| `svg/ronp-vertical-{oscuro,claro,blanco,negro}.svg` | Logotipo vertical |
| `svg/ronp-firma-{oscuro,claro}.svg` | Con firma del autor |
| `svg/ronp-marca-agua-sobre-{oscuro,claro}.svg` | Marca de agua (opacidad 6 % / 5 %) |
| `svg/favicon.svg` | Favicon que se adapta al tema del navegador |
| `svg/ronp-app-icon.svg`, `svg/ronp-app-icon-maskable.svg` | Ícono de app (esquinas redondeadas / zona segura para Android) |
| `svg/og-image.svg` | Imagen para redes 1200×630 |
| `png/*.png`, `png/*@2x.png` | Exportaciones PNG con fondo transparente |
| `png/favicon.ico` (16/32/48), `png/favicon-{16,32,48}.png`, `png/apple-touch-icon.png` (180), `png/icon-{192,512}.png`, `png/icon-maskable-512.png`, `png/og-image.png` | Íconos de plataforma |

Todos se regeneran con `npm run logos` en `docs/design/prototypes/design-studio` (`scripts/build-logos.mjs`).

## 6. Área de protección

Unidad **X** = grosor de la barra superior del isotipo (≈ 23 % de su altura). Alrededor de cualquier versión del logotipo se deja libre al menos **1X**. Ningún texto, borde ni imagen entra en esa área.

## 7. Tamaños mínimos

| Pieza | Digital | Impreso |
|---|---|---|
| Isotipo | 16 px (favicon) · 24 px en la interfaz | 8 mm |
| Horizontal | 120 px de ancho | 30 mm |
| Vertical | 80 px de ancho | 20 mm |
| Con firma | 220 px de ancho | 55 mm |

Por debajo de esos tamaños se usa solo el isotipo.

## 8. Usos incorrectos

No: deformar o estirar · rotar o inclinar · cambiar los colores fuera de la paleta (incluido volver al rojo/magenta original) · añadir sombras duras, contornos, biseles o brillos · usarlo con poco contraste · recortar o tapar piezas · cerrar o alterar el canal entre piezas · redibujar la R con una tipografía · usar una captura rasterizada en lugar del SVG.

Ejemplos visuales en el Design Studio (sección «Marca y logotipo»).

## 9. Fondos permitidos

Oscuros (`#050D19`, `#081524`, `#0C1C30`) → variante oscura o blanca. Claros (`#F5F8FC`, `#FFFFFF`) → variante clara u oscura monocroma. Sobre azul de marca → blanco. Sobre fotos → solo con una capa que garantice contraste.
