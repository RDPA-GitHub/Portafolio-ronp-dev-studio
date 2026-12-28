import { Globe, LayoutDashboard, Smartphone, type LucideIcon } from 'lucide-react';

/** Ruta de la sección (igual en ambos idiomas, como el resto: app/navigation.ts). */
export const SERVICES_PATH = 'servicios';

export type ServiceId = 'mobile' | 'systems' | 'web';
export type ServiceLevel = 'essential' | 'professional' | 'advanced';

/** Niveles en orden creciente de alcance: la posición define el indicador visual (1, 2, 3). */
export const SERVICE_LEVELS: readonly ServiceLevel[] = ['essential', 'professional', 'advanced'];

export interface Service {
  readonly id: ServiceId;
  /** Ancla de la sección dentro de la página: /servicios#<anchor>. */
  readonly anchor: string;
  readonly Icon: LucideIcon;
}

/**
 * Servicios que se ofrecen. Agregar uno: una entrada aquí y sus textos (con los tres niveles) en
 * texts.ts para ambos idiomas; las pruebas (tests/unit/services.test.tsx) validan la paridad.
 * Los valores NO se publican: cada nivel se cotiza según su alcance (ver pendientes-validacion).
 */
export const SERVICES: readonly Service[] = [
  { id: 'mobile', anchor: 'aplicaciones-moviles', Icon: Smartphone },
  { id: 'systems', anchor: 'sistemas-a-medida', Icon: LayoutDashboard },
  { id: 'web', anchor: 'paginas-web', Icon: Globe },
];
