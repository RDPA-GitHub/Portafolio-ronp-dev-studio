# P004 · Informe de cierre: portada, Hero y presentación profesional

- **Fecha:** 14 dic 2026
- **Implementador:** Claude Code
- **Rama:** `feature/p004-landing`, local. Parte de `feature/p003-barrido-tema` (`e652a08`).

> **Estado: P004 completado, pendiente de aprobación del propietario.** No se declara aprobado. P000–P003 tampoco se consideran aprobados.

## 1. Resumen ejecutivo

La raíz `/` (y `/en`) ya es la portada real de RONP Dev Studio y reemplaza la página provisional de P003. Se compone de seis bloques:
1. **Hero:** presenta a Ronald Peña y una escena de marca con el isotipo original.
2. **Tecnologías principales:** 8 tecnologías.
3. **Principios de ingeniería:** 4 principios en lugar de las cifras no verificadas.
4. **Proyectos destacados:** 2 fichas rotuladas como pendientes, más una tarjeta hacia la galería.
5. **Explorar el portafolio.**
6. **Llamado a contacto.**

**Verificación:**

| Verificación | Resultado |
|---|---|
| Pruebas automatizadas | 67/67 |
| Lint, formato, TypeScript y build | Limpios |
| Verificación completa desde `npm ci`, incluido el backend (20/20) | Sin errores |
| Navegador real | 14/16 comprobaciones |
| Análisis axe | 8/8 sin infracciones |
| Desbordes y errores de consola | Ninguno |

**Las 2 comprobaciones que fallan** son el **LCP con limitación** de CPU y red: 3,1 s y 5,0 s, frente al objetivo de 2,5 s (ver §18).

No hubo instalaciones, cambios de servicios del Folio ni push.

## 2. Estado inicial del repositorio

- **Rama base:** `feature/p003-barrido-tema` (`e652a08`), en GitHub con la CI en verde. Incluye P003 más los ajustes pedidos el 14 dic: barrido del tema con sombreado, modo claro «Clear Ocean» y eslogan traducido.
- **Lo que se mantiene de P003, sin cambios:**
  - AppShell, Header, Navbar, Footer, MobileNavigation y ScrollManager;
  - ThemeProvider e i18n;
  - BrandLogo, Button, PageContainer y SectionContainer.
- **Lo que se reemplaza:** solo `features/home/HomePage.tsx` (la página provisional) y sus textos `home.*`.

## 3. Alcance implementado

Las secciones 1–8 de P004 §7: Header (existente), Hero, tecnologías, principios, proyectos destacados, explorar el portafolio, contacto y Footer (existente).

Además:
- modelo de contenido tipado y proveedor;
- SEO inicial;
- pruebas y evidencias.

**Fuera de alcance, como pide §31:** Sobre mí, Skills completo, galería, casos, CV definitivo, formulario, API de contenido y administración.

## 4. Referencias visuales analizadas

| Ref. | Estado |
|---|---|
| REF-001 (logo) | Disponible: geometría usada sin cambios |
| REF-002 (propuesta de inicio) | Disponible: base de la composición |
| REF-003 a REF-009 | **No están en el repositorio** (ya registrado en P003) |
| REF-010, REF-011, REF-012 (Hero oscuro, claro y responsive) | **No recibidas** |

Al faltar las referencias de P004, la composición se basó en tres fuentes:
- REF-002;
- el concepto de inicio del prototipo de P001 (`docs/design/prototypes/design-studio/src/pages/Inicio.tsx`);
- las directrices de P004 §5–§22.

No se afirma haber comparado contra imágenes que no existen.

## 5. Componentes desarrollados

En `frontend/src/features/home/`:

