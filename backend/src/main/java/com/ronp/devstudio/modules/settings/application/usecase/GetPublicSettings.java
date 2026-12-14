package com.ronp.devstudio.modules.settings.application.usecase;

import com.ronp.devstudio.modules.settings.application.port.out.PublicSettingsSource;
import com.ronp.devstudio.modules.settings.domain.model.PublicSettings;
import java.util.Objects;

/**
 * Caso de uso: obtener la configuración pública del sitio.
 *
 * <p>Es el puerto de entrada del módulo. No se declara una interfaz {@code port.in} aparte
 * porque tendría una única implementación y ninguna responsabilidad propia (ADR-0003).
 */
public class GetPublicSettings {

    private final PublicSettingsSource source;

    public GetPublicSettings(PublicSettingsSource source) {
        this.source = Objects.requireNonNull(source);
    }

    public PublicSettings execute() {
        return source.load();
    }
}
