import { SectionPlaceholderPage } from '../sections/SectionPlaceholderPage';
import { ServicesPage } from './ServicesPage';

/*
 * Los textos de Servicios son una propuesta pendiente de aprobación (pendientes-validacion:
 * servicios.*): en una publicación pública (VITE_PUBLIC_RELEASE=true, constante de compilación)
 * se muestra la página provisional y la propuesta no entra al bundle.
 */
export function ServicesRoute() {
  return import.meta.env.VITE_PUBLIC_RELEASE === 'true' ? (
    <SectionPlaceholderPage section="services" />
  ) : (
    <ServicesPage />
  );
}
