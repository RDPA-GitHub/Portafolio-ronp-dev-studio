# Changelog

## P000 · 2026-12-14
- Inicialización del repositorio, documentación de planificación (docs/p000) y referencias visuales.

## P001 · 2026-12-14 (pendiente de aprobación)
- Isotipo re-vectorizado desde REF-001 (IoU 0,988) y 21 variantes del logo (SVG + PNG + ICO + Open Graph).
- Design tokens de 3 niveles (DTCG + CSS) con temas claro/oscuro y contraste verificado (100/100).
- Documentación del sistema de diseño y guía de marca.
- Prototipo navegable «Design Studio» (React + TS + Vite), aislado, con concepto de inicio y catálogo de componentes.

## P002 · 2026-12-14 (pendiente de aprobación)
- Monorepo `frontend/` + `backend/` + `infrastructure/` con verificación completa (`scripts/verificar.sh`) y CI de GitHub Actions (sin despliegue).
- Backend Spring Boot 4.2 / Java 25: módulo `settings` hexagonal, seguridad cerrada por defecto, Problem Details con `requestId`, health check mínimo, perfiles dev/test/prod; 20 pruebas (incluye 7 reglas ArchUnit).
- Frontend React 19 / TS 6 / Vite 8: tokens de P001 por capas, tema claro/oscuro/sistema sin destello, i18n por URL, cliente HTTP único, origen de contenido API/demo (demo bloqueada en producción), pantalla técnica temporal; 26 pruebas.
- Fuente única de design tokens movida a `frontend/design-tokens/`; el prototipo de P001 la reutiliza.
- Documentación de arquitectura, convenciones de API, ADR 0001–0007, inventario de dependencias, plan de despliegue en el Folio y plantillas Nginx/systemd.

## P003 · 2026-12-14 (pendiente de aprobación)
- Layout público completo: AppShell, RootLayout (idioma y desplazamiento), PublicLayout, encabezado fijo con superficie al desplazar, navegación de escritorio con indicador activo, menú móvil sobre `<dialog>` modal, pie profesional y «volver arriba».
- Componentes base: BrandLogo (logotipo horizontal de P001 como texto real), Button, IconButton, ThemeSwitcher (+ alternancia rápida), LanguageSwitcher (ES | EN), SocialLinks (solo URLs aprobadas y validadas), PageContainer, SectionContainer, LoadingState, ErrorState.
- Rutas públicas de las 7 secciones (+ `/proyectos/:slug`, `/404`, `/estado` de diagnóstico) con páginas provisionales rotuladas «En construcción»; preferencia de idioma persistente.
- 49 pruebas de frontend (23 nuevas de layout, componentes y accesibilidad con axe-core) y verificación en Chromium real: 19 anchos × 2 temas sin desbordes, 36/36 comprobaciones, 26/26 análisis axe sin infracciones; capturas en `docs/design/evidence/P003/`.
- Cambio de tema con barrido circular desde el botón pulsado (View Transitions API), igual que el panel de monitoreo; sin la API o con movimiento reducido, cambio sin barrido.
- Barrido de tema con anillo sombreado; modo claro «Clear Ocean» más vivo (contraste verificado); eslogan traducido según el idioma activo.

## P004 · Portada, Hero y presentación profesional (14 dic 2026, pendiente de aprobación)
- Portada real: Hero (presentación de Ronald Peña + escena de marca con el isotipo original), tecnologías
  principales, principios de ingeniería, proyectos destacados, explorar el portafolio y contacto.
- Contenido tipado y separado de la presentación (proveedor local reemplazable por la API).
- Escena CSS/SVG con pausa fuera de pantalla, profundidad con el puntero solo en escritorio y respeto a
  movimiento reducido. SEO inicial (título, descripción y Open Graph por idioma).
- 67 pruebas; verificación en Chromium (desbordes, teclado, táctil, axe, rendimiento medido).

## P005 · Sobre mí, perfil y trayectoria profesional (15 dic 2026, pendiente de aprobación)
- Página `/sobre-mi` real (fragmento propio): cabecera editorial, retrato con composición de identidad
  (sin foto autorizada), perfil profesional, mapa de evolución tecnológica, Professional DNA interactivo,
  áreas de especialización con su naturaleza, filosofía, metodología interactiva, visión RONP, objetivos
  y contacto. Todo en español e inglés, ambos temas.
