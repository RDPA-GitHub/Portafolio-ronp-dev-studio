package com.ronp.devstudio.modules.rates.infrastructure.configuration;

import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Propiedades {@code devstudio.rates.*}.
 *
 * @param enabled false en pruebas: sin llamadas a internet
 */
@Validated
@ConfigurationProperties(prefix = "devstudio.rates")
public record RatesProperties(boolean enabled, @NotNull Duration ttl, @NotNull Duration retryAfter, @NotNull Duration timeout) {}
