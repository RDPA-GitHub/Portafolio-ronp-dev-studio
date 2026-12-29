package com.ronp.devstudio.shared.security;

import java.io.Serial;
import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

/**
 * Usuario de la sesión. Es lo único que se guarda en la sesión HTTP: id, rol y versión de
 * credenciales (cambia al cambiar o restablecer la contraseña e invalida las demás sesiones).
 */
public record AuthenticatedUser(UUID id, String role, int credentialsVersion) implements Serializable {

    @Serial
    private static final long serialVersionUID = 1L;

    public static final String OWNER = "OWNER";

    public AuthenticatedUser {
        Objects.requireNonNull(id, "id");
        Objects.requireNonNull(role, "role");
    }

    /** El dueño del sitio: uso libre y sin límites de cuota. */
    public boolean isOwner() {
        return OWNER.equals(role);
    }
}