- Contratos tipados con estado de verificación y política de publicación (lo pendiente no se publica
  como hecho confirmado en una publicación pública). Identidad profesional compartida con la portada.
- Componentes compartidos: fondo ambiental, llamado a contacto, `useSceneActivity`, `useDocumentMeta`.
- 93 pruebas de frontend (26 nuevas); verificación en Chromium: 22/24 (fallan solo los LCP con CPU limitada).

## P006 · Skills y RONP Technology Universe (15 dic 2026, pendiente de aprobación)
- Página `/skills` real: héroe compacto, explorador (búsqueda, filtros, vistas Universo y Cuadrícula, leyenda
  de conexiones, panel de detalle), tecnologías principales, aplicación en proyectos, ecosistema de IA,
  infraestructura (solo conceptos) e invitación a los proyectos; ES/EN, temas oscuro y claro.
- Catálogo tecnológico compartido y tipado (`features/technology`): 9 especialidades, 74 tecnologías,
  67 relaciones tipadas, usos por proyecto con estado; validación de integridad; estados de conocimiento
  cualitativos y configurables (sin porcentajes); todo «pendiente» hasta su aprobación y nada pendiente de
  validación se publica como capacidad.
- Technology Universe con motor propio (React + SVG, sin dependencias nuevas, fragmento diferido): expandir y
  contraer especialidades con transición, zoom/desplazamiento/encuadre, ratón, táctil y teclado, rueda solo
  con Ctrl/⌘, conexiones con trazo propio por tipo, versión en texto equivalente.
- Tokens nuevos: color por especialidad (contraste ≥ 4,5:1 en ambos temas) y colores del grafo.
- 26 pruebas nuevas (119 en total) y verificación en Chromium real: 15/15 comprobaciones, 9 análisis axe sin
  infracciones, 72 combinaciones sin desborde; evidencias en `docs/design/evidence/P006/`.

## P007 · Galería interactiva de proyectos — RONP Project Showcase (15 dic 2026, pendiente de aprobación)
- Página `/proyectos` real: cabecera con indicadores calculados, proyectos destacados (navegación manual, sin
  reproducción automática), galería con buscador, filtros combinados (O dentro de un grupo, Y entre grupos),
  orden, estado compartible en la URL, vistas Showcase y Ecosystem, vista previa modal con galería multimedia,
  matriz proyecto ↔ tecnología e invitación; ES/EN, temas oscuro y claro.
- Catálogo de proyectos tipado y compartido (`features/projects`): 3 proyectos (RONP Dev Studio, RONP Agent
  Center, RONP Gym) con estados de desarrollo, despliegue y publicación separados, identidad visual propia,
  validación de integridad y de enlaces/medios seguros; todo «pendiente» hasta su aprobación. UNBROKEN, RONP
  Smart Key y RONP Ecosystem fuera del paquete hasta autorización.
- La portada y Skills consumen el catálogo (fuente única); integración en ambos sentidos con Technology Universe.
- `/proyectos/:slug` preparada para P008 (estado temporal explícito, `noindex`).
- Capturas reales del portafolio en WebP; en una publicación pública la build no incluye contenido pendiente
  (ni datos ni imágenes). Carga progresiva de la galería; catálogo sintético solo de desarrollo.
- 33 pruebas nuevas (152 en total) y verificación en Chromium real: 29/29 comprobaciones, 10 análisis axe sin
  infracciones, 72 combinaciones sin desborde; evidencias en `docs/design/evidence/P007/`.

- Ajuste (15 dic 2026): se agregan **RONP Digital Task App** (app móvil y web de tareas) y **UNBROKEN
  QR Commerce** (proyecto de cliente, con autorización comunicada por el propietario; familia nueva
  «Clientes»), sin enlaces ni capturas, en `pending`. El ecosistema agrupa por familia y dibuja solo las
  tecnologías compartidas que caben sin montarse (el resto, en la versión en texto).

## Animaciones e interactividad (16 dic 2026, pendiente de aprobación)
- Rama `feature/animaciones-interactivas`: estilo de movimiento adaptado de un video de referencia, sin
  copiar su nombre, textos ni cifras. Solo CSS y SVG.
