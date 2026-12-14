# 09 · Estrategia de despliegue e infraestructura

> Este archivo está **saneado** para un repositorio que podría ser público: no incluye IPs, nombres de la tailnet ni usuarios. El inventario completo queda fuera del repositorio.

## 1. Inventario del Folio (solo lectura, 14 dic 2026)

| Aspecto | Estado |
|---|---|
| Sistema | Arch Linux, kernel 7.3, encendido 15 días, carga ≈ 0,4 |
| CPU / RAM | 4 hilos (i5 de 2012, con historial térmico) · 7,7 GB RAM (≈ 5,9 GB disponibles) + 3,8 GB de zram |
| Disco | SSD de 117 GB, 98 GB libres; proyectos en `/srv/ronp/proyectos/{clientes,propios,…}` |
| Red | Solo Wi-Fi de 2,4 GHz; Tailscale activo (Serve/Funnel ya en uso por otros proyectos) |
| Nginx | 1.30, con `sites-available/` + `sites-enabled/`; sitios: default, ronp-pase-admin, ronp-portal-pi, ronp-publico, ronp-unbroken, task-app, ubkn |
| PostgreSQL | 18.7 activo, solo en localhost (5432) — usado por otros proyectos |
| MariaDB | Activo, solo en localhost |
| Java / Node | OpenJDK 25.0.5 · Node 22.23 + npm 10.9 · **sin Maven ni Docker** |
| Puertos en uso | 22, 80, 25 (local), 3307, 5432, 8080, 8081, 8091, 8101, 8201, 8301–8304, 8310, 8311, 443 (Tailscale) |
| Servicios de otros proyectos | unbroken-api, task-app@interno, ronp-pase, ronp-nodo@*, ronp-agente, mdns-aliases, postfix y servicios de IA del usuario |
| Nombres LAN | `/etc/mdns-aliases.conf` (`ubkn-admin.local`, `ubkn-qr.local`, `task-app.local`) |
| sudo | Pide contraseña → los pasos de sistema los ejecuta el propietario |

**Conflictos detectados**: ninguno, mientras se usen puertos libres y archivos propios. Se reverifica en P023 porque el servidor cambia.

## 2. Propuesta de despliegue

| Elemento | Propuesta |
|---|---|
| Código | `/srv/ronp/proyectos/propios/ronp-dev-studio` (desarrollo) |
| Artefactos instalados | `/opt/ronp-dev-studio/{web/current,api/current}` con versiones anteriores para revertir (patrón `current` → enlace simbólico) |
| Datos | `/var/lib/ronp-dev-studio/media` (usuario `ronp-dev-studio`, 750) |
| Secretos | `/etc/ronp-dev-studio/api.env` (root:ronp-dev-studio 640) |
| API | `ronp-dev-studio-api.service`, escucha en `127.0.0.1:8320` (libre hoy), `-Xmx384m`, `MemoryMax=600M` |
| Web | Nginx sirve los estáticos y hace de proxy `/api/` → 8320; sitio propio `sites-available/ronp-dev-studio` |
| Nombre LAN | `ronp-dev-studio.local` (o `devstudio.local`) en `mdns-aliases.conf`, según la convención de proyectos |
| Vista local de desarrollo | En P001–P005, puerto local propio (p. ej. 8321) solo por LAN/VPN |
| Publicación externa | `[[DP-05]]`: (a) Tailscale Funnel en un puerto propio, gratis pero la URL revela la tailnet; (b) dominio propio, recomendado para un portafolio, con costo anual → requiere autorización; (c) Cloudflare Tunnel gratis + dominio propio |
| Admin | Solo LAN/VPN: Nginx niega `/admin` y `/api/v1/admin` en el host público |
| HTTPS | Certificado de Tailscale para (a); Let's Encrypt (certbot/lego) para (b)/(c) |
| Caché | Recursos con hash: `Cache-Control: public, max-age=31536000, immutable`; HTML: `no-cache`; API pública: `max-age=60` + ETag |
| Compresión | gzip (y brotli si el módulo está disponible) |

## 3. Procedimiento (P023)
1. `deploy/scripts/preparar.sh` (sin sudo): compila, prueba y deja un paquete versionado en `~/ronp-dev-studio-dist/<versión>`.
2. `sudo deploy/scripts/instalar.sh <dir>` (lo corre el propietario): crea el usuario y los directorios si faltan, copia a `/opt`, aplica Flyway, instala la unidad systemd, valida con `nginx -t` y **recarga** Nginx (nunca reinicia), hace la prueba de salud y, si falla, vuelve a la versión anterior.
3. Verificación: salud de la API, páginas clave y que los otros sitios del Folio siguen respondiendo.

## 4. Respaldos y recuperación
- `ronp-dev-studio-respaldo.timer` diario: `pg_dump -Fc` de la base + `tar` de los medios + configuración, cifrado (age) y copiado al destino de respaldos existente; retención 7 diarios / 4 semanales / 6 mensuales.
- Restauración documentada y **probada** en una base temporal en P023 y P024.
- RPO 24 h · RTO < 1 h.

## 5. Monitoreo
Alta del servicio en el monitor RONP existente (estado del servicio y salud HTTP), con aviso si cae.
