# Aplicaciones útiles

Zona pública `/aplicaciones` (y `/en/aplicaciones`) con herramientas que funcionan **en el navegador**:
sin cuentas, sin servidor y sin enviar archivos a ninguna parte.

## Estructura

```
frontend/src/features/apps/
├── AppsPage.tsx              catálogo (tarjetas) con buscador
├── data/appSearch.ts         búsqueda sin tildes ni mayúsculas, todas las palabras
├── AppDetailPage.tsx         /aplicaciones/:slug → carga la aplicación; slug desconocido = 404
├── data/appsRegistry.ts      ÚNICA lista de aplicaciones
└── tools/<aplicación>/       código, estilos y textos propios de cada aplicación
```

Cada aplicación va en su propio fragmento (`React.lazy`): ni el catálogo ni el resto del sitio
descargan sus librerías.

## Agregar una aplicación

1. Crear `features/apps/tools/<nombre>/` con su componente y un `<Nombre>.lazy.ts` que lo exporte por defecto.
   Sus textos de interfaz van en un `texts.ts` propio (es/en), no en `i18n/locales`.
2. Agregar la entrada en `data/appsRegistry.ts` (id, slug, ícono de lucide, rasgos y componente).
3. Agregar nombre y resumen en `apps.items` de `i18n/locales/es/common.ts` y `en/common.ts`.
4. Pruebas en `tests/unit/apps.test.tsx`: el catálogo valida slugs y textos automáticamente.

Reglas: sin datos enviados a servidores salvo decisión explícita (sería un endpoint público:
`PublicEndpoints`), dependencias solo con licencias permitidas (CLAUDE.md) y HTML generado siempre
saneado con DOMPurify.

## Markdown a PDF

- Conversión con `marked` (MIT, GFM: tablas, listas de tareas, tachado) y saneamiento con
  `DOMPurify` (Apache-2.0 / MPL-2.0, se usa bajo Apache-2.0): sin scripts, manejadores de eventos,
  `javascript:`, estilos en línea, formularios ni iframes.
- **PDF con el diálogo de impresión del navegador** («Guardar como PDF»): texto real y seleccionable,
  sin librerías de PDF ni servidor. Al imprimir se monta el documento en `<body>` y la hoja de impresión
  oculta el resto del sitio; el primer `#` da el nombre del archivo. Tamaño A4/Carta y márgenes con
  páginas con nombre (`@page a4-normal`, etc.).
- `\newpage` en una línea propia = salto de página (se ignora dentro de bloques de código).
- Abrir `.md/.markdown/.txt` (máx. 2 MB, también arrastrando), guardar `.md`, borrador y formato en
  `localStorage` del propio navegador (validado al leer).
- Limitación: con la CSP prevista (`img-src 'self' data:`) las imágenes remotas del Markdown no se
  muestran en producción.

## Buscador del catálogo

- Campo de búsqueda (`role="search"`) arriba de las tarjetas: filtra mientras se escribe por nombre,
  resumen, rasgos y `keywords` de cada aplicación (`apps.items.<id>.keywords`, por idioma).
- Ignora tildes y mayúsculas («diagráma» encuentra «Diagramas») y exige todas las palabras, en
  cualquier orden. La consulta vive en la URL (`/aplicaciones?q=pdf`): se puede compartir.
- Contador accesible («1 de 2 aplicaciones», `role="status"`), botón para borrar, Escape limpia y
  aviso con «Ver todas» cuando no hay resultados.

## Diagramas de flujo (`/aplicaciones/diagramas-de-flujo`)

Editor de diagramas de flujo en el navegador, con referencia de interacción en Archify (alcance de
un nodo, rutas punto a punto con pulso animado, colores por tipo). Sin dependencias nuevas.

