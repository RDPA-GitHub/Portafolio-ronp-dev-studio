package com.ronp.devstudio.modules.identity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.ronp.devstudio.modules.identity.application.port.out.AccountMailer;
import com.ronp.devstudio.modules.identity.application.port.out.AccountMailer.AccountMail;
import com.ronp.devstudio.modules.identity.application.port.out.AccountMailer.Kind;
import com.ronp.devstudio.modules.identity.application.port.out.AccountTokenRepository;
import com.ronp.devstudio.modules.identity.application.port.out.PasswordHasher;
import com.ronp.devstudio.modules.identity.application.port.out.UserAccountRepository;
import com.ronp.devstudio.modules.identity.application.usecase.AccountService;
import com.ronp.devstudio.modules.identity.application.usecase.IdentitySettings;
import com.ronp.devstudio.modules.identity.domain.exception.AccountLockedException;
import com.ronp.devstudio.modules.identity.domain.exception.EmailNotVerifiedException;
import com.ronp.devstudio.modules.identity.domain.exception.InvalidCredentialsException;
import com.ronp.devstudio.modules.identity.domain.exception.InvalidInputException;
import com.ronp.devstudio.modules.identity.domain.exception.InvalidTokenException;
import com.ronp.devstudio.modules.identity.domain.exception.WrongPasswordException;
import com.ronp.devstudio.modules.identity.domain.model.AccountStatus;
import com.ronp.devstudio.modules.identity.domain.model.Email;
import com.ronp.devstudio.modules.identity.domain.model.Role;
import com.ronp.devstudio.modules.identity.domain.model.TokenPurpose;
import com.ronp.devstudio.modules.identity.domain.model.UserAccount;
import java.nio.ByteBuffer;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Reglas de la cuenta con dobles en memoria (sin base de datos ni Spring). */
class AccountServiceTest {

    private static final String PASSWORD = "caballo-bateria-grapa";

    private final MutableClock clock = new MutableClock(Instant.parse("2026-12-29T12:00:00Z"));
    private final MemoryUsers users = new MemoryUsers();
    private final MemoryTokens tokens = new MemoryTokens();
    private final List<AccountMail> mails = new ArrayList<>();
    private AccountService service;

    @BeforeEach
    void setUp() {
        PasswordHasher hasher = new PasswordHasher() {
            @Override
            public String hash(String raw) {
                return "h:" + raw;
            }

            @Override
            public boolean matches(String raw, String hash) {
                return hash.equals("h:" + raw);
            }

            @Override
            public boolean needsRehash(String hash) {
                return false;
            }
        };
        AccountMailer mailer = mails::add;
        service = new AccountService(users, tokens, hasher, mailer, clock,
                new IdentitySettings(Set.of("Duenio@Ejemplo.cl"), Duration.ofHours(24), Duration.ofHours(1), 5,
                        Duration.ofMinutes(15)));
    }

    private String lastToken() {
        return mails.getLast().token();
    }

