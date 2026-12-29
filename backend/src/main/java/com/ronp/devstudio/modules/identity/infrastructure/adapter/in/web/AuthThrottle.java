package com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web;

import com.ronp.devstudio.shared.web.FixedWindowLimiter;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Clock;
import java.time.Duration;

/** Límite por origen de los flujos de cuenta (solo en memoria). Nginx agrega otro delante. */
public class AuthThrottle {

    /** Exceso de intentos desde un mismo origen. */
    public static class ThrottledException extends RuntimeException {

        private final long retryAfterSeconds;

        ThrottledException(long retryAfterSeconds) {
            super("Demasiadas solicitudes");
            this.retryAfterSeconds = retryAfterSeconds;
        }

        public long retryAfterSeconds() {
            return retryAfterSeconds;
        }
    }

    private final FixedWindowLimiter login;
    private final FixedWindowLimiter mail;

    public AuthThrottle(Clock clock, int loginPerWindow, int mailPerWindow, Duration window) {
        this.login = new FixedWindowLimiter(clock, loginPerWindow, window.toMillis(), 10_000);
        this.mail = new FixedWindowLimiter(clock, mailPerWindow, window.toMillis(), 10_000);
    }

    /** Ingreso, verificación y restablecimiento. */
    public void checkLogin(HttpServletRequest request) {
        check(login, request.getRemoteAddr());
    }

    /** Acciones que envían correos (registro, reenvío, recuperación). */
    public void checkMail(HttpServletRequest request) {
        check(mail, request.getRemoteAddr());
    }

    private static void check(FixedWindowLimiter limiter, String key) {
        if (!limiter.tryAcquire(key)) {
            throw new ThrottledException(limiter.retryAfterSeconds(key));
        }
    }
}
