package com.ronp.devstudio.modules.visits.infrastructure.adapter.in.web;

import com.ronp.devstudio.modules.visits.application.usecase.GetVisitStats;
import com.ronp.devstudio.modules.visits.application.usecase.RecordVisit;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** Adaptador HTTP del contador: registrar una vista y leer el resumen público. */
@RestController
@RequestMapping("/api/v1/visits")
public class VisitController {

    private final RecordVisit recordVisit;
    private final GetVisitStats getVisitStats;
    private final VisitGuard guard;

    public VisitController(RecordVisit recordVisit, GetVisitStats getVisitStats, VisitGuard guard) {
        this.recordVisit = recordVisit;
        this.getVisitStats = getVisitStats;
        this.guard = guard;
    }

    /**
     * Registra una vista. Responde 204 también cuando la descarta (bot o exceso de un mismo origen):
     * así no da pistas para inflar el contador. Solo una sección desconocida es un error (400).
     */
    @PostMapping
    public ResponseEntity<Void> record(@Valid @RequestBody VisitRequest body, HttpServletRequest request) {
        if (!VisitGuard.looksLikeBot(request.getHeader(HttpHeaders.USER_AGENT)) && guard.allow(request.getRemoteAddr())) {
            if (recordVisit
                    .execute(body.section(), body.newVisitorToday(), body.newSectionVisitorToday())
                    .isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sección desconocida");
            }
        }
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    @GetMapping("/summary")
    public ResponseEntity<VisitSummaryResponse> summary() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noCache()) // siempre al día: cada visita lo cambia
                .body(VisitSummaryResponse.from(getVisitStats.execute()));
    }
}
