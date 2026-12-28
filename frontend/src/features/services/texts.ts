import type { Locale } from '../../i18n/config';
import type { ServiceId, ServiceLevel } from './data/servicesCatalog';

interface LevelTexts {
  readonly name: string;
  /** Qué se obtiene, en una frase. */
  readonly tagline: string;
  readonly includes: readonly string[];
}

interface ServiceTexts {
  readonly name: string;
  readonly summary: string;
  readonly idealFor: string;
  readonly levels: Readonly<Record<ServiceLevel, LevelTexts>>;
}

export interface ServicesTexts {
  readonly title: string;
  readonly description: string;
  readonly eyebrow: string;
  readonly heading: string;
  readonly lead: string;
  readonly quote: string;
  readonly seeProjects: string;
  readonly overviewLabel: string;
  readonly viewLevels: string;
  readonly idealForLabel: string;
  readonly levelsLabel: string;
  /** «Nivel {n} de 3»: texto accesible del indicador. */
  readonly levelOf: string;
  readonly includesLabel: string;
  readonly price: string;
  readonly askQuote: string;
  readonly allLevelsTitle: string;
  readonly allLevels: readonly string[];
  readonly processTitle: string;
  readonly processLead: string;
  readonly process: readonly { readonly title: string; readonly text: string }[];
  readonly ctaTitle: string;
  readonly ctaText: string;
  readonly services: Readonly<Record<ServiceId, ServiceTexts>>;
}

/*
 * Textos de la sección Servicios. Son una PROPUESTA (pendientes-validacion: servicios.*): alcance
 * descrito sin cifras, sin plazos ni precios, y sin atribuirse clientes o experiencia no validada.
 */