- Barrido de luz en «Peña» (capa superpuesta: no afecta el LCP), reflejo en los botones primarios,
  acercamiento lento y destello en la escena del Hero, pulso en la arquitectura, anillo y conteo de las cifras
  reales de Proyectos, recorrido luminoso de los principios con onda sincronizada y botón de pausa (WCAG
  2.2.2), pulso en las líneas señaladas del ecosistema, anillo en el indicador de desplazamiento y reflejo en
  «Vista previa».
- Movimiento reducido: ninguna animación. Detalle y mediciones en `docs/design/animaciones-interactivas.md`;
  evidencias en `docs/design/evidence/animaciones/`.
- 1 prueba nueva (154 en total); navegador 33/33 comprobaciones.

## P008 · Casos de estudio — RONP Project Intelligence (16 dic 2026, pendiente de aprobación)
- `/proyectos/:slug` es un motor de casos de estudio guiado por datos: compone solo las secciones con contenido
  autorizado (Hero con identidad del proyecto, navegación de secciones, resumen, problema y solución, Feature
  Explorer, arquitectura, flujos, tecnologías, interfaces, decisiones, retos, seguridad, rendimiento, evolución,
  evidencias, demostraciones, relacionados, anterior/siguiente y contacto). Sin caso autorizado: estado parcial.
- RONP Architecture Explorer (React + SVG propios): niveles C4 con datos, contenedores expandibles, selección
  con conexiones resaltadas y panel de detalle (lateral / inferior), zoom, ajuste, centrado, teclado, versión en
  texto y orientación automática. Data Flow Explorer: recorridos paso a paso explicativos, nunca telemetría.
- Caso de RONP Dev Studio **en revisión** (todo `pending`, evidencias sin autorizar): solo en la vista previa; la
  build pública no lo incluye. Smart Key y Ecosystem siguen fuera (404).
- Transición compartida tarjeta → Hero (`<ViewTransition>`), regreso a la galería con sus filtros, Skills enlaza
  al caso de estudio. Textos del caso en el fragmento diferido (paquete principal sin cambios: 490 kB).
- 25 pruebas nuevas (179 en total), grafos sintéticos de 10–200 nodos solo en pruebas y desarrollo; evidencias en
  `docs/design/evidence/P008/`; informe en `docs/prompts/P008/P008_REPORT.md`.

- Ajuste (16 dic 2026): la portada y «Productos en primer plano» muestran los 5 proyectos destacados (antes
  se cortaban en 3; RONP Digital Task App y UNBROKEN QR Commerce pasan a destacados). Las fichas de la portada
  muestran la pantalla principal de cada proyecto (captura real o prototipo, rotulado) en vez del monograma.

## Aplicaciones útiles · 28 dic 2026 (pendiente de aprobación)
- Nueva sección «Aplicaciones útiles» (`/aplicaciones`): catálogo extensible (`features/apps/data/appsRegistry.ts`); cada aplicación en su propio fragmento.
- Primera aplicación: **Markdown a PDF** (`/aplicaciones/markdown-a-pdf`): editor con vista previa en vivo, abrir/guardar .md, arrastrar archivos, borrador local, tamaño A4/Carta, márgenes, letra y `\newpage`; exporta con el diálogo de impresión (texto real). Todo en el navegador. Dependencias: marked (MIT) y DOMPurify (Apache-2.0).
- Encabezado: navegación completa desde 1300 px (8 secciones), firma desde 1440 px y perfiles desde 1500 px.
- 19 pruebas nuevas (198 en total); verificación en Chromium: sin desbordes en 22 combinaciones de ancho e idioma, PDF real del ejemplo.

## Servicios · 28 dic 2026 (pendiente de aprobación)

- Nueva sección **Servicios** (`/servicios`): aplicaciones móviles, sistemas a medida y páginas web,
  cada uno con tres niveles (Esencial, Profesional, Avanzado), qué incluye cada nivel, proceso de
  trabajo e invitación a cotizar. Sin precios publicados: todo lleva a Contacto.
- Propuesta oculta en publicación pública (`VITE_PUBLIC_RELEASE`) hasta su aprobación.
- Encabezado con 9 secciones: navegación completa desde 1380 px; firma y perfiles desde 1500 px.
- Pruebas (`tests/unit/services.test.tsx`) y verificación en navegador (`docs/design/evidence/servicios/`).

## Demostración del proceso · 28 dic 2026 (pendiente de aprobación)

- En Servicios, «Cómo trabajamos» pasa a ser una demostración animada e interactiva: seguimiento por
  etapas (como un envío) y un teléfono con «historias» por etapa (notificación, escena animada, lo que
  recibe el cliente), con un proyecto de ejemplo rotulado.
