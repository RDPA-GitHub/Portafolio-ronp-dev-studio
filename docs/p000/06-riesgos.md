# 06 · Inventario de riesgos

Probabilidad (P) e impacto (I): A = alto, M = medio, B = bajo.

| ID | Riesgo | P | I | Mitigación |
|---|---|---|---|---|
| R-01 | Publicar datos no verificados (cifras, fechas, certificaciones) | M | A | Marcadores `[[PENDIENTE]]`, contenido desde el admin, revisión del propietario antes de publicar |
| R-02 | Exponer información de clientes (UNBROKEN) o infraestructura | M | A | Autorización por proyecto, capturas con datos ficticios, diagramas saneados, revisión en P020 |
| R-03 | RAM del Folio (7,7 GB compartidos con UNBROKEN, task-app, PostgreSQL, MariaDB y los agentes) | M | A | JVM con `-Xmx384m` y `MemoryMax`; compilaciones con límite de memoria; sin Docker; vigilar con el monitor RONP |
| R-04 | CPU antigua (i5 de 2012) con estrangulamiento térmico (PROCHOT): compilaciones lentas | A | M | Builds incrementales, nada de compilar en paralelo con otros proyectos, caché de Maven y npm |
| R-05 | Wi-Fi solo 2,4 GHz y sin cable: latencia y caídas del sitio público | M | M | Contenido estático y cacheable; el monitor ya alerta si el Folio cae; documentar la limitación |
| R-06 | Afectar otros servicios del Folio al tocar Nginx o PostgreSQL | B | A | Archivos de sitio propios, `nginx -t` antes de recargar (recargar, no reiniciar), base y roles aislados, respaldo previo, autorización |
| R-07 | Versiones muy recientes (TypeScript 7, Vite 8, Boot 4.2) con incompatibilidades del ecosistema | M | M | Fijar en P002 tras una prueba de humo; alternativa: bajar TS a la última versión estable compatible |
| R-08 | Prerender de la SPA más complejo de lo previsto | M | M | Prerender sencillo con el servidor de vista previa de Vite + Playwright y datos de la API al compilar; HTML con metadatos por ruta como mínimo garantizado |
| R-09 | Efectos 3D y glassmorphism que dañen el rendimiento en equipos modestos | M | M | Mejora progresiva, carga después del LCP, presupuestos en Lighthouse CI, movimiento reducido |
| R-10 | Spam o abuso del formulario de contacto | A | M | ALTCHA + honeypot + límite de envíos en Nginx y en la app + validación |
| R-11 | Compromiso del admin | B | A | Solo por LAN/VPN, Argon2id, TOTP, bloqueo por intentos, auditoría |
| R-12 | Sin dominio propio: la URL pública depende de Tailscale Funnel y revela el nombre de la tailnet | A | M | Decisión `DP-05`; un dominio propio tiene costo y requiere autorización |
| R-13 | `sudo` del Folio pide contraseña: no se pueden automatizar los pasos de sistema | A | B | Scripts `preparar` (sin sudo) + `instalar` (lo ejecuta el propietario), como en UNBROKEN |
| R-14 | Pérdida de datos (disco único, SSD de 128 GB) | B | A | `pg_dump` diario + medios → respaldo externo existente (disco de 3 TB / Pi) y restauración probada en P023 |
| R-15 | Logo: el vector actual viene de un PNG y puede tener imperfecciones | M | B | Revisarlo a gran tamaño en P001; limpiar nodos sin alterar la forma |
| R-16 | Licencias de iconos de marca (Java, Spring, etc.) | B | B | Uso nominativo con Simple Icons (CC0); sin alterar las marcas |
| R-17 | Deriva de alcance (blog, analítica, etc.) | M | M | El plan maestro es la referencia; lo nuevo va a «futuro» |
