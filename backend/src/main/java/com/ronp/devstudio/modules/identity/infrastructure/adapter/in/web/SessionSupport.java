package com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web;

import com.ronp.devstudio.modules.identity.domain.model.UserAccount;
import com.ronp.devstudio.shared.security.AuthenticatedUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;

/**
 * Inicia y cierra la sesión de servidor. Al iniciar: id de sesión nuevo (evita la fijación de sesión)
 * y token CSRF rotado (la SPA pide uno nuevo con GET /auth/session).
 */
public class SessionSupport {

    private final SecurityContextRepository contextRepository;
    private final CsrfTokenRepository csrfRepository;

    public SessionSupport(SecurityContextRepository contextRepository, CsrfTokenRepository csrfRepository) {
        this.contextRepository = contextRepository;
        this.csrfRepository = csrfRepository;
    }

    public void signIn(UserAccount account, HttpServletRequest request, HttpServletResponse response) {
        if (request.getSession(false) != null) {
            request.changeSessionId();
        } else {
            request.getSession(true);
        }
        AuthenticatedUser principal =
                new AuthenticatedUser(account.id(), account.role().name(), account.credentialsVersion());
        var authentication = UsernamePasswordAuthenticationToken.authenticated(
                principal, null, List.of(new SimpleGrantedAuthority("ROLE_" + account.role().name())));
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        contextRepository.saveContext(context, request, response);
        csrfRepository.saveToken(null, request, response);
    }

    public void signOut(HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
        csrfRepository.saveToken(null, request, response);
    }
}
