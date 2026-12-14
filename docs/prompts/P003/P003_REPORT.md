# P003 · Informe de cierre: layout principal, navegación, encabezado y footer

Fecha: 14 dic 2026 · Implementador: Claude Code · Rama: `feature/p003-layout` (local, creada desde `feature/p002-arquitectura-base`)

> **Estado: P003 COMPLETADO, PENDIENTE DE APROBACIÓN DEL PROPIETARIO.** No se declara aprobado.
> P001 y P002 tampoco se consideran aprobados: P003 se construyó sobre ellos sin alterar la identidad ni la base técnica.

## 1. Resumen ejecutivo

RONP Dev Studio ya tiene su **estructura visual y funcional real**:
- un encabezado fijo y adaptable;
- navegación de escritorio con indicador de la sección activa;
- un menú móvil accesible;
- un pie profesional;
- selectores de tema e idioma persistentes;
- contenedores de composición y estados de carga, error y 404;
- las 7 rutas públicas navegables, con páginas provisionales honestas («En construcción»).

| Verificación | Resultado |
|---|---|
| Pruebas automatizadas (Vitest + axe-core) | 49/49 |
| Navegador real (Chromium del Folio), comprobaciones funcionales | 36/36 |
| Análisis de accesibilidad axe en navegador real | 26/26 sin infracciones |
| Desbordamiento horizontal (19 anchos × 2 temas × 4 páginas) | Ninguno |
| Errores o avisos de consola | Ninguno |

**No se tocó nada del servidor** salvo la vista previa temporal de usuario que el propio agente creó en P002 (§21). No hubo push.

## 2. Estado inicial del repositorio

- Rama de partida: `feature/p002-arquitectura-base` (`63b07e6`, en GitHub, con la CI en verde), creada sobre `p001/identidad-visual`.
- P000, P001 y P002 están entregados y **pendientes de aprobación**; no se declara ninguno aprobado.
- **Frontend heredado de P002** (verificado funcionando): `ThemeProvider`, i18n por URL, `LocaleLayout` mínimo, `ThemeSelector`/`LanguageSelector` básicos, `StateMessage`, la pantalla técnica en `/` y los tokens generados.
- **Reutilizables del prototipo de P001** (`docs/design/prototypes/design-studio/src/ds/`): botones, navegación en píldora, control segmentado y panel lateral. Se trasladaron sin las variantes `force` del catálogo.

## 3. Alcance implementado

- **Estructura y navegación:** AppShell, RootLayout, PublicLayout, Header, Navbar, MobileNavigation y Footer.
- **Componentes base:** BrandLogo, Button, IconButton, ThemeSwitcher, LanguageSwitcher, SocialLinks, PageContainer y SectionContainer.
- **Estados:** LoadingState, ErrorState y NavigationProgress; además BackToTop, ScrollManager, la página 404 y el límite de errores dentro del layout.
- **Rutas y páginas:**
  - router público por idioma;
  - páginas provisionales de las 6 secciones y de la ficha de proyecto;
  - inicio provisional, que da acceso a las secciones (la portada definitiva es P004).
- **Diagnóstico de P002:** pasa a `/estado`, fuera de la navegación y marcado `noindex`.
- **Calidad y evidencias:** pruebas, verificación en navegador real, capturas y documentación.

**Fuera de alcance, como pide P003 §26:** Hero definitivo, contenido profesional, panel administrativo, backend de contenido y esquema de datos.

## 4. Referencias visuales utilizadas

| Ref. | Estado | Uso |
|---|---|---|
| REF-001 (logo original) | Disponible | Geometría del isotipo, intacta (`isotipo-geometry.ts`, generado en P001) |
| REF-002 (propuesta de inicio) | Disponible | Encabezado: marca a la izquierda, navegación en píldora centrada con la activa resaltada, acciones con íconos a la derecha; atmósfera azul profunda |
| REF-003 a REF-006 | **No recibidas** | — |
| REF-007, REF-008, REF-009 (layout oscuro, claro y responsive) | **No recibidas** | Se usaron REF-002, el catálogo y los logotipos aprobados de P001 (`ronp-horizontal-*`, `ronp-firma-*`) |

No se afirma haber analizado ninguna referencia que no esté en el repositorio.

## 5. Componentes desarrollados

