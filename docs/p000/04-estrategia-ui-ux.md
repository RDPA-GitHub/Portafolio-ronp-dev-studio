# 04 · Estrategia UI/UX: Deep Ocean Studio

## 1. Análisis de las referencias

### REF-001 · Logotipo original (`references/REF-001-logo-original.png`, 1378×1014)
- **Geometría**: «R» geométrica e itálica, compuesta por **dos piezas**:
  1. Pieza principal: barra superior que nace en una **punta afilada arriba a la izquierda** (forma de ala/cuña, con el borde inferior en diagonal), sigue horizontal, cierra en un **lóbulo redondeado** a la derecha con contraforma interior también redondeada, y baja en una **pierna diagonal** hacia abajo a la derecha con remate recto.
  2. Pieza suelta: un **paralelogramo diagonal** con esquinas redondeadas abajo a la izquierda, paralelo a la pierna y separado por un canal diagonal de ancho constante.
- Ángulo dominante ≈ 40–45°; esquinas suavizadas con radio pequeño; sin contorno.
- **Color original**: degradado lineal rojo `#E5333A` → magenta `#C93BDB` → índigo `#3F1FB0`, más claro en la diagonal central (brillo). Fondo negro.
- **Recurso vectorial**: ya existe un SVG fiel (vectorizado con potrace) usado en el panel de monitoreo → copiado como `references/REF-001b-logo-vector-potrace.svg`. Será la base: **solo se cambia el degradado**.
- La pieza suelta es la que en el panel indica el estado; aquí puede servir como microinteracción (hover o carga), sin cambiar la forma.

### REF-002 · Propuesta de la página de inicio (`references/REF-002-homepage-design.png`, 1672×941)
Composición de escritorio, fondo azul marino muy oscuro con brillo azul a la derecha.

| Zona | Contenido observado | Tratamiento en RONP Dev Studio |
|---|---|---|
| Encabezado izq. | Logo R azul + «RONALD PEÑA / DEV PORTFOLIO» | **RONP DEV STUDIO** + subtítulo pequeño (p. ej. «by Ronald Peña»), `[[DP-02]]` |
| Navegación | Píldoras: Inicio (activa, borde cian con brillo) · Sobre mí · Skills · Proyectos · Experiencia · Contacto | Igual, más **Tech Lab**; la píldora activa se anima entre elementos |
| Encabezado der. | GitHub, LinkedIn, botón de tema (luna) en cuadros redondeados | Igual, con selector de idioma ES/EN |
| Hero izq. | «>_ Hola, soy» · **Ronald Peña** (apellido en degradado cian→azul) · «Ingeniero Electrónico \| Backend · Full-Stack Developer» · párrafo · botones «Ver Proyectos» (relleno) y «Descargar CV» (contorno) | Igual; el cursor `>_` parpadea (desactivado con movimiento reducido) |
| Fila de tecnologías | 6 tarjetas: Java, Spring Boot, React, React Native, PostgreSQL, Docker | Iconos monocromos que toman color al pasar el cursor; lista validada |
| Hero der. | R gigante con anillo circular luminoso; escritorio con portátil con código, teléfono, taza con logo, planta; ondas de partículas | Ver §4: se recrea con componentes reales, sin usar la imagen de fondo |
| Riel derecho | 5 puntos verticales (posición de sección) | Indicador de sección accesible (solo escritorio) |
| Franja de cifras | «+8 años de experiencia», «+15 proyectos», «Full-Stack», «Enfoque» | **Se eliminan las cifras** (no verificadas). Se conservan los bloques cualitativos |
| Tarjetas de proyectos | RONP Gym, RONP Agent Center, UNBROKEN QR Commerce con icono y flecha | Tarjetas reales desde la API, con estado real |
| Pie del hero | Doble chevron animado | Indicador de scroll |

**Jerarquía**: nombre > especialización > CTA > tecnologías > cifras > proyectos. **Iluminación**: fuente de luz azul detrás del logo, a la derecha, que baña el borde de las tarjetas (brillo interior de 1 px). **Distribución**: dos columnas 50/50 en el hero; ancho máximo ≈1440 px; márgenes generosos.

## 2. Logo recoloreado

Degradado lineal en diagonal (abajo-izq → arriba-der, como en el SVG del panel):

| Parada | Oscuro | Claro |
|---|---|---|
| 0 % | Cyan Electric `#06D5F5` | `#0A8FB0` |
| 45 % | Digital Blue `#008BFF` | `#0068D6` |
| 75 % | Azul profundo `#0B5FD9` | `#0B4FC0` |
| 100 % | Royal Blue `#123BBF` | `#123BBF` |

