/** Contratos de contenido que consume la interfaz (espejo de los DTO de la API). */

export interface PublicSettings {
  readonly siteName: string;
  readonly slogan: string;
  readonly defaultLocale: string;
  readonly supportedLocales: readonly string[];
}
