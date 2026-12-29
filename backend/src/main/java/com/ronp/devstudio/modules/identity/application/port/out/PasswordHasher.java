package com.ronp.devstudio.modules.identity.application.port.out;

public interface PasswordHasher {

    String hash(String rawPassword);

    boolean matches(String rawPassword, String hash);

    /** El hash usa parámetros antiguos: conviene recalcularlo en el próximo ingreso. */
    boolean needsRehash(String hash);
}
