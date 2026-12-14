/**
 * Textos de INTERFAZ en español (idioma predeterminado). El contenido profesional
 * (perfil, proyectos, experiencia) NO va aquí: llega de la API en cada idioma.
 * Este objeto define la forma de los mensajes: el inglés debe tener exactamente las mismas claves.
 */
export const es = {
  meta: {
    siteName: 'RONP Dev Studio',
    /** Eslogan de la marca, en el idioma activo. */
    slogan: 'Diseñando ideas. Construyendo soluciones.',
    initTitle: 'Estado técnico · RONP Dev Studio',
    sectionTitle: '{section} · RONP Dev Studio',
    notFoundTitle: 'Página no encontrada · RONP Dev Studio',
    errorTitle: 'Error · RONP Dev Studio',
  },
  a11y: {
    skipToContent: 'Saltar al contenido',
    loadingPage: 'Cargando página…',
    newTab: '(se abre en una pestaña nueva)',
  },
  nav: {
    label: 'Navegación principal',
    footerLabel: 'Navegación del pie de página',
    home: 'Inicio',
    about: 'Sobre mí',
    skills: 'Skills',
    projects: 'Proyectos',
    experience: 'Experiencia',
    techLab: 'Tech Lab',
    contact: 'Contacto',
  },
  header: {
    signature: 'by Ronald Peña',
    openMenu: 'Abrir menú',
    closeMenu: 'Cerrar menú',
    menuTitle: 'Menú',
    preferences: 'Preferencias',
    toggleThemeToDark: 'Cambiar a tema oscuro',
    toggleThemeToLight: 'Cambiar a tema claro',
  },
  social: {
    label: 'Perfiles profesionales',
    github: 'GitHub',
    linkedin: 'LinkedIn',
    email: 'Correo',
  },
  footer: {
    description: 'Portafolio y laboratorio de ingeniería de software de Ronald Peña.',
    author: 'Autor: Ronald Peña',
    navigationTitle: 'Navegación',
    professionalTitle: 'Perfil profesional',
    preferencesTitle: 'Preferencias',
    copyright: '© {year} RONP Dev Studio. Todos los derechos reservados.',
    credits: 'Diseñado y desarrollado por Ronald Peña.',
    backToTop: 'Volver arriba',
  },
  theme: {
    label: 'Tema',
    light: 'Claro',
    dark: 'Oscuro',
    system: 'Sistema',
  },
  language: {
    label: 'Idioma',
    es: 'Español',
    en: 'English',
  },
  init: {
    eyebrow: 'Diagnóstico técnico',
    lead: 'Página interna de diagnóstico (no aparece en la navegación). Confirma que el frontend, el sistema de diseño y la API están conectados.',
    checksTitle: 'Estado de la inicialización',
    frontend: 'Frontend · React + TypeScript + Vite',
    frontendOk: 'Operativo',
    tokens: 'Design tokens · Deep Ocean Studio',
    tokensOk: 'Cargados',
    theme: 'Tema activo',
    api: 'API · configuración pública',
    apiLoading: 'Consultando…',
    apiOk: 'Conectada',
    apiError: 'Sin conexión',
    apiErrorDetail: 'No se pudo obtener la configuración pública ({reason}).',
    requestId: 'Código de seguimiento: {id}',
    retry: 'Reintentar',
    source: 'Origen del contenido',
    sourceApi: 'API real',
    sourceDemo: 'Datos de demostración',
    languages: 'Idiomas disponibles: {list}',
  },
  errors: {
    network: 'la API no responde',
    timeout: 'tiempo de espera agotado',
    http: 'respuesta {status}',
    parse: 'respuesta inválida',
    unknown: 'error inesperado',
  },
  states: {
    loading: 'Cargando…',
    retry: 'Reintentar',
    requestId: 'Código de seguimiento: {id}',
    underConstruction: 'En construcción',
  },
  home: {
    title: 'RONP Dev Studio | Ronald Peña — Software Developer',
    description:
      'Portafolio profesional de Ronald Peña, ingeniero electrónico y desarrollador de software enfocado en soluciones web, móviles y arquitectura tecnológica.',
    actionsLabel: 'Acciones principales',
    heroStack: 'Stack principal',
    scrollHint: 'Ir a las tecnologías',
    stackEyebrow: 'Stack tecnológico',
    stackTitle: 'Tecnologías principales',
    stackLead:
      'Herramientas con las que diseño y construyo soluciones. El ecosistema completo estará en Skills.',
    stackAll: 'Ver todas las tecnologías',
    pillarsEyebrow: 'Cómo trabajo',
    pillarsTitle: 'Principios de ingeniería',
    projectsEyebrow: 'Portafolio',
    projectsTitle: 'Proyectos destacados',
    projectsLead:
      'Una selección de proyectos propios. Cada ficha se completa cuando su contenido está aprobado.',
    projectsAll: 'Ver todos los proyectos',
    projectView: 'Ver ficha de {name}',
    projectViewShort: 'Ver ficha',
    projectPending: 'Ficha pendiente de aprobación',
    projectsEmpty: 'Los proyectos destacados se publicarán cuando su contenido esté aprobado.',
    moreTitle: 'Más proyectos en camino',
    moreText: 'La galería reunirá proyectos propios, casos de estudio y experimentos del Tech Lab.',
    exploreEyebrow: 'Explora el estudio',
    exploreTitle: 'Conoce el portafolio',
    explore: 'Ver sección',
    /** Comentario del fragmento de código decorativo del Hero. */
    codeComment: '// arquitectura por capas',
    contactEyebrow: 'Contacto',
  },
  sections: {
    statusTitle: 'Sección en construcción',
    statusText:
      'Esta página todavía no muestra contenido: su diseño e información se incorporan en una etapa posterior, una vez aprobados.',
    plannedTitle: 'Qué incluirá',
    backHome: 'Volver al inicio',
    about: {
      title: 'Sobre mí',
      summary: 'Presentación personal y profesional de Ronald Peña.',
      planned: [
        'Presentación personal y profesional',
        'Formación',
        'Filosofía de desarrollo',
        'Objetivos profesionales',
      ],
    },
    skills: {
      title: 'Skills',
      summary: 'Tecnologías y competencias, organizadas por área.',
      planned: ['Backend y arquitectura', 'Frontend y móvil', 'Bases de datos', 'DevOps e infraestructura'],
    },
    projects: {
      title: 'Proyectos',
      summary: 'Proyectos propios y casos de estudio.',
      planned: [
        'Galería de proyectos',
        'Casos de estudio con problema, solución y resultados',
        'Tecnologías por proyecto',
      ],
    },
    projectDetail: {
      title: 'Proyecto',
      summary: 'Ficha individual de un proyecto: «{slug}».',
      planned: ['Contexto y objetivos', 'Arquitectura y decisiones técnicas', 'Capturas autorizadas'],
    },
    experience: {
      title: 'Experiencia',
      summary: 'Trayectoria profesional verificable.',
      planned: ['Línea de tiempo profesional', 'Responsabilidades y logros verificables'],
    },
    techLab: {
      title: 'Tech Lab',
      summary: 'Experimentos, prototipos y pruebas técnicas.',
      planned: ['Experimentos interactivos', 'Prototipos', 'Notas técnicas'],
    },
    contact: {
      title: 'Contacto',
      summary: 'Canal de contacto profesional.',
      planned: ['Formulario de contacto seguro', 'Perfiles profesionales autorizados'],
    },
  },
  notFound: {
    title: 'Página no encontrada',
    text: 'La dirección no existe o fue movida.',
    code: 'Error 404',
    back: 'Volver al inicio',
  },
  routeError: {
    title: 'Algo salió mal',
    text: 'No se pudo mostrar esta página. Puedes volver al inicio e intentarlo de nuevo.',
  },
};

export type Messages = typeof es;
