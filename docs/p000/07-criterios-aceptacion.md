# 07 · Criterios de aceptación

## Globales (v1.0)
- [ ] Ningún texto ni cifra publicada sin validar; `grep -r "\[\[PENDIENTE"` sobre el contenido publicado devuelve 0.
- [ ] Marca **RONP DEV STUDIO** y logo R con la geometría original y el degradado Deep Ocean en el encabezado, favicon y Open Graph.
- [ ] Temas oscuro y claro diseñados por separado; selección manual, persistencia, detección del sistema y sin parpadeo al cargar.
- [ ] Español e inglés completos en las páginas públicas, con `hreflang`.
- [ ] Responsive de 360 px a 2560 px sin desbordamiento horizontal.
- [ ] WCAG 2.2 AA: 0 violaciones graves o críticas de axe; navegación completa por teclado; `prefers-reduced-motion` respetado.
- [ ] Lighthouse móvil en las páginas públicas: Rendimiento ≥ 90, Accesibilidad ≥ 95, Buenas prácticas ≥ 95, SEO ≥ 95.
- [ ] Core Web Vitals en laboratorio: LCP < 2,5 s, CLS < 0,1, INP < 200 ms.
- [ ] JS inicial de la página de inicio ≤ 180 KB comprimido (admin y 3D fuera del paquete inicial).
- [ ] La auditoría de Codex (P020) no deja hallazgos críticos ni altos abiertos.
- [ ] Ninguna dependencia con licencia de pago o incompatible.
- [ ] Ningún otro servicio del Folio se vio afectado (verificado antes y después del despliegue).

## Por módulo
| Módulo | Criterio |
|---|---|
| Inicio | Reproduce la composición de la REF-002 con componentes reales; sin cifras inventadas; CTA funcionales; CV descargable |
| Sobre mí | Contenido bilingüe editable desde el admin |
| Skills | 8 categorías, filtro, sin porcentajes |
| Proyectos | Filtros reflejados en la URL; el detalle muestra el estado real; enlaces o repositorios solo si están marcados como públicos |
| Experiencia | Línea de tiempo accesible (lista semántica); solo entradas verificadas |
| Tech Lab | Ningún dato sensible de infraestructura (revisión manual + búsqueda de IPs y hosts) |
| Contacto | Envío válido guardado y avisado; spam básico bloqueado; límite de envíos probado; errores accesibles |
| Admin | Inaccesible sin sesión; CSRF activo; roles aplicados; toda escritura queda en la auditoría; subidas maliciosas rechazadas |
| SEO | `sitemap.xml` y `robots.txt` válidos; `/admin` con `noindex` y bloqueado en `robots`; Open Graph correcto por página |
| Despliegue | Servicio systemd endurecido; Nginx con HTTPS; PostgreSQL no expuesto; respaldo y restauración probados |
