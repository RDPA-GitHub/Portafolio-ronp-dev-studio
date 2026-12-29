package com.ronp.devstudio.modules.identity.application.usecase;

import com.ronp.devstudio.modules.identity.application.port.out.AccountMailer;
import com.ronp.devstudio.modules.identity.application.port.out.AccountMailer.AccountMail;
import com.ronp.devstudio.modules.identity.application.port.out.AccountMailer.Kind;
import com.ronp.devstudio.modules.identity.application.port.out.AccountTokenRepository;
import com.ronp.devstudio.modules.identity.application.port.out.PasswordHasher;
import com.ronp.devstudio.modules.identity.application.port.out.UserAccountRepository;
import com.ronp.devstudio.modules.identity.domain.exception.AccountDisabledException;
import com.ronp.devstudio.modules.identity.domain.exception.AccountLockedException;
import com.ronp.devstudio.modules.identity.domain.exception.EmailNotVerifiedException;
import com.ronp.devstudio.modules.identity.domain.exception.IdentityException;
import com.ronp.devstudio.modules.identity.domain.exception.InvalidCredentialsException;
import com.ronp.devstudio.modules.identity.domain.exception.InvalidTokenException;
import com.ronp.devstudio.modules.identity.domain.exception.WrongPasswordException;
import com.ronp.devstudio.modules.identity.domain.model.AccountRules;
import com.ronp.devstudio.modules.identity.domain.model.AccountStatus;
import com.ronp.devstudio.modules.identity.domain.model.Email;
import com.ronp.devstudio.modules.identity.domain.model.TokenPurpose;
import com.ronp.devstudio.modules.identity.domain.model.UserAccount;
import java.time.Clock;
import java.time.Instant;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

/**
 * Casos de uso de la cuenta. Reglas de seguridad comunes:
 * <ul>
 *   <li>Registro, reenvío y recuperación responden igual exista o no el correo (no se revela).</li>
 *   <li>Ingreso con correo inexistente igual calcula un hash (tiempo de respuesta parejo).</li>
 *   <li>Tras {@code maxFailedLogins} fallos la cuenta se bloquea {@code lockDuration}.</li>
 *   <li>Cambiar o restablecer la contraseña sube {@code credentialsVersion}: cierra las demás sesiones.</li>
 * </ul>
 */
public class AccountService {

    private final UserAccountRepository users;
    private final AccountTokens tokens;
    private final AccountTokenRepository tokenRepository;
    private final PasswordHasher hasher;
    private final AccountMailer mailer;
    private final Clock clock;
    private final IdentitySettings settings;
    private final String dummyHash;

    public AccountService(
            UserAccountRepository users,
            AccountTokenRepository tokenRepository,
            PasswordHasher hasher,
            AccountMailer mailer,
            Clock clock,
            IdentitySettings settings) {
        this.users = Objects.requireNonNull(users);
        this.tokenRepository = Objects.requireNonNull(tokenRepository);
        this.tokens = new AccountTokens(tokenRepository);
        this.hasher = Objects.requireNonNull(hasher);
        this.mailer = Objects.requireNonNull(mailer);
        this.clock = Objects.requireNonNull(clock);
        this.settings = Objects.requireNonNull(settings);
        this.dummyHash = hasher.hash("contraseña-de-relleno-para-igualar-tiempos");
    }

    /* ---------------- Registro y verificación ---------------- */

    public void register(String rawEmail, String rawName, String password, String rawLocale) {
        Email email = Email.of(rawEmail);
        String name = AccountRules.displayName(rawName);
        String locale = AccountRules.locale(rawLocale);
        AccountRules.checkPassword(password, email);
        Instant now = clock.instant();

        Optional<UserAccount> existing = users.findByEmail(email);
        if (existing.isPresent()) {
            notifyExisting(existing.get(), now);
            return;
        }
        UserAccount account = UserAccount.register(UUID.randomUUID(), email, name, hasher.hash(password),
                settings.ownerEmails().contains(email.value()), locale, now);
        if (!users.insertIfAbsent(account)) {
            users.findByEmail(email).ifPresent(a -> notifyExisting(a, now));
            return;
        }
        sendVerification(account, now);
    }

    public void resendVerification(String rawEmail) {
        Email email;
        try {
            email = Email.of(rawEmail);
        } catch (IdentityException e) {
            return;
        }
        users.findByEmail(email)
                .filter(a -> a.status() == AccountStatus.PENDING)
                .ifPresent(a -> sendVerification(a, clock.instant()));
    }

    /** Confirma el correo y devuelve la cuenta activa (el adaptador inicia la sesión). */
    public UserAccount verifyEmail(String token) {
        Instant now = clock.instant();
        UUID id = tokens.redeem(token, TokenPurpose.VERIFY_EMAIL, now);
        UserAccount account = users.findById(id).orElseThrow(InvalidTokenException::new);
        if (account.status() == AccountStatus.DISABLED) {
            throw new AccountDisabledException();
        }
        UserAccount active = account.verified(now);
        users.update(active);
        return active;
    }

    /* ---------------- Ingreso ---------------- */

