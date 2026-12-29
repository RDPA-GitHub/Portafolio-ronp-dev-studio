package com.ronp.devstudio.modules.identity.application.usecase;

import com.ronp.devstudio.modules.identity.application.port.out.AccountTokenRepository;
import com.ronp.devstudio.modules.identity.domain.exception.InvalidTokenException;
import com.ronp.devstudio.modules.identity.domain.model.TokenPurpose;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.UUID;

/** Emite y canjea tokens de un solo uso: 256 bits aleatorios, guardados como SHA-256. */
public class AccountTokens {

    private static final SecureRandom RANDOM = new SecureRandom();
    private final AccountTokenRepository repository;

    public AccountTokens(AccountTokenRepository repository) {
        this.repository = repository;
    }

    public String issue(UUID userId, TokenPurpose purpose, Duration ttl, Instant now) {
        byte[] raw = new byte[32];
        RANDOM.nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        repository.replace(sha256(token), userId, purpose, now.plus(ttl), now);
        return token;
    }

    public UUID redeem(String token, TokenPurpose purpose, Instant now) {
        if (token == null || !token.matches("[A-Za-z0-9_-]{43}")) {
            throw new InvalidTokenException();
        }
        return repository.consume(sha256(token), purpose, now).orElseThrow(InvalidTokenException::new);
    }

    static byte[] sha256(String value) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.US_ASCII));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
