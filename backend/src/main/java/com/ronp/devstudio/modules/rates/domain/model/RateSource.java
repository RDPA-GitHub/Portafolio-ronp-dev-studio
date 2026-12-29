package com.ronp.devstudio.modules.rates.domain.model;

import java.time.Instant;
import java.util.List;

/** Origen de un grupo de tasas, con su fecha de publicación (para mostrarla y citarla). */
public record RateSource(String id, String name, String url, Instant publishedAt, List<String> codes) {

    public RateSource {
        codes = List.copyOf(codes);
    }
}
