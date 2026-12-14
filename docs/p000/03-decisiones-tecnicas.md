# 03 · Inventario de decisiones técnicas

Versiones consultadas el **14 dic 2026** en npm y Maven Central desde el Folio. Se **fijan** (versión exacta + archivo de bloqueo) en P002 y vuelven a verificarse en ese momento.

## Versiones candidatas

| Pieza | Versión | Licencia | Observación |
|---|---|---|---|
| Java (OpenJDK) | 25.0.5 (LTS, ya instalado en el Folio) | GPLv2+CE | No hace falta instalar nada |
| Spring Boot | 4.2.0 (GA) | Apache-2.0 | Compatible con Java 25 |
| Spring Security / Modulith | los que gestiona Boot 4.2 | Apache-2.0 | |
| Maven | mediante **Maven Wrapper** | Apache-2.0 | El Folio no tiene `mvn`: el wrapper evita instalar paquetes del sistema |
| Flyway | 13.14.0 (o la que gestione Boot) | Apache-2.0 (Community) | Requiere el módulo `flyway-database-postgresql` |
| Driver PostgreSQL | 42.7.15 | BSD-2 | |
| PostgreSQL | 18.7 (ya instalado en el Folio) | PostgreSQL | Instancia compartida, base dedicada |
| Node.js | 22.23 (ya instalado) | MIT | Cumple el mínimo de Vite 8 |
| React / React DOM | 19.3.1 | MIT | |
| Vite | 8.4.3 | MIT | |
| @vitejs/plugin-react | 6.3.1 | MIT | |
| TypeScript | 7.0.2 | Apache-2.0 | Compilador nativo nuevo: si alguna herramienta no es compatible, se baja a la última 5.x/6.x (ver R-07) |
| React Router | 8.5.4 (modo librería, sin framework) | MIT | |
| Motion (ex Framer Motion) | 15.0.2 | MIT | Animaciones; respeta `prefers-reduced-motion` |
| Vitest | 5.1.2 | MIT | |
| Playwright | 1.66.0 | Apache-2.0 | Chromium ya está en el Folio |
| Testcontainers | — | — | **Descartado**: el Folio no tiene Docker |

## Decisiones

| ID | Decisión | Alternativas descartadas | Motivo |
|---|---|---|---|
| D-01 | Monorepo `web/` + `api/` | Dos repositorios | Un solo remoto dado por el propietario; cambios coordinados entre front y back |
| D-02 | React + Vite **sin** Next.js; SEO mediante **prerender en el build** | SPA pura; SSR propio | Requisito explícito; el prerender da HTML indexable sin un servidor Node en producción |
| D-03 | **CSS Modules + tokens en variables CSS** | Tailwind, CSS-in-JS | Cero costo en tiempo de ejecución, temas por variables, estilos únicos (no «look Tailwind»), control fino del glassmorphism |
| D-04 | Motion para animaciones; Three.js (MIT) **opcional y diferido** solo para el logo 3D del hero | GSAP (licencia propia), Spline (servicio) | Licencias libres; el 3D no puede afectar el LCP (ver 04) |
| D-05 | Monolito modular hexagonal + Spring Modulith + ArchUnit | Microservicios | Un solo proceso en un servidor con poca RAM; límites verificados por pruebas |
| D-06 | PostgreSQL local compartido con base y roles propios | SQLite, H2, otra instancia | Ya existe y está cerrado a localhost; menos RAM; respaldo con herramientas conocidas |
| D-07 | Sesión con cookie + CSRF (no JWT) para el admin | JWT en localStorage | Mismo origen; revocación simple; sin tokens accesibles desde JS |
| D-08 | Contraseñas Argon2id; TOTP opcional | bcrypt | Recomendación actual de OWASP |
| D-09 | Antispam ALTCHA (prueba de trabajo, MIT, autoalojado) + honeypot + límite de envíos | reCAPTCHA / hCaptcha | Sin terceros, sin cookies de seguimiento, gratis |
| D-10 | i18n con rutas `/` (es) y `/en` + i18next (MIT) | Detección solo por navegador | URLs indexables por idioma con `hreflang` |
| D-11 | Tipografía autoalojada: Manrope (títulos), Inter (texto), JetBrains Mono (detalles de código), todas OFL | Google Fonts por CDN | Privacidad, rendimiento y control; definitiva en P001 |
| D-12 | Iconos: Lucide (ISC); marcas tecnológicas: Simple Icons (CC0) | Font Awesome Pro | Gratis y en SVG |
| D-13 | Imágenes: AVIF/WebP con `srcset`, generadas por el backend al subir | Servicio externo de imágenes | Costo cero |
| D-14 | Despliegue con systemd + Nginx en el Folio, **sin Docker** | Docker Compose | Patrón vigente en el Folio (UNBROKEN, task-app) y RAM limitada |
| D-15 | El admin solo es accesible por LAN/VPN | Admin público con 2FA | Reduce la superficie de ataque al mínimo; `[[DP-06]]` lo confirma |
| D-16 | Logo: se parte del **vector existente del panel** (potrace del original) y solo se cambia el degradado | Redibujar | Conserva la geometría exacta pedida |
| D-17 | Gestión de paquetes front: npm (ya instalado) con `package-lock.json` | pnpm | Nada nuevo que instalar |
| D-18 | Calidad: ESLint + Prettier (front); Spotless + Checkstyle ligero (back) | — | Gratis y estándar |

Las decisiones que cambien después se registran como ADR en `docs/adr/`.