Nota: la regla general del propietario para sus interfaces usa un degradado con violeta (`#14d1e5→#6f97f5→#9a80f0`); para este producto P000 exige **solo cian/azules**, así que se aplica la paleta Deep Ocean (`[[DP-01]]` lo confirma en P001).

Variantes a producir en P001: isotipo color (oscuro y claro), monocromo blanco, monocromo azul, favicon 32/16, ícono 180/192/512, imagen Open Graph 1200×630 y logotipo horizontal «R + RONP DEV STUDIO».

## 3. Sistema de diseño (tokens)

```css
/* Oscuro (nativo) */
--bg:            #050D19;   /* Deep Ocean */
--surface-1:     #0C1C30;   /* Ocean Surface */
--surface-glass: rgb(12 28 48 / .55);  + backdrop-filter: blur(14px) saturate(1.2)
--border:        rgb(6 213 245 / .14);
--text:          #F4F8FF;   /* Ice White */
--text-muted:    #9FB3CC;
--accent:        #06D5F5;   /* Cyan Electric */
--accent-2:      #008BFF;   /* Digital Blue */
--accent-3:      #123BBF;   /* Royal Blue */
--glow:          0 0 40px rgb(0 139 255 / .25);

/* Claro (diseñado aparte, no es la inversión del oscuro) */
--bg:            #F4F8FF;
--surface-1:     #FFFFFF;
--surface-glass: rgb(255 255 255 / .7);
--border:        rgb(18 59 191 / .12);
--text:          #0A1A2F;
--text-muted:    #4A5D78;
--accent:        #0068D6;   /* el cian puro no tiene contraste sobre blanco: solo decorativo */
--accent-2:      #0A8FB0;
--accent-3:      #123BBF;
```
- Contraste objetivo WCAG 2.2 AA: texto ≥ 4.5:1, componentes ≥ 3:1. El cian `#06D5F5` sobre `#050D19` supera 11:1; en el tema claro, el cian **no** se usa para texto.
- Escala tipográfica fluida con `clamp()`: H1 hero 56–88 px (Manrope 800), cuerpo 16–18 px (Inter).
- Espaciado en base 4; radios 10/14/20 px; sombras e iluminación por capas.
- Tema: `system` | `dark` | `light`; se guarda en `localStorage`; un script mínimo en el `<head>` aplica el tema **antes** del primer pintado (sin parpadeo); detecta `prefers-color-scheme`.

## 4. Escena del hero (sin usar la captura como fondo)

Propuesta por capas, todas hechas con código:
1. **Fondo**: degradados radiales en CSS + malla de puntos/ondas en `<canvas>` 2D ligero (o SVG) con parallax sutil del puntero.
2. **Anillo**: SVG con trazo en degradado, arco parcial y brillo; rota lentamente.
3. **Logo R**: SVG con el degradado; en escritorios capaces se **mejora progresivamente** a una versión 3D extruida con Three.js, cargada después del LCP y solo si no hay `prefers-reduced-motion` ni `saveData`.
4. **Escritorio** (portátil, teléfono, taza, planta): la referencia es un render fotográfico que no se recrea bien con CSS. Opciones en `[[DP-03]]`: (a) reemplazarlo por un «panel de código» hecho con componentes reales (ventana de editor animada + tarjeta móvil con la R), **recomendado**; (b) un render propio con licencia libre (por ejemplo, hecho en Blender) exportado a AVIF; (c) omitirlo.

## 5. Movimiento y microinteracciones
- Entrada del hero escalonada (≤ 600 ms en total); elementos que aparecen al entrar en pantalla con `IntersectionObserver`.
- Hover: elevación de 2 px + brillo de borde; foco visible con anillo cian de 2 px y separación.
- Píldora activa de la navegación con `layoutId` (Motion).
- Con `prefers-reduced-motion: reduce`: sin parallax, sin rotación ni partículas; solo fundidos de ≤ 150 ms.

## 6. Responsive
Puntos de corte: 480 / 768 / 1024 / 1280 / 1536. En móvil: menú en hoja inferior, hero en una columna (logo arriba, reducido), tecnologías en carrusel con scroll horizontal accesible, sin riel lateral.

## 7. Accesibilidad
Navegación completa por teclado, «saltar al contenido», un solo `h1` por página, landmarks, `aria-current` en la navegación, textos alternativos, formularios con errores asociados (`aria-describedby`), objetivos táctiles ≥ 44 px, idioma por página (`lang`) y pruebas con axe-core.

## 8. Qué evitar
Plantillas genéricas, degradados en todo, glassmorphism sobre texto largo, animaciones que bloqueen, barras de porcentaje en skills, cifras sin respaldo y fotos de stock.
