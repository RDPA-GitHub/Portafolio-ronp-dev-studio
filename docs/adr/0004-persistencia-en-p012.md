# ADR-0004 · Persistencia a partir de P012

**Contexto.** P002 pide que la API arranque sin una base de producción y que el esquema se defina en P012.

**Decisión.** P002 no incluye JPA, Flyway ni el driver de PostgreSQL (YAGNI). La configuración pública se
lee de la configuración externalizada mediante el puerto `PublicSettingsSource`. En P012 entran
`spring-boot-starter-data-jpa`, Flyway y `postgresql`, con base y roles exclusivos en la instancia del Folio,
y las pruebas usan `ronp_dev_studio_test`, porque el Folio no tiene Docker y no se puede usar Testcontainers.

**Consecuencias.** Las pruebas de P002 no dependen de servicios externos. En P012 el cambio queda acotado a
un nuevo adaptador de salida; el caso de uso, el controlador y el frontend no cambian.
