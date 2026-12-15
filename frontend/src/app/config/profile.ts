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

/**
 * Fotografía profesional autorizada para «Sobre mí» (P005). NULL A PROPÓSITO: no hay una foto
 * entregada ni autorizada (pendientes-validacion.md: perfil.fotografia). Mientras sea null se usa la
 * composición de identidad (isotipo + monograma RP). Al aprobarse: exportarla sin metadatos EXIF, en
 * WebP/AVIF con variantes, y completar este objeto (o enviarla desde la API) sin tocar el componente.
 */
export interface ProfilePortrait {
  /** Ruta pública optimizada (sin metadatos EXIF). */
  readonly src: string;
  /** Variantes responsive: «/img/ronald-640.webp 640w, …». */
  readonly srcSet?: string;
  readonly width: number;
  readonly height: number;
  readonly alt: string;
  /** Punto focal del recorte (object-position), p. ej. «50% 30%». */
  readonly focus?: string;
}

export const PROFILE_PORTRAIT: ProfilePortrait | null = null;
