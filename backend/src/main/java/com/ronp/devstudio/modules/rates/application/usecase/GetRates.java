package com.ronp.devstudio.modules.rates.application.usecase;

import com.ronp.devstudio.modules.rates.application.port.out.RatesProvider;
import com.ronp.devstudio.modules.rates.domain.model.RatesSnapshot;
import com.ronp.devstudio.modules.rates.domain.model.SourceRates;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.logging.Level;
import java.util.logging.Logger;

/**
 * Tasas con caché: se consultan las fuentes como máximo una vez por {@code ttl}. Si todas fallan se
 * devuelve la última copia marcada como desactualizada; tras un fallo se espera {@code retryAfter}
 * antes de volver a intentar (no se insiste contra un servicio caído).
 */
public class GetRates {

    /** No hay tasas: nunca se pudo consultar ninguna fuente. */
    public static class RatesUnavailableException extends RuntimeException {

        public RatesUnavailableException() {
            super("Las tasas de cambio no están disponibles en este momento");
        }
    }

    private static final Logger log = Logger.getLogger(GetRates.class.getName());

    private final List<RatesProvider> providers;
    private final Clock clock;
    private final Duration ttl;
    private final Duration retryAfter;
    private RatesSnapshot cached;
    private Instant lastAttempt;
    private boolean lastAttemptFailed;

    public GetRates(List<RatesProvider> providers, Clock clock, Duration ttl, Duration retryAfter) {
        this.providers = List.copyOf(providers);
        this.clock = clock;
        this.ttl = ttl;
        this.retryAfter = retryAfter;
    }

    public synchronized RatesSnapshot execute() {
        Instant now = clock.instant();
        boolean fresh = cached != null && !cached.fetchedAt().plus(ttl).isBefore(now);
        if (fresh) {
            return cached;
        }
        boolean waiting = lastAttemptFailed && lastAttempt != null && lastAttempt.plus(retryAfter).isAfter(now);
        if (!waiting) {
            refresh(now);
        }
        if (cached == null) {
            throw new RatesUnavailableException();
        }
        return lastAttemptFailed || cached.fetchedAt().plus(ttl).isBefore(now) ? cached.asStale() : cached;
    }

    private void refresh(Instant now) {
        lastAttempt = now;
        List<SourceRates> parts = new ArrayList<>();
        for (RatesProvider provider : providers) {
            try {
                parts.add(provider.fetch());
            } catch (Exception e) {
                log.log(Level.WARNING, "Fuente de tasas no disponible ({0}): {1}",
                        new Object[] {provider.getClass().getSimpleName(), e.getMessage()});
            }
        }
        boolean baseOk = !parts.isEmpty() && parts.getFirst().perUsd().size() > 10;
        if (parts.isEmpty() || (!baseOk && cached != null)) {
            lastAttemptFailed = true;
            return;
        }
        cached = RatesSnapshot.merge(now, parts);
        lastAttemptFailed = parts.size() < providers.size();
    }
}
