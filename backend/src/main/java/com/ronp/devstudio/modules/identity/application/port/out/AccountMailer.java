package com.ronp.devstudio.modules.identity.application.port.out;

/** Envío de correos de la cuenta (SMTP en producción; bandeja local en desarrollo). */
public interface AccountMailer {

    enum Kind {
        VERIFY_EMAIL,
        ALREADY_REGISTERED,
        RESET_PASSWORD,
        PASSWORD_CHANGED
    }

    /**
     * @param token valor del enlace (solo VERIFY_EMAIL y RESET_PASSWORD); el adaptador arma la URL
     */
    record AccountMail(Kind kind, String to, String displayName, String locale, String token) {}

    void send(AccountMail mail);
}
