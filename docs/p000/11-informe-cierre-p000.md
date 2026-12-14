# 11 · Informe de cierre de P000

Fecha: 14 dic 2026 · Implementador: Claude Code · Estado: **P000 COMPLETADO**

## Estado
Planificación completa. El repositorio quedó inicializado en el Folio (`/srv/ronp/proyectos/propios/ronp-dev-studio`, rama `main`, remoto `origin` configurado) con la documentación y las referencias en un commit local. **Sin push.** No se instalaron servicios ni se tocaron Nginx, PostgreSQL ni ningún otro proyecto del Folio: solo se hizo un inventario de lectura.

## Decisiones tomadas
Ver [03](03-decisiones-tecnicas.md). Las principales: monorepo; React 19 + Vite 8 + TS sin Next.js, con prerender para SEO; CSS Modules + tokens; Spring Boot 4.2 sobre Java 25 como monolito modular hexagonal (Spring Modulith + ArchUnit); PostgreSQL 18 local con base y roles propios; sesión con cookie + CSRF + Argon2id; ALTCHA en vez de reCAPTCHA; despliegue con systemd + Nginx sin Docker; logo a partir del vector existente, cambiando solo el degradado.

## Documentación generada
`README.md`, `CLAUDE.md`, `docs/p000/00…11`, `docs/content/pendientes-validacion.md`, `docs/design/references/` (REF-001, REF-001b, REF-002 + README) y las carpetas `approved/`, `wireframes/`, `design-system/` y `docs/adr/`.

## Riesgos identificados
17 riesgos en [06](06-riesgos.md). Los más relevantes: publicar datos no verificados (R-01), exponer información del cliente o de la infraestructura (R-02), RAM y CPU del Folio (R-03, R-04), URL pública sin dominio propio (R-12).

## Validación de las imágenes de referencia
- REF-001 (1378×1014): la geometría quedó analizada (dos piezas: cuerpo con ala, lóbulo y pierna + paralelogramo suelto). Existe un vector fiel del original → se conserva la forma.
- REF-002 (1672×941): la composición quedó descompuesta zona por zona ([04 §1](04-estrategia-ui-ux.md)). Se detectaron datos no verificados («+8 años», «+15 proyectos») → se eliminan. La marca se reemplaza por RONP DEV STUDIO.
- Se recibieron dos copias idénticas de la REF-002 (mismo SHA-256); se guardó una.

## Decisiones pendientes del propietario
DP-01 a DP-10 en [10](10-bloqueantes-y-pendientes.md). Para P001 importan **DP-01, DP-02 y DP-03**.

## Bloqueantes y no bloqueantes
- **Bloqueantes**: aprobación de la identidad (P001), sudo para la base (P006/P023), contenido validado (publicación) y dominio (P023).
- **No bloqueantes**: versiones exactas, tipografía final, logo 3D, credencial de GitHub en el Folio.

## Siguiente paso ejecutable: P001 · Identidad visual
1. Generar `docs/design/design-system/logo/`: SVG del isotipo con el degradado Deep Ocean (oscuro y claro), monocromos, favicon, íconos e imagen Open Graph.
2. Definir los tokens (`tokens.css`) para ambos temas y la escala tipográfica (Manrope / Inter / JetBrains Mono autoalojadas).
3. Construir un **mockup navegable del hero** (HTML/CSS mínimo con Vite, que luego se reutiliza en P003–P005) con la composición de la REF-002, la marca RONP DEV STUDIO, el selector de tema y las variantes de DP-01 y DP-03.
4. Servirlo en el Folio solo por LAN/VPN (puerto local temporal, sin tocar Nginx) y entregar capturas en `docs/design/approved/` para aprobarlo.

Criterio de salida de P001: el propietario aprueba logo, paleta, tipografía y hero (oscuro y claro).
