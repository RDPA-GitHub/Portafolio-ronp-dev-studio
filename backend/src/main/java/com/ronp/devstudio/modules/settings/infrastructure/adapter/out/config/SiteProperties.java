package com.ronp.devstudio.modules.settings.infrastructure.adapter.out.config;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/** Propiedades {@code devstudio.site.*} (application.yml o variables de entorno). Se validan al arrancar. */
@Validated
@ConfigurationProperties(prefix = "devstudio.site")
public record SiteProperties(
        @NotBlank String name, @NotBlank String slogan, @NotBlank String defaultLocale, @NotEmpty List<String> supportedLocales) {}
