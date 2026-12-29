package com.ronp.devstudio.modules.identity.domain.model;

import java.time.Duration;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/**
 * Cuenta de usuario (inmutable: cada cambio devuelve una cuenta nueva).
 *
 * @param plan plan comercial: {@code owner} (libre) o {@code free}; preparado para afiliaciones futuras
 * @param credentialsVersion sube al cambiar la contraseña: invalida las sesiones abiertas
 */
public record UserAccount(
        UUID id,
        Email email,
        String displayName,
        String passwordHash,
        Role role,
        String plan,
        AccountStatus status,
        String locale,
        int failedLogins,
        Instant lockedUntil,
        int credentialsVersion,
        Instant createdAt,
        Instant updatedAt,
        Instant emailVerifiedAt,
        Instant lastLoginAt) {

    public static final String PLAN_OWNER = "owner";
    public static final String PLAN_FREE = "free";

    public UserAccount {
        Objects.requireNonNull(id, "id");
        Objects.requireNonNull(email, "email");
        Objects.requireNonNull(displayName, "displayName");
        Objects.requireNonNull(passwordHash, "passwordHash");
        Objects.requireNonNull(role, "role");
        Objects.requireNonNull(plan, "plan");
        Objects.requireNonNull(status, "status");
        Objects.requireNonNull(locale, "locale");
        Objects.requireNonNull(createdAt, "createdAt");
        Objects.requireNonNull(updatedAt, "updatedAt");
    }

    public static UserAccount register(
            UUID id, Email email, String displayName, String passwordHash, boolean owner, String locale, Instant now) {
        return new UserAccount(id, email, displayName, passwordHash, owner ? Role.OWNER : Role.USER,
                owner ? PLAN_OWNER : PLAN_FREE, AccountStatus.PENDING, locale, 0, null, 0, now, now, null, null);
    }

    public boolean isLocked(Instant now) {
        return lockedUntil != null && lockedUntil.isAfter(now);
    }

    public UserAccount verified(Instant now) {
        if (status == AccountStatus.DISABLED) {
            return this;
        }
        return new UserAccount(id, email, displayName, passwordHash, role, plan, AccountStatus.ACTIVE, locale,
                failedLogins, lockedUntil, credentialsVersion, createdAt, now,
                emailVerifiedAt == null ? now : emailVerifiedAt, lastLoginAt);
    }

    public UserAccount loginFailed(Instant now, int maxAttempts, Duration lock) {
        int attempts = failedLogins + 1;
        boolean lockNow = attempts >= maxAttempts;
        return new UserAccount(id, email, displayName, passwordHash, role, plan, status, locale,
                lockNow ? 0 : attempts, lockNow ? now.plus(lock) : lockedUntil, credentialsVersion,
                createdAt, now, emailVerifiedAt, lastLoginAt);
    }

    public UserAccount loginSucceeded(Instant now, String newHash) {
        return new UserAccount(id, email, displayName, newHash, role, plan, status, locale, 0, null,
                credentialsVersion, createdAt, now, emailVerifiedAt, now);
    }

    /** Contraseña nueva: invalida las demás sesiones y quita bloqueos. */
    public UserAccount passwordChanged(String newHash, Instant now) {
        return new UserAccount(id, email, displayName, newHash, role, plan, status, locale, 0, null,
                credentialsVersion + 1, createdAt, now, emailVerifiedAt, lastLoginAt);
    }

    public UserAccount profileUpdated(String newName, String newLocale, Instant now) {
        return new UserAccount(id, email, newName, passwordHash, role, plan, status, newLocale, failedLogins,
                lockedUntil, credentialsVersion, createdAt, now, emailVerifiedAt, lastLoginAt);
    }

    public UserAccount promotedToOwner(Instant now) {
        return new UserAccount(id, email, displayName, passwordHash, Role.OWNER, PLAN_OWNER, status, locale,
                failedLogins, lockedUntil, credentialsVersion, createdAt, now, emailVerifiedAt, lastLoginAt);
    }
}
