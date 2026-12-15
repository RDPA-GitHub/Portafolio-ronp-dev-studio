/**
 * Política de publicación del contenido profesional.
 *
 * - En desarrollo se ve todo menos lo «no publicable».
 * - En una build de producción nunca entra la demostración de desarrollo.
 * - En una publicación pública (VITE_PUBLIC_RELEASE=true, despliegue de P017) solo se muestra lo
 *   verificado: las propuestas pendientes no pueden aparecer como hechos confirmados.
 */
export interface ContentPolicy {
  readonly includePending: boolean;
  readonly includeDevOnly: boolean;
}

interface RawEnv {
  readonly DEV: boolean;
  readonly VITE_PUBLIC_RELEASE?: string | undefined;
}

export function contentPolicyFrom(env: RawEnv): ContentPolicy {
  return { includePending: env.VITE_PUBLIC_RELEASE !== 'true', includeDevOnly: env.DEV };
}

export const contentPolicy: ContentPolicy = contentPolicyFrom(import.meta.env);
