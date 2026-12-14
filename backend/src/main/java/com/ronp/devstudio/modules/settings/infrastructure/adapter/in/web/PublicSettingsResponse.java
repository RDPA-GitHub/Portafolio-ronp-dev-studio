package com.ronp.devstudio.modules.settings.infrastructure.adapter.in.web;

import com.ronp.devstudio.modules.settings.domain.model.PublicSettings;
import java.util.List;

/** DTO de salida de {@code GET /api/v1/settings/public}. Desacopla el contrato HTTP del modelo. */
public record PublicSettingsResponse(String siteName, String slogan, String defaultLocale, List<String> supportedLocales) {

    static PublicSettingsResponse from(PublicSettings settings) {
        return new PublicSettingsResponse(
                settings.siteName(), settings.slogan(), settings.defaultLocale(), settings.supportedLocales());
    }
}
