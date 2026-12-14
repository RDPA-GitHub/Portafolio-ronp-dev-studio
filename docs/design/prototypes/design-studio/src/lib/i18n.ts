import { useCallback, useState } from 'react';

export type Lang = 'es' | 'en';

// Textos del concepto de inicio. Contenido PROVISIONAL: pendiente de validación del propietario
// (docs/content/pendientes-validacion.md). Sin cifras ni datos no verificados.
export const T = {
  es: {
    nav: ['Inicio', 'Sobre mí', 'Skills', 'Proyectos', 'Experiencia', 'Tech Lab', 'Contacto'],
    skip: 'Saltar al contenido',
    hello: 'Hola, soy',
    role: 'Ingeniero Electrónico',
    role2: 'Backend & Full-Stack Developer',
    tagline: 'Software Engineering & Digital Innovation',
    desc: 'Desarrollo soluciones web y móviles robustas, seguras y escalables, con enfoque en arquitectura, calidad y experiencias de usuario de alto nivel.',
    explore: 'Explorar proyectos',
    cv: 'Descargar CV',
    stack: 'Tecnologías principales',
    featured: 'Proyectos destacados',
    featuredLead: 'Proyectos reales, con su estado real.',
    viewDetail: 'Ver detalle',
    allProjects: 'Ver todos los proyectos',
    theme: 'Tema', language: 'Idioma', menu: 'Menú', close: 'Cerrar',
    light: 'Claro', dark: 'Oscuro', system: 'Sistema',
    rights: 'Diseñado y desarrollado por Ronald Peña.',
    scroll: 'Desplázate para ver más',
    sections: 'Secciones',
    qualities: [
      ['Full-Stack', 'Web · Mobile · Backend'],
      ['Arquitectura', 'Hexagonal · Modular · Escalable'],
      ['Enfoque', 'Seguridad · Calidad · Pruebas'],
      ['Ingeniería', 'Electrónica · Software · Infraestructura'],
    ],
  },
  en: {
    nav: ['Home', 'About', 'Skills', 'Projects', 'Experience', 'Tech Lab', 'Contact'],
    skip: 'Skip to content',
    hello: "Hi, I'm",
    role: 'Electronic Engineer',
    role2: 'Backend & Full-Stack Developer',
    tagline: 'Software Engineering & Digital Innovation',
    desc: 'I build robust, secure and scalable web and mobile solutions, focused on architecture, quality and high-end user experiences.',
    explore: 'Explore projects',
    cv: 'Download CV',
    stack: 'Core technologies',
    featured: 'Featured projects',
    featuredLead: 'Real projects, with their real status.',
    viewDetail: 'View details',
    allProjects: 'See all projects',
    theme: 'Theme', language: 'Language', menu: 'Menu', close: 'Close',
    light: 'Light', dark: 'Dark', system: 'System',
    rights: 'Designed and built by Ronald Peña.',
    scroll: 'Scroll to see more',
    sections: 'Sections',
    qualities: [
      ['Full-Stack', 'Web · Mobile · Backend'],
      ['Architecture', 'Hexagonal · Modular · Scalable'],
      ['Focus', 'Security · Quality · Testing'],
      ['Engineering', 'Electronics · Software · Infrastructure'],
    ],
  },
} as const;

export function useLang() {
  const [lang, setLangState] = useState<Lang>(() => (document.documentElement.lang === 'en' ? 'en' : 'es'));
  const setLang = useCallback((l: Lang) => {
    document.documentElement.lang = l;
    try { localStorage.setItem('rds-lang', l); } catch { /* modo privado */ }
    setLangState(l);
  }, []);
  return { lang, setLang, t: T[lang] };
}