| Componente | Ubicación | Notas |
|---|---|---|
| AppShell | `app/AppShell.tsx` | Proveedores + router; sin lógica de negocio |
| RootLayout | `components/layout/RootLayout` | Idioma, atributo `lang` y desplazamiento; común a todas las zonas (admin futuro aparte) |
| PublicLayout | `components/layout/PublicLayout` | Salto al contenido, encabezado, `<main>` con transición, pie y BackToTop |
| Header | `components/layout/Header` | Fijo; altura estable (72 / 64 px); superficie al desplazar; respaldo sin `backdrop-filter` |
| Navbar | `components/layout/Navbar` | NavLink + píldora deslizante (superficie + borde + color) |
| MobileNavigation | `components/layout/MobileNavigation` | `<dialog>` modal, salida animada, foco gestionado, zonas seguras |
| Footer | `components/layout/Footer` | Identidad, navegación, perfil (solo con datos aprobados), preferencias y barra inferior |
| PageContainer / SectionContainer | `components/layout/…` | Anchos 1320/1600/68ch/completo, márgenes con zonas seguras; secciones con encabezado, variantes y separador |
| BackToTop / NavigationProgress / ScrollManager | `components/layout/…` | Ver §7 y §12 |
| BrandLogo | `components/brand/BrandLogo` | Logotipo horizontal de P001 como componente: isotipo + texto real + firma |
| Button / ButtonLink / IconButton | `components/ui/…` | Catálogo de P001; IconButton exige nombre accesible |
| ThemeSwitcher / ThemeToggle | `components/ui/ThemeSwitcher` | Claro, Oscuro y Sistema (`aria-pressed`); alternancia rápida en móvil |
| LanguageSwitcher | `components/ui/LanguageSwitcher` | ES \| EN con enlaces reales (`hreflang`, `aria-current`), sin banderas |
| SocialLinks | `components/ui/SocialLink` | Valida las URLs; con pestaña nueva usa `noopener noreferrer` y lo anuncia |
| StateMessage / LoadingState / ErrorState | `components/feedback/…` | Estados con `role` adecuado, reintento y código de seguimiento |

Se reemplazaron, sin duplicar, `LocaleLayout`, `ThemeSelector`, `LanguageSelector`, `segmented.module.css` y `App.tsx`. `StateMessage` se movió a su carpeta.

## 6. Rutas implementadas

En español bajo `/` y en inglés bajo `/en`, con las mismas rutas. La única lista de secciones es `app/navigation.ts`.

| Ruta | Página | Carga |
|---|---|---|
| `/` | Inicio provisional (accesos a las secciones) | Inmediata |
| `/sobre-mi`, `/skills`, `/proyectos`, `/experiencia`, `/tech-lab`, `/contacto` | Provisional «En construcción» con su alcance previsto | Diferida (un fragmento) |
| `/proyectos/:slug` | Ficha provisional; un slug fuera de `[a-z0-9-]` o de más de 80 caracteres da 404 | Diferida |
| `/estado` | Diagnóstico técnico de P002 (fuera del menú, `noindex`) | Diferida |
| `/404` y `*` | Página no encontrada con «Volver al inicio» | Diferida |

- **Ruta administrativa:** no existe ni aparece en la navegación. Se montará como otra rama de RootLayout con su propio AdminLayout y carga diferida.
- **Estado HTTP 404 real** para buscadores: P017/P022 (prerender + Nginx).

## 7. Sistema de navegación

| Aspecto | Comportamiento |
|---|---|
| Navegación interna | React Router, sin recargas; verificado en Chromium (la variable de ventana sobrevive) |
| Sección activa | `aria-current="page"` + píldora con superficie, borde y brillo, no solo color. La ficha de proyecto marca «Proyectos». En modo de alto contraste se usa un contorno del sistema |
| Atrás / adelante | Comportamiento natural del historial |
| Posición de desplazamiento | Página nueva arriba; atrás restaura la posición previa (verificado en Chromium: 971 px restaurados) |
| Anclas | Quedan bajo el encabezado (`scroll-padding-top`), sin taparse |
| Foco | Al cambiar de página pasa a `<main>`. Tras cambiar de idioma vuelve al selector usado. Nunca en la carga inicial |
| Desplazamiento | Sin scroll hijacking ni `scroll-behavior` global; solo «volver arriba» es suave, y no con movimiento reducido |
| Indicador de carga | Línea fina bajo el encabezado si una ruta diferida tarda más de 150 ms, anunciada a lectores de pantalla |

## 8. Sistema de temas