| Componente | Función |
|---|---|
| HeroSection | Sección con dos áreas (≈ 52/48 % desde 1024 px), escena, pausa y profundidad |
| HeroIntroduction | h1 «Hola, soy Ronald Peña» (con «Peña» en degradado), roles, eslogan, descripción, acciones y stack resumido |
| HeroBrandVisual | Isotipo, halo, órbitas, reflejo, editor de código ilustrativo y arquitectura del sitio |
| AmbientBackground | Luces radiales, rejilla de puntos y ondas digitales |
| ProfessionalActions | «Explorar proyectos» y «Descargar CV» (este, según la disponibilidad del CV) |
| ScrollIndicator | Ancla hacia las tecnologías (sin secuestrar el desplazamiento) |
| TechnologyStack + TechIcon | 8 tecnologías con ícono, nombre y uso |
| EngineeringPillars | Banda de 4 principios en una sola superficie |
| FeaturedProjects | Hasta 3 fichas, estado en texto e ícono, tarjeta de continuidad y estado vacío |
| PortfolioExplore | Acceso a Sobre mí, Skills, Experiencia y Tech Lab (desde `NAV_ITEMS`) |
| HomeContactCTA | Llamado final hacia `/contacto` |

**Hooks:**
- `useHomeContent`
- `useSceneActivity`: pausa fuera de pantalla o con la pestaña oculta.
- `usePointerDepth`
- `useDocumentMeta`

**Reutilizados** sin duplicar: PageContainer, SectionContainer, ButtonLink, `buttonClass`, `Isotipo`, i18n, tokens y `NAV_ITEMS`.

## 6. Estrategia gráfica seleccionada

**Nivel A (CSS + SVG).** No se usa WebGL ni Three.js.

- **Nivel B:** sin recursos rasterizados. No hacen falta y no hay imágenes autorizadas.
- **Nivel C:** descartado. La escena vectorial ya da profundidad, en capas con desplazamiento por puntero, sin agregar dependencias, sin coste de GPU y sin necesitar una alternativa de respaldo.

## 7. Tratamiento del logotipo

- El Hero usa el componente `Isotipo` de P001 con la geometría maestra (`isotipo-geometry.ts`). La forma no se modifica.
- El degradado oficial cambia con el tema: cian a azul royal en oscuro y azul vibrante en claro.
- El isotipo tiene un halo, un reflejo elíptico y una flotación lenta.
- En móvil queda centrado y sin las piezas técnicas, para no taparlo.

## 8. Sistema de animaciones

| Animación | Duración | Comportamiento |
|---|---|---|
| Entrada del contenido secundario | ≤ 0,5 s en total, escalonada | Desplazamiento de 12 px y opacidad. El h1 (elemento LCP) no se anima |
| Órbitas | 64 y 90 s | Giro continuo |
| Halo | 9 s | Pulso |
| Flotación | 8–10 s | Movimiento vertical |
| Ondas | 22 s | Deriva |
| Indicador de desplazamiento | 2,6 s | Oscilación |

**Profundidad con el puntero:**
- solo con mouse en dispositivos de puntero fino;
- nunca en pantallas táctiles (verificado);
- capas con distinta intensidad, a lo más una actualización por cuadro.

**Pausa:** fuera de pantalla o con la pestaña oculta, ninguna animación ambiental corre (verificado: 0 en curso). Se reanudan al volver.

**Movimiento reducido:** ninguna animación en curso (verificado).

## 9. Contenido profesional

- **Origen:** textos propuestos por el propietario en P004 (§9, §16, §18), en `data/homeContent.ts`, en español e inglés.
- **Estado:** quedan como **propuesta** (`review: 'proposal'`) en `pendientes-validacion.md`.
- **Lo que no incluye:** años, cifras, clientes, empresas ni certificaciones. Una prueba automática rechaza cifras del tipo «+N», «años de experiencia» o porcentajes.

**Eslogan.** P004 fija «Engineering ideas. Building solutions.». El 14 dic el propietario pidió que siguiera el idioma activo. Se aplicó lo más reciente: en ES, «Diseñando ideas. Construyendo soluciones.». Queda por confirmar (§31).

**CV.** No hay un PDF autorizado:
- «Descargar CV» se muestra **deshabilitado**, con «Disponible próximamente» asociado como descripción accesible;
- no hay enlace roto ni PDF vacío;
- basta definir `PROFILE_CV` para activarlo: se descarga con el nombre indicado e informa formato y peso (cubierto por una prueba).

## 10. Tecnologías destacadas

Java, Spring Boot, React, TypeScript, PostgreSQL, Docker, Git y Linux, cada una con su uso (por ejemplo «APIs y servicios»). No se muestran niveles ni porcentajes.