    @Test
    void registroConVerificacionYRolDeDuenoSegunConfiguracion() {
        service.register(" Persona@Ejemplo.cl ", "  Persona   Ejemplo ", PASSWORD, "en");
        service.register("duenio@ejemplo.cl", "Dueño", PASSWORD, "es");

        UserAccount user = users.byEmail("persona@ejemplo.cl");
        assertThat(user.status()).isEqualTo(AccountStatus.PENDING);
        assertThat(user.displayName()).isEqualTo("Persona Ejemplo");
        assertThat(user.locale()).isEqualTo("en");
        assertThat(user.role()).isEqualTo(Role.USER);
        assertThat(user.plan()).isEqualTo("free");
        assertThat(users.byEmail("duenio@ejemplo.cl").role()).isEqualTo(Role.OWNER);
        assertThat(users.byEmail("duenio@ejemplo.cl").plan()).isEqualTo("owner");
        assertThat(mails).extracting(AccountMail::kind).containsExactly(Kind.VERIFY_EMAIL, Kind.VERIFY_EMAIL);

        assertThatThrownBy(() -> service.login("persona@ejemplo.cl", PASSWORD)).isInstanceOf(EmailNotVerifiedException.class);
        UserAccount active = service.verifyEmail(mails.getFirst().token());
        assertThat(active.status()).isEqualTo(AccountStatus.ACTIVE);
        assertThat(service.login("PERSONA@ejemplo.cl", PASSWORD).lastLoginAt()).isEqualTo(clock.instant());
        // El token es de un solo uso.
        assertThatThrownBy(() -> service.verifyEmail(mails.getFirst().token())).isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void registrarseOtraVezNoRevelaNadaYAvisaAlTitular() {
        service.register("persona@ejemplo.cl", "Persona", PASSWORD, "es");
        service.verifyEmail(lastToken());
        service.register("persona@ejemplo.cl", "Otro nombre", "otra-clave-larga", "es");
        assertThat(mails.getLast().kind()).isEqualTo(Kind.ALREADY_REGISTERED);
        assertThat(users.byEmail("persona@ejemplo.cl").displayName()).isEqualTo("Persona");
    }

    @Test
    void validaCorreoNombreYContrasena() {
        assertThatThrownBy(() -> service.register("no-es-correo", "A", PASSWORD, "es"))
                .isInstanceOf(InvalidInputException.class).hasFieldOrPropertyWithValue("code", "invalid-email");
        assertThatThrownBy(() -> service.register("a@b.cl", "A", "corta", "es"))
                .hasFieldOrPropertyWithValue("code", "password-too-short");
        assertThatThrownBy(() -> service.register("a@b.cl", "A", "aaaaaaaaaaaa", "es"))
                .hasFieldOrPropertyWithValue("code", "password-too-simple");
        assertThatThrownBy(() -> service.register("persona@b.cl", "A", "persona@b.cl", "es"))
                .hasFieldOrPropertyWithValue("code", "password-like-email");
        assertThatThrownBy(() -> service.register("a@b.cl", "   ", PASSWORD, "es"))
                .hasFieldOrPropertyWithValue("code", "invalid-name");
        assertThat(mails).isEmpty();
    }

    @Test
    void bloqueaTrasCincoIntentosFallidosYLiberaDespues() {
        service.register("persona@ejemplo.cl", "Persona", PASSWORD, "es");
        service.verifyEmail(lastToken());
        for (int i = 0; i < 4; i++) {
            assertThatThrownBy(() -> service.login("persona@ejemplo.cl", "incorrecta-123"))
                    .isInstanceOf(InvalidCredentialsException.class);
        }
        assertThatThrownBy(() -> service.login("persona@ejemplo.cl", "incorrecta-123")).isInstanceOf(AccountLockedException.class);
        assertThatThrownBy(() -> service.login("persona@ejemplo.cl", PASSWORD)).isInstanceOf(AccountLockedException.class);
        clock.advance(Duration.ofMinutes(16));
        assertThat(service.login("persona@ejemplo.cl", PASSWORD).failedLogins()).isZero();
        assertThatThrownBy(() -> service.login("nadie@ejemplo.cl", PASSWORD)).isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void restablecerCambiaLaVersionDeCredencialesYExpira() {
        service.register("persona@ejemplo.cl", "Persona", PASSWORD, "es");
        service.requestPasswordReset("persona@ejemplo.cl");
        String token = lastToken();
        service.requestPasswordReset("nadie@ejemplo.cl"); // sin efecto ni error
        UserAccount updated = service.resetPassword(token, "nueva-clave-segura");
        assertThat(updated.credentialsVersion()).isEqualTo(1);
        assertThat(updated.status()).isEqualTo(AccountStatus.ACTIVE); // el enlace también confirma el correo
        assertThat(mails.getLast().kind()).isEqualTo(Kind.PASSWORD_CHANGED);
        assertThat(service.isSessionValid(updated.id(), "USER", 0)).isFalse();
        assertThat(service.isSessionValid(updated.id(), "USER", 1)).isTrue();

        service.requestPasswordReset("persona@ejemplo.cl");
        String late = lastToken();
        clock.advance(Duration.ofHours(2));
        assertThatThrownBy(() -> service.resetPassword(late, "otra-clave-segura")).isInstanceOf(InvalidTokenException.class);
        assertThatThrownBy(() -> service.resetPassword("token-falso", "otra-clave-segura")).isInstanceOf(InvalidTokenException.class);
    }

    @Test
    void cambiarContrasenaYEliminarPidenLaActual() {
        service.register("persona@ejemplo.cl", "Persona", PASSWORD, "es");
        UUID id = service.verifyEmail(lastToken()).id();
        assertThatThrownBy(() -> service.changePassword(id, "mala-clave-123", "nueva-clave-segura"))
                .isInstanceOf(WrongPasswordException.class);
        assertThat(service.changePassword(id, PASSWORD, "nueva-clave-segura").credentialsVersion()).isEqualTo(1);
        assertThatThrownBy(() -> service.deleteAccount(id, PASSWORD)).isInstanceOf(WrongPasswordException.class);
        service.deleteAccount(id, "nueva-clave-segura");
        assertThat(users.findById(id)).isEmpty();
    }

    @Test
    void promueveAlDuenoConfigurado() {
        users.insertIfAbsent(UserAccount.register(UUID.randomUUID(), Email.of("duenio@ejemplo.cl"), "Dueño", "h:x",
                false, "es", clock.instant()));
        assertThat(service.promoteConfiguredOwners()).isEqualTo(1);
        assertThat(users.byEmail("duenio@ejemplo.cl").role()).isEqualTo(Role.OWNER);
        assertThat(service.promoteConfiguredOwners()).isZero();
    }

    /* ---------------- Dobles ---------------- */

    static final class MutableClock extends Clock {
        private Instant now;

        MutableClock(Instant now) {
            this.now = now;
        }

        void advance(Duration d) {
            now = now.plus(d);
        }

        @Override
        public ZoneOffset getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    static final class MemoryUsers implements UserAccountRepository {
        final Map<UUID, UserAccount> rows = new HashMap<>();

        UserAccount byEmail(String email) {
            return findByEmail(Email.of(email)).orElseThrow();
        }

        @Override
        public Optional<UserAccount> findById(UUID id) {
            return Optional.ofNullable(rows.get(id));
        }

        @Override
        public Optional<UserAccount> findByEmail(Email email) {
            return rows.values().stream().filter(a -> a.email().equals(email)).findFirst();
        }

        @Override
        public boolean insertIfAbsent(UserAccount account) {
            if (findByEmail(account.email()).isPresent()) {
                return false;
            }
            rows.put(account.id(), account);
            return true;
        }

        @Override
        public void update(UserAccount account) {
            rows.put(account.id(), account);
        }

        @Override
        public void delete(UUID id) {
            rows.remove(id);
        }

        @Override
        public List<UserAccount> findNonOwners(Set<String> emails) {
            return rows.values().stream()
                    .filter(a -> a.role() != Role.OWNER && emails.contains(a.email().value()))
                    .toList();
        }
    }

    static final class MemoryTokens implements AccountTokenRepository {
        record Row(UUID user, TokenPurpose purpose, Instant expires, Instant used) {}

        final Map<ByteBuffer, Row> rows = new HashMap<>();

        @Override
        public void replace(byte[] hash, UUID userId, TokenPurpose purpose, Instant expiresAt, Instant now) {
            rows.values().removeIf(r -> r.user().equals(userId) && r.purpose() == purpose && r.used() == null);
            rows.put(ByteBuffer.wrap(hash), new Row(userId, purpose, expiresAt, null));
        }

        @Override
        public Optional<UUID> consume(byte[] hash, TokenPurpose purpose, Instant now) {
            Row row = rows.get(ByteBuffer.wrap(hash));
            if (row == null || row.purpose() != purpose || row.used() != null || !row.expires().isAfter(now)) {
                return Optional.empty();
            }
            rows.put(ByteBuffer.wrap(hash), new Row(row.user(), purpose, row.expires(), now));
            return Optional.of(row.user());
        }

        @Override
        public void deleteAll(UUID userId, TokenPurpose purpose) {
            rows.values().removeIf(r -> r.user().equals(userId) && r.purpose() == purpose);
        }

        @Override
        public int purgeExpired(Instant now) {
            return 0;
        }
    }
}
