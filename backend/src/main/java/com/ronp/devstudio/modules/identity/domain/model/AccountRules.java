package com.ronp.devstudio.modules.identity.domain.model;

import com.ronp.devstudio.modules.identity.domain.exception.InvalidInputException;
import java.text.Normalizer;
import java.util.Locale;
import java.util.Set;

/** Reglas de datos de la cuenta: nombre visible, idioma y política de contraseñas. */
public final class AccountRules {

    public static final int MIN_PASSWORD = 10;
    public static final int MAX_PASSWORD = 128;
    public static final int MAX_NAME = 80;
    private static final Set<String> LOCALES = Set.of("es", "en");

    private AccountRules() {}

    /** Nombre visible: sin caracteres de control, espacios colapsados, 1 a 80 caracteres. */
    public static String displayName(String raw) {
        String clean = raw == null
                ? ""
                : Normalizer.normalize(raw, Normalizer.Form.NFC)
                        .replaceAll("\\p{Cntrl}", " ")
                        .replaceAll("\\s+", " ")
                        .strip();
        if (clean.isEmpty() || clean.codePointCount(0, clean.length()) > MAX_NAME) {
            throw new InvalidInputException("invalid-name", "El nombre debe tener entre 1 y 80 caracteres");
        }
        return clean;
    }

    public static String locale(String raw) {
        String value = raw == null ? "es" : raw.strip().toLowerCase(Locale.ROOT);
        return LOCALES.contains(value) ? value : "es";
    }

    /**
     * Política (NIST SP 800-63B): largo mínimo 10 y máximo 128, sin reglas de composición forzadas;
     * se rechazan contraseñas triviales (muy pocos caracteres distintos) o iguales al correo.
     */
    public static void checkPassword(String password, Email email) {
        if (password == null || password.length() < MIN_PASSWORD) {
            throw new InvalidInputException("password-too-short", "La contraseña debe tener al menos 10 caracteres");
        }
        if (password.length() > MAX_PASSWORD) {
            throw new InvalidInputException("password-too-long", "La contraseña admite hasta 128 caracteres");
        }
        if (password.chars().distinct().count() < 4) {
            throw new InvalidInputException("password-too-simple", "La contraseña es demasiado simple");
        }
        String lower = password.toLowerCase(Locale.ROOT);
        if (email != null && (lower.equals(email.value()) || lower.equals(email.value().substring(0, email.value().indexOf('@'))))) {
            throw new InvalidInputException("password-like-email", "La contraseña no puede ser tu correo");
        }
    }
}
