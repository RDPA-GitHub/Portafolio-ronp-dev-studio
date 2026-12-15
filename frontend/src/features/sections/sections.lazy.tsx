import { SectionPlaceholderPage } from './SectionPlaceholderPage';

/*
 * Puntos de entrada diferidos de las secciones públicas: un solo fragmento mientras son
 * provisionales. Cada etapa reemplaza su página por la definitiva (y su propio fragmento).
 */
export const ExperienceRoute = () => <SectionPlaceholderPage section="experience" />;
export const TechLabRoute = () => <SectionPlaceholderPage section="techLab" />;
export const ContactRoute = () => <SectionPlaceholderPage section="contact" />;
