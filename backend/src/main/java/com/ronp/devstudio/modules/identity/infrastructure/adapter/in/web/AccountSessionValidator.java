package com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web;

import com.ronp.devstudio.modules.identity.application.usecase.AccountService;
import com.ronp.devstudio.shared.security.AuthenticatedUser;
import com.ronp.devstudio.shared.security.SessionPrincipalValidator;

/** Vigencia de la sesión en cada petición a la API (una consulta por clave primaria). */
public class AccountSessionValidator implements SessionPrincipalValidator {

    private final AccountService accounts;

    public AccountSessionValidator(AccountService accounts) {
        this.accounts = accounts;
    }

    @Override
    public boolean isStillValid(AuthenticatedUser user) {
        return accounts.isSessionValid(user.id(), user.role(), user.credentialsVersion());
    }
}