**Íconos:**
- Son trazados de **Simple Icons 16.41.0 (CC0-1.0)**, copiados solo los 8 que se usan, en `data/techIcons.ts`. No se agregó el paquete.
- Son marcas de sus titulares, usadas solo para identificar cada tecnología.
- Son decorativos: el nombre siempre aparece como texto, y el color de marca solo se usa como acento al pasar el puntero.

La selección definitiva debe confirmarse contra el perfil aprobado.

## 11. Proyectos destacados

| Proyecto | Situación en la portada |
|---|---|
| RONP Agent Center | Mostrado. Texto de REF-002: «Orquestador multiagente con IA» |
| RONP Gym | Mostrado. Texto de REF-002: «SaaS multiempresa para gestión de gimnasios» |
| UNBROKEN QR Commerce | **Excluido**: es un proyecto de cliente y requiere su autorización |
| RONP Ecosystem, RONP Smart Key | **Excluidos**: aún no tienen descripción |

Detalles de las fichas mostradas:
- llevan el rótulo «Ficha pendiente de aprobación», con ícono y texto (no solo color);
- no afirman el estado del producto;
- su imagen es un monograma sobre la malla de marca, porque no hay capturas autorizadas;
- llevan a `/proyectos/<slug>`, la ruta de P003.

Una tercera tarjeta, «Más proyectos en camino», lleva a la galería. Si no hubiera proyectos publicables, se muestra un estado vacío (probado).

## 12. Modo oscuro

Usa la paleta Deep Ocean:
- fondo azul noche e isotipo cian a azul;
- «Peña» con el degradado cian;
- halo y órbitas cian, ondas y rejilla tenues;
- editor de código sobre una superficie profunda.

## 13. Modo claro («Light Ocean», basado en «Clear Ocean»)

Tiene identidad propia, sin inversión de colores:
- fondo azul hielo y texto azul marino;
- isotipo azul vibrante;
- «Peña» con degradado de cian profundo a índigo;
- halo azul suave, sombras teñidas de azul y rejilla de baja intensidad;
- editor de código claro con sintaxis en tonos profundos (tokens `code-*` por tema).

Se revisó cada pieza en las capturas.

## 14. Adaptación responsive

**Medición:** 14 anchos (2560 a 320 px), en los 2 temas y en ES y EN, sin desbordes. Además:
- móvil en horizontal (844×390): sin desborde;
- áreas táctiles ≥ 24 px.

| Rango | Composición |
|---|---|
| ≥ 1024 px | Dos áreas; tecnologías en 4 + 4; principios en banda; proyectos en columnas |
| 768–1023 px | Una columna (presentación y luego la escena, algo menor); tecnologías y principios en 2 columnas |
| < 768 px | Presentación primero (verificado); escena solo con el isotipo; botones a todo el ancho; un rol por línea; tecnologías en 2 columnas (1 bajo 380 px) |

## 15. Internacionalización

Todo lo visible cambia con el idioma:
- presentación, roles y descripción;
- acciones e indicación del CV;
- tecnologías y su uso, principios y proyectos;
- llamados a la acción y textos accesibles;
- comentario del código decorativo;
- título y descripción de la página.

Los nombres propios no se traducen. El cambio de idioma conserva la portada (probado).

## 16. Accesibilidad

**Verificado:**
- un solo h1 y h2 por sección (prueba de jerarquía);
- escena, fondo e íconos con `aria-hidden`;
- nombres accesibles en enlaces y botones; el enlace de cada proyecto se llama «Ver ficha de …»;
- teclado: tras el salto al contenido, el foco va primero a «Explorar proyectos», con foco visible; el CV deshabilitado se omite;
- estado de los proyectos con texto e ícono;
- áreas táctiles adecuadas;
- movimiento reducido;
- axe sin infracciones en 8 análisis: oscuro y claro, escritorio y móvil, ES y EN.

**Contraste** del apellido con degradado (texto grande, mínimo 3:1):
- en claro: peor tono #00609A, ≥ 4,8:1;
- en oscuro: cian sobre azul noche, ≥ 8:1.