- Reproducción automática con pausa (botón, cursor, fuera de pantalla); movimiento reducido sin
  animaciones. Solo CSS y SVG.
- Pruebas (`tests/unit/journey.test.tsx`) y verificación en navegador (27/27, `docs/design/evidence/servicios/`).

## Portal del cliente · 28 dic 2026 (pendiente de aprobación)

- En Servicios, nueva sección «Mira tu proyecto avanzar» (`#seguimiento`): un portal del cliente
  simulado con las reglas del monitoreo de proyectos (% solo de desarrollo; integraciones y
  publicación aparte; contadores; pestañas Tu parte, Lo que falta, Fases, Hecho y Actividad).
- 100 % interactivo: tipo de proyecto (app, sistema, web), línea de tiempo, simular avance, aprobar o
  pedir cambios (que agregan ajustes y corren el calendario) y una vista previa del producto que pasa
  de bocetos a versión funcional (se puede tocar) y en línea.
- Pruebas (`tests/unit/portal.test.tsx`, 14) y verificación en navegador (29/29,
  `docs/design/evidence/portal-cliente/`).

## Diagramas de flujo y buscador de aplicaciones · 29 dic 2026 (pendiente de aprobación)
- Nueva aplicación «Diagramas de flujo» (`/aplicaciones/diagramas-de-flujo`): editor en el navegador con
  7 tipos de forma, conexiones con etiqueta y color, arrastrar y conectar, edición en el lugar, zoom,
  deshacer/rehacer y modo Explorar (alcance de cada paso y rutas con recorrido animado, al estilo Archify).
- Historial de diagramas en el navegador (buscar, abrir, duplicar, eliminar, importar) y descarga en paquete
  ZIP: PDF vectorial + `.drawio` editable + `.flujo.json` + SVG + LEEME, sin dependencias nuevas.
- Buscador en «Aplicaciones útiles»: sin tildes ni mayúsculas, por nombre, resumen, rasgos y palabras clave;
  consulta en la URL (`?q=`).
- 24 pruebas nuevas (250 en total) y 25/25 comprobaciones en Chromium; evidencia en
  `docs/design/evidence/diagramas-flujo/`.

## Contador de visitas · 29 dic 2026 (pendiente de aprobación)
- Contador público en el pie («N visitas») con modal de detalle: cifras totales y de hoy, visitas por sección
  (barras) y últimos 14 días (columnas), con ayuda emergente, teclado y vista en tabla.
- Backend: módulo hexagonal `visits` con almacén en archivo (escritura atómica, tolera archivos dañados),
  `POST /api/v1/visits` anónimo sin CSRF (sin sesión) y `GET /api/v1/visits/summary`; filtro de bots y límite
  por origen solo en memoria.
- Privacidad: solo cifras agregadas; sin IP, cookies ni identificadores; visitante único decidido por una
  marca diaria del propio navegador; se respeta DNT y Global Privacy Control.
- 12 pruebas de backend, 8 de frontend (258 en total) y 22/22 comprobaciones en Chromium;
  evidencia en `docs/design/evidence/contador-visitas/`.

## Cuentas y aplicaciones por usuario · 29 dic 2026 (pendiente de aprobación)
- Cuentas con correo verificado, recuperación de contraseña y «Mi cuenta» (perfil, plan, seguridad, eliminar
  cuenta). El dueño tiene uso libre; el resto, plan gratuito preparado para cobros futuros.
- Aplicaciones bloqueadas hasta ingresar (catálogo, cada aplicación y la API).
- Historial por usuario en PostgreSQL: solo lo que se guarda con «Guardar» (Ctrl/⌘+S), con «Mis diagramas» y
  «Mis documentos»; sin autoguardado ni datos en el navegador. Control de versiones entre pestañas.
- Tasas de cambio desde fuentes abiertas (open.er-api.com, mindicador.cl) servidas por el backend con caché.
- Detalle en `docs/architecture/cuentas-y-proyectos.md`; evidencia en `docs/design/evidence/cuentas-y-apps/`.

## Diagramas de varias páginas · 29 dic 2026 (pendiente de aprobación)
- Proyectos con varias páginas enlazadas: flujos con subprocesos, modelos de base de datos (tablas,
  columnas PK/FK, cardinalidad) y pantallas móviles o web (12 elementos de interfaz, tamaño ajustable).
