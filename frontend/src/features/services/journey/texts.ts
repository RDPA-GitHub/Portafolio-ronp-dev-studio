import type { Locale } from '../../../i18n/config';

export type JourneyScene = 'chat' | 'proposal' | 'design' | 'build' | 'tests' | 'launch' | 'growth';

export interface JourneyStep {
  readonly scene: JourneyScene;
  /** Nombre corto en el seguimiento. */
  readonly label: string;
  readonly title: string;
  readonly text: string;
  /** Notificación que «llega» al teléfono al empezar la etapa. */
  readonly notice: string;
  /** Lo que recibe el cliente en esa etapa. */
  readonly deliverable: string;
}

export interface JourneyTexts {
  readonly eyebrow: string;
  readonly title: string;
  readonly lead: string;
  readonly trackerLabel: string;
  readonly statusDone: string;
  readonly statusNow: string;
  readonly statusNext: string;
  readonly stepLabel: string;
  readonly progress: string;
  readonly sampleProject: string;
  readonly sampleBadge: string;
  readonly storyLabel: string;
  readonly deliverableLabel: string;
  readonly now: string;
  readonly brand: string;
  readonly controlsLabel: string;
  readonly previous: string;
  readonly next: string;
  readonly play: string;
  readonly pause: string;
  readonly restart: string;
  readonly badges: readonly string[];
  /** Textos de las escenas animadas (decorativas: su sentido ya está en title/text). */
  readonly scene: {
    readonly chat: readonly string[];
    readonly levels: readonly string[];
    readonly chosen: string;
    readonly proposalItems: readonly string[];
    readonly proposalStamp: string;
    readonly wireframe: string;
    readonly ui: string;
    readonly product: string;
    readonly addToCart: string;
    readonly columns: readonly string[];
    readonly tasks: readonly string[];
    readonly testItems: readonly string[];
    readonly score: string;
    readonly online: string;
    readonly order: string;
    readonly visits: string;
    readonly sampleData: string;
    readonly idea: string;
  };
  readonly steps: readonly JourneyStep[];
}

/*
 * Demostración del proceso con un proyecto FICTICIO y rotulado («Tienda Aurora · proyecto de
 * ejemplo»): sin plazos, montos ni clientes reales (pendientes-validacion: servicios.proceso-demo).
 */
