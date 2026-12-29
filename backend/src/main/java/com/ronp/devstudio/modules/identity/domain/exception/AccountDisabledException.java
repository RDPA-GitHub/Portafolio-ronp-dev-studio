package com.ronp.devstudio.modules.identity.domain.exception;

public class AccountDisabledException extends IdentityException {

    public AccountDisabledException() {
        super("account-disabled", "La cuenta está deshabilitada");
    }
}
