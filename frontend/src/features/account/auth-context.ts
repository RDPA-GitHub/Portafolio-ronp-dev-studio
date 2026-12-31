import { createContext, use } from 'react';
import type { Account, AccountApi, SessionState } from './accountApi';

export type AuthStatus = 'loading' | 'anonymous' | 'authenticated';

/** Saludo pendiente de mostrar: bienvenida al ingresar o despedida al cerrar sesión. */
export interface Greeting {
  readonly id: number;
  readonly kind: 'welcome' | 'farewell';
  readonly name: string;
}

export interface AuthValue {
  readonly status: AuthStatus;
  readonly user: Account | null;
  readonly api: AccountApi;
  readonly greeting: Greeting | null;
  readonly dismissGreeting: () => void;
  /** Aplica el resultado de un ingreso, verificación o restablecimiento. */
  readonly setSession: (session: SessionState) => void;
  readonly updateUser: (user: Account) => void;
  /** Vuelve a consultar la sesión (p. ej. tras un 401: sesión vencida o cerrada en otro lugar). */
  readonly refresh: () => Promise<void>;
  readonly logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return value;
}