- **Opciones:** Claro, Oscuro y Sistema. «Sistema» sigue al SO en vivo y no guarda nada; una elección explícita se guarda (`rds-theme`) y se sincroniza entre pestañas.
- **Sin destello:** `theme-init.js` aplica el tema antes del primer pintado, verificado en Chromium. Un valor guardado inválido se ignora.
- **Identidad propia del modo claro:** ningún filtro invierte colores; cada pieza usa tokens propios de cada tema (fondo, encabezado, pie, navegación, bordes, sombras, íconos, logotipo, estados, menú, contenedores).
- **Regla por defecto, la de P001:** sin preferencia del usuario se sigue al sistema (claro si el SO no pide oscuro). P003 pide el oscuro por defecto «salvo que P001 establezca otra regla»; se mantuvo la de P001 y queda como decisión pendiente (§25).

## 9. Internacionalización

- **Funcionamiento:**
  - ES (predeterminado) y EN;
  - el selector cambia navegación, pie, nombres accesibles, títulos y `lang`, y conserva la página, la consulta y el ancla.
- **Persistencia:** la preferencia (`rds-locale`) se aplica al entrar por `/`, antes de crear el router, sin mostrar antes la versión en español. Un enlace con idioma explícito siempre manda.
- **Respaldo controlado:**
  - una clave sin traducir no compila (diccionarios tipados y prueba de claves idénticas);
  - una preferencia guardada inválida se ignora;
  - un idioma no soportado en la URL (`/fr`) cae en la 404 en español.

## 10. Comportamiento responsive

| Ancho | Encabezado |
|---|---|
| ≥ 1360 px | Marca con firma + navegación completa + idioma + tema (+ perfiles cuando existan) |
| 1180–1359 px | Igual; la firma se oculta entre 1180 y 1319 px para dar espacio a la navegación |
| 768–1179 px | Marca con firma + idioma + tema + menú |
| 360–767 px | Marca compacta + alternar tema + menú (altura 64 px) |
| < 360 px | Marca compacta + menú |

- **Medición en Chromium:** 2560, 1920, 1440, 1360, 1320, 1280, 1180, 1179, 1100, 1024, 900, 768, 767, 600, 430, 390, 360, 359 y 320 px; en ambos temas y en 4 páginas.
  - 0 desbordamientos horizontales;
  - 0 controles del encabezado fuera de pantalla;
  - el mismo comportamiento en claro y oscuro.
- **Menú móvil:**
  - probado en vertical 390×844, horizontal 844×390 y compacto 320×568;
  - siempre dentro de la pantalla, con desplazamiento propio y el fondo bloqueado.
- **Pantallas táctiles:** áreas de 44 px; en horizontal se corrigió el selector segmentado de 32 a 40×44 px.
- **Ultrawide:** el contenido se limita a 1320 px, y el encabezado y el pie a 1600 px. Captura de 2560 px en evidencias.

## 11. Validaciones de accesibilidad

**Verificado** (pruebas y navegador real):
- estructura semántica: `header`, `nav`, `main` y `footer`;
- salto al contenido, primero en el orden de tabulación y visible;
- foco visible en todo el recorrido del encabezado;
- `aria-current` en la navegación y `aria-expanded`/`aria-controls` en el botón del menú;
- `aria-pressed` en el selector de tema;
- foco atrapado en el menú, Escape y devolución del foco;
- nombres accesibles en botones de solo ícono;
- el nombre real de la marca en Chromium coincide con el texto visible: «RONP DEV STUDIO by Ronald Peña — Inicio»;
- `lang` actualizado al cambiar de idioma;
- movimiento reducido: duraciones de página y menú a cero, medidas;
- axe-core sin infracciones:
  - en jsdom: 4 páginas + menú;
  - en Chromium: ambos temas, escritorio y móvil, 3 páginas + menú, con todas las reglas WCAG 2.0/2.1/2.2 A/AA y buenas prácticas.

**Contraste:**
- axe no detecta infracciones en lo que puede medir;
- los textos sobre degradados quedan «por revisar» (axe no los calcula);
- se calcularon a mano en el peor caso, con la luz ambiental al máximo:
  - en el pie, todos ≥ 4,5:1 tras mover su luz ambiental a la derecha (el eslogan quedaba en 4,47:1);
  - el título del inicio usa tamaño display, que exige ≥ 3:1, y cumple.

**No se declara conformidad WCAG completa:** faltan pruebas con lectores de pantalla reales (VoiceOver/NVDA) y auditoría humana.