```
tools/flow-diagram/
├── FlowDiagramApp.tsx   proyecto y página abierta, deshacer/rehacer, migas de pan, descargas, modos
├── FlowCanvas.tsx       lienzo SVG: arrastrar, conectar, redimensionar, zoom, edición en el lugar
├── FlowPanels.tsx       formas, páginas, historial, propiedades (enlaces, columnas, tamaño), explorar
├── NodeGraphic.tsx      dibujo común de una forma y marco del dispositivo (lienzo, simulación)
├── SimulateDialog.tsx   «Simular»: recorrido de pantallas con clics, Atrás y lista de pantallas
├── texts.ts             textos es/en
└── lib/
    ├── model.ts         tipos de forma y de página, tamaños, operaciones puras y saneamiento
    ├── project.ts       proyecto de varias páginas: subprocesos, enlaces, árbol, validación
    ├── templates.ts     ejemplos: compra (con subproceso), aprobación, modelo de datos, app móvil
    ├── geometry.ts      formas, textos ubicados, curvas de conexión (métricas de Helvetica)
    ├── graph.ts         alcance aguas arriba/abajo, ruta más corta (BFS), orden de lectura
    ├── exporters.ts     SVG, PDF de varias páginas con enlaces, .drawio multipestaña y JSON v2
    ├── zip.ts           ZIP sin compresión con CRC32
    └── package.ts       paquete descargable
```

- **Editar:** 7 tipos de forma (inicio, proceso, decisión, entrada/salida, base de datos, documento,
  fin); agregar con clic o arrastrando desde el panel; mover (rejilla de 8 px, Alt = libre);
  conectar arrastrando desde los puntos del borde o con «Conectar con…»; doble clic para editar el
  texto; etiquetas y 8 colores por conexión (o «según la forma de origen»); invertir sentido,
  duplicar, eliminar; deshacer/rehacer (100 pasos, Ctrl/⌘+Z/Y).
- **Explorar:** al elegir una forma se resalta lo que llega a ella y lo que sigue, el resto se
  atenúa y las conexiones alcanzadas muestran un pulso con su color. «Trazar ruta» marca origen y
  destino (en el lienzo o con listas) y «Recorrer ruta» avanza paso a paso. La leyenda filtra por
  tipo de forma. Solo usa conexiones dibujadas: nunca inventa caminos.
- **Proyectos de varias páginas (29 dic 2026):** cada proyecto reúne páginas de tres tipos:
  *diagrama de flujo*, *modelo de base de datos* (tablas con columnas, tipo y llave PK/FK, notas y
  relaciones con cardinalidad 1:1, 1:N, N:M) y *pantalla* móvil (390×844) o web (1280×800) con
  12 formas propias: encabezado, texto, botón, campo, imagen, tarjeta, lista y menú (elementos
  separados por «|»), con tamaño ajustable (agarre o campos de ancho y alto).
  - **Subprocesos:** «Crear subproceso» convierte un paso en subproceso con su propia página
    (Inicio → paso → Fin) enlazada; se navega con «Ir a la página» y migas de pan.
  - **Enlaces:** subprocesos y elementos de pantalla llevan a otra página («Al hacer clic, ir a»);
    desde un botón, «Crear pantalla nueva» crea y enlaza la siguiente. Eliminar una página quita
    los enlaces hacia ella; la principal no se elimina. Máximo 40 páginas.
  - **Simular:** recorre las pantallas con clics (o teclado) como en la aplicación real, con Atrás,
    Volver al inicio y lista de pantallas; un clic fuera resalta los elementos enlazados.
  - **PDF enlazable:** con varias páginas trae índice enlazado, marcadores, una página por diagrama y
    anotaciones `/Link` con `/Dest` a la página destino (subprocesos, botones, «Volver a…»).
    Verificado con PDFKit de macOS: todos los destinos apuntan a la página correcta.
  - **.drawio:** una pestaña por página; los enlaces usan `link="data:page/id,…"` (clic en
    diagrams.net abre la pestaña).
  - **Formato:** `ronp-flow` versión 2 (`{format, version: 2, project: {pages}}`); los archivos v1
    y los diagramas guardados antes se abren como proyecto de una página.
- **Historial:** por usuario en el servidor (ver `cuentas-y-proyectos.md`); buscar, abrir, duplicar, descargar, eliminar;
  nuevo en blanco o desde ejemplos; importar el `.flujo.json`. Al abrir por primera vez carga el
  ejemplo «Compra en línea».
- **Descarga en paquete (ZIP):** `<nombre>.pdf` (A4 vectorial, texto seleccionable, título, resumen
  y leyenda), `<nombre>.drawio` (editable en diagrams.net, gratis), `<nombre>.flujo.json` (se
  vuelve a abrir aquí), `<nombre>.svg` y `LEEME.txt`. También «Solo PDF» y «Solo editable».
  El PDF y el SVG usan la misma geometría que la pantalla.
