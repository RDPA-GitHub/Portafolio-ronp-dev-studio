# Inventario de dependencias y licencias

Verificado el 14 dic 2026 sobre los paquetes instalados (`node_modules/*/package.json`, `mvnw dependency:list`).
Todas son gratuitas y compatibles con el uso previsto; no hay servicios ni licencias de pago.

## Frontend: producción (lo que llega al navegador)

| Dependencia | Versión | Licencia | Propósito | Mantenimiento / riesgos |
|---|---|---|---|---|
| react, react-dom | 19.3.1 | MIT | UI | Activo (Meta) |
| react-router | 8.5.4 | MIT | Rutas, carga diferida, errores de ruta | Activo; exige Node ≥ 22.22 para el build |
| lucide-react | 1.91.0 | ISC | Íconos de interfaz (importación por ícono) | Activo, publicaciones semanales |
| @fontsource-variable/inter · manrope · jetbrains-mono | 5.3.2 · 5.3.2 · 5.3.1 | SIL OFL 1.1 | Tipografías autoalojadas | Activo; OFL permite empaquetarlas |

Árbol completo de producción: 13 paquetes: MIT (9), OFL-1.1 (3) e ISC (1).

## Frontend: desarrollo (no se distribuyen)

| Dependencia | Versión | Licencia | Propósito |
|---|---|---|---|
| vite · @vitejs/plugin-react | 8.4.3 · 6.3.1 | MIT | Servidor de desarrollo y build |
| typescript | 6.0.3 | Apache-2.0 | Tipado estricto (ADR-0002) |
| eslint · @eslint/js · typescript-eslint | 10.17.0 · 10.0.1 · 8.76.0 | MIT | Lint con tipos |
| eslint-plugin-react-hooks · eslint-plugin-react-refresh · globals | 7.1.1 · 0.5.8 · 17.15.0 | MIT | Reglas de React |
| prettier | 3.10.3 | MIT | Formato |
| vitest · jsdom | 5.1.2 · 31.3.0 | MIT | Pruebas |
| @testing-library/react · dom · jest-dom · user-event | 16.3.3 · 10.4.2 · 8.0.0 · 14.6.15 | MIT | Pruebas de componentes |
| @types/react · @types/react-dom · @types/node | 19.3.4 · 19.3.0 · 22.20.8 | MIT | Tipos |
| axe-core | 4.14.1 | MPL-2.0 | Accesibilidad automática en las pruebas (P003; reemplaza a jsx-a11y, incompatible con ESLint 10) |

Licencias en el árbol de desarrollo, además de MIT, Apache, ISC y BSD:
- `lightningcss` (MPL-2.0, transitiva de Vite): copyleft limitado a sus propios archivos y solo herramienta de build;
- `caniuse-lite` (CC-BY-4.0, datos de navegadores): solo build;
- `axe-core` (MPL-2.0, directa desde P003): solo pruebas, no se empaqueta.

Ninguna se incorpora al producto. `npm audit`: **0 vulnerabilidades** (producción y desarrollo).

## Backend

| Dependencia | Versión | Licencia | Propósito |
|---|---|---|---|
| spring-boot-starter-webmvc (Tomcat, Jackson 3) | 4.2.0 (BOM) | Apache-2.0 | API REST |
| spring-boot-starter-security | 4.2.0 | Apache-2.0 | Seguridad |
| spring-boot-starter-validation (Hibernate Validator) | 4.2.0 | Apache-2.0 | Bean Validation |
| spring-boot-starter-actuator (Micrometer) | 4.2.0 | Apache-2.0 | Health check |
| springdoc-openapi-starter-webmvc-api | 3.3.0 | Apache-2.0 | Contrato OpenAPI (solo dev; sin Swagger UI) |
| spring-boot-starter-*-test (JUnit 5, Mockito, AssertJ, Hamcrest) | 4.2.0 | EPL-2.0 · MIT · Apache-2.0 · BSD-3 | Pruebas |
| archunit-junit5 | 1.5.1 | Apache-2.0 | Reglas de arquitectura |
| spring-boot-starter-jdbc (HikariCP, JdbcClient) | 4.2.0 | Apache-2.0 | Acceso a PostgreSQL (29 dic, cuentas y proyectos) |
| spring-boot-starter-flyway · flyway-database-postgresql | 4.2.0 · BOM (12.x) | Apache-2.0 | Migraciones versionadas (`db/migration`) |
| org.postgresql:postgresql | 42.7.14 (BOM) | BSD-2-Clause | Driver JDBC (solo en ejecución) |
| spring-boot-starter-mail (Angus Mail) | 4.2.0 · 2.0.5 | Apache-2.0 · EPL-2.0 / GPL-2.0+CE / EDL-1.0 (BSD-3) | Correos de confirmación y recuperación (SMTP); sin SMTP se usa una bandeja local |
| org.bouncycastle:bcprov-jdk18on | 1.87 | Bouncy Castle (MIT) | Argon2id para contraseñas (`Argon2PasswordEncoder`) |
| Servicio de pruebas en CI: imagen `postgres:18` | 18 | PostgreSQL License | Base desechable solo para `mvnw verify` en GitHub Actions |

Árbol de ejecución: 71 JAR, principalmente Apache-2.0. Logback tiene licencia dual EPL-1.0/LGPL-2.1 (se usa sin modificar);
`jakarta.xml.bind` es EDL (BSD-3), arrastrada por springdoc. Maven Wrapper y Maven: Apache-2.0.

## Herramientas de construcción y ejecución

Temurin JDK 25 (GPLv2 + Classpath Exception) · Node.js 22 (MIT) · GitHub Actions (gratuito según el plan del repositorio) · Dependabot (gratuito).

## Recursos gráficos

Logo y referencias: propiedad de Ronald Peña (P001). Íconos Lucide (ISC). No hay imágenes de terceros, fotografías ni imágenes generadas.

## Revisión

Cada dependencia nueva se añade a esta tabla en la misma Pull Request, con licencia, propósito y la alternativa descartada.