export const SERVICES_TEXTS: Readonly<Record<Locale, ServicesTexts>> = {
  es: {
    title: 'Servicios | RONP Dev Studio',
    description:
      'Desarrollo de aplicaciones móviles, sistemas a medida y páginas web en tres niveles de alcance. Cotización según tu proyecto.',
    eyebrow: 'Servicios',
    heading: 'Creamos la solución que tu proyecto necesita',
    lead: 'Aplicaciones móviles, sistemas a medida y páginas web. Cada servicio tiene tres niveles para empezar con lo justo y crecer cuando lo necesites.',
    quote: 'Solicitar cotización',
    seeProjects: 'Ver proyectos',
    overviewLabel: 'Tipos de servicio',
    viewLevels: 'Ver niveles',
    idealForLabel: 'Ideal para',
    levelsLabel: 'Niveles de {service}',
    levelOf: 'Nivel {n} de 3',
    includesLabel: 'Incluye',
    price: 'Valor según alcance',
    askQuote: 'Cotizar este nivel',
    allLevelsTitle: 'Todos los niveles incluyen',
    allLevels: [
      'Diseño adaptado a tu marca',
      'Funciona en celular, tablet y computador',
      'Buenas prácticas de seguridad',
      'Pruebas antes de cada entrega',
      'Código fuente documentado',
      'Acompañamiento en la puesta en marcha',
    ],
    processTitle: 'Cómo trabajamos',
    processLead: 'Un proceso claro, con avances visibles en cada etapa.',
    process: [
      {
        title: 'Conversamos',
        text: 'Entendemos tu necesidad, tus usuarios y lo que quieres lograr.',
      },
      {
        title: 'Propuesta',
        text: 'Definimos el nivel, el alcance y la cotización, por escrito.',
      },
      {
        title: 'Desarrollo',
        text: 'Construimos por etapas y revisas avances funcionando.',
      },
      {
        title: 'Entrega',
        text: 'Publicamos, capacitamos y acompañamos los primeros pasos.',
      },
    ],
    ctaTitle: '¿Tienes una idea o un proceso por digitalizar?',
    ctaText: 'Cuéntanos qué necesitas y te recomendamos el nivel adecuado, sin compromiso.',
    services: {
      mobile: {
        name: 'Aplicaciones móviles',
        summary: 'Apps para iOS y Android que acercan tu servicio al bolsillo de tus clientes.',
        idealFor: 'Negocios que quieren estar en el teléfono de sus clientes o equipos en terreno.',
        levels: {
          essential: {
            name: 'Esencial',
            tagline: 'App informativa o prototipo para validar tu idea.',
            includes: [
              'Diseño de pantallas a medida',
              'Catálogo, información o contenido de tu negocio',
              'Prototipo navegable para mostrar y validar',
              'Una sola base para iOS y Android',
            ],
          },
          professional: {
            name: 'Profesional',
            tagline: 'App con cuentas de usuario y datos en línea.',
            includes: [
              'Todo lo del nivel Esencial',
              'Registro e inicio de sesión',
              'Conexión con un servidor propio (API)',
              'Notificaciones push',
              'Publicación en App Store y Google Play',
            ],
          },
          advanced: {
            name: 'Avanzado',
            tagline: 'App a medida integrada con tu operación.',
            includes: [
              'Todo lo del nivel Profesional',
              'Pagos, reservas o pedidos en la app',
              'Funciones del teléfono: cámara, mapas o uso sin conexión',
              'Panel web de administración',
              'Integración con tus sistemas existentes',
            ],
          },
        },
      },
      systems: {
        name: 'Sistemas a medida',
        summary: 'Software hecho para tus procesos: menos planillas, más control y mejores datos.',
        idealFor:
          'Empresas que dependen de planillas o de sistemas que no se ajustan a su forma de trabajar.',
        levels: {
          essential: {
            name: 'Esencial',
            tagline: 'Digitaliza un proceso clave de tu negocio.',
            includes: [
              'Un módulo para el proceso principal',
              'Registro y búsqueda de información',
              'Reportes simples',
              'Usuarios con acceso protegido',
            ],
          },
          professional: {
            name: 'Profesional',
            tagline: 'Sistema de gestión con varios módulos conectados.',
            includes: [
              'Todo lo del nivel Esencial',
              'Varios módulos (por ejemplo, inventario, ventas o clientes)',
              'Roles y permisos por usuario',
              'Exportación a Excel y PDF',
              'Respaldos automáticos',
            ],
          },
          advanced: {
            name: 'Avanzado',
            tagline: 'Plataforma integrada y automatizada para tu operación.',
            includes: [
              'Todo lo del nivel Profesional',
              'Integraciones con servicios externos (pagos, facturación, APIs)',
              'Automatización de tareas y alertas',
              'Registro de auditoría de cambios',
              'Plan de soporte y mejora continua',
            ],
          },
        },
      },
      web: {
        name: 'Páginas web',
        summary: 'Sitios rápidos, claros y fáciles de encontrar, que presentan y venden tu negocio.',
        idealFor: 'Emprendimientos, profesionales y empresas que necesitan presencia en internet.',
        levels: {
          essential: {
            name: 'Esencial',
            tagline: 'Página de presentación para empezar a tener presencia.',
            includes: [
              'Una página con tus secciones principales',
              'Botón de contacto por correo o WhatsApp',
              'Posicionamiento básico en buscadores (SEO)',
              'Publicación con certificado seguro (HTTPS)',
            ],
          },
          professional: {
            name: 'Profesional',
            tagline: 'Sitio corporativo completo y fácil de actualizar.',
            includes: [
              'Todo lo del nivel Esencial',
              'Varias páginas: servicios, nosotros, contacto y más',
              'Administración de textos e imágenes',
              'Formulario de contacto',
              'Estadísticas de visitas',
            ],
          },
          advanced: {
            name: 'Avanzado',
            tagline: 'Plataforma web con usuarios, ventas o reservas.',
            includes: [
              'Todo lo del nivel Profesional',
              'Cuentas de usuario e inicio de sesión',
              'Tienda, pagos o reservas en línea',
              'Panel de administración a medida',
              'Varios idiomas',
            ],
          },
        },
      },
    },
  },
  en: {
    title: 'Services | RONP Dev Studio',
    description:
      'Mobile apps, custom systems and websites in three scope levels. Quoted to fit your project.',
    eyebrow: 'Services',
    heading: 'We build the solution your project needs',
    lead: 'Mobile apps, custom systems and websites. Each service comes in three levels, so you can start with what you need and grow when you are ready.',
    quote: 'Request a quote',
    seeProjects: 'See projects',
    overviewLabel: 'Service types',
    viewLevels: 'See levels',
    idealForLabel: 'Ideal for',
    levelsLabel: '{service} levels',
    levelOf: 'Level {n} of 3',
    includesLabel: 'Includes',
    price: 'Priced by scope',
    askQuote: 'Quote this level',
    allLevelsTitle: 'Every level includes',
    allLevels: [
      'Design tailored to your brand',
      'Works on phones, tablets and computers',
      'Security best practices',
      'Testing before every delivery',
      'Documented source code',
      'Support during launch',
    ],
    processTitle: 'How we work',
    processLead: 'A clear process, with visible progress at every stage.',
    process: [
      { title: 'We talk', text: 'We learn about your needs, your users and your goals.' },
      { title: 'Proposal', text: 'We agree on the level, scope and quote, in writing.' },
      { title: 'Development', text: 'We build in stages and you review working progress.' },
      { title: 'Delivery', text: 'We launch, train your team and support the first steps.' },
    ],
    ctaTitle: 'Have an idea or a process to digitise?',
    ctaText: 'Tell us what you need and we will recommend the right level, with no commitment.',
    services: {
      mobile: {
        name: 'Mobile apps',
        summary: 'iOS and Android apps that put your service in your customers’ pockets.',
        idealFor: 'Businesses that want to be on their customers’ phones, or teams working in the field.',
        levels: {
          essential: {
            name: 'Essential',
            tagline: 'An informational app or a prototype to validate your idea.',
            includes: [
              'Custom screen design',
              'Your catalogue, information or content',
              'Clickable prototype to show and validate',
              'One codebase for iOS and Android',
            ],
          },
          professional: {
            name: 'Professional',
            tagline: 'An app with user accounts and online data.',
            includes: [
              'Everything in Essential',
              'Sign-up and sign-in',
              'Connection to your own server (API)',
              'Push notifications',
              'Publishing on the App Store and Google Play',
            ],
          },
          advanced: {
            name: 'Advanced',
            tagline: 'A custom app integrated with your operations.',
            includes: [
              'Everything in Professional',
              'In-app payments, bookings or orders',
              'Phone features: camera, maps or offline use',
              'Web admin panel',
              'Integration with your existing systems',
            ],
          },
        },
      },
      systems: {
        name: 'Custom systems',
        summary: 'Software built around your processes: fewer spreadsheets, more control, better data.',
        idealFor: 'Companies that rely on spreadsheets or on systems that do not fit the way they work.',
        levels: {
          essential: {
            name: 'Essential',
            tagline: 'Digitise one key process of your business.',
            includes: [
              'One module for your main process',
              'Record keeping and search',
              'Simple reports',
              'Users with protected access',
            ],
          },
          professional: {
            name: 'Professional',
            tagline: 'A management system with connected modules.',
            includes: [
              'Everything in Essential',
              'Several modules (for example inventory, sales or customers)',
              'Roles and permissions per user',
              'Export to Excel and PDF',
              'Automatic backups',
            ],
          },
          advanced: {
            name: 'Advanced',
            tagline: 'An integrated, automated platform for your operations.',
            includes: [
              'Everything in Professional',
              'Integrations with external services (payments, invoicing, APIs)',
              'Task automation and alerts',
              'Audit trail of changes',
              'Support and continuous improvement plan',
            ],
          },
        },
      },
      web: {
        name: 'Websites',
        summary: 'Fast, clear websites that are easy to find and that present and sell your business.',
        idealFor: 'Start-ups, professionals and companies that need an online presence.',
        levels: {
          essential: {
            name: 'Essential',
            tagline: 'A landing page to get your business online.',
            includes: [
              'One page with your main sections',
              'Contact button by email or WhatsApp',
              'Basic search engine optimisation (SEO)',
              'Published with a secure certificate (HTTPS)',
            ],
          },
          professional: {
            name: 'Professional',
            tagline: 'A complete company website that is easy to update.',
            includes: [
              'Everything in Essential',
              'Several pages: services, about, contact and more',
              'Text and image management',
              'Contact form',
              'Visitor statistics',
            ],
          },
          advanced: {
            name: 'Advanced',
            tagline: 'A web platform with users, sales or bookings.',
            includes: [
              'Everything in Professional',
              'User accounts and sign-in',
              'Online shop, payments or bookings',
              'Custom admin panel',
              'Multiple languages',
            ],
          },
        },
      },
    },
  },
};
