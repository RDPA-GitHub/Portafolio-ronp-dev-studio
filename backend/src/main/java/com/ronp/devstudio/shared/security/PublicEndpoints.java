package com.ronp.devstudio.shared.security;

/**
 * Lista blanca de endpoints públicos de solo lectura (GET). Añadir una ruta aquí es una
 * decisión de seguridad explícita: se revisa en cada Pull Request.
 */
public final class PublicEndpoints {

    public static final String[] READ_ONLY = {
        "/api/v1/settings/public",
    };

    private PublicEndpoints() {}
}
