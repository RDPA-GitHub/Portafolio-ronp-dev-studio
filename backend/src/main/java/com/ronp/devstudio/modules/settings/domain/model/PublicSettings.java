package com.ronp.devstudio.modules.settings.domain.model;

import com.ronp.devstudio.modules.settings.domain.exception.InvalidSettingsException;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Configuración pública del sitio: lo que cualquier visitante puede conocer.
 *
 * @param siteName         nombre de la marca
 * @param slogan           eslogan corporativo
 * @param defaultLocale    idioma predeterminado (ISO 639-1)
 * @param supportedLocales idiomas disponibles; incluye el predeterminado
 */
public record PublicSettings(String siteName, String slogan, String defaultLocale, List<String> supportedLocales) {

    private static final Pattern LOCALE = Pattern.compile("[a-z]{2}");

    public PublicSettings {
        if (isBlank(siteName) || isBlank(slogan)) {
            throw new InvalidSettingsException("El nombre del sitio y el eslogan son obligatorios");
        }
        if (supportedLocales == null || supportedLocales.isEmpty()) {
            throw new InvalidSettingsException("Debe existir al menos un idioma");
        }
        supportedLocales = List.copyOf(supportedLocales);
        for (String locale : supportedLocales) {
            if (!LOCALE.matcher(locale).matches()) {
                throw new InvalidSettingsException("Código de idioma inválido: " + locale);
            }
        }
        if (!supportedLocales.contains(defaultLocale)) {
            throw new InvalidSettingsException("El idioma predeterminado debe estar entre los disponibles");
        }
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
