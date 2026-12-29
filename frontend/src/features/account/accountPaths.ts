/** Rutas de la cuenta (iguales en ambos idiomas, como el resto del sitio). */
export const ACCOUNT_PATHS = {
  account: 'cuenta',
  login: 'cuenta/ingresar',
  register: 'cuenta/registro',
  verify: 'cuenta/verificar',
  forgot: 'cuenta/recuperar',
  reset: 'cuenta/restablecer',
} as const;

/** Lee y borra el token del fragmento (#token=…): así no queda en el historial ni viaja al servidor. */
export function takeTokenFromHash(): string | null {
  if (typeof window === 'undefined') return null;
  const match = /(?:^#|&)token=([A-Za-z0-9_-]{20,64})/.exec(window.location.hash);
  if (window.location.hash) {
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }
  return match?.[1] ?? null;
}