**No se declara conformidad WCAG completa:** faltan pruebas con lectores de pantalla y una auditoría humana.

## 17. Optimizaciones realizadas

- Sin WebGL, sin imágenes y sin dependencias nuevas; íconos copiados selectivamente.
- Escena en pausa fuera de pantalla.
- Animaciones solo con `transform` y `opacity`.
- Profundidad limitada a una actualización por cuadro, solo con mouse.
- Contenido síncrono: el Hero pinta sin esperar a la red.
- El h1 (LCP) no se anima.
- Sin alturas fijas.

## 18. Métricas reales disponibles

**Medición:** Chromium del Folio (portátil de bajo consumo), vista previa de producción, caché deshabilitada.

| Condición | LCP | CLS |
|---|---|---|
| Sin limitación | **1,3 s** ✔ | 0 |
| CPU ×2 + red 1,6 Mb/s · 150 ms | **3,1 s** ✘ | 0 |
| CPU ×4 + red 1,6 Mb/s · 150 ms | **5,0 s** ✘ | 0 |

**Causa del LCP con limitación:**
- en la condición más lenta, el JS (145 kB gzip) termina de llegar a los 1,2 s;
- el primer pintado (4,3 s) espera a que React ejecute: es renderizado en el cliente, sin HTML previo;
- quitar la animación del h1 no lo resolvió.

**Mitigación:** prerender (P017). Este objetivo queda **pendiente**.

**Otros datos:**
- INP no se midió (requiere interacción real o RUM);
- transferencia total sin caché: 274 kB.

## 19. Evidencias visuales

En `docs/design/evidence/P004/`. Son capturas reales del build de producción, tomadas en Chromium.

| Archivo | Vista |
|---|---|
| `desktop-dark.png` · `desktop-light.png` | Página completa a 1440 px |
| `hero-dark.png` · `hero-light.png` | Hero |
| `tablet-dark.png` · `tablet-light.png` | 768 px |
| `mobile-dark.png` · `mobile-light.png` | 390 px @2x |
| `technologies.png` · `engineering-pillars.png` · `featured-projects.png` | Secciones |
| `hero-en-light-1280.png` · `hero-dark-2560.png` | Extras: inglés a 1280 px y ultrawide |

También están el script reproducible (`verificacion-navegador.cjs`) y sus resultados (`resultados-navegador.json`).

## 20. Comparación con las referencias

No es posible comparar con REF-010/011/012 porque no se recibieron. Frente a REF-002:

| REF-002 | Implementación | Motivo |
|---|---|---|
| Hero con «Ronald Peña» grande y apellido en azul | Igual | — |
| «+8 años», «+15 proyectos» | 4 principios de ingeniería | Cifras no verificadas (P004 §16) |
| Escena fotográfica (portátil, taza, planta) | Escena vectorial: isotipo + editor + arquitectura | No se copia la foto (P004 §4); más liviana |
| Marca «RONALD PEÑA · DEV PORTFOLIO» | Marca RONP Dev Studio en el encabezado; Ronald Peña como autor | P000/P001 |
| Botones «Ver proyectos» / «Descargar CV» | Iguales, con el CV deshabilitado mientras no exista | Sin CV autorizado |

## 21. Pruebas ejecutadas y resultados

**67/67 en Vitest:**
- 15 nuevas en `home.test.tsx`;
- 2 en `home-content.test.tsx`: CV disponible y estado sin proyectos;
- las existentes, ajustadas: el ancla `#tecnologias` y el eslogan, que ya no es el h1.

**Cobertura de las nuevas pruebas:**
- h1, roles, eslogan y descripción;
- ausencia de cifras;
- navegación a proyectos y a contacto;
- CV deshabilitado y CV disponible;
- indicador de desplazamiento;
- 8 tecnologías sin porcentajes;
- 4 principios;
- proyectos con estado y enlace a su ficha;
- exclusión de UNBROKEN;
- jerarquía de encabezados;
- inglés, metadatos por idioma y su restauración, y cambio de idioma.

**Navegador:** 14/16 (§18).

**Sin pruebas:** los «recursos gráficos no disponibles» no aplican, porque la escena no carga archivos externos.

## 22. Resultado de lint

