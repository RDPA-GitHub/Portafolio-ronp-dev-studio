package com.ronp.devstudio.modules.identity.domain.exception;

import java.time.Instant;

/** Demasiados intentos fallidos: la cuenta queda bloqueada hasta {@code until}. */
public class AccountLockedException extends IdentityException {

    private final Instant until;

    public AccountLockedException(Instant until) {
        super("account-locked", "Demasiados intentos. Vuelve a intentarlo más tarde");
        this.until = until;
    }

    public Instant until() {
        return until;
    }
}
