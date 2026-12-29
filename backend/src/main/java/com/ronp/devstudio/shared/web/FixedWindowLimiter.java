package com.ronp.devstudio.shared.web;

import java.time.Clock;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Límite simple por clave (origen, acción) en una ventana fija, solo en memoria: nada se persiste
 * ni se registra en el log. Acotado a {@code maxKeys} claves para no crecer sin límite.
 */
public final class FixedWindowLimiter {

    private record Window(long start, int count) {}

    private final Clock clock;
    private final int maxPerWindow;
    private final long windowMillis;
    private final int maxKeys;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    public FixedWindowLimiter(Clock clock, int maxPerWindow, long windowMillis, int maxKeys) {
        this.clock = clock;
        this.maxPerWindow = maxPerWindow;
        this.windowMillis = windowMillis;
        this.maxKeys = maxKeys;
    }

    /** Cuenta un intento; true si todavía está dentro del límite. */
    public boolean tryAcquire(String key) {
        long now = clock.millis();
        if (windows.size() > maxKeys) {
            windows.entrySet().removeIf(e -> now - e.getValue().start() >= windowMillis);
            if (windows.size() > maxKeys) {
                windows.clear();
            }
        }
        Window next = windows.compute(key == null ? "" : key, (k, current) ->
                current == null || now - current.start() >= windowMillis
                        ? new Window(now, 1)
                        : new Window(current.start(), current.count() + 1));
        return next.count() <= maxPerWindow;
    }

    /** Segundos hasta que se reinicia la ventana de la clave (para Retry-After). */
    public long retryAfterSeconds(String key) {
        Window w = windows.get(key == null ? "" : key);
        if (w == null) {
            return 0;
        }
        return Math.max(1, (w.start() + windowMillis - clock.millis() + 999) / 1000);
    }
}
