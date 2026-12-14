# ADR-0003 · Arquitectura hexagonal pragmática

**Contexto.** P002 pide hexagonal sin abstracciones vacías («no crear interfaces sin responsabilidad real»).

**Decisión.**
- `domain` y `application` en Java puro; Spring solo en `infrastructure` (los casos de uso se ensamblan en `infrastructure/configuration`).
- Puertos de salida (`port/out`) siempre que el adaptador sea reemplazable (configuración → base de datos, disco, correo).
- Sin interfaz `port/in` si tendría una única implementación: el caso de uso es el puerto de entrada.
- Reglas verificadas en cada build con **ArchUnit** (7 reglas). **Spring Modulith** se difiere hasta que existan eventos entre módulos.

**Consecuencias.** Menos código ceremonial; las reglas automáticas evitan la erosión de la arquitectura.
