# P000 · Documento maestro: RONP Dev Studio

Versión 1.0 · 14 dic 2026 · Estado: **cerrado** (planificación)

## 1. Identificación

| Campo | Valor |
|---|---|
| Nombre comercial | RONP Dev Studio |
| Nombre técnico | `ronp-dev-studio` |
| Autor, propietario y desarrollador | Ronald Peña |
| Categoría | Portafolio profesional de ingeniería y desarrollo de software |
| Identidad visual | Deep Ocean Studio |
| Eslogan | *Engineering ideas. Building solutions.* |
| Infraestructura | Servidor HP Folio (Arch Linux) |
| Idiomas | Español (principal) · Inglés (secundario) |
| Implementa | Claude Code |
| Audita | Codex |
| Repositorio local | `/srv/ronp/proyectos/propios/ronp-dev-studio` (Folio) |
| Remoto | `github.com/RDPA-GitHub/Portafolio-ronp-dev-studio` (sin push hasta que se autorice) |

## 2. Objetivo

Construir una plataforma propia que muestre la identidad, la experiencia, los conocimientos, los proyectos y las capacidades de Ronald Peña como ingeniero electrónico y desarrollador de software. No debe parecer una plantilla genérica: lo que la distingue es el logo R, el lenguaje visual Deep Ocean y proyectos reales mostrados con su estado verdadero.

## 3. Principios rectores

1. **Verdad antes que impacto**: no se publica ningún dato sin validar. Las cifras del diseño de referencia («+8 años», «+15 proyectos») **se eliminan** hasta que el propietario las confirme.
2. **Funcionalidad continua**: cada fase deja algo que funciona y se puede ver en el Folio.
3. **Separación clara**: sitio público (rápido, indexable, sin sesión) y portal administrativo (privado, fuera de buscadores, idealmente solo por LAN/VPN).
4. **Costo cero**: solo software y recursos con licencia libre.
5. **Convivencia en el Folio**: aislamiento total respecto de UNBROKEN, task-app y los demás servicios.

## 4. Resumen de la solución

```
Navegador ──HTTPS──▶ Nginx (Folio)
                      ├─ /            → archivos estáticos prerenderizados (React + Vite)
                      ├─ /api/v1/...  → Spring Boot (127.0.0.1, puerto propio)
                      └─ /admin       → misma SPA, ruta privada (noindex, acceso restringido)
Spring Boot ──localhost──▶ PostgreSQL 18 (base ronp_dev_studio, rol propio, mínimo privilegio)
            └─ archivos subidos fuera de la raíz web (/var/lib/ronp-dev-studio/media)
```

Detalle en [02-arquitectura.md](02-arquitectura.md).

## 5. Mapa de entregables de P000

| Entregable pedido | Documento |
|---|---|
| Documento maestro | este documento |
| Alcance funcional | [01](01-alcance-funcional.md) |
| Arquitectura propuesta | [02](02-arquitectura.md) |
| Estructura propuesta del repositorio | [02 §6](02-arquitectura.md#6-estructura-propuesta-del-repositorio) |
| Recomendación sobre PostgreSQL | [02 §5](02-arquitectura.md#5-recomendación-sobre-postgresql) |
| Inventario de decisiones técnicas | [03](03-decisiones-tecnicas.md) |
| Estrategia UI/UX | [04](04-estrategia-ui-ux.md) |
| Plan maestro P000–P024 | [05](05-plan-maestro.md) |
| Inventario de riesgos | [06](06-riesgos.md) |
| Criterios de aceptación | [07](07-criterios-aceptacion.md) |
| Estrategia de pruebas | [08](08-estrategia-pruebas.md) |
| Estrategia de despliegue | [09](09-despliegue.md) |
| Bloqueantes reales y decisiones pendientes | [10](10-bloqueantes-y-pendientes.md) |
| Siguiente paso ejecutable e informe de cierre | [11](11-informe-cierre-p000.md) |

## 6. Metodología

Planificación → identidad visual aprobada → arquitectura → implementación funcional → integración → pruebas esenciales → auditoría Codex → corrección → endurecimiento → despliegue → validación final. Las fases se detallan en el [plan maestro](05-plan-maestro.md).
