# Servicios

Sección pública `/servicios` (`/en/servicios`): publicidad de los servicios de desarrollo, con tres
tipos y tres niveles de alcance cada uno. Pedida por el propietario el 28 dic 2026.

## Contenido

| Servicio | Esencial | Profesional | Avanzado |
|---|---|---|---|
| Aplicaciones móviles | App informativa o prototipo | Cuentas de usuario, API, notificaciones, tiendas | Pagos, funciones del teléfono, panel web, integraciones |
| Sistemas a medida | Un proceso digitalizado | Varios módulos, roles, Excel/PDF, respaldos | Integraciones, automatización, auditoría, soporte |
| Páginas web | Página de presentación | Sitio corporativo administrable | Plataforma con usuarios, ventas o reservas |

Además: la demostración «Tu proyecto, en vivo y paso a paso» (abajo), «Todos los niveles incluyen» y
una invitación final.

## Demostración del proceso (`#como-trabajamos`)

Pedida el 28 dic 2026: explicar el proceso con estilo de publicidad interactiva. Se combinan dos
patrones conocidos de interfaz, **sin copiar marcas, colores ni textos** de ninguna aplicación:

- **Seguimiento por etapas** (como el seguimiento de un envío): 7 etapas con estado Completada / En
  curso / Próxima, barra de avance (`<progress>`) y porcentaje. Cada etapa es un botón.
- **Historias en un teléfono**: barras de progreso por etapa, notificación que «llega», escena animada
  (chat, propuesta con nivel recomendado, boceto → diseño final, tablero de tareas, pruebas, lanzamiento
  con confeti y pedido, gráfico de visitas) y, debajo, título, descripción y «Recibes: …».
- Proyecto **ficticio y rotulado** («Tienda Aurora · Proyecto de ejemplo»; dominio `aurora.example`;
  gráfico con «Datos de ejemplo»). Sin plazos ni montos.

Comportamiento:

- Avanza sola (6,5 s por etapa, en bucle); el avance lo marca `animationend` de la barra activa.
- Pausa: botón Pausar/Reproducir (WCAG 2.2.2), cursor sobre el teléfono y, sola, fuera de pantalla o
  con la pestaña oculta (`useSceneActivity`). Tocar los lados del teléfono = etapa anterior/siguiente
  (en teclado, los botones del seguimiento y de los controles).
- Mientras se reproduce, el texto no se anuncia (`aria-live="off"`); pausada, sí (`polite`).
- Movimiento reducido: sin reproducción automática, sin botón de reproducir y 0 animaciones; cada
  escena queda en su estado final (regla de los estilos: base = estado final, la animación parte del inicial).
- Solo CSS y SVG, sin librerías. Escenas decorativas `aria-hidden`; su sentido está en el texto.

Archivos: `features/services/journey/` (`ProjectJourney.tsx`, `JourneyScene.tsx`, `texts.ts`, CSS).
Verificación: `docs/design/evidence/servicios/verificacion-demo.cjs` (27/27) y capturas `demo-*.png`.

- **Sin precios ni plazos publicados**: cada nivel muestra «Valor según alcance» y lleva a Contacto
  («Cotizar este nivel»). Una prueba impide publicar montos o plazos con cifras por error.
- **Propuesta pendiente de aprobación** (`docs/content/pendientes-validacion.md`, `servicios.*`):
  con `VITE_PUBLIC_RELEASE=true` la ruta muestra la página provisional y los textos no entran al bundle.

## Estructura

```
features/services/
├── data/servicesCatalog.ts   servicios (id, ancla, ícono) y niveles en orden
├── texts.ts                  textos es/en (misma forma, validada en pruebas)
├── ServicesPage.tsx          página
├── journey/                 demostración animada del proceso
├── ServicesRoute.tsx         propuesta en vista previa · provisional en publicación pública
└── ServicesPage.lazy.ts      punto de entrada diferido
```

Agregar un servicio: una entrada en `servicesCatalog.ts` y sus textos con los tres niveles en
`texts.ts` (ambos idiomas). Agregar un nivel: `SERVICE_LEVELS` + textos (el indicador usa la posición).

## Navegación

Con 9 secciones la barra completa necesita ~1358 px en español: se muestra desde 1380 px (antes
1300); la firma «by Ronald Peña» y los perfiles, desde 1500 px. Verificado sin desbordes de la página
ni del encabezado de 1024 a 1920 px en ambos idiomas (`docs/design/evidence/servicios/`).
