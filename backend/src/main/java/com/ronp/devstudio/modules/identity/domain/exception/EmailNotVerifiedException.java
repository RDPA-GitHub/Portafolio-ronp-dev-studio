package com.ronp.devstudio.modules.identity.domain.exception;

public class EmailNotVerifiedException extends IdentityException {

    public EmailNotVerifiedException() {
        super("email-not-verified", "Debes confirmar tu correo antes de ingresar");
    }
}
