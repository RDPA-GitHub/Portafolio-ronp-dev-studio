# Evidencia · Conversor de unidades y monedas (29 dic 2026)

Chromium real contra la vista previa (`npm run preview`), la API con PostgreSQL y tasas reales,
con una cuenta ficticia `@ejemplo.test` que el guion crea y elimina al final.

| Comprobación | Resultado |
|---|---|
| Tasas reales: 1 USD en CLP | OK (CLP 1.019) |
| Fuentes visibles con enlace | OK |
| 1 UF entre 30.000 y 60.000 CLP | OK (CLP 41.662) |
| 42,195 km en millas | OK (26,21875746 mi) |
| Hoja guardada en la base | OK |
| Sin desborde horizontal en móvil (390 px) | OK |
| Cuenta ficticia eliminada | OK |
| Sin errores de JavaScript | OK |

Capturas: monedas, temperatura con hoja, móvil y tema oscuro (datos). Guion: `verificacion-conversor.cjs`.
