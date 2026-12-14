import { useParams } from 'react-router';
import { NotFoundPage } from '../system/NotFoundPage';
import { SectionPlaceholderPage } from './SectionPlaceholderPage';

/*
 * Puntos de entrada diferidos de las secciones públicas: un solo fragmento mientras son
 * provisionales. Cada etapa reemplaza su página por la definitiva (y su propio fragmento).
 */
export const AboutRoute = () => <SectionPlaceholderPage section="about" />;
export const SkillsRoute = () => <SectionPlaceholderPage section="skills" />;
export const ProjectsRoute = () => <SectionPlaceholderPage section="projects" />;
export const ExperienceRoute = () => <SectionPlaceholderPage section="experience" />;
export const TechLabRoute = () => <SectionPlaceholderPage section="techLab" />;
export const ContactRoute = () => <SectionPlaceholderPage section="contact" />;

/** Formato de slug admitido; cualquier otro valor es «no encontrado» (nunca se refleja tal cual). */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function ProjectDetailRoute() {
  const { slug = '' } = useParams();
  if (slug.length > 80 || !SLUG.test(slug)) return <NotFoundPage />;
  return <SectionPlaceholderPage section="projectDetail" values={{ slug }} />;
}
