# ADR-0002 · Versiones base

**Contexto.** P002 pide versiones estables y soportadas, no experimentales ni recién publicadas (verificado el 14 dic 2026).

**Decisión.**
- **Java 25 LTS** (Temurin 25.0.5; el Folio ya tiene un JDK de usuario y el JRE del sistema para ejecutar).
- **Spring Boot 4.2.0** (GA desde el 19 nov 2026; la línea 4.2 tiene el soporte más largo). **Maven Wrapper 3.3.4** con Maven 3.10.2 (la serie 4.0 de Maven sigue en RC).
- **React 19.3**, **React Router 8.5**, **Vite 8.4**, **Vitest 5.1**.
- **TypeScript 6.0.3** (no la 7.0 que usó el prototipo): `typescript-eslint` 8.76 solo admite `<6.1`, y el lint con tipos es más valioso que el compilador nativo.
- **ESLint 10**: la serie 9 no recibe versiones desde julio de 2026. `eslint-plugin-jsx-a11y` aún no lo admite, así que la accesibilidad se cubre con axe en las pruebas de componentes.
- Versiones **exactas** (sin `^`) + lockfile; actualización controlada con Dependabot.

**Consecuencias.** Al salir `typescript-eslint` compatible con TS 7, se reevalúa la migración.
