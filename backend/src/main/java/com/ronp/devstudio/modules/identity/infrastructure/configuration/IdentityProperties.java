package com.ronp.devstudio.modules.identity.infrastructure.configuration;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Propiedades {@code devstudio.identity.*}.
 *
 * @param publicUrl URL pública del sitio, para los enlaces de los correos
 * @param ownerEmails correos con rol de dueño (variable DEVSTUDIO_OWNER_EMAILS; nunca en Git)
 */
@Validated
@ConfigurationProperties(prefix = "devstudio.identity")
public record IdentityProperties(
        @NotBlank String publicUrl,
        List<String> ownerEmails,
        @NotNull Duration verifyTtl,
        @NotNull Duration resetTtl,
        @Min(3) @Max(20) int maxFailedLogins,
        @NotNull Duration lockDuration,
        @Valid @NotNull Mail mail,
        @Valid @NotNull Throttle throttle) {

    public IdentityProperties {
        ownerEmails = ownerEmails == null ? List.of() : List.copyOf(ownerEmails);
    }

    /**
     * @param from remitente de los correos
     * @param outbox bandeja local cuando no hay SMTP configurado (spring.mail.host)
     */
    public record Mail(@NotBlank String from, @NotNull Path outbox) {}

    public record Throttle(@Min(1) int loginPerWindow, @Min(1) int mailPerWindow, @NotNull Duration window) {}
}
