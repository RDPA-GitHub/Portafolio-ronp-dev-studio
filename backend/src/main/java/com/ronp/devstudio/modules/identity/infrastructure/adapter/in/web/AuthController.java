package com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web;

import com.ronp.devstudio.modules.identity.application.usecase.AccountService;
import com.ronp.devstudio.modules.identity.domain.model.UserAccount;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web.AccountDtos.Accepted;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web.AccountDtos.EmailRequest;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web.AccountDtos.LoginRequest;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web.AccountDtos.RegisterRequest;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web.AccountDtos.ResetRequest;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web.AccountDtos.SessionResponse;
import com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web.AccountDtos.TokenRequest;
import com.ronp.devstudio.shared.security.AuthenticatedUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Flujos de cuenta sin sesión previa: registro, verificación, ingreso, salida y recuperación. */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AccountService accounts;
    private final SessionSupport sessions;
    private final AuthThrottle throttle;

    public AuthController(AccountService accounts, SessionSupport sessions, AuthThrottle throttle) {
        this.accounts = accounts;
        this.sessions = sessions;
        this.throttle = throttle;
    }

    /** Estado de la sesión. También emite la cookie XSRF-TOKEN que la SPA necesita para escribir. */
    @GetMapping("/session")
    public ResponseEntity<SessionResponse> session(CsrfToken csrf, @AuthenticationPrincipal AuthenticatedUser user) {
        csrf.getToken();
        SessionResponse body = user == null ? SessionResponse.anonymous() : SessionResponse.of(accounts.get(user.id()));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public Accepted register(@Valid @RequestBody RegisterRequest body, HttpServletRequest request) {
        throttle.checkMail(request);
        accounts.register(body.email(), body.displayName(), body.password(), body.locale());
        return Accepted.CHECK_EMAIL;
    }

    @PostMapping("/verify/resend")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public Accepted resend(@Valid @RequestBody EmailRequest body, HttpServletRequest request) {
        throttle.checkMail(request);
        accounts.resendVerification(body.email());
        return Accepted.CHECK_EMAIL;
    }

    @PostMapping("/verify")
    public SessionResponse verify(
            @Valid @RequestBody TokenRequest body, HttpServletRequest request, HttpServletResponse response) {
        throttle.checkLogin(request);
        UserAccount account = accounts.verifyEmail(body.token());
        sessions.signIn(account, request, response);
        return SessionResponse.of(account);
    }

    @PostMapping("/login")
    public SessionResponse login(
            @Valid @RequestBody LoginRequest body, HttpServletRequest request, HttpServletResponse response) {
        throttle.checkLogin(request);
        UserAccount account = accounts.login(body.email(), body.password());
        sessions.signIn(account, request, response);
        return SessionResponse.of(account);
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        sessions.signOut(request, response);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/password/forgot")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public Accepted forgot(@Valid @RequestBody EmailRequest body, HttpServletRequest request) {
        throttle.checkMail(request);
        accounts.requestPasswordReset(body.email());
        return Accepted.CHECK_EMAIL;
    }

    @PostMapping("/password/reset")
    public SessionResponse reset(
            @Valid @RequestBody ResetRequest body, HttpServletRequest request, HttpServletResponse response) {
        throttle.checkLogin(request);
        UserAccount account = accounts.resetPassword(body.token(), body.password());
        sessions.signIn(account, request, response);
        return SessionResponse.of(account);
    }
}
