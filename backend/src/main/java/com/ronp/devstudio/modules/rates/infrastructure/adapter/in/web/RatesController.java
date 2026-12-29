package com.ronp.devstudio.modules.rates.infrastructure.adapter.in.web;

import com.ronp.devstudio.modules.rates.application.usecase.GetRates;
import com.ronp.devstudio.modules.rates.domain.model.RateSource;
import com.ronp.devstudio.modules.rates.domain.model.RatesSnapshot;
import com.ronp.devstudio.shared.exceptions.ProblemDetails;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** {@code GET /api/v1/rates}: tasas por 1 USD con sus fuentes (requiere sesión). */
@RestController
public class RatesController {

    public record SourceResponse(String id, String name, String url, Instant publishedAt, List<String> codes) {

        static SourceResponse from(RateSource s) {
            return new SourceResponse(s.id(), s.name(), s.url(), s.publishedAt(), s.codes());
        }
    }

    public record RatesResponse(
            String base, Instant fetchedAt, boolean stale, Map<String, Double> rates, List<SourceResponse> sources) {}

    private final GetRates getRates;

    public RatesController(GetRates getRates) {
        this.getRates = getRates;
    }

    @GetMapping("/api/v1/rates")
    public ResponseEntity<RatesResponse> rates() {
        RatesSnapshot s = getRates.execute();
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(10)).cachePrivate())
                .body(new RatesResponse("USD", s.fetchedAt(), s.stale(), s.perUsd(),
                        s.sources().stream().map(SourceResponse::from).toList()));
    }

    @ExceptionHandler(GetRates.RatesUnavailableException.class)
    public ResponseEntity<ProblemDetail> unavailable(GetRates.RatesUnavailableException e, HttpServletRequest request) {
        ProblemDetail problem = ProblemDetails.of(HttpStatus.SERVICE_UNAVAILABLE, "rates-unavailable",
                "Tasas no disponibles", e.getMessage());
        problem.setProperty("code", "rates-unavailable");
        ProblemDetails.addRequestId(problem, request);
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(problem);
    }
}
