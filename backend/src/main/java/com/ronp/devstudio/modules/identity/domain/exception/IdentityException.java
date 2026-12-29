package com.ronp.devstudio.modules.identity.domain.exception;

/** Error de negocio del módulo identity. {@code code} es estable: el frontend lo traduce. */
public class IdentityException extends RuntimeException {

    private final String code;

    public IdentityException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String code() {
        return code;
    }
}
