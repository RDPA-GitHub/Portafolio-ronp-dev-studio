# 10 · Bloqueantes y decisiones pendientes del propietario

## Decisiones pendientes (DP)

| ID | Decisión | Recomendación | Bloquea |
|---|---|---|---|
| DP-01 | Degradado del logo | **Resuelto en P001**: degradado azul de 5 paradas definido por el propietario (pendiente de aprobación visual) | — |
| DP-02 | Firma del autor | **Propuesto en P001**: «by Ronald Peña» (pendiente de aprobación) | — |
| DP-03 | Escena del hero | **Propuesto en P001**: opción (a), con componentes reales; en móvil, solo el isotipo (pendiente de aprobación) | — |
| DP-04 | ¿Se implementa el admin? (justifica PostgreSQL) | Sí | P006 |
| DP-05 | Publicación externa: Funnel (gratis, revela la tailnet) / dominio propio (con costo) / Cloudflare Tunnel + dominio | Dominio propio cuando se autorice; Funnel como vista previa | P023 |
| DP-06 | Admin accesible solo por LAN/VPN | Sí | P013 |
| DP-07 | Proyectos a publicar y nivel de detalle de cada uno (sobre todo UNBROKEN, que es de un cliente) | Publicar RONP Gym y Agent Center primero; UNBROKEN solo con permiso del cliente | P009 |
| DP-08 | ¿Mostrar el correo electrónico? | No; solo el formulario | P012 |
| DP-09 | Visibilidad del repositorio en GitHub (público/privado) | Privado hasta P022; luego decidir | Push |
| DP-10 | Autorizar el push del commit de P000 a `origin` | — | Nada (es local) |

## Contenido que debe aportar el propietario
Ver `docs/content/pendientes-validacion.md`. No bloquea P001–P006 (se usan marcadores); **sí bloquea la publicación** (P023).

## Bloqueantes reales

| Bloqueante | Para | Quién lo resuelve |
|---|---|---|
| Aprobación de la identidad visual (mockup de P001) | P002 en adelante | Propietario |
| Contraseña de sudo para crear la base, los roles y el usuario de sistema (o ejecutar el script) | P006 y P023 | Propietario |
| Contenido personal validado (perfil, experiencia, formación, enlaces, CV en PDF) | Publicación (P023) | Propietario |
| Decisión de dominio o URL pública | P023 | Propietario |

## No bloqueantes
- Versiones exactas de las librerías (se fijan en P002).
- Elección final de tipografías (propuesta en P001, cambiable).
- Logo 3D (mejora opcional en P018).
- Autenticación del Folio con GitHub para hacer push (hoy no hay credencial; se configura cuando se autorice el push).
