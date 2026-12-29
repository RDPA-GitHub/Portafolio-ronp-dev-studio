package com.ronp.devstudio.modules.identity.domain.model;

import com.ronp.devstudio.modules.identity.domain.exception.InvalidInputException;
import java.util.Locale;
import java.util.regex.Pattern;

/** Correo normalizado (sin espacios, en minúsculas). Validación sintáctica prudente, no RFC completa. */
public record Email(String value) {

    private static final Pattern SHAPE =
            Pattern.compile("^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$");

    public Email {
        if (value == null || value.length() > 254 || !SHAPE.matcher(value).matches()) {
            throw new InvalidInputException("invalid-email", "El correo no es válido");
        }
    }

    public static Email of(String raw) {
        if (raw == null) {
            throw new InvalidInputException("invalid-email", "El correo no es válido");
        }
        return new Email(raw.strip().toLowerCase(Locale.ROOT));
    }

    /** Dominio del correo: lo único que se registra en los logs. */
    public String domain() {
        return value.substring(value.indexOf('@') + 1);
    }
}
