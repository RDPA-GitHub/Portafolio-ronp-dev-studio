# 05 · Plan maestro P000–P024

Cada fase termina con: commit local, algo visible o ejecutable en el Folio y una nota corta en `CHANGELOG.md`. Las fases marcadas con 🔒 necesitan autorización o una acción del propietario.

| Fase | Nombre | Resultado verificable | Depende de |
|---|---|---|---|
| **P000** | Inicialización y planificación | Este paquete de documentos + referencias en el repo | — |
| **P001** | Identidad visual | Logo recoloreado (SVG y variantes), tokens claro/oscuro, tipografías y **mockup navegable del hero** en ambos temas, servido en el Folio solo por LAN → 🔒 aprobación | P000 |
| **P002** | Fundaciones del repositorio | `web/` (Vite + TS + Router) y `api/` (Boot 4.2 + Maven Wrapper) compilando; versiones fijadas; lint, formato y scripts `build`/`test` con límites de memoria | P001 |
| **P003** | Design system en código | Tokens, temas, tipografía, Button, IconButton, Card, GlassPanel, Chip, Badge, Tabs, Input/Textarea, Toast; página interna `/_design` | P002 |
| **P004** | Shell de la aplicación | Encabezado, navegación con píldora activa, menú móvil, selector de tema e idioma, pie, rutas es/en, «saltar al contenido», página 404 | P003 |
| **P005** | Inicio (hero completo) | Hero con logo, anillo, escena, CTA, tecnologías, franja cualitativa y tarjetas destacadas (datos locales provisionales) | P004 |
| **P006** | Backend base | Esqueleto hexagonal, módulos vacíos, `/api/v1` con health, Spring Security base, Flyway `V001`, pruebas ArchUnit/Modulith → 🔒 crear base y roles (sudo) | P002 |
| **P007** | Contenido público por API | Módulos `profile`, `skills`, `career`, `portfolio` (lectura) + datos semilla `[[PENDIENTE]]`; cliente tipado desde OpenAPI | P006 |
| **P008** | Sobre mí + Skills | Páginas completas conectadas a la API | P005, P007 |
| **P009** | Proyectos | Galería con filtros y URL compartible, vista de detalle, galería de capturas accesible | P007 |
| **P010** | Experiencia + CV | Línea de tiempo, formación, certificaciones, descarga del CV | P007 |
| **P011** | RONP Tech Lab | Sección de experimentos y arquitectura saneada (diagramas SVG) | P007 |
| **P012** | Contacto | Formulario, ALTCHA, honeypot, límite de envíos, guardado y aviso por correo (postfix local) | P006 |
| **P013** | Identidad y auditoría | Login admin, Argon2id, TOTP opcional, roles, CSRF, bloqueo por intentos, `audit_event` | P006 |
| **P014** | Admin I: perfil y trayectoria | CRUD de perfil, skills, experiencia, formación y certificaciones con vista previa | P013 |
| **P015** | Admin II: proyectos y medios | CRUD de proyectos, orden, destacados, borrador/publicado; subida segura y variantes de imagen | P013 |
| **P016** | Admin III: bandeja y configuración | Mensajes, CV versionado, visibilidad de secciones, enlaces, SEO por página, botón «publicar» | P013 |
| **P017** | SEO | Prerender por ruta e idioma, metadatos, Open Graph, `hreflang`, `sitemap.xml`, `robots.txt`, datos estructurados `Person`, admin con `noindex` | P009–P011 |
| **P018** | Rendimiento y efectos | Presupuestos de Lighthouse, división de código, imágenes AVIF/WebP, caché, logo 3D diferido opcional | P017 |
| **P019** | Pruebas esenciales | Suite e2e (Playwright) de los flujos críticos, axe, regresión visual del hero, integración del backend | P018 |
| **P020** | Auditoría integral independiente (Codex) | Informe de hallazgos clasificado (seguridad, calidad, accesibilidad, rendimiento, arquitectura) | P019 |
| **P021** | Corrección de hallazgos | Hallazgos críticos y altos cerrados; el resto, decidido | P020 |
| **P022** | Endurecimiento de seguridad | CSP final, cabeceras, systemd endurecido, límites en Nginx, revisión de secretos y dependencias | P021 |
| **P023** | Despliegue en el Folio | 🔒 Usuario de sistema, servicio systemd, sitio Nginx, base de producción, nombre `.local`, publicación externa, respaldos y restauración probada | P022 |
| **P024** | Validación final y cierre | Lista de aceptación completa, prueba de restauración, informe de cierre y push/tag `v1.0.0` 🔒 | P023 |

**Ruta crítica**: P001 (aprobación) → P002 → P003 → P004 → P005. El backend (P006) puede avanzar en paralelo desde P002 una vez creada la base.

**Hitos visibles para el propietario**: P001 (mockup del hero), P005 (inicio real), P012 (contacto funcionando), P016 (admin completo), P023 (en línea).
