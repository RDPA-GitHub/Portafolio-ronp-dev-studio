package com.ronp.devstudio.shared.security;

/**
 * Confirma en cada petición que el usuario de la sesión sigue vigente (cuenta activa y misma versión
 * de credenciales). Lo implementa el módulo identity; shared no conoce los módulos.
 */
@FunctionalInterface
public interface SessionPrincipalValidator {

    boolean isStillValid(AuthenticatedUser user);
}
