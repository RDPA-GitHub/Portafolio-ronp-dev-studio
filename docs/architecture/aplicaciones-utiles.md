# Aplicaciones útiles

Zona pública `/aplicaciones` (y `/en/aplicaciones`) con herramientas que funcionan **en el navegador**:
sin cuentas, sin servidor y sin enviar archivos a ninguna parte.

## Estructura

```
frontend/src/features/apps/
├── AppsPage.tsx              catálogo (tarjetas)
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

## Navegación

Con 8 secciones la barra completa necesitaba ~1262 px: se mostró desde 1300 px (antes 1180); con
«Servicios» (9 secciones, ver `servicios.md`) pasa a 1380 px. Antes de Servicios:
la firma desde 1440 px y los perfiles desde 1500 px. Verificado sin desbordes de 1024 a 1920 px
en ambos idiomas (`docs/design/evidence/aplicaciones/`).
