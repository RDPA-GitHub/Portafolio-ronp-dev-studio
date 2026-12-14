import type { Locale } from '../../../i18n/config';
import type { HomeContent } from '../types/home.types';
import { FEATURED_PROJECTS } from './featuredProjects';

/**
 * Contenido editorial de la página principal, en ambos idiomas.
 * Origen: propuesta del propietario en el prompt P004 (perfil, descripción, principios, contacto).
 * No incluye años de experiencia, cifras, clientes, empresas ni certificaciones.
 */
export const HOME_CONTENT: Record<Locale, HomeContent> = {
  es: {
    hero: {
      profile: {
        greeting: 'Hola, soy',
        givenName: 'Ronald',
        familyName: 'Peña',
        roles: ['Ingeniero Electrónico', 'Backend & Full-Stack Developer'],
        description:
          'Diseño y desarrollo soluciones de software, aplicaciones web y móviles, con enfoque en arquitectura, seguridad, calidad y escalabilidad.',
        review: 'proposal',
      },
      primaryAction: { label: 'Explorar proyectos' },
      cvAction: { label: 'Descargar CV', hint: 'PDF', unavailable: 'Disponible próximamente' },
    },
    technologies: [
      { id: 'java', name: 'Java', role: 'Backend' },
      { id: 'springBoot', name: 'Spring Boot', role: 'APIs y servicios' },
      { id: 'react', name: 'React', role: 'Interfaces web' },
      { id: 'typescript', name: 'TypeScript', role: 'Tipado estricto' },
      { id: 'postgresql', name: 'PostgreSQL', role: 'Datos' },
      { id: 'docker', name: 'Docker', role: 'Contenedores' },
      { id: 'git', name: 'Git', role: 'Control de versiones' },
      { id: 'linux', name: 'Linux', role: 'Servidores' },
    ],
    pillars: [
      {
        id: 'architecture',
        title: 'Arquitectura',
        points: ['Diseño modular', 'Separación de responsabilidades', 'Mantenibilidad'],
      },
      {
        id: 'security',
        title: 'Seguridad',
        points: ['Protección de datos', 'Seguridad desde el diseño', 'Control de acceso'],
      },
      { id: 'quality', title: 'Calidad', points: ['Pruebas', 'Validación', 'Buenas prácticas'] },
      {
        id: 'scalability',
        title: 'Escalabilidad',
        points: ['Optimización', 'Evolución progresiva', 'Eficiencia técnica'],
      },
    ],
    projects: FEATURED_PROJECTS.es,
    contact: {
      title: '¿Construimos algo extraordinario?',
      text: 'Transformemos ideas en soluciones tecnológicas funcionales, seguras y escalables.',
      action: 'Hablemos de tu proyecto',
    },
  },
  en: {
    hero: {
      profile: {
        greeting: "Hi, I'm",
        givenName: 'Ronald',
        familyName: 'Peña',
        roles: ['Electronic Engineer', 'Backend & Full-Stack Developer'],
        description:
          'I design and build software solutions, web and mobile applications, with a focus on architecture, security, quality and scalability.',
        review: 'proposal',
      },
      primaryAction: { label: 'Explore projects' },
      cvAction: { label: 'Download CV', hint: 'PDF', unavailable: 'Coming soon' },
    },
    technologies: [
      { id: 'java', name: 'Java', role: 'Backend' },
      { id: 'springBoot', name: 'Spring Boot', role: 'APIs and services' },
      { id: 'react', name: 'React', role: 'Web interfaces' },
      { id: 'typescript', name: 'TypeScript', role: 'Strict typing' },
      { id: 'postgresql', name: 'PostgreSQL', role: 'Data' },
      { id: 'docker', name: 'Docker', role: 'Containers' },
      { id: 'git', name: 'Git', role: 'Version control' },
      { id: 'linux', name: 'Linux', role: 'Servers' },
    ],
    pillars: [
      {
        id: 'architecture',
        title: 'Architecture',
        points: ['Modular design', 'Separation of concerns', 'Maintainability'],
      },
      {
        id: 'security',
        title: 'Security',
        points: ['Data protection', 'Security by design', 'Access control'],
      },
      { id: 'quality', title: 'Quality', points: ['Testing', 'Validation', 'Best practices'] },
      {
        id: 'scalability',
        title: 'Scalability',
        points: ['Optimization', 'Progressive evolution', 'Technical efficiency'],
      },
    ],
    projects: FEATURED_PROJECTS.en,
    contact: {
      title: 'Shall we build something extraordinary?',
      text: "Let's turn ideas into functional, secure and scalable technology solutions.",
      action: "Let's talk about your project",
    },
  },
};
