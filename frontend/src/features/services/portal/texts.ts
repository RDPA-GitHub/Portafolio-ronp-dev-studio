import type { Locale } from '../../../i18n/config';
import type { ServiceId } from '../data/servicesCatalog';
import type {
  ChangeReason,
  CommonTaskId,
  EventKind,
  GateId,
  Group,
  PhaseId,
  ServiceTaskId,
  TaskState,
} from './model';

export interface PortalProjectTexts {
  /** Nombre del tipo de proyecto en el selector. */
  readonly tab: string;
  readonly project: string;
  readonly description: string;
  readonly tasks: Readonly<Record<ServiceTaskId, string>>;
  /** Contenido de la vista previa del producto (ficticio). */
  readonly preview: {
    readonly address: string;
    readonly app: string;
    readonly heading: string;
    readonly items: readonly string[];
    readonly action: string;
    readonly actionDone: string;
    /** Contador del encabezado del producto (carro, reservas, pedidos). */
    readonly counter: string;
  };
}

export interface PortalTexts {
  readonly eyebrow: string;
  readonly title: string;
  readonly lead: string;
  readonly portalLabel: string;
  readonly brand: string;
  readonly sampleBadge: string;
  readonly serviceLabel: string;
  readonly projects: Readonly<Record<ServiceId, PortalProjectTexts>>;
  readonly progressLabel: string;
  readonly progressValue: string;
  readonly progressNote: string;
  readonly groups: Readonly<Record<Group, string>>;
  readonly kpiLabel: string;
  readonly kpis: {
    readonly done: string;
    readonly left: string;
    readonly waiting: string;
    readonly deliverables: string;
  };
  readonly timeline: {
    readonly label: string;
    readonly controls: string;
    readonly step: string;
    readonly phase: string;
    readonly finishedPhase: string;
    readonly play: string;
    readonly pause: string;
    readonly back: string;
    readonly forward: string;
    readonly restart: string;
    readonly waiting: string;
    readonly hint: string;
  };
  readonly tabsLabel: string;
  readonly tabs: {
    readonly pending: string;
    readonly phases: string;
    readonly done: string;
    readonly activity: string;
    readonly client: string;
  };
  readonly states: Readonly<Record<TaskState, string>>;
  readonly owners: { readonly team: string; readonly client: string };
  readonly who: string;
  readonly phaseCount: string;
  readonly phases: Readonly<Record<PhaseId, string>>;
  readonly tasks: Readonly<Record<CommonTaskId, string>>;
  readonly gates: Readonly<
    Record<GateId, { readonly title: string; readonly review: string; readonly approved: string }>
  >;
  readonly adjustment: string;
  readonly reasons: Readonly<Record<ChangeReason, string>>;
  readonly client: {
    readonly intro: string;
    readonly review: string;
    readonly approve: string;
    readonly requestChange: string;
    readonly reasonsLabel: string;
    readonly cancel: string;
    readonly adjusting: string;
    readonly approved: string;
    readonly upcoming: string;
    readonly limit: string;
    readonly changesMade: string;
  };
  readonly empty: {
    readonly pending: string;
    readonly done: string;
    readonly activity: string;
  };
  readonly events: Readonly<Record<Exclude<EventKind, 'approved'>, string>>;
  readonly eventStep: string;
  readonly deliverable: string;
  readonly preview: {
    readonly label: string;
    readonly note: string;
    readonly stages: readonly string[];
    readonly empty: string;
    readonly tryIt: string;
    readonly live: string;
    readonly version: string;
  };
  readonly finished: { readonly title: string; readonly text: string };
  readonly cta: string;
}

/*
 * Portal del cliente con proyectos FICTICIOS y rotulados («Proyecto de ejemplo · datos simulados»):
 * sin plazos, montos, cifras ni clientes reales (pendientes-validacion: servicios.portal-cliente).
 */
