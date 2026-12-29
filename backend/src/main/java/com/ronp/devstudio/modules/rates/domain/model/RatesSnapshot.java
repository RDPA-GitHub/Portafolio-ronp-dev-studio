package com.ronp.devstudio.modules.rates.domain.model;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** Tasas combinadas (base USD). Las fuentes posteriores reemplazan los códigos de las anteriores. */
public record RatesSnapshot(Instant fetchedAt, Map<String, Double> perUsd, List<RateSource> sources, boolean stale) {

    public static RatesSnapshot merge(Instant fetchedAt, List<SourceRates> parts) {
        Map<String, Double> rates = new TreeMap<>();
        rates.put("USD", 1.0);
        List<RateSource> sources = new ArrayList<>();
        for (SourceRates part : parts) {
            rates.putAll(part.perUsd());
        }
        // Cada código se atribuye a la última fuente que lo aportó.
        for (int i = 0; i < parts.size(); i++) {
            SourceRates part = parts.get(i);
            List<String> owned = new ArrayList<>();
            for (String code : part.perUsd().keySet()) {
                boolean overridden = false;
                for (int j = i + 1; j < parts.size(); j++) {
                    overridden |= parts.get(j).perUsd().containsKey(code);
                }
                if (!overridden) {
                    owned.add(code);
                }
            }
            RateSource s = part.source();
            sources.add(new RateSource(s.id(), s.name(), s.url(), s.publishedAt(), owned));
        }
        return new RatesSnapshot(fetchedAt, Map.copyOf(rates), List.copyOf(sources), false);
    }

    public RatesSnapshot asStale() {
        return new RatesSnapshot(fetchedAt, perUsd, sources, true);
    }
}
