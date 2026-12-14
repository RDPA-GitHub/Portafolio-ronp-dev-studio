/**
 * Perfiles profesionales públicos de Ronald Peña.
 *
 * VACÍO A PROPÓSITO: ninguna URL ha sido verificada ni aprobada todavía
 * (docs/content/pendientes-validacion.md: enlaces.github, enlaces.linkedin, contacto.correo).
 * Mientras falte un dato, su enlace NO se muestra. Al aprobarse, se agrega aquí (o llegará desde la
 * API de configuración pública en la fase de persistencia) y aparece en el encabezado, el menú y el pie.
 */
export type ProfileLinkKind = 'github' | 'linkedin' | 'email';

export interface ProfileLink {
  readonly kind: ProfileLinkKind;
  readonly href: string;
}

export const PROFILE_LINKS: readonly ProfileLink[] = [];

/** Ubicación general aprobada para mostrar en el pie (null = no se muestra). */
export const PROFILE_LOCATION: string | null = null;

const ALLOWED_HOSTS: Record<Exclude<ProfileLinkKind, 'email'>, readonly string[]> = {
  github: ['github.com'],
  linkedin: ['linkedin.com', 'www.linkedin.com'],
};

/**
 * Valida un enlace de perfil antes de mostrarlo: solo https hacia el dominio oficial de la red,
 * o mailto con una dirección simple. Cualquier otra cosa (javascript:, http:, dominios ajenos,
 * redirecciones) se descarta.
 */
export function isSafeProfileLink(link: ProfileLink): boolean {
  if (link.kind === 'email') return /^mailto:[^\s@?#/]+@[^\s@?#/]+\.[a-z]{2,}$/i.test(link.href);
  try {
    const url = new URL(link.href);
    return (
      url.protocol === 'https:' &&
      ALLOWED_HOSTS[link.kind].includes(url.hostname) &&
      url.username === '' &&
      url.password === '' &&
      url.port === ''
    );
  } catch {
    return false;
  }
}

export const publicProfileLinks = (links: readonly ProfileLink[] = PROFILE_LINKS) =>
  links.filter(isSafeProfileLink);

/**
 * Currículum descargable aprobado. NULL A PROPÓSITO: todavía no hay un CV autorizado
 * (pendientes-validacion.md: perfil.cv). Mientras sea null, «Descargar CV» se muestra deshabilitado
 * con la indicación «Disponible próximamente»: nunca un PDF vacío ni un enlace roto. Gestión definitiva: P009.
 */
export interface ProfileCv {
  /** Ruta pública del PDF dentro del sitio (p. ej. /docs/Ronald-Pena-CV.pdf). */
  readonly href: string;
  readonly fileName: string;
  /** Peso legible para informar al usuario (p. ej. «PDF · 180 KB»). */
  readonly sizeLabel: string;
}

export const PROFILE_CV: ProfileCv | null = null;
