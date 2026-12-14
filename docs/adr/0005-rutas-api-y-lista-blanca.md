# ADR-0005 · Rutas de la API y seguridad por lista blanca

**Contexto.** P000 proponía `/api/v1/public/...`; P002 define `/api/v1/profile`, `/api/v1/projects`, etc., y `/api/v1/admin/...`.

**Decisión.** Se adoptan las rutas de P002. Lo público no se marca con un prefijo, sino en una **lista blanca
explícita** (`PublicEndpoints`): toda ruta no declarada queda denegada, incluidas las que se creen en el futuro
hasta que alguien decida exponerlas. `/api/v1/admin/**` siempre exige autenticación.

**Consecuencias.** Exponer un endpoint es un cambio visible y revisable en la Pull Request. Una ruta inexistente
responde 401 a un anónimo, en vez de 404; así no se revela qué rutas existen.
