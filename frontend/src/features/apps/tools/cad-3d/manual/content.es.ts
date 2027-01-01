import { INTERFACE_CALLOUTS } from './callouts';
import type { ManualContent } from './types';

export const MANUAL_ES: ManualContent = {
  ui: {
    title: 'Manual de uso',
    subtitle: 'Modelado 3D paramétrico',
    contents: 'Contenido',
    search: 'Buscar en el manual',
    noResults: 'Ningún capítulo coincide con «{q}».',
    chapterOf: 'Capítulo {n} de {total}',
    previous: 'Anterior',
    next: 'Siguiente',
    close: 'Cerrar el manual',
    enlarge: 'Ver la imagen en tamaño completo',
    holeHead: ['Medida', 'Agujero de paso', 'Avellanado cilíndrico', 'Profundidad', 'Avellanado cónico 90°'],
    tip: 'Consejo',
    note: 'Nota',
    warn: 'Atención',
  },
  chapters: [
    {
      id: 'bienvenida',
      icon: 'start',
      title: 'Bienvenida y primeros pasos',
      lead: 'Qué puedes hacer con el modelador y cómo empezar en menos de un minuto.',
      blocks: [
        {
          type: 'p',
          text: 'Este modelador trabaja como los programas de CAD mecánico: construyes cada pieza con una **lista ordenada de operaciones** (una caja, un taladro, un patrón…) y cada operación guarda sus medidas. Si cambias un número, la pieza se vuelve a calcular sola, sin redibujar nada.',
        },
        {
          type: 'list',
          items: [
            '**Piezas**: sólidos, croquis extruidos o revolucionados, taladros normalizados, engranajes y patrones.',
            '**Ensamblajes**: junta varias piezas, dales movimiento y comprueba que no choquen.',
            '**Planos técnicos**: vistas normalizadas con cotas y cajetín, en PDF o PNG.',
            '**Render**: imágenes realistas con iluminación de estudio.',
            '**Impresión 3D**: masa, filamento estimado, comprobación de la cama y exportación a 3MF o STL.',
          ],
        },
        { type: 'h', text: 'Empezar' },
        {
          type: 'figure',
          img: 'plantillas',
          alt: 'Ventana «Empieza un modelo» con cinco plantillas: pieza en blanco, soporte en L, brida, engranaje y tren de engranajes.',
          caption: 'Al abrir la aplicación eliges una plantilla o una pieza en blanco.',
          narrow: 620,
        },
        {
          type: 'steps',
          items: [
            'Al abrir la aplicación aparece **Empieza un modelo**.',
            'Elige **Pieza en blanco** para diseñar desde cero, o una plantilla para ver un ejemplo terminado: **Soporte en L**, **Brida de 6 pernos**, **Engranaje recto** o **Tren de engranajes** (un ensamblaje animado).',
            'La vista se desplaza al espacio de trabajo y la pieza aparece en 3D. Puedes cambiar cualquier medida de la plantilla para aprender cómo está hecha.',
          ],
        },
        {
          type: 'tip',
          text: 'Las plantillas son la forma más rápida de aprender: selecciona cada operación del árbol de la izquierda y mira qué parámetros tiene.',
        },
        {
          type: 'note',
          text: 'Necesitas un navegador con gráficos 3D (WebGL) activados; los actuales lo traen. Para guardar tus modelos en tu historial debes haber ingresado con tu cuenta.',
        },
      ],
    },
    {
      id: 'interfaz',
      icon: 'layout',
      title: 'Conoce la interfaz',
      lead: 'Las nueve zonas del espacio de trabajo y para qué sirve cada una.',
      blocks: [
        {
          type: 'figure',
          img: 'interfaz',
          alt: 'Espacio de trabajo con la plantilla Soporte en L y sus zonas numeradas del 1 al 9.',
          caption: 'Pasa el mouse por cada número de la lista para ubicarlo en la imagen.',
          callouts: INTERFACE_CALLOUTS,
          legend: [
            {
              n: 1,
              title: 'Modos de trabajo',
              text: '**Pieza**, **Ensamblaje**, **Plano** y **Render**. Cada modo cambia la barra de comandos y los paneles.',
            },
            {
              n: 2,
              title: 'Barra de comandos',
              text: 'Las herramientas del modo actual, agrupadas: Sólidos, Croquis, Mecánico y Patrones en el modo Pieza.',
            },
            {
              n: 3,
              title: 'Deshacer, exportar y pantalla completa',
              text: 'Deshacer y rehacer, el menú **Exportar** y el botón de pantalla completa.',
            },
            {
              n: 4,
              title: 'Árbol de operaciones',
              text: 'La pieza activa y la lista ordenada de operaciones que la construyen. En Ensamblaje muestra los componentes.',
            },
            {
              n: 5,
              title: 'Vista 3D',
              text: 'El modelo. Haz clic en una cara para seleccionar la operación que la creó.',
            },
            {
              n: 6,
              title: 'Herramientas de la vista',
              text: 'Ajustar, orientación, estilo, proyección, sección, medición, rejilla, captura y atajos.',
            },
            {
              n: 7,
              title: 'Cubo de vistas',
              text: 'Haz clic en una cara del cubo para mirar desde ese lado; el botón de abajo vuelve a la vista inicial.',
            },
            {
              n: 8,
              title: 'Panel de propiedades',
              text: 'Lo que tengas seleccionado: parámetros de una operación, o material y propiedades físicas de la pieza.',
            },
            {
              n: 9,
              title: 'Barra de estado',
              text: 'Unidades, selección, volumen, masa y cuánto tardó el último cálculo.',
            },
          ],
        },
        {
          type: 'table',
          head: ['Modo', 'Para qué sirve'],
          rows: [
            ['Pieza', 'Diseñar cada pieza con su árbol de operaciones.'],
            ['Ensamblaje', 'Ubicar piezas juntas, simular el movimiento y revisar interferencias.'],
            ['Plano', 'Generar el plano técnico de una pieza o del ensamblaje.'],
            ['Render', 'Ver el modelo con materiales realistas y capturar imágenes.'],
          ],
        },
        {
          type: 'tip',
          text: 'Todos los botones muestran su nombre al dejar el mouse encima. El sello **WASM** (arriba a la derecha) indica que el núcleo geométrico está listo.',
        },
      ],
    },
    {
      id: 'vista',
      icon: 'view',
      title: 'Navegar la vista 3D',
      lead: 'Girar, desplazar, acercar, orientar y cortar el modelo para verlo por dentro.',
      blocks: [
        { type: 'h', text: 'Mouse' },
        {
          type: 'keys',
          rows: [
            ['Arrastrar con el botón izquierdo', 'Girar la vista'],
            ['Arrastrar con el botón derecho o la rueda', 'Desplazar'],
            ['Rueda', 'Acercar o alejar hacia el cursor'],
            ['Clic en una cara', 'Seleccionar la operación (Pieza) o el componente (Ensamblaje)'],
          ],
        },
        { type: 'h', text: 'Orientar' },
        {
          type: 'list',
          items: [
            '**Cubo de vistas**: clic en Frontal, Superior, Derecha… para girar con una animación suave.',
            'Teclas [[1]] a [[7]]: Frontal, Superior, Derecha, Posterior, Inferior, Izquierda e Isométrica.',
            '[[F]] o **Ajustar a la vista**: encuadra todo el modelo.',
            '**Perspectiva / Ortográfica**: la ortográfica conserva las proporciones, ideal para comparar medidas.',
          ],
        },
        { type: 'h', text: 'Estilos de visualización' },
        {
          type: 'table',
          head: ['Estilo', 'Cuándo usarlo'],
          rows: [
            ['Sombreado con aristas', 'El estilo de trabajo habitual: se distinguen bien las caras.'],
            ['Sombreado', 'Una vista más limpia, sin líneas.'],
            ['Solo aristas', 'Ver la estructura completa, incluso lo oculto.'],
            ['Rayos X', 'Piezas semitransparentes para ver lo que hay dentro o detrás.'],
          ],
        },
        { type: 'h', text: 'Vista de sección' },
        {
          type: 'figure',
          img: 'seccion',
          alt: 'Brida cortada por la mitad con la vista de sección; el material cortado aparece en rojo.',
          caption: 'La sección corta el modelo con un plano; el material cortado se pinta de rojo.',
        },
        {
          type: 'steps',
          items: [
            'Pulsa **Vista de sección** (el ícono de tijera) en las herramientas de la vista.',
            'Elige el plano de corte **X**, **Y** o **Z**.',
            'Mueve **Posición del corte** para recorrer la pieza; **Invertir lado** muestra la otra mitad.',
            'Desmarca la casilla del panel para quitar la sección.',
          ],
        },
        { type: 'h', text: 'Medir' },
        {
          type: 'steps',
          items: [
            'Pulsa **Medir distancia** o la tecla [[M]].',
            'Haz clic en dos puntos del modelo.',
            'Arriba aparece la distancia y sus componentes ΔX, ΔY y ΔZ, en milímetros.',
            'Pulsa [[Esc]] o **Borrar medida** para terminar.',
          ],
        },
        {
          type: 'tip',
          text: '**Guardar imagen PNG** descarga lo que ves en la vista, tal cual. Para una imagen de presentación usa el modo Render.',
        },
      ],
    },
    {
      id: 'primera-pieza',
      icon: 'tutorial',
      title: 'Tu primera pieza paso a paso',
      lead: 'Una placa con cuatro taladros M5, lista para imprimir, en unos cinco minutos.',
      blocks: [
        {
          type: 'p',
          text: 'Vas a crear una placa de 80 × 50 × 10 mm con las esquinas redondeadas y cuatro taladros pasantes. Por el camino usarás las tres ideas básicas: **sólido**, **corte** y **patrón**.',
        },
        { type: 'h', text: '1. La placa' },
        {
          type: 'steps',
          items: [
            'En la barra superior pulsa **Nuevo** y elige **Pieza en blanco**.',
            'En la barra de comandos, grupo Sólidos, pulsa **Caja**. Aparece en el árbol como «Caja 1».',
            'En el panel de la derecha escribe **Ancho (X)** = 80, **Profundidad** = 50 y **Alto (Z)** = 10. Cada valor se aplica al instante.',
            'Escribe **Radio de redondeo** = 5 para suavizar las cuatro esquinas.',
          ],
        },
        {
          type: 'tip',
          text: 'Los campos aceptan operaciones: puedes escribir «40*2» en lugar de 80. También puedes arrastrar el nombre del campo hacia los lados para cambiar el valor.',
        },
        { type: 'h', text: '2. El primer taladro' },
        {
          type: 'steps',
          items: [
            'Pulsa **Taladro** (grupo Mecánico). Se coloca solo en el centro de la cara superior.',
            'En **Medida** elige **M5**. El agujero queda de Ø 5,5 mm, la holgura normal para un tornillo M5.',
            'Deja activado **Pasante (atraviesa todo)**.',
            'En **Ubicación → Posición** escribe X = -30 e Y = -15. Z queda en 10, la cara superior.',
          ],
        },
        { type: 'h', text: '3. Repetir el taladro' },
        {
          type: 'steps',
          items: [
            'Con el taladro seleccionado, pulsa **Patrón lineal** (grupo Patrones). **Operación a repetir** ya marca «Taladro 1».',
            '**Dirección** = Eje X, **Cantidad** = 2 y **Separación** = 60.',
            '**Segunda dirección** = Eje Y, **Cantidad (2.ª dirección)** = 2 y **Separación (2.ª dirección)** = 30.',
            'Ahora hay cuatro taladros, uno cerca de cada esquina.',
          ],
        },
        { type: 'h', text: '4. Material e impresión' },
        {
          type: 'steps',
          items: [
            'Pulsa [[Esc]] para quitar la selección: el panel muestra las **Propiedades de la pieza**.',
            'En **Material** elige **PLA**. Verás la masa, el filamento estimado y si la pieza cabe en tu cama de impresión.',
            'Pulsa **Exportar → 3MF · impresión 3D (recomendado)** y abre el archivo en tu laminador.',
          ],
        },
        {
          type: 'note',
          text: 'Prueba a cambiar ahora el ancho de la caja a 100: la placa crece y los taladros se mantienen, porque cada operación recuerda sus medidas. Así trabaja un CAD paramétrico.',
        },
        {
          type: 'tip',
          text: 'Guarda tu trabajo con **Guardar en mi historial** o [[Ctrl]] + [[S]].',
        },
      ],
    },
    {
      id: 'operaciones',
      icon: 'features',
      title: 'Operaciones y árbol',
      lead: 'Cómo se construye una pieza, cómo editar cualquier paso y qué hace cada herramienta.',
      blocks: [
        {
          type: 'figure',
          img: 'operacion',
          alt: 'Taladro seleccionado en el árbol, con sus parámetros en el panel derecho.',
          caption: 'Al seleccionar una operación, el panel muestra sus parámetros y su ubicación.',
        },
        { type: 'h', text: 'Agregar, cortar o intersecar' },
        {
          type: 'p',
          text: 'Cada operación tiene un efecto sobre lo que ya existe, marcado en el árbol con un distintivo de color:',
        },
        {
          type: 'list',
          items: [
            '**Agregar** (+): suma material. Es el efecto de los sólidos, extrusiones y engranajes.',
            '**Cortar** (−): quita material. Es el efecto de los taladros; cualquier sólido puede cortar.',
            '**Intersecar**: conserva solo la parte común con lo anterior.',
          ],
        },
        { type: 'h', text: 'Herramientas de la barra de comandos' },
        {
          type: 'cards',
          items: [
            {
              kind: 'box',
              text: 'Prisma con redondeo de aristas verticales o de todas, y vaciado opcional con tapa abierta.',
            },
            { kind: 'cylinder', text: 'Cilindro o tubo, si le das espesor de vaciado.' },
            { kind: 'cone', text: 'Cono o tronco de cono con radios inferior y superior.' },
            { kind: 'sphere', text: 'Esfera por su radio.' },
            {
              kind: 'torus',
              text: 'Anillo de sección circular. Con Cortar sirve para hacer ranuras, por ejemplo para juntas tóricas.',
            },
            {
              kind: 'sketch',
              text: 'Perfil 2D acotado sobre un plano de origen o una cara; lo consumen la extrusión y la revolución.',
            },
            {
              kind: 'extrude',
              text: 'Da profundidad a un croquis: une, corta o interseca, a una distancia o a través de todo.',
            },
            { kind: 'revolve', text: 'Gira un croquis alrededor de su eje: ejes, poleas, vasos.' },
            {
              kind: 'hole',
              text: 'Taladros métricos M2–M12, pasantes o ciegos, con alojamiento para la cabeza.',
            },
            { kind: 'gear', text: 'Engranaje recto de evolvente por módulo y número de dientes.' },
            { kind: 'linearPattern', text: 'Repite una operación en una o dos direcciones.' },
            { kind: 'circularPattern', text: 'Repite una operación alrededor de un eje.' },
            { kind: 'mirror', text: 'Copia simétrica de una operación respecto de un plano.' },
          ],
        },
        { type: 'h', text: 'Trabajar con el árbol' },
        {
          type: 'list',
          items: [
            '**Seleccionar**: clic en la operación, en el árbol o en su cara en la vista 3D. La operación seleccionada se resalta en el modelo.',
            '**Insertar en medio**: con una operación seleccionada, la nueva se agrega justo debajo de ella.',
            '**Suprimir**: el ícono del ojo (al pasar el mouse) desactiva la operación sin borrarla, para comparar con y sin ella.',
            '**Reordenar**: **Subir en el árbol** y **Bajar en el árbol** al pie del panel. El orden importa: un taladro solo corta lo que existe antes que él.',
            '**Duplicar** y **Eliminar** (también con la tecla [[Supr]]).',
            '**Renombrar**: cambia el nombre en el campo superior del panel.',
            '**Croquis anidados**: cada extrusión o revolución muestra debajo el croquis del que nace. Doble clic en la operación la edita; doble clic en el croquis cambia sus cotas.',
            '**Clic derecho** en una fila abre el menú de esa operación (ver «Menú del clic derecho»).',
          ],
        },
        { type: 'h', text: 'Campos de medida' },
        {
          type: 'keys',
          rows: [
            ['Escribir «40/2» o «3*12+5»', 'Calcula la operación (también con coma decimal)'],
            ['Arrastrar el nombre del campo', 'Cambia el valor; con [[Mayús]] ×10 y con [[Alt]] ×0,1'],
            ['[[↑]] / [[↓]]', 'Sube o baja un paso'],
            ['[[Enter]]', 'Confirma'],
            ['[[Esc]]', 'Restaura el valor anterior'],
          ],
        },
        {
          type: 'warn',
          title: 'Avisos en el árbol',
          text: 'Un ícono de advertencia junto a una operación indica un problema: medidas imposibles, una operación que no toca la pieza o un patrón sin operación que repetir. Deja el mouse encima para leer el detalle.',
        },
        { type: 'h', text: 'Varias piezas' },
        {
          type: 'p',
          text: 'Sobre el árbol está la **Pieza activa**. Con sus botones creas una **Nueva pieza**, duplicas la actual o la eliminas. Cada pieza tiene su propio árbol, material y color, y todas pueden usarse en el ensamblaje.',
        },
      ],
    },
    {
      id: 'croquis',
      icon: 'sketch',
      title: 'Croquis, extrusión y revolución',
      lead: 'Como en los CAD mecánicos: primero el croquis con sus medidas, después la operación.',
      blocks: [
        {
          type: 'p',
          text: 'Las piezas se construyen en tres pasos: **eliges un plano**, **dibujas y acotas** el perfil (las cotas mandan sobre la geometría) y luego lo conviertes en sólido con una **Extrusión** o una **Revolución**. El croquis queda guardado dentro de la operación: puedes volver a él cuando quieras.',
        },
        { type: 'h', text: '1. Elegir el plano' },
        {
          type: 'figure',
          img: 'plano-croquis',
          alt: 'Vista 3D con los tres planos de origen resaltados en naranja y el aviso para elegir uno.',
          caption:
            'Una pieza en blanco empieza aquí: los planos de origen a la vista, listos para elegir uno.',
        },
        {
          type: 'steps',
          items: [
            'Pulsa **Croquis 2D** en la barra de comandos (o la tecla [[S]]).',
            'Elige **XY · superior**, **XZ · frontal** o **YZ · derecho**, en el aviso o haciendo clic sobre el plano naranja en la vista.',
            'También están en el árbol, dentro de **Origen y planos**: un clic selecciona el plano, doble clic crea el croquis y el **ojo** los muestra u oculta.',
            'Al elegir el plano, la vista gira hasta quedar de frente y dibujas **con la pieza detrás**.',
            'Para dibujar sobre la pieza, haz clic en una **cara plana**: el croquis se apoya en ella (también con clic derecho → **Croquis en esta cara**).',
          ],
        },
        { type: 'h', text: '2. Dibujar con medidas' },
        {
          type: 'figure',
          img: 'croquis',
          alt: 'Croquis con un rectángulo de 80 × 50 acotado y un círculo de Ø 20 que resta, con el estado «Faltan 2 cotas».',
          caption:
            'Cada medida escrita queda como cota. El estado indica cuántas medidas faltan para que el croquis esté totalmente acotado.',
        },
        {
          type: 'table',
          head: ['Herramienta', 'Cómo se usa'],
          rows: [
            [
              'Línea [[L]]',
              'Clic en cada vértice; escribe la longitud (Tab: ángulo) y [[Enter]]. Clic en el primer punto para cerrar. Se ajusta sola a horizontal o vertical (═ / ‖).',
            ],
            [
              'Rectángulo [[R]]',
              'Clic en una esquina y clic en la opuesta, o escribe ancho, [[Tab]], alto y [[Enter]].',
            ],
            ['Círculo [[C]]', 'Clic en el centro y clic para el tamaño, o escribe el diámetro y [[Enter]].'],
            ['Ranura y polígono', 'Igual: dos clics o las medidas escritas.'],
            [
              'Cota [[D]]',
              'Clic en un lado, un círculo o el centro (+) de una figura para acotarlo; escribe el valor y [[Enter]].',
            ],
            ['Seleccionar', 'Arrastra figuras o tiradores; las medidas acotadas quedan fijas.'],
          ],
        },
        {
          type: 'list',
          items: [
            'Mientras dibujas aparece la **entrada dinámica** junto al cursor: basta con teclear el número, [[Tab]] cambia de campo y [[Esc]] cancela.',
            '**Doble clic en una cota** para cambiar su valor: la figura se ajusta a la medida nueva.',
            'Cada figura puede **Sumar** o **Restar** al perfil: un círculo que resta dentro de un rectángulo deja una ventana.',
            'El estado **Totalmente acotado** (verde) o **Faltan N cotas** (ámbar) ayuda a no dejar medidas al azar.',
            '**Medida exacta en cada lado**: con una figura elegida, cada lado muestra su medida en línea punteada; haz clic en ella, escribe el valor y pulsa Enter (o Tab para pasar al lado siguiente).',
            'La rueda acerca; arrastra con el botón derecho para desplazar el lienzo. Un clic derecho sin arrastrar abre el menú de herramientas.',
          ],
        },
        {
          type: 'tip',
          text: 'Cuando termines, pulsa **Terminar croquis**. Aparece un aviso con el paso siguiente: **Extruir** ([[E]]) o **Revolución** ([[R]]). Un croquis vacío se descarta solo.',
        },
        { type: 'h', text: '3. Extruir' },
        {
          type: 'figure',
          img: 'extrusion',
          alt: 'Vista previa de la extrusión con la flecha naranja de distancia y el panel de propiedades a la derecha.',
          caption:
            'El panel de la extrusión con vista previa en vivo. Arrastra la flecha naranja para cambiar la distancia.',
        },
        {
          type: 'steps',
          items: [
            'Pulsa **Extrusión** ([[E]]). Si hay un croquis terminado se usa como **Perfil**; si no, se te pide crear uno primero.',
            'En **Comportamiento** elige la **Dirección** (Normal, Invertida o Simétrica) y la **Extensión**: una **Distancia** o **A través de todo**.',
            'Escribe la distancia o **arrastra la flecha** en la vista: avanza en pasos de 0,5 mm.',
            'En **Salida** elige **Unión** (suma material), **Corte** (quita) o **Intersección** (conserva la parte común). Al pasar a Corte, la dirección se orienta sola hacia la pieza.',
            'Pulsa **Aceptar** ([[Enter]]) o **Cancelar** ([[Esc]]). Nada entra al historial hasta aceptar.',
          ],
        },
        {
          type: 'p',
          text: 'En el árbol, la operación aparece con su croquis anidado debajo, como en Inventor. **Doble clic** en la operación vuelve a abrir este panel; doble clic en el croquis lo abre para cambiar sus cotas.',
        },
        {
          type: 'table',
          head: ['Opción avanzada', 'Efecto'],
          rows: [
            ['Escala de la cara superior', 'Menos de 100 % hace una forma cónica; más de 100 % la abre.'],
            ['Torsión', 'Gira el perfil mientras crece: hélices, perillas, jarrones.'],
          ],
        },
        { type: 'h', text: '4. Revolución' },
        {
          type: 'p',
          text: 'Dibuja el contorno a un lado del **eje vertical del croquis** y pulsa **Revolución** ([[R]]): la figura gira alrededor de ese eje. Con **Completa (360°)** obtienes una pieza cerrada; con menos, un sector, que puedes invertir con **Dirección**.',
        },
      ],
    },
    {
      id: 'modificar',
      icon: 'features',
      title: 'Seguir trabajando la pieza',
      lead: 'Elige una arista o una cara del sólido y modifícala: chaflán, redondeo, taladro, vaciado o empujar.',
      blocks: [
        {
          type: 'figure',
          img: 'modificar',
          alt: 'Prisma hexagonal con dos aristas achaflanadas resaltadas y el panel del chaflán a la derecha.',
          caption:
            'Un chaflán en edición: las aristas elegidas se resaltan y el resultado se ve al instante.',
        },
        {
          type: 'steps',
          items: [
            'Haz clic en una **arista** o en una **cara** de la pieza. Con [[Mayús]] + clic sumas más.',
            'Elige el comando en la barra que aparece abajo, con **clic derecho** o en el grupo **Modificar**.',
            'Escribe la medida. Con el panel abierto, cada clic en la pieza agrega o quita aristas o caras.',
            'Pulsa **Aceptar**. Para cambiarlo después, haz **doble clic** en la operación del árbol.',
          ],
        },
        {
          type: 'table',
          head: ['Comando', 'Qué hace'],
          rows: [
            [
              'Redondeo',
              'Redondea las aristas elegidas. Un clic en una cara toma todo su borde. En un rincón agrega material.',
            ],
            ['Chaflán', 'Bisela las aristas a 45° con la distancia indicada.'],
            [
              'Empujar cara',
              'Mueve la cara y alarga o acorta la pieza; arrastra la flecha o escribe la distancia (negativa: hacia dentro). En la pared de un agujero cambia su diámetro.',
            ],
            ['Vaciado', 'Deja la pieza hueca con paredes iguales. Las caras elegidas quedan abiertas.'],
            [
              'Taladro aquí',
              'Pone un taladro perpendicular en el punto tocado; en una cara redonda, en su centro.',
            ],
            ['Croquis', 'Abre un croquis sobre la cara elegida para extruir o cortar desde ella.'],
            [
              'Nervio',
              'Pared de refuerzo: dibuja una **línea suelta** de un lado a otro de la pieza (Línea, dos clics y [[Enter]]) y pulsa **Nervio**.',
            ],
          ],
        },
        { type: 'h', text: 'Extruir solo una parte del croquis' },
        {
          type: 'list',
          items: [
            'Si las figuras se cruzan o están una dentro de otra, el croquis queda dividido en **zonas**. Al extruir, haz clic en la zona que quieres; más clics suman o quitan otras.',
            'Al aceptar, **Extruir otra zona** usa el mismo dibujo con otra distancia. También con clic derecho → **Usar otra vez su croquis**. Es una copia: cambiar un croquis no cambia el otro.',
          ],
        },
        { type: 'h', text: 'Apoyarse en la pieza al dibujar' },
        {
          type: 'list',
          items: [
            'Las aristas de la pieza se ven punteadas. El cursor se ajusta a **extremos, puntos medios, centros y tangencias**.',
            '**Proyectar geometría** ([[P]]) copia al croquis la arista o el contorno de la cara en que haces clic.',
          ],
        },
        {
          type: 'note',
          text: 'Si una medida no cabe, la operación lo avisa y la pieza no cambia: prueba con una menor. Cuando dos redondeos distintos se juntan en una esquina conviene elegir todas esas aristas en la misma operación.',
        },
      ],
    },
    {
      id: 'menu-contextual',
      icon: 'menu',
      title: 'Menú del clic derecho',
      lead: 'Los comandos que necesitas en cada momento, alrededor del cursor.',
      blocks: [
        {
          type: 'figure',
          img: 'menu',
          alt: 'Menú circular abierto durante una extrusión con Aceptar, Unión, Invertir dirección, Corte, Cancelar, Intersección y Simétrica.',
          caption:
            'Durante una extrusión, el clic derecho ofrece Aceptar, Cancelar y las opciones de salida y dirección.',
        },
        {
          type: 'p',
          text: 'Un **clic derecho sin arrastrar** (en Mac también **Control + clic**, o un toque con dos dedos) abre un menú circular con hasta ocho comandos alrededor del cursor, y una lista con el resto. No hace falta acertar al botón: mueve el mouse hacia el comando y haz clic. Arrastrar con el botón derecho sigue desplazando la vista.',
        },
        {
          type: 'table',
          head: ['Dónde', 'Qué ofrece'],
          rows: [
            [
              'En el vacío',
              'Croquis 2D, Extrusión, Revolución, Taladro, Ajustar a la vista, Patrón lineal, Deshacer y Vista inicial; en la lista, Rehacer, Patrón circular y Simetría.',
            ],
            [
              'Sobre una cara de la pieza',
              'Croquis en esta cara, Editar la operación, Editar croquis, Duplicar, Suprimir y Eliminar.',
            ],
            [
              'Sobre un croquis',
              'Extruir y Revolución con ese perfil, además de editar, duplicar o eliminar.',
            ],
            [
              'Durante una extrusión',
              'Aceptar, Cancelar, Unión, Corte, Intersección, Invertir dirección y Simétrica.',
            ],
            ['Al elegir el plano', 'XY, XZ, YZ y Cancelar.'],
            [
              'En el editor de croquis',
              'Las herramientas de dibujo, Terminar croquis y, en la lista, Sumar/Restar, Eliminar y Encuadrar.',
            ],
            ['En el árbol', 'Las mismas opciones que sobre la operación en la vista 3D.'],
          ],
        },
        {
          type: 'keys',
          rows: [
            ['[[←]] [[→]] [[↑]] [[↓]]', 'Recorrer los comandos'],
            ['[[Enter]]', 'Ejecutar el comando con foco'],
            ['[[Esc]]', 'Cerrar el menú'],
          ],
        },
      ],
    },
    {
      id: 'mecanico',
      icon: 'mechanical',
      title: 'Taladros, engranajes y patrones',
      lead: 'Las herramientas mecánicas, con medidas normalizadas.',
      blocks: [
        { type: 'h', text: 'Taladros' },
        {
          type: 'list',
          items: [
            '**Medida**: M2 a M12 con el agujero de paso normalizado, o **Personalizado** con el diámetro que quieras.',
            '**Pasante** atraviesa toda la pieza; desactívalo para un taladro ciego con su **Profundidad**.',
            '**Alojamiento de cabeza**: ninguno, **avellanado cilíndrico** (tornillos Allen, ISO 4762) o **avellanado cónico 90°** (cabeza plana, ISO 10642).',
            '**Dirección de taladrado**: hacia abajo por defecto; elige otra para taladrar caras laterales.',
            'La **Posición** es el punto de entrada del taladro, sobre la cara de la pieza.',
          ],
        },
        { type: 'holeTable' },
        { type: 'h', text: 'Engranajes' },
        {
          type: 'figure',
          img: 'engranaje',
          alt: 'Engranaje recto de 24 dientes con su cubo y agujero de eje.',
          caption: 'Engranaje de evolvente generado a partir del módulo y del número de dientes.',
        },
        {
          type: 'list',
          items: [
            '**Módulo** (m): el tamaño del diente. Dos engranajes solo engranan si tienen el mismo módulo.',
            '**Número de dientes** (z), **Espesor**, **Ángulo de presión** (normalmente 20°) y **Diámetro del eje**.',
            'El panel muestra el diámetro primitivo (m · z) y el exterior (m · (z + 2)).',
          ],
        },
        {
          type: 'tip',
          title: 'Para que dos engranajes encajen',
          text: 'Sepáralos m · (z₁ + z₂) / 2. Por ejemplo, módulo 2 con 20 y 40 dientes: 2 · (20 + 40) / 2 = 60 mm entre centros. La plantilla **Tren de engranajes** está armada así.',
        },
        { type: 'h', text: 'Patrones y simetría' },
        {
          type: 'list',
          items: [
            '**Operación a repetir**: cualquier operación anterior del árbol. Si la seleccionas antes de crear el patrón, se elige sola.',
            '**Patrón lineal**: dirección, cantidad y separación, más una segunda dirección opcional para hacer una rejilla.',
            '**Patrón circular**: eje, cantidad, ángulo total (360° reparte las copias en la vuelta completa) y centro.',
            '**Simetría**: copia la operación al otro lado de un plano: derecho (YZ), frontal (XZ) o superior (XY), con desplazamiento opcional.',
            'Los patrones usan el mismo efecto que la operación que repiten: un patrón de taladros corta.',
          ],
        },
      ],
    },
    {
      id: 'ensamblaje',
      icon: 'assembly',
      title: 'Ensamblajes y movimiento',
      lead: 'Junta piezas, hazlas girar o deslizarse y verifica que no choquen.',
      blocks: [
        {
          type: 'figure',
          img: 'ensamblaje',
          alt: 'Ensamblaje del tren de engranajes con el piñón seleccionado y su panel de movimiento.',
          caption: 'Cada componente tiene su ubicación y, si quieres, un movimiento.',
        },
        { type: 'h', text: 'Armar el ensamblaje' },
        {
          type: 'steps',
          items: [
            'Cambia al modo **Ensamblaje**. Si todavía no hay componentes, se inserta la pieza activa.',
            'Pulsa **Insertar** y elige una pieza. Puedes insertar la misma pieza varias veces: cada copia es un **componente**.',
            'Selecciona un componente (en la lista o en la vista) y ajusta su **Posición** y **Rotación** en mm y grados.',
            'Si cambias una pieza en el modo Pieza, todos sus componentes se actualizan.',
          ],
        },
        { type: 'h', text: 'Unir caras' },
        {
          type: 'steps',
          items: [
            'Pulsa **Unir caras** (o clic derecho en la vista → **Unir caras**).',
            'Elige **Cara contra cara** (se tocan) o **Niveladas** (quedan en el mismo plano, mirando al mismo lado) y, si quieres, una **Separación**.',
            'Haz clic en la cara del componente **que se mueve** y luego en la cara del otro. El primero gira y se desplaza hasta calzar.',
          ],
        },
        {
          type: 'tip',
          text: '**Unir caras** coloca el componente una vez; no deja una restricción permanente. Si después mueves la otra pieza, vuelve a unirlas.',
        },
        { type: 'h', text: 'Movimiento' },
        {
          type: 'list',
          items: [
            '**Fijo**, **Giro** o **Desplazamiento**, con su **Eje**.',
            'Giro: **Velocidad (rpm)**. Desplazamiento: **Velocidad (mm/s)** y **Recorrido** (va y vuelve).',
            '**Desfase inicial**: ajusta la posición de partida, por ejemplo para que los dientes de dos engranajes calcen.',
            'Pulsa **Reproducir** para ver el mecanismo funcionando; **Reiniciar** vuelve al inicio. La **Velocidad de simulación** acelera o frena la animación.',
          ],
        },
        {
          type: 'tip',
          text: 'En un par de engranajes las velocidades son inversas a los dientes y de sentido contrario: con 20 y 40 dientes, si el piñón gira a 30 rpm, la rueda va a −15 rpm.',
        },
        { type: 'h', text: 'Análisis' },
        {
          type: 'list',
          items: [
            '**Vista explosionada**: separa los componentes para ver cómo se arma el conjunto. Aparece sin nada seleccionado.',
            '**Detectar interferencias**: busca componentes que se superponen e informa el volumen en conflicto. Úsalo antes de fabricar.',
            '**Lista de materiales**: piezas, cantidades, material y masa. **Descargar CSV** la abre en una planilla.',
            'El ícono del ojo oculta un componente sin quitarlo.',
          ],
        },
      ],
    },
    {
      id: 'planos',
      icon: 'drawing',
      title: 'Planos técnicos',
      lead: 'Vistas normalizadas con escala, cotas y cajetín, listas para imprimir.',
      blocks: [
        {
          type: 'figure',
          img: 'plano',
          alt: 'Plano A4 con vista frontal, superior, lateral e isométrica, cotas generales y cajetín.',
          caption: 'El plano se genera solo a partir del modelo y se actualiza al cambiarlo.',
        },
        {
          type: 'steps',
          items: [
            'Cambia al modo **Plano**.',
            'En **Qué se dibuja** elige una pieza o el **Ensamblaje completo**.',
            'Elige la hoja **A4** o **A3**. La **Escala** automática escoge la mayor escala normalizada que cabe; también puedes fijarla.',
            'Elige el **Sistema de proyección**: **Primer diedro** (europeo, ISO E) o **Tercer diedro** (americano).',
            'Completa **Dibujado por** y **N.º de plano**; aparecerán en el cajetín.',
            'Pulsa **Descargar PDF** para imprimir o **Descargar PNG** para una imagen.',
          ],
        },
        {
          type: 'list',
          items: [
            'Incluye las vistas **frontal**, **superior**, **lateral derecha** e **isométrica**.',
            '**Acotar las dimensiones generales** añade el largo, el ancho y el alto totales.',
            'El cajetín lleva título, pieza, material, escala, masa, fecha y el símbolo del sistema de proyección.',
          ],
        },
        {
          type: 'note',
          text: 'El plano usa la vista 3D para generar las vistas: necesita WebGL, igual que el resto de la aplicación.',
        },
      ],
    },
    {
      id: 'render',
      icon: 'render',
      title: 'Render realista',
      lead: 'Imágenes con materiales físicos, reflejos y sombras para presentar tu diseño.',
      blocks: [
        {
          type: 'figure',
          img: 'render',
          alt: 'Render del tren de engranajes con iluminación de estudio y sombras suaves.',
          caption: 'En el modo Render los materiales reflejan la luz como los reales.',
        },
        {
          type: 'steps',
          items: [
            'Cambia al modo **Render**.',
            'Arriba del panel elige si muestras la **Pieza** activa o el **Ensamblaje**.',
            'Elige la **Iluminación**: **Estudio claro**, **Estudio oscuro** o **Neutra técnica**.',
            'Ajusta la **Exposición** si la imagen queda muy clara u oscura; activa las **Sombras de contacto**.',
            'Orienta la vista y pulsa **Capturar imagen en alta resolución**.',
          ],
        },
        {
          type: 'tip',
          text: '**Giro automático (tornamesa)** hace rotar el modelo lentamente: ideal para mostrarlo en pantalla. El metal, el plástico y la madera se ven distintos porque cada material tiene su propio brillo y rugosidad.',
        },
      ],
    },
    {
      id: 'imprimir',
      icon: 'print',
      title: 'Preparar para impresión 3D',
      lead: 'Material, tamaño de la cama, calidad y el formato de archivo correcto.',
      blocks: [
        {
          type: 'figure',
          img: 'impresion',
          alt: 'Panel de la pieza con la sección Impresión 3D, la cama elegida y la calidad de malla.',
          caption: 'El panel de la pieza calcula masa y filamento y comprueba si cabe en la cama.',
          narrow: 320,
        },
        {
          type: 'steps',
          items: [
            'Sin nada seleccionado (pulsa [[Esc]]), el panel muestra las **Propiedades de la pieza**.',
            'Elige el **Material**: PLA, PETG, ABS, nailon o resina para imprimir; los metales y la madera sirven para estimar la masa de una pieza mecanizada.',
            'En **Impresión 3D** elige tu **Cama de impresión**: verás si la pieza cabe o si conviene girarla o dividirla.',
            'Revisa la estimación de filamento de 1,75 mm. Se calcula para una pieza maciza; con relleno parcial usarás menos.',
            'Exporta con **Exportar → 3MF**.',
          ],
        },
        {
          type: 'table',
          head: ['Formato', 'Cuándo usarlo'],
          rows: [
            [
              '3MF (recomendado)',
              'Guarda unidades, colores y la posición de cada objeto. Lo abren PrusaSlicer, Bambu Studio, Cura y OrcaSlicer.',
            ],
            ['STL', 'El formato universal: cualquier laminador lo acepta, pero solo guarda la forma.'],
            ['OBJ', 'Para llevar el modelo a otros programas 3D.'],
          ],
        },
        {
          type: 'list',
          items: [
            '**Calidad de malla**: **Borrador** hace la edición más fluida en piezas complejas; **Alta** suaviza las curvas en pantalla. La exportación siempre usa calidad alta.',
            'Las medidas están en milímetros, la unidad que esperan los laminadores.',
            'Para piezas que encajan entre sí, deja unas décimas de milímetro de holgura; el valor exacto depende de tu impresora.',
          ],
        },
      ],
    },
    {
      id: 'guardar',
      icon: 'save',
      title: 'Guardar, abrir y exportar',
      lead: 'Tu historial de modelos y todos los formatos de salida.',
      blocks: [
        { type: 'h', text: 'Tu historial' },
        {
          type: 'list',
          items: [
            '**Guardar en mi historial** (o [[Ctrl]] + [[S]]) guarda el modelo completo en tu cuenta, con todas sus operaciones editables. Después el botón pasa a **Guardar**, y también puedes **Guardar copia**.',
            '**Mis modelos 3D** lista lo que guardaste para volver a abrirlo.',
            '**Nuevo** empieza otro modelo con la ventana de plantillas.',
            'A la izquierda de la barra verás si hay cambios sin guardar.',
          ],
        },
        { type: 'h', text: 'Menú Exportar' },
        {
          type: 'figure',
          img: 'exportar',
          alt: 'Menú Exportar abierto con 3MF, STL, OBJ, imagen PNG, proyecto JSON y Abrir proyecto.',
          caption: 'En el modo Ensamblaje se exporta el ensamblaje completo; en los demás, la pieza activa.',
          narrow: 520,
        },
        {
          type: 'list',
          items: [
            '**3MF**, **STL** y **OBJ**: la geometría para imprimir o para otros programas.',
            '**Imagen PNG de la vista**: una captura de lo que ves.',
            '**Proyecto editable (.json)**: el modelo con todo su árbol, para respaldarlo o compartirlo.',
            '**Abrir proyecto .json…**: carga un proyecto exportado antes.',
          ],
        },
        {
          type: 'tip',
          text: 'Deshacer y rehacer guardan hasta 120 pasos: [[Ctrl]] + [[Z]] y [[Ctrl]] + [[Y]].',
        },
      ],
    },
    {
      id: 'atajos',
      icon: 'keys',
      title: 'Atajos de teclado',
      lead: 'Trabaja más rápido sin soltar el mouse.',
      blocks: [
        { type: 'h', text: 'Generales' },
        {
          type: 'keys',
          rows: [
            ['[[F1]]', 'Abrir este manual'],
            ['[[Ctrl]] + [[Z]]', 'Deshacer'],
            ['[[Ctrl]] + [[Y]]', 'Rehacer'],
            ['[[Ctrl]] + [[S]]', 'Guardar en tu historial'],
            ['[[Supr]]', 'Eliminar la operación o el componente seleccionado'],
            ['[[Esc]]', 'Quitar la selección'],
          ],
        },
        { type: 'h', text: 'Modelado (como en Inventor)' },
        {
          type: 'keys',
          rows: [
            ['[[S]]', 'Croquis 2D'],
            ['[[E]]', 'Extrusión'],
            ['[[R]]', 'Revolución'],
            ['[[H]]', 'Taladro'],
            ['[[Enter]] / [[Esc]]', 'Aceptar / cancelar la extrusión o revolución en curso'],
            ['Clic derecho', 'Menú con los comandos del momento'],
          ],
        },
        { type: 'h', text: 'Vista 3D' },
        {
          type: 'keys',
          rows: [
            ['[[F]]', 'Ajustar a la vista'],
            ['[[1]] … [[7]]', 'Frontal, Superior, Derecha, Posterior, Inferior, Izquierda, Isométrica'],
            ['[[M]]', 'Medir distancia'],
          ],
        },
        { type: 'h', text: 'Croquis' },
        {
          type: 'keys',
          rows: [
            ['[[L]] · [[R]] · [[C]] · [[D]]', 'Línea, Rectángulo, Círculo, Cota'],
            ['Escribir un número', 'Va a la entrada dinámica mientras dibujas'],
            ['[[Tab]]', 'Cambiar de campo (ancho/alto, longitud/ángulo)'],
            ['[[Enter]]', 'Confirmar la medida o cerrar la línea'],
            ['[[Supr]]', 'Eliminar la figura o la cota seleccionada'],
            ['[[Esc]]', 'Cancelar el dibujo (para salir, **Terminar croquis**)'],
          ],
        },
        { type: 'h', text: 'Campos de medida' },
        {
          type: 'keys',
          rows: [
            ['[[↑]] / [[↓]]', 'Subir o bajar un paso'],
            ['[[Mayús]] / [[Alt]] al arrastrar', 'Paso ×10 / ×0,1'],
            ['[[Enter]] / [[Esc]]', 'Confirmar / restaurar'],
          ],
        },
        {
          type: 'note',
          text: 'Los atajos de la vista no actúan mientras escribes en un campo, para que puedas teclear números sin sorpresas.',
        },
      ],
    },
    {
      id: 'problemas',
      icon: 'help',
      title: 'Preguntas frecuentes',
      lead: 'Soluciones rápidas a las situaciones más comunes.',
      blocks: [
        {
          type: 'table',
          head: ['Situación', 'Qué hacer'],
          rows: [
            [
              '«No se pudo calcular con estos valores»',
              'Alguna medida es imposible (por ejemplo, un vaciado más grueso que la pieza). Revisa los últimos valores o deshaz con [[Ctrl]] + [[Z]].',
            ],
            [
              '«No cambia el cuerpo»',
              'La operación no toca la pieza: revisa su posición. En un taladro, la posición debe estar sobre una cara y la dirección apuntar hacia el material.',
            ],
            [
              '«Elige una operación anterior para repetir»',
              'El patrón o la simetría no tiene qué copiar: elige la **Operación a repetir**.',
            ],
            [
              'No veo el modelo',
              'Pulsa [[F]] para encuadrarlo. Revisa que la operación no esté suprimida (ojo tachado) y que el componente no esté oculto.',
            ],
            [
              'La edición va lenta',
              'Cambia la **Calidad de malla** a **Borrador** mientras diseñas; la exportación seguirá en calidad alta.',
            ],
            [
              'El taladro no atraviesa',
              'Activa **Pasante** o aumenta la **Profundidad**, y comprueba la **Dirección de taladrado**.',
            ],
            [
              '«WebGL desactivado»',
              'Activa la aceleración por hardware en tu navegador o prueba con otro. Mientras tanto puedes editar el árbol y exportar.',
            ],
            [
              'Perdí un cambio',
              'Deshacer guarda los últimos 120 pasos. Guarda en tu historial a menudo con [[Ctrl]] + [[S]].',
            ],
          ],
        },
        {
          type: 'tip',
          text: '¿Quieres ver ejemplos completos? Abre las plantillas con **Nuevo** y explora cómo está hecho cada modelo.',
        },
      ],
    },
  ],
};