`eslint .` sin errores ni avisos. `prettier --check` limpio en el frontend.

## 23. Resultado de TypeScript check

`tsc -b` en modo estricto, sin errores.

## 24. Resultado del build

Correcto. Tokens al día y 100/100 pares de contraste.

| Recurso | Tamaño | Gzip | Diferencia con P003 |
|---|---|---|---|
| JS principal | 430 kB | 145 kB | +17 kB |
| CSS | 78 kB | 19 kB | — |

Los 17 kB extra corresponden a la portada en dos idiomas y a los íconos.

## 25. Dependencias incorporadas

**Ninguna.** Los trazados de Simple Icons (CC0) se copiaron, sin instalar el paquete.

## 26. Archivos creados o modificados

**Nuevos:**
- `features/home/` completo (componentes, datos, servicios, hooks y tipos);
- 2 archivos de pruebas;
- `docs/prompts/P004/` (P004.md y este informe);
- evidencias en `docs/design/evidence/P004/`.

**Modificados:**
- `HomePage.tsx`;
- `index.html` (descripción, Open Graph y theme-color);
- tokens (escena y código);
- `profile.ts` (`PROFILE_CV`);
- traducciones (`home.*`);
- la prueba de layout;
- `FRONTEND_ARCHITECTURE.md`, `pendientes-validacion.md`, CHANGELOG y README.

**Eliminado:** `HomePage.module.css`, el de la portada provisional.

## 27. Estado de Git

- **Rama:** `feature/p004-landing`. Un commit `feat:`. **Sin push.**
- **Revisiones:** se buscaron datos sensibles antes del commit.
- **Servicios:** solo se reinició la vista previa temporal de usuario creada por el agente (`ronp-dev-studio-web-preview`, puerto 8323), para servir cada build.

## 28. Riesgos

| ID | Riesgo | Mitigación |
|---|---|---|
| R-P4-01 | LCP > 2,5 s en equipos lentos (renderizado en cliente) | Prerender en P017; luego fragmento de proveedores |
| R-P4-02 | Sin REF-010 a REF-012, el diseño puede diferir de lo imaginado | Todo vive en tokens y CSS Modules; ajustar al recibirlas |
| R-P4-03 | Los textos son propuestas, sin aprobación final | Registrados en `pendientes-validacion.md` |
| R-P4-04 | Íconos de marcas de terceros | Uso solo identificativo, sin alterar las formas (CC0 + directrices de marca) |
| R-P4-05 | INP sin medir | RUM o pruebas de interacción en la fase de rendimiento |

## 29. Bloqueantes reales

Ninguno para continuar con P005.

## 30. Tareas no bloqueantes

- PDF del CV.
- Recibir REF-003 a REF-012.
- Capturas autorizadas de proyectos.
- Confirmar los textos.
- Prerender (P017).
- Medir el INP.
- Pruebas con lectores de pantalla.

## 31. Decisiones pendientes

1. **Aprobar P004** (y P000–P003).
2. **Eslogan en español:** ¿«Diseñando ideas. Construyendo soluciones.» (aplicado) u otro texto?
3. **Textos de la portada:** confirmar roles, descripción, tecnologías y llamado a contacto.
4. **Proyectos:** confirmar los textos de RONP Agent Center y RONP Gym, y si UNBROKEN puede mostrarse (requiere permiso del cliente).
5. **CV:** entregar el PDF autorizado.
6. **Push** de `feature/p004-landing`.

## 32. Recomendación para P005 (Sobre mí, perfil y trayectoria)

1. Implementar `features/about/` con el mismo patrón que la portada:
   - `types` (`ProfessionalProfile` ya existe en `home.types.ts`: moverlo a un módulo compartido de perfil);
   - `data` por idioma;
   - proveedor;
   - componentes sobre SectionContainer.
2. Pedir antes los textos que faltan: `perfil.bio`, `perfil.filosofia`, `perfil.objetivos` y la formación.
3. Para la trayectoria, usar una línea de tiempo accesible (lista ordenada), sin cargos ni fechas no verificadas.
4. Reutilizar `useSceneActivity` y el AmbientBackground (en una versión atenuada) para dar continuidad visual con la portada.
