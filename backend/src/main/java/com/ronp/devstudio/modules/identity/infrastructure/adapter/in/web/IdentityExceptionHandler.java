package com.ronp.devstudio.modules.identity.infrastructure.adapter.in.web;

import com.ronp.devstudio.modules.identity.domain.exception.AccountDisabledException;
import com.ronp.devstudio.modules.identity.domain.exception.AccountLockedException;
import com.ronp.devstudio.modules.identity.domain.exception.EmailNotVerifiedException;
import com.ronp.devstudio.modules.identity.domain.exception.IdentityException;
import com.ronp.devstudio.modules.identity.domain.exception.InvalidCredentialsException;
import com.ronp.devstudio.shared.exceptions.ProblemDetails;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import java.time.Instant;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Errores de cuenta como Problem Details con un {@code code} estable que el frontend traduce. */
@RestControllerAdvice(assignableTypes = {AuthController.class, AccountController.class})
@Order(Ordered.HIGHEST_PRECEDENCE)
public class IdentityExceptionHandler {

    @ExceptionHandler(IdentityException.class)
    public ResponseEntity<ProblemDetail> identity(IdentityException e, HttpServletRequest request) {
        HttpStatus status = switch (e) {
            case InvalidCredentialsException ignored -> HttpStatus.UNAUTHORIZED;
            case EmailNotVerifiedException ignored -> HttpStatus.FORBIDDEN;
            case AccountDisabledException ignored -> HttpStatus.FORBIDDEN;
            case AccountLockedException ignored -> HttpStatus.TOO_MANY_REQUESTS;
            default -> HttpStatus.BAD_REQUEST;
        };
        ProblemDetail problem = ProblemDetails.of(status, e.code(), title(status), e.getMessage());
        problem.setProperty("code", e.code());
        ProblemDetails.addRequestId(problem, request);
        var response = ResponseEntity.status(status);
        if (e instanceof AccountLockedException locked) {
            long seconds = Math.max(1, Duration.between(Instant.now(), locked.until()).toSeconds());
            response.header(HttpHeaders.RETRY_AFTER, Long.toString(seconds));
            problem.setProperty("retryAfterSeconds", seconds);
        }
        return response.body(problem);
    }

    @ExceptionHandler(AuthThrottle.ThrottledException.class)
    public ResponseEntity<ProblemDetail> throttled(AuthThrottle.ThrottledException e, HttpServletRequest request) {
        ProblemDetail problem = ProblemDetails.of(HttpStatus.TOO_MANY_REQUESTS, "too-many-requests",
                "Demasiadas solicitudes", "Espera un momento antes de volver a intentarlo.");
        problem.setProperty("code", "too-many-requests");
        problem.setProperty("retryAfterSeconds", e.retryAfterSeconds());
        ProblemDetails.addRequestId(problem, request);
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, Long.toString(e.retryAfterSeconds()))
                .body(problem);
    }

    private static String title(HttpStatus status) {
        return switch (status) {
            case UNAUTHORIZED -> "Credenciales inválidas";
            case FORBIDDEN -> "Acceso no permitido";
            case TOO_MANY_REQUESTS -> "Demasiados intentos";
            default -> "Solicitud inválida";
        };
    }
}