    public UserAccount login(String rawEmail, String password) {
        Instant now = clock.instant();
        Optional<UserAccount> found;
        try {
            found = users.findByEmail(Email.of(rawEmail));
        } catch (IdentityException e) {
            found = Optional.empty();
        }
        if (found.isEmpty()) {
            hasher.matches(password == null ? "" : password, dummyHash);
            throw new InvalidCredentialsException();
        }
        UserAccount account = found.get();
        if (account.isLocked(now)) {
            throw new AccountLockedException(account.lockedUntil());
        }
        if (password == null || !hasher.matches(password, account.passwordHash())) {
            UserAccount failed = account.loginFailed(now, settings.maxFailedLogins(), settings.lockDuration());
            users.update(failed);
            if (failed.isLocked(now)) {
                throw new AccountLockedException(failed.lockedUntil());
            }
            throw new InvalidCredentialsException();
        }
        if (account.status() == AccountStatus.DISABLED) {
            throw new AccountDisabledException();
        }
        if (account.status() == AccountStatus.PENDING) {
            throw new EmailNotVerifiedException();
        }
        String hash = hasher.needsRehash(account.passwordHash()) ? hasher.hash(password) : account.passwordHash();
        UserAccount logged = account.loginSucceeded(now, hash);
        users.update(logged);
        return logged;
    }

    /* ---------------- Recuperación ---------------- */

    public void requestPasswordReset(String rawEmail) {
        Email email;
        try {
            email = Email.of(rawEmail);
        } catch (IdentityException e) {
            return;
        }
        Instant now = clock.instant();
        users.findByEmail(email)
                .filter(a -> a.status() != AccountStatus.DISABLED)
                .ifPresent(a -> mailer.send(new AccountMail(Kind.RESET_PASSWORD, a.email().value(), a.displayName(),
                        a.locale(), tokens.issue(a.id(), TokenPurpose.RESET_PASSWORD, settings.resetTtl(), now))));
    }

    /** Fija la contraseña nueva; el enlace también confirma el correo. Devuelve la cuenta para iniciar sesión. */
    public UserAccount resetPassword(String token, String newPassword) {
        Instant now = clock.instant();
        UUID id = tokens.redeem(token, TokenPurpose.RESET_PASSWORD, now);
        UserAccount account = users.findById(id).orElseThrow(InvalidTokenException::new);
        if (account.status() == AccountStatus.DISABLED) {
            throw new AccountDisabledException();
        }
        AccountRules.checkPassword(newPassword, account.email());
        UserAccount updated = account.passwordChanged(hasher.hash(newPassword), now).verified(now);
        users.update(updated);
        tokenRepository.deleteAll(id, TokenPurpose.RESET_PASSWORD);
        mailer.send(new AccountMail(Kind.PASSWORD_CHANGED, updated.email().value(), updated.displayName(),
                updated.locale(), null));
        return updated;
    }

    /* ---------------- Cuenta con sesión ---------------- */

    public UserAccount get(UUID id) {
        return users.findById(id).orElseThrow(InvalidCredentialsException::new);
    }

    public UserAccount updateProfile(UUID id, String rawName, String rawLocale) {
        UserAccount account = get(id);
        UserAccount updated = account.profileUpdated(
                AccountRules.displayName(rawName), AccountRules.locale(rawLocale), clock.instant());
        users.update(updated);
        return updated;
    }

    public UserAccount changePassword(UUID id, String currentPassword, String newPassword) {
        UserAccount account = get(id);
        if (currentPassword == null || !hasher.matches(currentPassword, account.passwordHash())) {
            throw new WrongPasswordException();
        }
        AccountRules.checkPassword(newPassword, account.email());
        UserAccount updated = account.passwordChanged(hasher.hash(newPassword), clock.instant());
        users.update(updated);
        mailer.send(new AccountMail(Kind.PASSWORD_CHANGED, updated.email().value(), updated.displayName(),
                updated.locale(), null));
        return updated;
    }

    /** Elimina la cuenta y todos sus datos (proyectos incluidos). Pide la contraseña como confirmación. */
    public void deleteAccount(UUID id, String password) {
        UserAccount account = get(id);
        if (password == null || !hasher.matches(password, account.passwordHash())) {
            throw new WrongPasswordException();
        }
        users.delete(id);
    }

    /** Vigencia de la sesión: cuenta activa, mismo rol y misma versión de credenciales. */
    public boolean isSessionValid(UUID id, String role, int credentialsVersion) {
        return users.findById(id)
                .filter(a -> a.status() == AccountStatus.ACTIVE)
                .filter(a -> a.role().name().equals(role))
                .filter(a -> a.credentialsVersion() == credentialsVersion)
                .isPresent();
    }

    /** Asegura el rol de dueño para los correos configurados (al arrancar). */
    public int promoteConfiguredOwners() {
        Instant now = clock.instant();
        var pending = users.findNonOwners(settings.ownerEmails());
        pending.forEach(a -> users.update(a.promotedToOwner(now)));
        return pending.size();
    }

    public int purgeExpiredTokens() {
        return tokenRepository.purgeExpired(clock.instant());
    }

    private void sendVerification(UserAccount account, Instant now) {
        String token = tokens.issue(account.id(), TokenPurpose.VERIFY_EMAIL, settings.verifyTtl(), now);
        mailer.send(new AccountMail(Kind.VERIFY_EMAIL, account.email().value(), account.displayName(),
                account.locale(), token));
    }

    private void notifyExisting(UserAccount account, Instant now) {
        if (account.status() == AccountStatus.PENDING) {
            sendVerification(account, now);
        } else if (account.status() == AccountStatus.ACTIVE) {
            mailer.send(new AccountMail(Kind.ALREADY_REGISTERED, account.email().value(), account.displayName(),
                    account.locale(), null));
        }
    }
}
