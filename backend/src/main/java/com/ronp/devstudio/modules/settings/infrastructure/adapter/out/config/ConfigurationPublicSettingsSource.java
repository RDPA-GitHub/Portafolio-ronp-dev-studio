package com.ronp.devstudio.modules.settings.infrastructure.adapter.out.config;

import com.ronp.devstudio.modules.settings.application.port.out.PublicSettingsSource;
import com.ronp.devstudio.modules.settings.domain.model.PublicSettings;

/** Adaptador de salida: la configuración pública viene de la configuración externalizada. */
public class ConfigurationPublicSettingsSource implements PublicSettingsSource {

    private final PublicSettings settings;

    public ConfigurationPublicSettingsSource(SiteProperties properties) {
        // Se construye una sola vez: si la configuración es inválida, la aplicación no arranca.
        this.settings = new PublicSettings(
                properties.name(), properties.slogan(), properties.defaultLocale(), properties.supportedLocales());
    }

    @Override
    public PublicSettings load() {
        return settings;
    }
}
