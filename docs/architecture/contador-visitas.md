# Contador de visitas

Contador público en el pie del sitio («1.234 visitas»). Al pulsarlo abre un modal con el detalle por
sección y por día. Decisiones del propietario (29 dic 2026): datos **en un archivo del backend**
(sin base de datos), **público** y con **visitas y visitantes únicos por día**.

## Privacidad por diseño

- Se guardan **solo cifras agregadas**: visitas y visitantes, en total, por sección y por día.
- **Nunca** se guarda ni se registra en el log una IP, cookie, identificador o agente de usuario. La IP
  se usa solo en memoria para limitar abusos (ventana de 10 min) y se descarta.
- «Visitante único» lo decide el **propio navegador**: una marca local `rds-visitas` =
  `{ "day": "AAAA-MM-DD", "sections": [...] }` que se reinicia cada día y nunca sale del equipo. Al
  servidor solo llegan la sección y dos booleanos (`newVisitorToday`, `newSectionVisitorToday`).
- Con **No rastrear (DNT)** o **Global Privacy Control** activos no se envía nada (el contador se ve igual).
- Sin cookies: el registro no usa sesión. Por eso es el único `POST` exento de CSRF
  (`PublicEndpoints.ANONYMOUS_WRITE`): el CSRF protege acciones hechas con la sesión de un usuario, y
  aquí no hay sesión ni nada que robar; el resto de las escrituras sigue exigiendo el token.

## Backend (`modules/visits`)

```
modules/visits/
├── domain/model/        Section (secciones contadas), Counts, VisitEvent, VisitLedger (inmutable), VisitStats
├── application/         RecordVisit, GetVisitStats · puerto VisitCounterStore
└── infrastructure/
    ├── adapter/in/web/  VisitController, VisitRequest, VisitSummaryResponse, VisitGuard
    ├── adapter/out/file/FileVisitCounterStore
    └── configuration/   VisitsProperties, VisitsModuleConfiguration
```

| Método y ruta | Respuesta |
|---|---|
| `POST /api/v1/visits` `{ section, newVisitorToday, newSectionVisitorToday }` | `204` (también si se descarta: bot o exceso); `400` si la sección no existe |
| `GET /api/v1/visits/summary` | `200` `{ views, visitors, today, since, sections[], days[14] }`, `Cache-Control: no-cache` |

- **Secciones:** `home, about, skills, projects, apps, services, experience, techLab, contact` (las del
  menú). Las rutas técnicas (`/estado`, 404) no se cuentan.
- **Filtros (`VisitGuard`):** agentes de bots y clientes automáticos (incluye navegadores sin interfaz)
  y máximo 120 registros por origen cada 10 min. Responden 204 para no dar pistas a quien quiera
  inflar el contador. En producción Nginx agrega su propio límite (`rds_visits`, ejemplo en
  `infrastructure/nginx/`). La IP real llega por `X-Forwarded-For` (`forward-headers-strategy: framework`).
- **Almacén:** contadores en memoria; se escriben cada 30 s si cambiaron y al apagar
  (`destroyMethod = close`). Escritura **atómica** (temporal + renombrado). Formato `clave=valor`
  legible (`total.views=…`, `section.apps.visitors=…`, `day.2026-12-29.views=…`). Si el archivo está
  dañado se registra el error, se arranca de cero y **no** se sobrescribe hasta la próxima visita.
  El detalle diario se conserva 120 días; los totales, siempre.
- **«Hoy»** usa la zona `America/Santiago` (`DEVSTUDIO_VISITS_ZONE`). La marca del navegador usa la
  fecha local del visitante: para alguien en otra zona el «visitante del día» puede cortarse a otra hora.

| Propiedad (`devstudio.visits.*`) | Valor por defecto |
|---|---|
| `file` (`DEVSTUDIO_VISITS_FILE`) | `~/.local/share/ronp-dev-studio/visits.properties` (fuera del repositorio). En producción: `/var/lib/ronp-dev-studio/visits.properties` |
| `zone` | `America/Santiago` |
| `flush-interval` · `retain-days` · `summary-days` | `30s` · `120` · `14` |
| `max-per-origin` · `origin-window` | `120` · `10m` |

## Frontend (`features/visits`)

- `useVisitTracking` (en `PublicLayout`): una vista por **cambio de ruta** (no por `?q=` ni anclas).
  Es un efecto de *layout* para que el contador del pie espere el registro antes de pedir el resumen
  y no cuente la misma vista dos veces. Los envíos fallidos se ignoran (nunca molestan la navegación).
- `VisitsCounter` (en el pie): botón con el total (suma las vistas registradas después de leer el
  resumen). Si la API no responde, **no se muestra**. Abre un `<dialog>` modal nativo (Escape, clic
  en el fondo, foco que vuelve al botón):
  - 4 cifras: visitas totales, visitantes únicos, visitas hoy, visitantes hoy.
  - **Por sección:** barras horizontales (una serie, color de acento, valor en la punta).
  - **Últimos 14 días:** columnas con eje limpio (1-2-5) y rótulo solo en el máximo.
  - Ayuda emergente al pasar el puntero y con teclado (un solo punto de tabulación por gráfico,
    flechas/Inicio/Fin; el valor se anuncia en una región `aria-live`).
  - «Ver los datos en tabla» (dos tablas) y nota de privacidad.
  - Con movimiento reducido no hay animaciones; en `forced-colors` las barras usan `CanvasText`.
- En pruebas está desactivado salvo que la prueba lo active (`configureVisits({ enabled: true })`).

## Verificación

- Backend: 12 pruebas nuevas (dominio, casos de uso, archivo atómico y dañado, guardia, API con CSRF
  y filtros). `mvnw verify` verde con ArchUnit.
- Frontend: 8 pruebas (`tests/unit/visits.test.tsx`, incluye axe del modal). Suite completa 258/258.
- Navegador real (`docs/design/evidence/contador-visitas/`, 22/22): una vista por ruta y visitante
  único por día y sección, sin cookies, marca local mínima, total del pie = servidor, modal con
  teclado, ayuda, tablas, Escape y clic en el fondo, GPC, navegador automatizado descartado, temas,
  inglés, móvil, movimiento reducido, sin desbordes de 360 a 1920 px y consola limpia.

## Pendiente para producción

Al desplegar: crear `/var/lib/ronp-dev-studio/` para el usuario del servicio, fijar
`DEVSTUDIO_VISITS_FILE` y agregar la zona `rds_visits` en Nginx (requiere autorización y sudo del
propietario). Incluir el archivo en los respaldos.
