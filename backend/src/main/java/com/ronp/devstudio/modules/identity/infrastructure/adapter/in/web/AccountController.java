package com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web;

import com.ronp.devstudio.modules.identity.application.usecase.AccountService;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web.AccountDtos.AccountResponse;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web.AccountDtos.ChangePasswordRequest;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web.AccountDtos.PasswordRequest;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web.AccountDtos.ProfileRequest;
import com.ronp.devstudio.shared.security.AuthenticatedUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Cuenta propia (requiere sesión): perfil, contraseña y eliminación. */
@RestController
@RequestMapping("/api/v1/account")
public class AccountController {

    private final AccountService accounts;
    private final SessionSupport sessions;
    private final AuthThrottle throttle;

    public AccountController(AccountService accounts, SessionSupport sessions, AuthThrottle throttle) {
        this.accounts = accounts;
        this.sessions = sessions;
        this.throttle = throttle;
    }

    @GetMapping
    public ResponseEntity<AccountResponse> get(@AuthenticationPrincipal AuthenticatedUser user) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(AccountResponse.from(accounts.get(user.id())));
    }

    @PatchMapping
    public AccountResponse update(@AuthenticationPrincipal AuthenticatedUser user, @Valid @RequestBody ProfileRequest body) {
        return AccountResponse.from(accounts.updateProfile(user.id(), body.displayName(), body.locale()));
    }

    /** Cambia la contraseña, cierra las demás sesiones y renueva la actual. */
    @PostMapping("/password")
    public ResponseEntity<Void> changePassword(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody ChangePasswordRequest body,
            HttpServletRequest request,
            HttpServletResponse response) {
        throttle.checkLogin(request);
        var updated = accounts.changePassword(user.id(), body.currentPassword(), body.newPassword());
        sessions.signIn(updated, request, response);
        return ResponseEntity.noContent().build();
    }

    /** Elimina la cuenta y todos sus datos. Pide la contraseña como confirmación. */
    @DeleteMapping
    public ResponseEntity<Void> delete(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody PasswordRequest body,
            HttpServletRequest request,
            HttpServletResponse response) {
        throttle.checkLogin(request);
        accounts.deleteAccount(user.id(), body.password());
        sessions.signOut(request, response);
        return ResponseEntity.noContent().build();
    }
}
