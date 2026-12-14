package com.ronp.devstudio.shared.exceptions;

import com.ronp.devstudio.shared.observability.RequestIdFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;

/**
 * Construcción uniforme de respuestas de error RFC 9457 ({@code application/problem+json}).
 *
 * <p>Todas llevan {@code requestId} para que el usuario pueda reportar un error sin que la
 * respuesta revele detalles internos (trazas, clases, SQL, rutas del servidor).
 */
public final class ProblemDetails {

    /** Base de los tipos de problema (URN, no depende de un dominio). Catálogo en docs/api/API_CONVENTIONS.md. */
    public static final String TYPE_BASE = "urn:problem-type:ronp-dev-studio:";

    private ProblemDetails() {}

    public static ProblemDetail of(HttpStatus status, String type, String title, String detail) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setType(URI.create(TYPE_BASE + type));
        problem.setTitle(title);
        return problem;
    }

    public static void addRequestId(ProblemDetail problem, HttpServletRequest request) {
        String requestId = RequestIdFilter.currentId(request);
        if (requestId != null) {
            problem.setProperty("requestId", requestId);
        }
    }

    /**
     * Escribe un problema directamente en la respuesta. Se usa en los filtros de seguridad,
     * que corren fuera de Spring MVC. Los valores son constantes o identificadores ya
     * validados por {@link RequestIdFilter}, por lo que no requieren escape JSON.
     */
    public static void write(
            HttpServletRequest request, HttpServletResponse response, HttpStatus status, String type, String title)
            throws IOException {
        String requestId = RequestIdFilter.currentId(request);
        String json = "{\"type\":\"" + TYPE_BASE + type + "\",\"title\":\"" + title + "\",\"status\":"
                + status.value() + (requestId != null ? ",\"requestId\":\"" + requestId + "\"" : "") + "}";
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.getWriter().write(json);
    }
}