export const PORTAL_TEXTS: Readonly<Record<Locale, PortalTexts>> = {
  es: {
    eyebrow: 'Seguimiento en vivo',
    title: 'Mira tu proyecto avanzar, como si ya fuera tuyo',
    lead: 'Cada cliente tiene un portal donde ve el avance real de su proyecto: qué está hecho, qué falta, qué necesitamos de ti y la versión que ya corre. Esta es una simulación: elige un tipo de proyecto, mueve la línea de tiempo y responde como lo harías tú.',
    portalLabel: 'Portal del cliente',
    brand: 'RONP Dev Studio',
    sampleBadge: 'Proyecto de ejemplo · datos simulados',
    serviceLabel: 'Tipo de proyecto',
    projects: {
      mobile: {
        tab: 'App móvil',
        project: 'App Lumen',
        description: 'App para reservar clases en un centro deportivo.',
        tasks: {
          build1: 'Pantallas de inicio y registro',
          build2: 'Calendario de clases',
          build3: 'Reservas y avisos',
          integration: 'Notificaciones en el teléfono',
          devices: 'Pruebas en teléfonos reales',
          setup: 'Fichas en App Store y Google Play',
          publish: 'Publicación en las tiendas',
        },
        preview: {
          address: 'Lumen',
          app: 'Lumen',
          heading: 'Clases de hoy',
          items: ['Yoga suave', 'Funcional', 'Pilates'],
          action: 'Reservar',
          actionDone: 'Reservada',
          counter: 'Mis reservas',
        },
      },
      systems: {
        tab: 'Sistema a medida',
        project: 'Sistema Faro',
        description: 'Sistema de inventario y pedidos para una distribuidora.',
        tasks: {
          build1: 'Usuarios, roles y permisos',
          build2: 'Inventario por bodega',
          build3: 'Pedidos y reportes',
          integration: 'Conexión con la facturación',
          devices: 'Pruebas con tu equipo',
          setup: 'Servidor y copias de seguridad',
          publish: 'Puesta en marcha',
        },
        preview: {
          address: 'faro.example',
          app: 'Faro',
          heading: 'Inventario',
          items: ['Caja de cartón', 'Cinta de embalaje', 'Etiquetas'],
          action: 'Reponer',
          actionDone: 'Pedido enviado',
          counter: 'Pedidos',
        },
      },
      web: {
        tab: 'Página web',
        project: 'Tienda Aurora',
        description: 'Tienda en línea de una marca de accesorios.',
        tasks: {
          build1: 'Portada y catálogo',
          build2: 'Ficha de producto',
          build3: 'Carro de compras',
          integration: 'Pagos en línea',
          devices: 'Pruebas en navegadores y celulares',
          setup: 'Dominio y servidor',
          publish: 'Sitio en línea',
        },
        preview: {
          address: 'aurora.example',
          app: 'Aurora',
          heading: 'Nueva colección',
          items: ['Bolso', 'Bufanda', 'Lentes'],
          action: 'Agregar',
          actionDone: 'En el carro',
          counter: 'Carro',
        },
      },
    },
    progressLabel: 'Avance del desarrollo',
    progressValue: '{n} % del desarrollo',
    progressNote:
      'El porcentaje mide solo nuestro desarrollo. Integraciones con terceros y publicación se muestran aparte.',
    groups: { development: 'Desarrollo', integration: 'Integraciones', deployment: 'Publicación' },
    kpiLabel: 'Resumen del proyecto',
    kpis: {
      done: 'Tareas hechas',
      left: 'Faltan',
      waiting: 'Esperan tu respuesta',
      deliverables: 'Entregas recibidas',
    },
    timeline: {
      label: 'Línea de tiempo de la simulación',
      controls: 'Controles de la simulación',
      step: 'Paso {n} de {total}',
      phase: 'Fase actual: {phase}',
      finishedPhase: 'Proyecto terminado',
      play: 'Simular avance',
      pause: 'Pausar',
      back: 'Paso anterior',
      forward: 'Paso siguiente',
      restart: 'Desde el inicio',
      waiting: 'El proyecto espera tu respuesta en «Tu parte».',
      hint: 'Mueve la línea de tiempo o usa «Simular avance».',
    },
    tabsLabel: 'Detalle del proyecto',
    tabs: {
      pending: 'Lo que falta',
      phases: 'Fases',
      done: 'Hecho',
      activity: 'Actividad',
      client: 'Tu parte',
    },
    states: { done: 'Hecho', doing: 'En curso', todo: 'Pendiente', waiting: 'Espera tu respuesta' },
    owners: { team: 'Equipo RONP', client: 'Tú' },
    who: 'quién',
    phaseCount: '{done} de {total} tareas',
    phases: {
      discovery: 'Descubrimiento',
      design: 'Diseño',
      build: 'Desarrollo',
      integrations: 'Integraciones',
      quality: 'Pruebas',
      launch: 'Publicación',
    },
    tasks: {
      kickoff: 'Reunión inicial',
      scope: 'Alcance y propuesta',
      wireframes: 'Bocetos de las pantallas',
      visual: 'Diseño visual',
      firstVersion: 'Primera versión para revisar',
      autoTests: 'Pruebas automáticas',
    },
    gates: {
      proposal: {
        title: 'Aprobar la propuesta',
        review: 'Revisa el alcance: qué incluye, qué no y cómo lo vamos a entregar.',
        approved: 'Aprobaste la propuesta',
      },
      design: {
        title: 'Aprobar el diseño',
        review: 'Mira el diseño en la vista previa: colores, textos y cómo se recorre.',
        approved: 'Aprobaste el diseño',
      },
      final: {
        title: 'Aprobar la versión final',
        review: 'Prueba la versión que ya funciona antes de publicarla.',
        approved: 'Aprobaste la versión final',
      },
    },
    adjustment: 'Ajuste pedido: {reason}',
    reasons: { look: 'Colores y estilo', texts: 'Textos', feature: 'Agregar algo más' },
    client: {
      intro: 'Aquí aparece lo que necesitamos de ti. Tus respuestas mueven el proyecto.',
      review: 'Revisar',
      approve: 'Aprobar',
      requestChange: 'Pedir un cambio',
      reasonsLabel: '¿Qué quieres cambiar?',
      cancel: 'Cancelar',
      adjusting: 'Estamos haciendo tu ajuste. Te pediremos revisar de nuevo.',
      approved: 'Aprobado por ti',
      upcoming: 'Te avisaremos cuando esté listo para revisar.',
      limit: 'En esta simulación puedes pedir hasta dos cambios por revisión.',
      changesMade: 'Cambios pedidos: {n}',
    },
    empty: {
      pending: 'No queda nada pendiente.',
      done: 'Todavía no hay tareas terminadas.',
      activity: 'Aún no hay actividad.',
    },
    events: {
      started: 'Empezamos: {task}',
      done: 'Listo: {task}',
      waiting: 'Te pedimos: {task}',
      change: 'Pediste un cambio en {phase}: {reason}',
    },
    eventStep: 'Paso {n}',
    deliverable: 'Entrega',
    preview: {
      label: 'Lo que ya corre',
      note: 'Ves la misma versión que corre en nuestro servidor: sin maquetas aparte.',
      stages: ['Sin versión aún', 'Bocetos', 'Diseño aprobado', 'Versión funcional', 'En línea'],
      empty: 'Todavía no hay una versión para mostrar.',
      tryIt: 'Ya funciona: pruébala.',
      live: 'En línea',
      version: 'Vista previa del producto',
    },
    finished: {
      title: 'Proyecto publicado',
      text: 'Así termina un proyecto: publicado, probado y con todo el historial a la vista.',
    },
    cta: 'Quiero seguir así mi proyecto',
  },
  en: {
    eyebrow: 'Live tracking',
    title: 'Watch your project move forward, as if it were already yours',
    lead: 'Every client gets a portal showing the real progress of their project: what is done, what is left, what we need from you and the version that is already running. This is a simulation: pick a project type, move the timeline and answer as you would.',
    portalLabel: 'Client portal',
    brand: 'RONP Dev Studio',
    sampleBadge: 'Sample project · simulated data',
    serviceLabel: 'Project type',
    projects: {
      mobile: {
        tab: 'Mobile app',
        project: 'Lumen App',
        description: 'An app to book classes at a fitness center.',
        tasks: {
          build1: 'Home and sign-up screens',
          build2: 'Class calendar',
          build3: 'Bookings and reminders',
          integration: 'Push notifications',
          devices: 'Testing on real phones',
          setup: 'App Store and Google Play listings',
          publish: 'Release on the stores',
        },
        preview: {
          address: 'Lumen',
          app: 'Lumen',
          heading: "Today's classes",
          items: ['Gentle yoga', 'Functional', 'Pilates'],
          action: 'Book',
          actionDone: 'Booked',
          counter: 'My bookings',
        },
      },
      systems: {
        tab: 'Custom system',
        project: 'Faro System',
        description: 'An inventory and ordering system for a distributor.',
        tasks: {
          build1: 'Users, roles and permissions',
          build2: 'Inventory per warehouse',
          build3: 'Orders and reports',
          integration: 'Invoicing connection',
          devices: 'Testing with your team',
          setup: 'Server and backups',
          publish: 'Go-live',
        },
        preview: {
          address: 'faro.example',
          app: 'Faro',
          heading: 'Inventory',
          items: ['Cardboard box', 'Packing tape', 'Labels'],
          action: 'Restock',
          actionDone: 'Order sent',
          counter: 'Orders',
        },
      },
      web: {
        tab: 'Website',
        project: 'Aurora Store',
        description: 'An online store for an accessories brand.',
        tasks: {
          build1: 'Home page and catalog',
          build2: 'Product page',
          build3: 'Shopping cart',
          integration: 'Online payments',
          devices: 'Testing on browsers and phones',
          setup: 'Domain and server',
          publish: 'Site goes live',
        },
        preview: {
          address: 'aurora.example',
          app: 'Aurora',
          heading: 'New collection',
          items: ['Bag', 'Scarf', 'Glasses'],
          action: 'Add',
          actionDone: 'In cart',
          counter: 'Cart',
        },
      },
    },
    progressLabel: 'Development progress',
    progressValue: '{n}% of development',
    progressNote:
      'The percentage only measures our development. Third-party integrations and release are shown separately.',
    groups: { development: 'Development', integration: 'Integrations', deployment: 'Release' },
    kpiLabel: 'Project summary',
    kpis: {
      done: 'Tasks done',
      left: 'Left',
      waiting: 'Waiting for you',
      deliverables: 'Deliveries received',
    },
    timeline: {
      label: 'Simulation timeline',
      controls: 'Simulation controls',
      step: 'Step {n} of {total}',
      phase: 'Current phase: {phase}',
      finishedPhase: 'Project finished',
      play: 'Simulate progress',
      pause: 'Pause',
      back: 'Previous step',
      forward: 'Next step',
      restart: 'From the start',
      waiting: 'The project is waiting for your answer in “Your part”.',
      hint: 'Move the timeline or use “Simulate progress”.',
    },
    tabsLabel: 'Project details',
    tabs: {
      pending: 'What is left',
      phases: 'Phases',
      done: 'Done',
      activity: 'Activity',
      client: 'Your part',
    },
    states: { done: 'Done', doing: 'In progress', todo: 'Pending', waiting: 'Waiting for you' },
    owners: { team: 'RONP team', client: 'You' },
    who: 'who',
    phaseCount: '{done} of {total} tasks',
    phases: {
      discovery: 'Discovery',
      design: 'Design',
      build: 'Development',
      integrations: 'Integrations',
      quality: 'Testing',
      launch: 'Release',
    },
    tasks: {
      kickoff: 'Kick-off meeting',
      scope: 'Scope and proposal',
      wireframes: 'Screen wireframes',
      visual: 'Visual design',
      firstVersion: 'First version to review',
      autoTests: 'Automated tests',
    },
    gates: {
      proposal: {
        title: 'Approve the proposal',
        review: 'Review the scope: what is included, what is not and how we will deliver it.',
        approved: 'You approved the proposal',
      },
      design: {
        title: 'Approve the design',
        review: 'Look at the design in the preview: colors, copy and how it flows.',
        approved: 'You approved the design',
      },
      final: {
        title: 'Approve the final version',
        review: 'Try the working version before it is released.',
        approved: 'You approved the final version',
      },
    },
    adjustment: 'Requested change: {reason}',
    reasons: { look: 'Colors and style', texts: 'Copy', feature: 'Add something else' },
    client: {
      intro: 'This is where we show what we need from you. Your answers move the project.',
      review: 'Review',
      approve: 'Approve',
      requestChange: 'Request a change',
      reasonsLabel: 'What would you like to change?',
      cancel: 'Cancel',
      adjusting: 'We are working on your change. We will ask you to review again.',
      approved: 'Approved by you',
      upcoming: 'We will let you know when it is ready to review.',
      limit: 'In this simulation you can request up to two changes per review.',
      changesMade: 'Changes requested: {n}',
    },
    empty: {
      pending: 'Nothing left to do.',
      done: 'No tasks finished yet.',
      activity: 'No activity yet.',
    },
    events: {
      started: 'We started: {task}',
      done: 'Done: {task}',
      waiting: 'We asked you to: {task}',
      change: 'You requested a change in {phase}: {reason}',
    },
    eventStep: 'Step {n}',
    deliverable: 'Delivery',
    preview: {
      label: 'What is already running',
      note: 'You see the same version that runs on our server: no separate mock-ups.',
      stages: ['No version yet', 'Wireframes', 'Design approved', 'Working version', 'Live'],
      empty: 'There is no version to show yet.',
      tryIt: 'It already works: try it.',
      live: 'Live',
      version: 'Product preview',
    },
    finished: {
      title: 'Project released',
      text: 'This is how a project ends: released, tested and with its whole history in view.',
    },
    cta: 'I want to follow my project like this',
  },
};
