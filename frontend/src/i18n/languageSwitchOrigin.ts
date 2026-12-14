/**
 * Qué selector de idioma se usó por última vez (header, menu, footer). Tras cambiar de idioma la
 * página se vuelve a montar en el otro idioma; ScrollManager devuelve el foco a ese mismo selector.
 */
let lastPlacement: string | null = null;

export function rememberLanguageSwitchOrigin(placement: string): void {
  lastPlacement = placement;
}

/** Lee y olvida el origen (solo lo consume la navegación inmediatamente posterior). */
export function takeLanguageSwitchOrigin(): string | null {
  const placement = lastPlacement;
  lastPlacement = null;
  return placement;
}
