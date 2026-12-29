package com.ronp.devstudio.shared.security;

/**
 * Listas blancas de la API. Añadir una ruta aquí es una decisión de seguridad explícita: se revisa
 * en cada Pull Request. Todo lo que no figure en ninguna lista queda denegado.
 */
public final class PublicEndpoints {

    /** Lecturas públicas (GET). */
    public static final String[] READ_ONLY = {
        "/api/v1/settings/public",
        "/api/v1/visits/summary",
        "/api/v1/auth/session",
    };

    /**
     * Escrituras anónimas permitidas, sin token CSRF. El CSRF protege acciones hechas con la sesión
     * de un usuario autenticado; estas rutas no usan sesión ni cookies y solo suman contadores
     * agregados (validación estricta, filtro de bots y límite por origen en el controlador y en Nginx).
     */
    public static final String[] ANONYMOUS_WRITE = {
        "/api/v1/visits",
    };

    /**
     * Flujos de cuenta sin sesión previa (registro, verificación, ingreso, recuperación, salida).
     * Son POST públicos pero <b>con CSRF</b>: el token se obtiene antes con {@code GET /auth/session}.
     */
    public static final String[] ACCOUNT_FLOWS = {
        "/api/v1/auth/register",
        "/api/v1/auth/verify",
        "/api/v1/auth/verify/resend",
        "/api/v1/auth/login",
        "/api/v1/auth/logout",
        "/api/v1/auth/password/forgot",
        "/api/v1/auth/password/reset",
    };

    /** Rutas que exigen una sesión iniciada (cualquier rol). */
    public static final String[] AUTHENTICATED = {
        "/api/v1/account", "/api/v1/account/**", "/api/v1/apps/**", "/api/v1/rates",
    };

    private PublicEndpoints() {}
}