## 12. Microinteracciones

Todas animan solo `transform` y `opacity` (o colores) con las duraciones de los tokens, que pasan a ~0 con `prefers-reduced-motion`:

| Interacción | Duración | Comportamiento |
|---|---|---|
| Hover de navegación, botones e íconos | 120–180 ms | Color, superficie y leve desplazamiento del ícono |
| Píldora activa | 240 ms | Se desliza a la nueva sección; sin animación en la primera colocación |
| Cambio de tema | 450 ms | **Barrido circular** desde el botón pulsado (View Transitions), como el panel de monitoreo de la Pi; sin la API, transición de colores de 320 ms (agregado tras la entrega, a pedido del propietario) |
| Encabezado al desplazarse | 240 ms | Fondo, borde y sombra |
| Menú móvil | Apertura 320 ms · cierre 240 ms | Panel lateral; enlaces escalonados 30 ms |
| Transición de página | 420 ms | Entrada con opacidad y 8 px |
| BackToTop | — | Aparición y escala |
| Indicador de carga | — | Solo corre mientras está visible |

**Sin animaciones permanentes**, sin WebGL ni Three.js (reservados para el Hero de P004).

## 13. Evidencias visuales

Capturas reales de la aplicación compilada (vista previa de producción), tomadas con Chromium en `docs/design/evidence/P003/`:

| Archivos | Vista |
|---|---|
| `desktop-dark.png` · `desktop-light.png` | 1440×900 |
| `tablet-dark.png` · `tablet-light.png` | 768×1024 |
| `mobile-dark.png` · `mobile-light.png` | 390×844 @2x |
| `mobile-menu-dark.png` · `mobile-menu-light.png` | Menú abierto |
| `footer-dark.png` · `footer-light.png` | Pie completo a 1440 px |
| `desktop-section-scrolled-dark.png` · `ultrawide-dark.png` | Extras: encabezado con superficie sobre una sección; vista a 2560 px |

También están el script reproducible de la verificación (`verificacion-navegador.cjs`) y sus resultados (`resultados-navegador.json`).

## 14. Comparación con las referencias

Comparación posible solo con **REF-002**; las referencias de layout REF-007 a REF-009 no se recibieron.

| Elemento de REF-002 | Implementación | Diferencia y motivo |
|---|---|---|
| Marca «RONALD PEÑA / DEV PORTFOLIO» | «RONP / DEV STUDIO» + «by Ronald Peña» | Marca oficial de P000 y P001 (logotipo horizontal y firma aprobados) |
| Navegación en píldora, «Inicio» activo con borde luminoso | Igual, con la píldora deslizándose entre secciones | Se añaden Tech Lab y la marca no textual del estado activo |
| GitHub y LinkedIn en el encabezado | Preparados pero **ocultos** | Sin URLs aprobadas no se publican enlaces (P003 §10) |
| Botón de luna (tema) | Selector Claro/Oscuro/Sistema, y alternancia rápida en móvil | P003 exige las tres opciones |
| Sin selector de idioma | ES \| EN | P003 lo exige |
| Hero con arcos, retrato y cifras | No incluido | Es P004; las cifras se eliminaron por no estar verificadas |

## 15. Pruebas ejecutadas y resultados

**Vitest + Testing Library + axe-core: 49/49.**

| Archivo | Pruebas | Qué cubre |
|---|---|---|
| `layout.test.tsx` | 16 | Ver detalle abajo |
| `components.test.tsx` | 7 | Validación de perfiles (seguros e inseguros), SocialLinks, LoadingState, ErrorState y axe |
| `i18n.test.ts` | 6 | Incluye rutas por idioma y preferencia guardada |
| `app.test.tsx` | 5 | Diagnóstico en `/estado` con API conectada, error con reintento, demo, inglés y 404 |
| Heredadas de P002 | 15 | Configuración (4), cliente HTTP (8) y tema (3) |

**Detalle de `layout.test.tsx`:**
- encabezado y marca;
- 7 secciones con la activa marcada;
- navegación sin recarga, con título y foco en `main`;
- ficha de proyecto y slug inválido;
- estructura semántica;
- encabezado al desplazar;
- 404;
- sin enlaces de perfil no aprobados;
- idioma: traducción, persistencia, conservación de la página y foco;
- tema: persistencia y modo sistema;
- menú: apertura, botón de cierre, Escape, navegación y devolución del foco;
- pie y año dinámico;
- volver arriba;
- idioma no soportado.

