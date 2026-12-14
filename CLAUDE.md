# Reglas del proyecto RONP Dev Studio (para agentes)

- Idioma de trabajo y documentación: **español**. El contenido del sitio es bilingüe (es principal, en secundario).
- El proyecto vive en el **Folio**: `/srv/ronp/proyectos/propios/ronp-dev-studio`. Se compila, se prueba y se despliega ahí, no en la Mac.
- Antes de trabajar, leer `docs/p000/05-plan-maestro.md` y `docs/p000/10-bloqueantes-y-pendientes.md`.
- **No inventar** datos personales ni profesionales: estadísticas, años, clientes, certificaciones, cargos o fechas. Usar `[[PENDIENTE: …]]` y registrarlo en `docs/content/pendientes-validacion.md`.
- No exponer código privado, credenciales, datos de clientes ni detalles de infraestructura sin sanear (IPs, nombre de la tailnet, usuarios, rutas internas) en el contenido público ni en este repositorio.
- Push a GitHub (`origin`): **solo con autorización expresa** del propietario.
- No modificar, reiniciar ni afectar otros servicios del Folio (UNBROKEN, task-app, ronp-pase, ronp-nodo@*, etc.). Los cambios de Nginx, systemd o PostgreSQL requieren autorización y la contraseña de sudo del propietario.
- Solo dependencias con licencia gratuita compatible (MIT, Apache-2.0, BSD, ISC, OFL, CC0). Nada de pago sin autorización.
- Compilar con límites de memoria (el Folio tiene 7,7 GB compartidos con otros servicios): `MAVEN_OPTS=-Xmx768m`, `NODE_OPTIONS=--max-old-space-size=1536`.
- La geometría del logo R no se modifica; solo cambia su degradado (ver `docs/p000/04-estrategia-ui-ux.md`).
- Commits en español, con autor `Ronald Peña` y la línea Co-Authored-By de Claude.
- Avanzar en lo funcional: evitar ciclos de documentación o auditoría que no aporten avance (la auditoría integral es P020).