- «Simular»: recorrido de las pantallas con clics, como un prototipo navegable.
- PDF enlazable (índice, marcadores, enlaces internos a la página destino) y .drawio con una pestaña por
  página y enlaces entre ellas; JSON `ronp-flow` v2 compatible con los archivos anteriores.
- Nuevos ejemplos: modelo de una tienda y app móvil de una tienda; «Compra en línea» trae un subproceso.
- 30 pruebas del diagramador (276 en total) y 16/16 comprobaciones en Chromium real con la API y PostgreSQL de prueba;
  evidencia en `docs/design/evidence/diagramas-multipagina/`.

## Conversor de unidades y monedas · 29 dic 2026
- Nueva aplicación «Conversor de unidades y monedas» (`/aplicaciones/conversor-de-unidades`), bloqueada sin cuenta:
  11 categorías (monedas y 10 físicas, con factores exactos), intercambio, tasa unitaria e inversa, equivalencias
  en todas las unidades y copia del resultado.
- Monedas con tasas actualizadas desde la API (ExchangeRate-API + mindicador.cl: UF y UTM), fecha y fuentes visibles,
  aviso si alguna fuente no respondió y reintento (automático una vez y manual).
- Hoja de conversiones guardable en el historial personal, con nombre propio, y descarga CSV segura.
- Backend: las fuentes de tasas se consultan en paralelo con un tope de 7 s (una fuente caída ya no demora la respuesta).
- 20 pruebas nuevas del conversor + 1 del backend; catálogo y buscador actualizados (3 aplicaciones). Evidencia en
  `docs/design/evidence/conversor/`.

## Bienvenida y despedida de la cuenta · 31 dic 2026
- Al ingresar, tarjeta animada con el logo que saluda por el nombre e invita a aprovechar la vista en la que está
  la persona (un mensaje por sección y por aplicación, en ambos idiomas). No aparece al recargar con sesión abierta.
- Al cerrar sesión, despedida «¡Nos vemos pronto!» con su propia animación.
- No bloquea la página: se va sola, se detiene con el puntero o el foco encima y se cierra con el botón o Escape.
  Respeta el movimiento reducido y se anuncia a los lectores de pantalla.

## Modelado 3D · Pieza desde cero al estilo Inventor (31 dic 2026)
- Una pieza en blanco empieza mostrando los planos XY, XZ e YZ con su nombre; se eligen en la vista, en el aviso o en el árbol («Origen y planos»).
- El croquis se dibuja de frente al plano, con la pieza detrás, y parte encuadrado y centrado.
- Medidas en cada lado mientras se dibuja; después, un clic en la medida de cualquier lado permite escribir la exacta (Tab: lado siguiente). Polígonos: medida del lado y número de lados.
- El menú del clic derecho ahora se ve también en pantalla completa y se abre con Control + clic en Mac; sobre un plano ofrece «Croquis en…».
- Ensamblaje: «Unir caras» (cara contra cara o niveladas, con separación). Es una colocación única, no una restricción permanente.
- La vista encuadra la primera geometría de la pieza.

## Modelado 3D · Seguir editando la pieza (31 dic 2026)
- Las aristas y las caras del sólido se eligen con un clic (Mayús suma más) y ofrecen sus comandos en una barra, en el clic derecho y en el grupo «Modificar»: redondeo, chaflán, vaciado, empujar cara, taladro en el punto tocado y croquis sobre la cara.
- Estas operaciones quedan en el árbol, se editan con doble clic y avisan si la medida no cabe, sin estropear la pieza.
- Un croquis con figuras que se cruzan se divide en zonas: se extruyen solo las elegidas y el mismo dibujo sirve para otra extrusión con distinta distancia (copia independiente).
- Croquis apoyado en la pieza: ajuste a extremos, puntos medios, centros y tangencias, «Proyectar geometría» y líneas sueltas para la operación nueva «Nervio».
- Corregido: al dibujar, un clic sobre una cota ya no impide poner el punto (por ejemplo, un segundo círculo concéntrico).
- Manual integrado con el capítulo «Seguir trabajando la pieza» en ambos idiomas.
- Límites: el motor trabaja con mallas, no con superficies exactas; los redondeos se aproximan con facetas y algunas esquinas complejas pueden rechazarse.
