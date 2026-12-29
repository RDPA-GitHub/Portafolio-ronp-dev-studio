/**
 * Módulo <b>identity</b>: cuentas de usuario de las aplicaciones.
 *
 * <ul>
 *   <li>Registro con correo verificado, ingreso con sesión de servidor, recuperación de contraseña,
 *       perfil, cambio de contraseña y eliminación de la cuenta (con todos sus datos).</li>
 *   <li>Roles: {@code OWNER} (dueño del sitio, uso libre y sin cuotas) y {@code USER}. El plan
 *       ({@code free} por ahora) queda listo para afiliaciones o cobros futuros.</li>
 *   <li>Contraseñas con Argon2id; tokens de un solo uso guardados como SHA-256; bloqueo temporal
 *       tras intentos fallidos; respuestas que no revelan si un correo está registrado.</li>
 * </ul>
 */
package com.ronp.devstudio.modules.identity;
