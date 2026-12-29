package com.ronp.devstudio.shared.security;

/**
 * Lista blanca de endpoints públicos de solo lectura (GET). Añadir una ruta aquí es una
 * decisión de seguridad explícita: se revisa en cada Pull Request.
 */
public final class PublicEndpoints {

    public static final String[] READ_ONLY = {
        "/api/v1/settings/public",
        "/api/v1/visits/summary",
    };

    /**
     * Escrituras anónimas permitidas, sin token CSRF. El CSRF protege acciones hechas con la sesión
     * de un usuario autenticado; estas rutas no usan sesión ni cookies y solo suman contadores
     * agregados (validación estricta, filtro de bots y límite por origen en el controlador y en Nginx).
     */
    public static final String[] ANONYMOUS_WRITE = {
        "/api/v1/visits",
    };

    private PublicEndpoints() {}
}
