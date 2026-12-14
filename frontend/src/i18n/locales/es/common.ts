/**
 * Textos de INTERFAZ en español (idioma predeterminado). El contenido profesional
 * (perfil, proyectos, experiencia) NO va aquí: llega de la API en cada idioma.
 * Este objeto define la forma de los mensajes: el inglés debe tener exactamente las mismas claves.
 */
export const es = {
  meta: {
    siteName: 'RONP Dev Studio',
    initTitle: 'Inicialización técnica · RONP Dev Studio',
    notFoundTitle: 'Página no encontrada · RONP Dev Studio',
    errorTitle: 'Error · RONP Dev Studio',
  },
  a11y: {
    skipToContent: 'Saltar al contenido',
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
    eyebrow: 'P002 · Base técnica',
    lead: 'Pantalla técnica temporal. Confirma que el frontend, el sistema de diseño y la API están conectados. El sitio definitivo se construye desde P003.',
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
  notFound: {
    title: 'Página no encontrada',
    text: 'La dirección no existe o fue movida.',
    back: 'Volver al inicio',
  },
  routeError: {
    title: 'Algo salió mal',
    text: 'No se pudo mostrar esta página. Puedes volver al inicio e intentarlo de nuevo.',
  },
};

export type Messages = typeof es;
