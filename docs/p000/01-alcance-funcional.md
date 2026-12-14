# 01 · Alcance funcional

Prioridad: **M** = imprescindible para la primera versión publicada · **D** = deseable · **F** = futuro.
Todo contenido marcado `[[PENDIENTE]]` se resuelve con el propietario (ver `docs/content/pendientes-validacion.md`).

## 6.1 Inicio (`/`)

| Elemento | Prioridad | Notas |
|---|---|---|
| Marca RONP DEV STUDIO + logo R (degradado Deep Ocean) | M | Reemplaza «RONALD PEÑA · DEV PORTFOLIO» de la REF-002 |
| Saludo «>_ Hola, soy» + nombre «Ronald Peña» | M | El apellido lleva el degradado de acento |
| Especialización: «Ingeniero Electrónico · Backend · Full-Stack Developer» | M | Texto de la referencia, `[[PENDIENTE: confirmar redacción]]` |
| Párrafo de propuesta de valor | M | Borrador en la referencia; validar |
| CTA «Ver proyectos» y «Descargar CV» | M | El CV se sirve desde el backend (admin lo reemplaza) |
| Accesos a GitHub y LinkedIn | M | URLs `[[PENDIENTE]]` |
| Fila del ecosistema tecnológico (Java, Spring Boot, React, React Native, PostgreSQL, Docker…) | M | Iconos de marca (Simple Icons, CC0); lista validada por el propietario |
| Franja de «aspectos destacados» | M | **Sin cifras inventadas**: se usan atributos cualitativos (p. ej. «Full-Stack · Web · Mobile · Backend», «Seguridad · Calidad · Escalabilidad») hasta validar números |
| Tarjetas de proyectos destacados (3) | M | Visibles según la configuración del admin |
| Indicador de secciones (riel vertical) e indicador de scroll | D | Oculto en móvil |
| Escena visual del hero | M | Ver la decisión pendiente DP-03 en [10](10-bloqueantes-y-pendientes.md) |

## 6.2 Sobre mí (`/sobre-mi`)
Presentación personal y profesional, formación académica, filosofía de desarrollo, objetivos y áreas de especialización (M). Todo el texto lo aporta o valida el propietario.

## 6.3 Skills (`/skills`)
Ocho categorías: Backend, Frontend, Móvil, Bases de datos, DevOps, Infraestructura, Arquitectura de software e Inteligencia artificial (M).
- **Sin porcentajes ni barras de dominio.** Cada skill indica opcionalmente su *contexto de uso* (p. ej. «en producción en UNBROKEN») y puede enlazar a los proyectos donde se aplica.
- Filtro por categoría (M); vínculo skill → proyectos (D).

## 6.4 Proyectos (`/proyectos`, `/proyectos/:slug`)
Galería con filtros por categoría, tecnología y estado (M), y vista de detalle (M) con: nombre, descripción, problema, solución, tecnologías, arquitectura (diagrama saneado), capturas, demostración (D), **estado real** (en desarrollo / en producción / pausado / experimental), enlace público y repositorio solo si están autorizados.

Proyectos candidatos (cada uno requiere validación y nivel de exposición del propietario):

| Proyecto | Estado conocido | Riesgo de exposición |
|---|---|---|
| RONP Ecosystem | `[[PENDIENTE: definición]]` | Infraestructura propia: sanear |
| RONP Gym | SaaS multiempresa en desarrollo | Bajo (propio) |
| RONP Agent Center | Orquestador multiagente; desplegado en la Pi | Medio: sanear rutas, hosts y cuentas |
| UNBROKEN QR Commerce | Proyecto de **cliente**, fase 1 | **Alto**: requiere autorización del cliente; sin datos ni capturas con información real |
| RONP Smart Key | `[[PENDIENTE: definición]]` | Por evaluar |

## 6.5 Experiencia (`/experiencia`)
Línea de tiempo profesional verificada, formación, certificaciones verificadas y CV descargable (M). Sin entradas inventadas: mientras no haya datos, la sección muestra un estado vacío elegante o se oculta desde el admin.

## 6.6 RONP Tech Lab (`/tech-lab`)
Experimentos, arquitectura e infraestructura propia, automatización e IA (D en la primera versión, M para el cierre). Toda la infraestructura se muestra **saneada**: sin IPs, dominios internos, nombres de tailnet, usuarios ni puertos.
Candidatos: monitoreo RONP (panel y radar 3D), servidor Folio con Arch, VPN, RONP Audio, IA en el Folio. `[[PENDIENTE: selección]]`

## 6.7 Contacto (`/contacto`)
Formulario (nombre, correo, asunto, mensaje, consentimiento) (M); enlaces a GitHub y LinkedIn (M); correo visible solo si se autoriza (por defecto **oculto**). Protección: honeypot, tiempo mínimo de llenado, límite de envíos por IP, prueba de trabajo sin terceros (ALTCHA, MIT) y validación en el servidor. Los mensajes se guardan en la base y se avisan por correo con el postfix local (D).

## 6.8 Administración privada (`/admin`)
**Se recomienda implementarla** (es lo que justifica el backend y PostgreSQL). Módulos:

| Módulo | Prioridad |
|---|---|
| Inicio de sesión (contraseña Argon2id + TOTP opcional) | M |
| Perfil (bilingüe) | M |
| Proyectos (CRUD, orden, destacado, visibilidad, borrador/publicado) | M |
| Skills y categorías | M |
| Experiencia, formación, certificaciones | M |
| Biblioteca de imágenes (subida segura, recodificación, variantes WebP/AVIF) | M |
| CV (subir PDF y versionar) | M |
| Bandeja de mensajes de contacto (leído, archivado, spam) | M |
| Visibilidad de secciones y configuración general (enlaces, SEO por página) | M |
| Auditoría de cambios (quién, qué, cuándo, antes/después) | M |
| Republicación del sitio prerenderizado al guardar | D |

Roles: `OWNER` (todo) y `EDITOR` (contenido, sin configuración ni usuarios). En la primera versión habrá un único usuario `OWNER`.

## Fuera de alcance (por ahora)
Blog, comentarios públicos, analítica de terceros, multiusuario público, pagos y newsletter. Analítica: si se quiere, se evaluará una opción autoalojada y sin cookies (F).
