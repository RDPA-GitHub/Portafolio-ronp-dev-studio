import type { ContentPolicy } from '../../app/config/contentPolicy';

/**
 * Estado de verificación compartido por todo el contenido profesional (P005, P006 y siguientes).
 * - verified: validado por el propietario; se publica siempre.
 * - pending: propuesta pendiente de aprobación; visible en desarrollo y vista previa, NUNCA en una
 *   publicación pública (VITE_PUBLIC_RELEASE=true) como hecho confirmado.
 * - devOnly: demostración de desarrollo; jamás entra en una build de producción.
 * - unpublishable: no debe publicarse; se descarta siempre.
 */
export type VerificationStatus = 'verified' | 'pending' | 'devOnly' | 'unpublishable';

export interface Publishable {
  readonly verification: VerificationStatus;
  readonly visible: boolean;
}

/** ¿Se puede mostrar este registro con esta política? */
export function isPublishable(record: Publishable, policy: ContentPolicy): boolean {
  if (!record.visible) return false;
  switch (record.verification) {
    case 'verified':
      return true;
    case 'pending':
      return policy.includePending;
    case 'devOnly':
      return policy.includeDevOnly;
    case 'unpublishable':
      return false;
  }
}
