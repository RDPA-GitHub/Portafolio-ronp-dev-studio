# Plan de despliegue en el Folio

**Estado (P002): nada instalado.** Inventario hecho con consultas de solo lectura el 14 dic 2026.
Sin `sudo`, sin reinicios y sin tocar otros servicios. Datos saneados: sin IPs, nombres de red ni credenciales.

## 1. Inventario del servidor

| Aspecto | Hallazgo | Implicación para RONP Dev Studio |
|---|---|---|
| Sistema | Arch Linux, kernel 7.3, 4 CPU | — |
| Memoria | 7,7 GB; ~5 GB disponibles con los servicios actuales | API con `-Xmx320m` y `MemoryMax=512M`; builds con memoria acotada |
| Disco | 117 GB, 13 % usado | Suficiente para releases, medios y respaldos |
| Java | JRE 25 del sistema (sin `javac`) + JDK Temurin 25 de usuario | Compilar con el JDK de usuario; ejecutar con el JRE del sistema |
| Node.js | 22.23.5 / npm 10.9 | Cumple el mínimo (22.22) de React Router 8 |
| Nginx | Activo, 9 sitios de otros proyectos | Sitio propio `ronp-dev-studio`; nunca editar los existentes |
| PostgreSQL | 18.7, solo localhost, acepta conexiones | Base y roles exclusivos en P012 (requiere `sudo`) |
| Otros servicios | MariaDB y Postfix (localhost), API de UNBROKEN, task-app, ronp-pase, ronp-nodo@*, ronp-agente | Puertos e identidades propios; no se tocan |
| Contenedores | Ni Docker ni Podman | systemd (como el resto del Folio); sin Testcontainers |
| Puertos ocupados | 22, 25, 80, 443 (solo red VPN), 3307, 5432, 8080, 8081, 8091, 8101, 8201, 8211–8217, 8301–8311, 8321 | **Elegidos y libres**: API 8330 · Vite dev 8322 · preview 8323 |
| TLS | Sin Let's Encrypt; HTTPS solo por la VPN | La vía pública y el certificado se deciden en P022 (dominio propio o Tailscale Funnel) |
| Firewall | La LAN solo admite 22/80/443; la VPN admite todo (inventario de P001; reverificar requiere `sudo`) | La API escucha en localhost; los puertos de desarrollo solo se ven por la VPN |
| Tailscale | Activo | Administración privada del propietario; los visitantes no lo necesitan |
| Respaldos | Existe la carpeta de respaldos del Folio (copias de la Raspberry) | Añadir los de este proyecto en P022 |
| Convenciones | Releases en `/opt/<proyecto>/releases/<id>` + enlace `current`; secretos en `/etc/<proyecto>/*.env` (0640); un usuario de sistema por servicio; Actuator en localhost | Las plantillas de `infrastructure/` las siguen |

**Interferencias detectadas: ninguna.** Los puertos elegidos están libres. La API comparte la instancia de
PostgreSQL, pero con base y roles propios.

**Ejecución local de P002:** la API (perfil dev) y la vista previa del frontend corren como unidades **temporales**
de usuario (`systemd-run --user`). No son servicios instalados y desaparecen al reiniciar o al detenerlas:
```bash
systemctl --user stop ronp-dev-studio-api-dev ronp-dev-studio-web-preview
```

## 2. Rutas de producción propuestas

| Ruta | Contenido |
|---|---|
| `/opt/ronp-dev-studio/releases/<fecha>-<commit>/{web,api}` | Artefactos inmutables de cada versión |
| `/opt/ronp-dev-studio/current` → release activo | Lo que sirven Nginx y systemd |
| `/etc/ronp-dev-studio/api.env` | Configuración y secretos (0640 root:ronp-dev-studio) |
| `/var/lib/ronp-dev-studio/media/{public,private}` | Medios subidos (fuera de Git y de la raíz web) |
| journald | Logs JSON de la API (no se crea `/var/log/ronp-dev-studio`, igual que en los demás servicios del Folio) |

## 3. Procedimiento de despliegue (P022)

1. `scripts/verificar.sh`: lint, pruebas y build de frontend y backend. Si falla, se detiene.
2. Validar la configuración: variables requeridas presentes y `nginx -t` antes de recargar.
3. **Respaldo** de la base (`pg_dump`) y de los medios.
4. Crear el release nuevo en `/opt/ronp-dev-studio/releases/` (web + jar).
5. Migraciones Flyway con el rol de migración.
6. Cambio atómico del enlace `current` y reinicio **solo** de `ronp-dev-studio-api`.
7. Verificación: `readiness` local, la página y `/api/v1/settings/public` a través de Nginx, cabeceras de seguridad.
8. **Rollback**: volver `current` al release anterior y reiniciar la API. Si hubo una migración incompatible, restaurar el respaldo del paso 3.

Plantillas: [`infrastructure/`](../../infrastructure/README.md).
