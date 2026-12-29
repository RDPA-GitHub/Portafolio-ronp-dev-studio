package com.ronp.devstudio.modules.identity.domain.exception;

public class InvalidTokenException extends IdentityException {

    public InvalidTokenException() {
        super("invalid-token", "El enlace no es válido o ya expiró");
    }
}
