/**
 * Perfil profesional compartido por la portada (P004) y Sobre mí (P005): una sola fuente para
 * nombre, formación, roles y descripción, de modo que ambas páginas no se contradigan.
 *
 * `review` es el estado editorial: «proposal» = texto propuesto por el propietario y pendiente
 * de su validación final (docs/content/pendientes-validacion.md); «approved» = validado.
 */
export type EditorialReview = 'approved' | 'proposal';

export interface ProfessionalIdentity {
  readonly givenName: string;
  /** Se destaca con el degradado de marca. */
  readonly familyName: string;
  readonly fullName: string;
  /** Formación declarada por el propietario (sin universidad ni año: no confirmados). */
  readonly formation: string;
  /** Especialización: una línea por rol, sin cargos inventados. */
  readonly roles: readonly string[];
  readonly description: string;
  readonly review: EditorialReview;
}
