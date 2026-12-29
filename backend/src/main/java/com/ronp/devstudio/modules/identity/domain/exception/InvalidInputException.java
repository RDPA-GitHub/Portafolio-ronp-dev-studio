package com.ronp.devstudio.modules.identity.domain.exception;

/** Dato de entrada inválido (correo, nombre, idioma o contraseña débil). {@code code} lo detalla. */
public class InvalidInputException extends IdentityException {

    public InvalidInputException(String code, String message) {
        super(code, message);
    }
}
