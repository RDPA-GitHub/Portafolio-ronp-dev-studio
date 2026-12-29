package com.ronp.devstudio.shared.web;

import com.ronp.devstudio.shared.exceptions.ProblemDetails;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Límite de tamaño del cuerpo de las peticiones a la API (JSON no tiene límite propio en Tomcat).
 * Sin Content-Length en una escritura con cuerpo: 411; mayor que el límite: 413. Nginx aplica otro delante.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class RequestSizeLimitFilter extends OncePerRequestFilter {

    private static final Set<String> WITH_BODY = Set.of("POST", "PUT", "PATCH", "DELETE");

    private final long maxBytes;

    public RequestSizeLimitFilter(@Value("${devstudio.api.max-request-bytes:2097152}") long maxBytes) {
        this.maxBytes = maxBytes;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/") || !WITH_BODY.contains(request.getMethod());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long length = request.getContentLengthLong();
        boolean chunked = "chunked".equalsIgnoreCase(request.getHeader("Transfer-Encoding"));
        if (length > maxBytes) {
            ProblemDetails.write(request, response, HttpStatus.CONTENT_TOO_LARGE, "payload-too-large",
                    "El contenido supera el tamaño máximo permitido");
            return;
        }
        if (length < 0 && chunked) {
            ProblemDetails.write(request, response, HttpStatus.LENGTH_REQUIRED, "length-required",
                    "La petición debe indicar su tamaño");
            return;
        }
        chain.doFilter(request, response);
    }
}
