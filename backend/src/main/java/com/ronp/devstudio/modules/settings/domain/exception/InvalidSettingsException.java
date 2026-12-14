package com.ronp.devstudio.modules.settings.domain.exception;

/** La configuración pública del sitio no cumple las reglas del dominio. */
public class InvalidSettingsException extends RuntimeException {

    public InvalidSettingsException(String message) {
        super(message);
    }
}
