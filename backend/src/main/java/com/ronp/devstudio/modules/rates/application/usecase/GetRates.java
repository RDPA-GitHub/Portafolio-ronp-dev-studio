package com.ronp.devstudio.modules.rates.application.usecase;

import com.ronp.devstudio.modules.rates.application.port.out.RatesProvider;
import com.ronp.devstudio.modules.rates.domain.model.RatesSnapshot;
import com.ronp.devstudio.modules.rates.domain.model.SourceRates;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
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
    private final Duration deadline;
    private RatesSnapshot cached;
    private Instant lastAttempt;
    private boolean lastAttemptFailed;

    /** Tope total de una actualización: las fuentes van en paralelo y ninguna demora la respuesta más que esto. */
    public static final Duration REFRESH_DEADLINE = Duration.ofSeconds(7);

    public GetRates(List<RatesProvider> providers, Clock clock, Duration ttl, Duration retryAfter) {
        this(providers, clock, ttl, retryAfter, REFRESH_DEADLINE);
    }

    public GetRates(List<RatesProvider> providers, Clock clock, Duration ttl, Duration retryAfter, Duration deadline) {
        this.providers = List.copyOf(providers);
        this.clock = clock;
        this.ttl = ttl;
        this.retryAfter = retryAfter;
        this.deadline = deadline;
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
        ExecutorService pool = Executors.newVirtualThreadPerTaskExecutor();
        try {
            List<Future<SourceRates>> futures = providers.stream().map(p -> pool.submit(p::fetch)).toList();
            long limit = System.nanoTime() + deadline.toNanos();
            for (int i = 0; i < futures.size(); i++) {
                Future<SourceRates> future = futures.get(i);
                String source = providers.get(i).getClass().getSimpleName();
                try {
                    parts.add(future.get(Math.max(0, limit - System.nanoTime()), TimeUnit.NANOSECONDS));
                } catch (ExecutionException e) {
                    warn(source, e.getCause() == null ? e.getMessage() : e.getCause().getMessage());
                } catch (TimeoutException e) {
                    future.cancel(true);
                    warn(source, "sin respuesta en " + deadline.toMillis() + " ms");
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    warn(source, "interrumpida");
                    break;
                }
            }
        } finally {
            pool.shutdownNow(); // no se espera a una fuente colgada: ya quedó descartada
        }
        boolean baseOk = !parts.isEmpty() && parts.getFirst().perUsd().size() > 10;
        if (parts.isEmpty() || (!baseOk && cached != null)) {
            lastAttemptFailed = true;
            return;
        }
        cached = RatesSnapshot.merge(now, parts);
        lastAttemptFailed = parts.size() < providers.size();
    }

    private static void warn(String source, String reason) {
        log.log(Level.WARNING, "Fuente de tasas no disponible ({0}): {1}", new Object[] {source, reason});
    }
}