- **Accesibilidad:** formas enfocables con nombre («Decisión: ¿Tiene cuenta?. 1 entradas, 2 salidas»),
  teclado completo (flechas, Intro, Supr), panel de propiedades con alternativas a cada gesto y
  «Descripción del diagrama en texto». Con movimiento reducido no hay pulsos; fuera de pantalla las
  animaciones se pausan (`useSceneActivity`).
- **Límites:** 150 formas, 300 conexiones, 80 caracteres por texto, importación de 1 MB. Todo dato
  externo (localStorage o archivo) pasa por `sanitizeDiagram`.
- **Verificación:** 20 pruebas unitarias (`tests/unit/flow-diagram.test.tsx`, incluye axe) y 25/25
  comprobaciones en Chromium real (`docs/design/evidence/diagramas-flujo/`): arrastre, conexión,
  soltar desde el panel, zoom, explorar, ruta, historial tras recargar, descargas, temas, móvil,
  movimiento reducido y sin desbordes de 360 a 1920 px. El PDF descargado se validó aparte
  (pypdfium2: texto con tildes extraíble; render en `pdf-exportado.png`).

## Conversor de unidades y monedas (`/aplicaciones/conversor-de-unidades`)

```
tools/unit-converter/
├── UnitConverterApp.tsx      calculadora, equivalencias, fuentes de las tasas y hoja de conversiones
├── useRates.ts               GET /api/v1/rates; un fallo se reintenta solo una vez (1,5 s)
├── texts.ts                  textos es/en, incluidos los nombres de cada unidad
└── lib/
    ├── units.ts              10 categorías físicas con factores exactos (SI / NIST SP 811) y temperatura
    ├── number.ts             lectura con coma o punto decimal y miles; formato por idioma y moneda
    ├── rates.ts              validación de la respuesta, conversión vía USD, nombres (Intl) y orden
    └── sheet.ts              hoja guardada (validación al abrir, tope 100 filas) y CSV seguro
```

- **Categorías:** monedas, longitud, peso, temperatura, volumen (medidas de EE. UU.), superficie,
  velocidad, tiempo, datos (prefijos SI e IEC), presión y energía.
- **Monedas:** tasas por 1 USD que entrega el backend (`modules/rates`), con caché de 1 h y fuentes
  abiertas: ExchangeRate-API (≈160 monedas) y mindicador.cl (CLP, UF = `CLF`, UTM). El navegador nunca
  llama a terceros. La página muestra la fecha de consulta, enlaza las fuentes y avisa si alguna
  fuente no respondió (`stale`). Valores referenciales.
- **Fuentes en paralelo:** `GetRates` consulta las fuentes a la vez con un tope total de 7 s; una
  fuente colgada se descarta sin demorar la respuesta (antes se esperaba cada una en serie y la
  primera carga podía superar los 10 s del cliente HTTP).
- **Números:** se aceptan `1500`, `12,5`, `1.250,75` y `1,250.75`; en español `1.500` es mil
  quinientos. Sin notación científica ni texto. La temperatura bajo el cero absoluto se rechaza.
- **Hoja de conversiones:** «Anotar en la hoja» fija el resultado (y, en monedas, la fecha de las
  tasas). La hoja se guarda en el historial personal (`unitConverter`) solo con «Guardar»; se
  descarga como CSV con punto y coma y BOM, con fórmulas neutralizadas.
- **Verificación:** 20 pruebas (`tests/unit/unit-converter.test.tsx`, incluye axe) + prueba del
  backend con una fuente colgada; 8/8 comprobaciones en Chromium real con la API, tasas reales y
  PostgreSQL (`docs/design/evidence/conversor/`).

## Navegación

Con 8 secciones la barra completa necesitaba ~1262 px: se mostró desde 1300 px (antes 1180); con
«Servicios» (9 secciones, ver `servicios.md`) pasa a 1380 px. Antes de Servicios:
la firma desde 1440 px y los perfiles desde 1500 px. Verificado sin desbordes de 1024 a 1920 px
en ambos idiomas (`docs/design/evidence/aplicaciones/`).