**Navegador real:** 36/36 comprobaciones (§7, §10, §11) y 26/26 análisis axe sin infracciones.

**Backend sin cambios:** `mvnw verify`, 20/20 pruebas.

**Verificación completa** (`scripts/verificar.sh`, desde `npm ci`): código de salida 0.
- Primero falló por tiempos: tres pruebas superaban 5 s con la caché fría, por la carga diferida.
- Se corrigió precargando las páginas diferidas en `tests/setup.ts` y ampliando el margen a 15 s.

## 16. Resultado de lint

`eslint .` sin errores ni avisos (typescript-eslint estricto con tipos, React Hooks y React Refresh). `prettier --check .` sin diferencias.

## 17. Resultado de TypeScript check

`tsc -b` (aplicación y configuración, modo estricto con `exactOptionalPropertyTypes` y `noUncheckedIndexedAccess`): sin errores.

## 18. Resultado del build

`npm run build`: correcto (1,4 s), con los tokens al día y 100/100 pares de contraste.

| Recurso | Tamaño |
|---|---|
| JS principal | 388 kB (**128 kB gzip**; P002: 120 kB) |
| CSS | 57 kB (15 kB gzip) |
| Secciones provisionales | 2,3 kB |
| Diagnóstico | 4,3 kB |
| 404 | 0,7 kB |

Las secciones, el diagnóstico y la 404 van en fragmentos aparte.

## 19. Dependencias incorporadas

| Paquete | Versión | Tipo | Licencia | Motivo |
|---|---|---|---|---|
| axe-core | 4.14.1 | Desarrollo (no se distribuye) | MPL-2.0 | Accesibilidad automática; reemplaza a jsx-a11y, incompatible con ESLint 10 (riesgo R-P2-03 de P002) |

- **Fuera del repositorio:** `playwright-core` 1.66.0 (Apache-2.0) se instaló en un directorio temporal del Folio (`/tmp`) solo para manejar el Chromium del sistema durante la verificación. No se agregó al proyecto.
- **Sin dependencias de producción nuevas:** íconos de Lucide por importación individual; los de GitHub y LinkedIn son trazados propios (Simple Icons CC0 y el glifo de P001).

## 20. Archivos creados o modificados

| Tipo | Cantidad | Detalle |
|---|---|---|
| Creados | 67 + este informe | 50 de `frontend/src`, 2 de pruebas, 14 de evidencias y `docs/prompts/P003/P003.md` |
| Modificados | 25 | Router, rutas, páginas de sistema, i18n (es/en/config), estilos de accesibilidad, pruebas existentes, `index.html` (`viewport-fit=cover`), `vite.config.ts`, `package.json` y lock, `FRONTEND_ARCHITECTURE.md`, `DEPENDENCIES.md`, `pendientes-validacion.md`, README, CHANGELOG y `CLAUDE.md` |
| Eliminados (reemplazados) | 7 | `App.tsx`, `LocaleLayout.tsx`, `ThemeSelector.tsx`, `LanguageSelector.tsx`, `segmented.module.css` y `StateMessage.{tsx,module.css}` (movidos a su carpeta) |

## 21. Estado de Git

- **Rama:** `feature/p003-layout`, creada desde `feature/p002-arquitectura-base`. Un commit `feat:` (Conventional Commits). **Sin push.**
- **Antes del commit:** se buscaron secretos y datos de infraestructura en lo versionado (IP, tailnet, correos, llaves).
- **Operaciones:** sin `reset --hard`, `clean` ni `force push`.
- **Servicios:**
  - ningún servicio del Folio fue instalado, modificado ni reiniciado;
  - solo se reinició `ronp-dev-studio-web-preview`, la vista previa temporal de usuario creada por el agente en P002 (sin `sudo`, puerto 8323), para servir el build nuevo.

## 22. Riesgos y limitaciones

