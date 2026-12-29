package com.ronp.devstudio.modules.identity.application.usecase;

import java.time.Duration;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

/** Parámetros del módulo, sin Spring (los arma la configuración). */
public record IdentitySettings(
        Set<String> ownerEmails, Duration verifyTtl, Duration resetTtl, int maxFailedLogins, Duration lockDuration) {

    public IdentitySettings {
        ownerEmails = ownerEmails.stream()
                .map(e -> e.strip().toLowerCase(Locale.ROOT))
                .filter(e -> !e.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
    }
}
