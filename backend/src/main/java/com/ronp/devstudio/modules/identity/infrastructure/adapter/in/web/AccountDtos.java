package com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web;

import com.ronp.devstudio.modules.identity.domain.model.UserAccount;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;

/** DTOs HTTP de cuentas. Los límites de tamaño frenan abusos antes de llegar al dominio. */
public final class AccountDtos {

    private AccountDtos() {}

    public record RegisterRequest(
            @NotBlank @Size(max = 254) String email,
            @NotBlank @Size(max = 80) String displayName,
            @NotNull @Size(max = 128) String password,
            @Size(max = 5) String locale) {}

    public record LoginRequest(@NotBlank @Size(max = 254) String email, @NotNull @Size(max = 128) String password) {}

    public record EmailRequest(@NotBlank @Size(max = 254) String email) {}

    public record TokenRequest(@NotBlank @Size(max = 64) String token) {}

    public record ResetRequest(@NotBlank @Size(max = 64) String token, @NotNull @Size(max = 128) String password) {}

    public record ProfileRequest(@NotBlank @Size(max = 80) String displayName, @Size(max = 5) String locale) {}

    public record ChangePasswordRequest(
            @NotNull @Size(max = 128) String currentPassword, @NotNull @Size(max = 128) String newPassword) {}

    public record PasswordRequest(@NotNull @Size(max = 128) String password) {}

    public record AccountResponse(
            UUID id, String email, String displayName, String role, String plan, String locale, Instant createdAt) {

        static AccountResponse from(UserAccount a) {
            return new AccountResponse(a.id(), a.email().value(), a.displayName(), a.role().name(), a.plan(),
                    a.locale(), a.createdAt());
        }
    }

    public record SessionResponse(boolean authenticated, AccountResponse user) {

        static SessionResponse anonymous() {
            return new SessionResponse(false, null);
        }

        static SessionResponse of(UserAccount a) {
            return new SessionResponse(true, AccountResponse.from(a));
        }
    }

    public record Accepted(String status) {

        static final Accepted CHECK_EMAIL = new Accepted("check-email");
    }
}
