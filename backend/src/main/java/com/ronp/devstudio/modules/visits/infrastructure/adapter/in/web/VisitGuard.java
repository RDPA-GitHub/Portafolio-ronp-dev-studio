package com.ronp.devstudio.modules.visits.infrastructure.adapter.in.web;

import java.time.Clock;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;

/**
 * Filtros previos a contar una visita, solo en memoria (nada se guarda ni se registra en el log):
 * <ul>
 *   <li>bots y clientes automáticos por su agente de usuario;</li>
 *   <li>límite de registros por origen en una ventana fija (Nginx aplica otro límite delante).</li>
 * </ul>
 */
public class VisitGuard {

    private static final Pattern BOT = Pattern.compile(
            "bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|curl|wget|python|java/|go-http|"
                    + "httpclient|okhttp|monitor|uptime|scan|facebookexternalhit|embedly",
            Pattern.CASE_INSENSITIVE);
    private static final int MAX_TRACKED_ORIGINS = 10_000;

    private final Clock clock;
    private final int maxPerWindow;
    private final long windowMillis;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    private record Window(long start, int count) {}

    public VisitGuard(Clock clock, int maxPerWindow, long windowMillis) {
        this.clock = clock;
        this.maxPerWindow = maxPerWindow;
        this.windowMillis = windowMillis;
    }

    public static boolean looksLikeBot(String userAgent) {
        return userAgent == null || userAgent.isBlank() || BOT.matcher(userAgent).find();
    }

    /** true si el origen todavía puede registrar visitas en la ventana actual. */
    public boolean allow(String origin) {
        long now = clock.millis();
        if (windows.size() > MAX_TRACKED_ORIGINS) {
            windows.entrySet().removeIf(e -> now - e.getValue().start() >= windowMillis);
            if (windows.size() > MAX_TRACKED_ORIGINS) {
                windows.clear();
            }
        }
        Window next = windows.compute(origin == null ? "" : origin, (key, current) ->
                current == null || now - current.start() >= windowMillis
                        ? new Window(now, 1)
                        : new Window(current.start(), current.count() + 1));
        return next.count() <= maxPerWindow;
    }
}
