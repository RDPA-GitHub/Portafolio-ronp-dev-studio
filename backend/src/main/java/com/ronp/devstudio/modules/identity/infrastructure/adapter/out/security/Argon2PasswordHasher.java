package com.ronp.devstudio.modules.identity.infrastructure.adapter.out.security;

import com.ronp.devstudio.modules.identity.application.port.out.PasswordHasher;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;

/** Argon2id (ADR-0006) con los parámetros recomendados por Spring Security 5.8+ (16 MiB, 2 iteraciones). */
public class Argon2PasswordHasher implements PasswordHasher {

    private final Argon2PasswordEncoder encoder;

    public Argon2PasswordHasher() {
        this(Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8());
    }

    /** Para pruebas: parámetros más livianos. */
    public Argon2PasswordHasher(Argon2PasswordEncoder encoder) {
        this.encoder = encoder;
    }

    @Override
    public String hash(String rawPassword) {
        return encoder.encode(rawPassword);
    }

    @Override
    public boolean matches(String rawPassword, String hash) {
        return encoder.matches(rawPassword, hash);
    }

    @Override
    public boolean needsRehash(String hash) {
        return encoder.upgradeEncoding(hash);
    }
}
