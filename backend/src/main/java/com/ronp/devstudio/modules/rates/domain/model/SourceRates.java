package com.ronp.devstudio.modules.rates.domain.model;

import java.util.Map;
import java.util.regex.Pattern;

/**
 * Tasas de una fuente: unidades de cada moneda por 1 USD. Al construirlas se descartan códigos
 * inválidos y valores no finitos o no positivos (datos externos: no se confía en ellos).
 */
public record SourceRates(RateSource source, Map<String, Double> perUsd) {

    private static final Pattern CODE = Pattern.compile("^[A-Z]{3}$");
    public static final int MAX_CODES = 400;

    public SourceRates {
        var clean = new java.util.TreeMap<String, Double>();
        perUsd.forEach((code, value) -> {
            if (code != null && CODE.matcher(code).matches() && value != null && Double.isFinite(value) && value > 0
                    && clean.size() < MAX_CODES) {
                clean.put(code, value);
            }
        });
        perUsd = java.util.Collections.unmodifiableMap(clean);
        source = new RateSource(source.id(), source.name(), source.url(), source.publishedAt(), java.util.List.copyOf(clean.keySet()));
    }
}
