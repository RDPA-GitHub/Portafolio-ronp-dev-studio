package com.ronp.devstudio.modules.identity.application.port.out;

import com.ronp.devstudio.modules.identity.domain.model.TokenPurpose;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Tokens de un solo uso. Solo se guarda su SHA-256, nunca el valor que viaja en el correo. */
public interface AccountTokenRepository {

    /** Reemplaza los tokens vigentes del mismo propósito por uno nuevo. */
    void replace(byte[] tokenHash, UUID userId, TokenPurpose purpose, Instant expiresAt, Instant now);

    /** Marca el token como usado si está vigente y devuelve su cuenta (operación atómica). */
    Optional<UUID> consume(byte[] tokenHash, TokenPurpose purpose, Instant now);

    void deleteAll(UUID userId, TokenPurpose purpose);

    int purgeExpired(Instant now);
}
