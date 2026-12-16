# Animaciones e interactividad (16 dic 2026, pendiente de aprobación)

Adaptación del estilo de movimiento de un video de referencia (concepto de diseño de terceros) al
lenguaje propio de RONP Dev Studio. **No se copia** nombre, textos, imágenes ni cifras de la referencia:
solo el tipo de efecto (barridos de luz, destellos, recorridos luminosos, conteos).

Rama: `feature/animaciones-interactivas` (desde `66207b3`). Solo CSS y SVG: sin librerías nuevas.

## Efectos

| Referencia | Adaptación | Dónde |
|---|---|---|
| Barrido de luz sobre la palabra destacada | Haz de luz que cruza «Peña» una vez al cargar y al pasar el cursor por el nombre | `HeroIntroduction` |
| Brillo que cruza el botón | Reflejo en los botones primarios al pasar el cursor o enfocar con teclado; el CTA del Hero lo recibe una vez al aparecer | `Button`, `ProfessionalActions` |
| Acercamiento de cámara y destello solar | Acercamiento muy lento de la escena (18 s, ida y vuelta) y un destello que cruza el isotipo cada 9 s; pulso que recorre la arquitectura web → api → data | `HeroBrandVisual` |
| Anillo que se dibuja y números que cuentan | Anillo decorativo y conteo de 0 al valor **real** del catálogo (proyectos, categorías, tecnologías) | `ProjectsHero` |
| Pasos que se iluminan en secuencia con una línea viajera | Los 4 principios se iluminan por turno (2 s cada uno) y una onda luminosa viaja bajo la banda, sincronizada | `EngineeringPillars` |
| — | Pulso de energía sobre las líneas del ecosistema, solo al señalar un proyecto o tecnología | `ProjectEcosystem` |
| Indicador «desplázate» | Anillo de luz que se expande al ritmo del pulso | `ScrollIndicator` |
| — | Reflejo en «Vista previa» al pasar por una tarjeta | `ProjectCard` |

## Reglas

- **Movimiento reducido**: ninguna animación (verificado: 0 animaciones CSS en `/` y `/proyectos`); el
  botón de pausa de los principios desaparece.
- **Bucles de más de 5 s (WCAG 2.2.2)**: el recorrido de los principios tiene botón «Pausar/Reanudar
  animación» (`aria-pressed`), se detiene al pasar el cursor o enfocar un pilar (que queda encendido) y
  `useSceneActivity` lo pausa fuera de pantalla o con la pestaña oculta. La escena del Hero ya se pausaba
  igual.
- **Cifras**: el número real es el texto del elemento (lectores de pantalla, copia, pruebas); el conteo es
  una capa `aria-hidden` con `@property --n` y `counter()`. Sin soporte de `@property` salta al valor
  final; con colores forzados no hay capa.
- **LCP**: el barrido de «Peña» es una copia del texto en `::after` (con texto alternativo vacío:
  `content: attr(data-text) / ''`), así el texto real no se repinta. Animar el fondo del propio texto
  convertía el nombre en un nuevo candidato LCP a ~2,4 s; con la capa queda en ~1,5 s (igual que antes).
- **Colores forzados**: sin barrido ni conteo; el texto queda con el color del sistema.
- Todo lo decorativo es `aria-hidden`; el isotipo no cambia de geometría.

## Verificación (Folio, Chromium sin GPU)

- `scripts/verificar.sh`: exit 0 (frontend 154/154, backend 20/20). Build pública: 0 imágenes y 0
  prototipos.
- Navegador: 33/33 comprobaciones (`evidence/animaciones/resultados-navegador.json`): animaciones
  activas en ambos temas, 0 con movimiento reducido, pausa fuera de pantalla, botón de pausa y reanudar,
  pilar encendido al pasar el cursor, cifras reales en el DOM, pulso del ecosistema solo al señalar,
  nombre accesible del h1 sin duplicar, axe sin infracciones (4 análisis), sin desborde en 360–1920 px,
  consola limpia.
- Rendimiento de la portada (mediana de 5, `perf-home.cjs`), antes (`66207b3`) → después:
  LCP 1448 → 1588 ms (CPU ×1) y 3904 → 4172 ms (CPU ×4); cuadros por segundo 16 → 14 (×1) y 11 → 8 (×4).
  El Folio no tiene GPU (todo se rasteriza por software); en equipos con GPU, `scale`, `opacity` y
  `transform` van al compositor. CLS 0,0002.