| ID | Riesgo | Mitigación |
|---|---|---|
| R-P3-01 | Sin REF-003 a REF-009, el diseño puede no coincidir con lo imaginado para el layout | Todo es reversible con tokens y CSS Modules; ajustar al recibirlas |
| R-P3-02 | Los cortes del encabezado (1180/1320/1360 px) dependen del largo de los textos; un texto en inglés más largo o perfiles nuevos podrían requerir ajuste | Verificación automática por anchos (`verificacion-navegador.cjs`) |
| R-P3-03 | Estilos aplicados por React (píldora y centinelas de desplazamiento) usan CSSOM: compatibles con CSP, pero el prerender de P017 debe evitar atributos `style` en el HTML | Ya registrado como R-P2-06 |
| R-P3-04 | Sin pruebas con lectores de pantalla reales ni E2E en la CI (Playwright diferido) | Revisión manual en P020 y E2E en su fase |
| R-P3-05 | El JS inicial crece a 128 kB gzip | Fase de rendimiento (fragmento de proveedores, SVGO del isotipo) |
| R-P3-06 | El diálogo modal y `:has()` requieren navegadores de 2023 en adelante | Coincide con el objetivo `es2022`; navegadores antiguos verían el menú sin bloqueo del fondo |

## 23. Bloqueantes reales

**Ninguno para iniciar P004.** Para el contenido de P004 hacen falta los textos de presentación aprobados (ver §25).

## 24. Tareas no bloqueantes

- Recibir REF-003 a REF-009 y ajustar el diseño.
- URLs de GitHub y LinkedIn, correo profesional y ubicación (aparecen solos al configurarlos).
- Confirmar la descripción del pie.
- Probar con lectores de pantalla.
- Agregar E2E con Playwright en la CI.
- Precargar las fuentes latinas.

## 25. Decisiones pendientes del propietario

1. **Aprobar P003** (y P001 y P002), o pedir cambios.
2. **Tema por defecto:** ¿seguir al sistema (regla de P001, aplicada) u oscuro siempre que el usuario no elija?
3. **Perfiles:** URL exacta de GitHub y LinkedIn; si se muestra un correo profesional, cuál; ubicación general (sí/no).
4. **Descripción del pie:** «Portafolio y laboratorio de ingeniería de software de Ronald Peña.»
5. **Rutas en inglés:** ¿traducidas (`/en/projects`) o iguales (`/en/proyectos`, aplicado)? Se recomienda decidirlo antes de P017.
6. **Push** de la rama `feature/p003-layout` a GitHub.

## 26. Recomendación para P004 (landing, Hero y presentación profesional)

1. **Inicio definitivo:** reemplazar `features/home/HomePage.tsx` por `features/home/` (Hero + presentación) sobre `SectionContainer` y `PageContainer`; el encabezado transparente ya está pensado para superponerse al Hero.
2. **Hero:**
   - partir del concepto de inicio del prototipo de P001;
   - un efecto ambiental (si es 3D, con carga diferida y respetando el movimiento reducido) que no afecte el LCP;
   - el isotipo con su geometría intacta.
3. **Textos y datos:**
   - pedir antes los textos aprobados (`perfil.titulo`, `perfil.propuesta`, `perfil.bio`);
   - sin ellos, usar `[[PENDIENTE]]` visibles solo en desarrollo;
   - ninguna cifra sin confirmar.
4. **Retrato o imagen:** solo si el propietario la entrega, optimizada (AVIF/WebP, tamaños responsivos).
5. **Calidad:** mantener las mismas pruebas (axe, navegador real por anchos, capturas) y añadir un presupuesto de LCP y CLS medido.

## Anexo · Ajustes posteriores a la entrega (14 dic 2026, a pedido del propietario)

| Ajuste | Detalle | Verificación |
|---|---|---|
| Barrido circular al cambiar de tema | Igual que el panel de monitoreo de la Pi (View Transitions, 450 ms) | Prueba unitaria + Chromium |
| Sombreado del barrido | Anillo que sigue el borde: borde cian y sombra profunda hacia oscuro; halo blanco y azul hacia claro | Capturas a mitad de animación en ambos sentidos |
| Modo claro «Clear Ocean» | Fondo azulado frío, texto azul marino, acentos azul real (#0054D1) y cian profundo (#00609A), degradado de texto hasta índigo (#3B35D3), tercera luz ambiental índigo, sombras teñidas de azul y filete de color en las tarjetas. El modo oscuro no cambia | 100/100 pares de contraste de tokens; peor caso sobre luz ambiental ≥ 4,83:1 calculado; 26/26 axe |
| Eslogan traducido | ES «Diseñando ideas. Construyendo soluciones.» · EN «Engineering ideas. Building solutions.» (inicio, pie, menú, diagnóstico) | Prueba unitaria por idioma |

La traducción del eslogan y la paleta clara son decisiones de identidad: quedan **pendientes de aprobación** (ver `docs/content/pendientes-validacion.md`).

