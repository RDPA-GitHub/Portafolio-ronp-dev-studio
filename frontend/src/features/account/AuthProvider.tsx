import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ANONYMOUS, defaultAccountApi, type Account, type AccountApi, type SessionState } from './accountApi';
import { AuthContext, type AuthStatus, type AuthValue } from './auth-context';

interface Props {
  readonly children: ReactNode;
  /** Solo para pruebas: sustituye la API de cuentas. */
  readonly api?: AccountApi | undefined;
}

/** Sesión del usuario de las aplicaciones (cookie de servidor; nada se guarda en el navegador). */
export function AuthProvider({ children, api }: Props) {
  const [client] = useState(() => api ?? defaultAccountApi());
  const [state, setState] = useState<{ status: AuthStatus; user: Account | null }>({
    status: 'loading',
    user: null,
  });

  const apply = useCallback((session: SessionState) => {
    setState(
      session.authenticated && session.user
        ? { status: 'authenticated', user: session.user }
        : { status: 'anonymous', user: null },
    );
  }, []);

  const refresh = useCallback(async () => {
    apply(await client.session().catch(() => ANONYMOUS));
  }, [client, apply]);

  useEffect(() => {
    let active = true;
    void client
      .session()
      .catch(() => ANONYMOUS)
      .then((session) => {
        if (active) apply(session);
      });
    return () => {
      active = false;
    };
  }, [client, apply]);

  const value = useMemo<AuthValue>(
    () => ({
      status: state.status,
      user: state.user,
      api: client,
      setSession: apply,
      updateUser: (user) => {
        setState({ status: 'authenticated', user });
      },
      refresh,
      logout: async () => {
        await client.logout().catch(() => undefined);
        apply(ANONYMOUS);
      },
    }),
    [state, client, apply, refresh],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
