package com.ronp.devstudio.modules.identity.domain.exception;

public class InvalidCredentialsException extends IdentityException {

    public InvalidCredentialsException() {
        super("invalid-credentials", "Correo o contraseña incorrectos");
    }
}
