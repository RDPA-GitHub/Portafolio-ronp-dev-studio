# Servicios

Sección pública `/servicios` (`/en/servicios`): publicidad de los servicios de desarrollo, con tres
tipos y tres niveles de alcance cada uno. Pedida por el propietario el 28 dic 2026.

## Contenido

| Servicio | Esencial | Profesional | Avanzado |
|---|---|---|---|
| Aplicaciones móviles | App informativa o prototipo | Cuentas de usuario, API, notificaciones, tiendas | Pagos, funciones del teléfono, panel web, integraciones |
| Sistemas a medida | Un proceso digitalizado | Varios módulos, roles, Excel/PDF, respaldos | Integraciones, automatización, auditoría, soporte |
| Páginas web | Página de presentación | Sitio corporativo administrable | Plataforma con usuarios, ventas o reservas |

Además: «Todos los niveles incluyen», «Cómo trabajamos» (4 pasos) y una invitación final.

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
├── ServicesRoute.tsx         propuesta en vista previa · provisional en publicación pública
└── ServicesPage.lazy.ts      punto de entrada diferido
```

Agregar un servicio: una entrada en `servicesCatalog.ts` y sus textos con los tres niveles en
`texts.ts` (ambos idiomas). Agregar un nivel: `SERVICE_LEVELS` + textos (el indicador usa la posición).

## Navegación

Con 9 secciones la barra completa necesita ~1358 px en español: se muestra desde 1380 px (antes
1300); la firma «by Ronald Peña» y los perfiles, desde 1500 px. Verificado sin desbordes de la página
ni del encabezado de 1024 a 1920 px en ambos idiomas (`docs/design/evidence/servicios/`).