export const JOURNEY_TEXTS: Readonly<Record<Locale, JourneyTexts>> = {
  es: {
    eyebrow: 'Cómo trabajamos',
    title: 'Tu proyecto, en vivo y paso a paso',
    lead: 'Así se ve un proyecto desde tu lado: sabes siempre en qué etapa va, qué recibes y qué viene después. Mira la demostración o toca cada etapa.',
    trackerLabel: 'Seguimiento del proyecto',
    statusDone: 'Completada',
    statusNow: 'En curso',
    statusNext: 'Próxima',
    stepLabel: 'Etapa {n} de {total}',
    progress: '{n} % del proyecto',
    sampleProject: 'Tienda Aurora',
    sampleBadge: 'Proyecto de ejemplo',
    storyLabel: 'Demostración animada del proyecto de ejemplo',
    deliverableLabel: 'Recibes',
    now: 'ahora',
    brand: 'RONP Dev Studio',
    controlsLabel: 'Controles de la demostración',
    previous: 'Etapa anterior',
    next: 'Etapa siguiente',
    play: 'Reproducir demostración',
    pause: 'Pausar demostración',
    restart: 'Ver desde el inicio',
    badges: ['Avances visibles en cada etapa', 'Un solo contacto de principio a fin', 'Todo por escrito'],
    scene: {
      chat: [
        'Hola, quiero vender mis productos por internet',
        '¡Genial! ¿Quiénes son tus clientes y cómo te compran hoy?',
        'Personas de mi ciudad, casi todas desde el celular',
      ],
      levels: ['Esencial', 'Profesional', 'Avanzado'],
      chosen: 'Recomendado para ti',
      proposalItems: ['Alcance y funciones', 'Etapas y entregables', 'Cotización por escrito'],
      proposalStamp: 'Propuesta aprobada',
      wireframe: 'Boceto',
      ui: 'Diseño final',
      product: 'Producto destacado',
      addToCart: 'Agregar',
      columns: ['Por hacer', 'En curso', 'Listo'],
      tasks: ['Catálogo', 'Carrito', 'Pagos', 'Panel'],
      testItems: ['Celular y computador', 'Pagos de prueba', 'Seguridad', 'Velocidad'],
      score: 'Calidad',
      online: '¡Tu tienda está en línea!',
      order: 'Nuevo pedido recibido',
      visits: 'Visitas',
      sampleData: 'Datos de ejemplo',
      idea: 'Siguiente mejora: cupones de descuento',
    },
    steps: [
      {
        scene: 'chat',
        label: 'Conversamos',
        title: 'Conversamos sobre tu idea',
        text: 'Escuchamos qué necesitas, quiénes son tus usuarios y cómo trabajas hoy.',
        notice: 'Recibimos tu mensaje. ¡Hablemos de tu proyecto!',
        deliverable: 'Resumen de la necesidad',
      },
      {
        scene: 'proposal',
        label: 'Propuesta',
        title: 'Propuesta y nivel recomendado',
        text: 'Te proponemos el nivel adecuado, con alcance, etapas y cotización por escrito.',
        notice: 'Tu propuesta está lista para revisar.',
        deliverable: 'Propuesta y cotización',
      },
      {
        scene: 'design',
        label: 'Diseño',
        title: 'Diseño de la experiencia',
        text: 'Del boceto al diseño final: revisas cómo se verá antes de programar.',
        notice: 'Nuevo diseño para revisar: pantalla de inicio.',
        deliverable: 'Diseño navegable',
      },
      {
        scene: 'build',
        label: 'Desarrollo',
        title: 'Desarrollo por etapas',
        text: 'Construimos por partes y ves cada avance funcionando, no solo informes.',
        notice: 'Avance listo: catálogo y carrito.',
        deliverable: 'Avances funcionando',
      },
      {
        scene: 'tests',
        label: 'Pruebas',
        title: 'Pruebas de calidad',
        text: 'Probamos en celular y computador, pagos, seguridad y velocidad antes de publicar.',
        notice: 'Todas las pruebas pasaron ✓',
        deliverable: 'Informe de pruebas',
      },
      {
        scene: 'launch',
        label: 'Lanzamiento',
        title: 'Publicación',
        text: 'Publicamos tu proyecto, te capacitamos y te entregamos el código y sus accesos.',
        notice: '¡Tu proyecto ya está en línea!',
        deliverable: 'Proyecto publicado',
      },
      {
        scene: 'growth',
        label: 'Acompañamiento',
        title: 'Acompañamiento y mejoras',
        text: 'Revisamos juntos cómo funciona y proponemos las siguientes mejoras.',
        notice: 'Tu resumen del mes ya está disponible.',
        deliverable: 'Seguimiento y mejoras',
      },
    ],
  },
  en: {
    eyebrow: 'How we work',
    title: 'Your project, live and step by step',
    lead: 'This is what a project looks like from your side: you always know which stage it is in, what you get and what comes next. Watch the demo or tap any stage.',
    trackerLabel: 'Project tracking',
    statusDone: 'Done',
    statusNow: 'In progress',
    statusNext: 'Up next',
    stepLabel: 'Stage {n} of {total}',
    progress: '{n}% of the project',
    sampleProject: 'Aurora Store',
    sampleBadge: 'Sample project',
    storyLabel: 'Animated demo of the sample project',
    deliverableLabel: 'You get',
    now: 'now',
    brand: 'RONP Dev Studio',
    controlsLabel: 'Demo controls',
    previous: 'Previous stage',
    next: 'Next stage',
    play: 'Play demo',
    pause: 'Pause demo',
    restart: 'Watch from the start',
    badges: ['Visible progress at every stage', 'One contact from start to finish', 'Everything in writing'],
    scene: {
      chat: [
        'Hi, I want to sell my products online',
        'Great! Who are your customers and how do they buy today?',
        'People in my city, almost all on their phones',
      ],
      levels: ['Essential', 'Professional', 'Advanced'],
      chosen: 'Recommended for you',
      proposalItems: ['Scope and features', 'Stages and deliverables', 'Written quote'],
      proposalStamp: 'Proposal approved',
      wireframe: 'Sketch',
      ui: 'Final design',
      product: 'Featured product',
      addToCart: 'Add',
      columns: ['To do', 'Doing', 'Done'],
      tasks: ['Catalogue', 'Cart', 'Payments', 'Admin'],
      testItems: ['Phone and desktop', 'Test payments', 'Security', 'Speed'],
      score: 'Quality',
      online: 'Your store is live!',
      order: 'New order received',
      visits: 'Visits',
      sampleData: 'Sample data',
      idea: 'Next improvement: discount coupons',
    },
    steps: [
      {
        scene: 'chat',
        label: 'We talk',
        title: 'We talk about your idea',
        text: 'We listen to what you need, who your users are and how you work today.',
        notice: 'We got your message. Let’s talk about your project!',
        deliverable: 'Needs summary',
      },
      {
        scene: 'proposal',
        label: 'Proposal',
        title: 'Proposal and recommended level',
        text: 'We propose the right level, with scope, stages and a written quote.',
        notice: 'Your proposal is ready to review.',
        deliverable: 'Proposal and quote',
      },
      {
        scene: 'design',
        label: 'Design',
        title: 'Experience design',
        text: 'From sketch to final design: you see how it will look before we code.',
        notice: 'New design to review: home screen.',
        deliverable: 'Clickable design',
      },
      {
        scene: 'build',
        label: 'Build',
        title: 'Building in stages',
        text: 'We build in parts and you see every step working, not just reports.',
        notice: 'Progress ready: catalogue and cart.',
        deliverable: 'Working progress',
      },
      {
        scene: 'tests',
        label: 'Testing',
        title: 'Quality testing',
        text: 'We test on phone and desktop, payments, security and speed before launch.',
        notice: 'All tests passed ✓',
        deliverable: 'Test report',
      },
      {
        scene: 'launch',
        label: 'Launch',
        title: 'Launch',
        text: 'We publish your project, train you and hand over the code and access.',
        notice: 'Your project is live!',
        deliverable: 'Published project',
      },
      {
        scene: 'growth',
        label: 'Support',
        title: 'Support and improvements',
        text: 'We review together how it performs and propose the next improvements.',
        notice: 'Your monthly summary is ready.',
        deliverable: 'Follow-up and improvements',
      },
    ],
  },
};
