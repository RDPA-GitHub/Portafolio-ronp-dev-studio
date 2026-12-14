# Reglas del proyecto RONP Dev Studio (para agentes)

- Idioma de trabajo y documentación: **español**. El contenido del sitio es bilingüe (es principal, en secundario).
- El proyecto vive en el **Folio**: `/srv/ronp/proyectos/propios/ronp-dev-studio`. Se compila, se prueba y se despliega ahí, no en la Mac.
- Antes de trabajar, leer `docs/architecture/ARCHITECTURE.md`, el último `docs/prompts/P0XX/P0XX_REPORT.md` y `docs/p000/10-bloqueantes-y-pendientes.md`.
- Estructura (P002): `frontend/` (React), `backend/` (Spring Boot, paquete `com.ronp.devstudio`), `infrastructure/` (plantillas). Puertos: API 127.0.0.1:8330 · Vite 8322 · preview 8323.
- Compilar el backend con `JAVA_HOME=$HOME/.local/jdk/temurin-25` (el Java del sistema es solo JRE). Verificación completa: `scripts/verificar.sh`.
- Tokens de diseño: la fuente única es `frontend/design-tokens/tokens.source.mjs` (`npm run tokens`); no editar los CSS generados.
- Exponer un endpoint público = añadirlo a `PublicEndpoints` (decisión de seguridad explícita).
- **No inventar** datos personales ni profesionales: estadísticas, años, clientes, certificaciones, cargos o fechas. Usar `[[PENDIENTE: …]]` y registrarlo en `docs/content/pendientes-validacion.md`.
- No exponer código privado, credenciales, datos de clientes ni detalles de infraestructura sin sanear (IPs, nombre de la tailnet, usuarios, rutas internas) en el contenido público ni en este repositorio.
- Push a GitHub (`origin`): **solo con autorización expresa** del propietario.
- No modificar, reiniciar ni afectar otros servicios del Folio (UNBROKEN, task-app, ronp-pase, ronp-nodo@*, etc.). Los cambios de Nginx, systemd o PostgreSQL requieren autorización y la contraseña de sudo del propietario.
- Solo dependencias con licencia gratuita compatible (MIT, Apache-2.0, BSD, ISC, OFL, CC0; MPL-2.0 solo en herramientas de desarrollo, como axe-core). Nada de pago sin autorización.
- Compilar con límites de memoria (el Folio tiene 7,7 GB compartidos con otros servicios): `MAVEN_OPTS=-Xmx768m`, `NODE_OPTIONS=--max-old-space-size=1536`.
- La geometría del logo R no se modifica; solo cambia su degradado (ver `docs/p000/04-estrategia-ui-ux.md`).
- Commits en español con Conventional Commits (`feat:`, `fix:`, `docs:`…), autor `Ronald Peña` y la línea Co-Authored-By de Claude.
- Avanzar en lo funcional: evitar ciclos de documentación o auditoría que no aporten avance (la auditoría integral es P020).
- Layout (P003): las secciones públicas se declaran una sola vez en `frontend/src/app/navigation.ts` (navegación, menú, pie y rutas). Los perfiles (GitHub, LinkedIn, correo) solo se agregan en `app/config/profile.ts` cuando el propietario aprueba la URL exacta.
- Cada página nueva usa `PageContainer`/`SectionContainer` (nunca márgenes propios) y textos de `i18n/locales` en ambos idiomas.
