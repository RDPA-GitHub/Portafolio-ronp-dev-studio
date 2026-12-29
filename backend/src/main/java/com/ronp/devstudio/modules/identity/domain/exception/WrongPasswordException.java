package com.ronp.devstudio.modules.identity.domain.exception;

public class WrongPasswordException extends IdentityException {

    public WrongPasswordException() {
        super("wrong-password", "La contraseña actual no es correcta");
    }
}
