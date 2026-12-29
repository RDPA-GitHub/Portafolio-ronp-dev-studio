package com.ronp.devstudio.modules.rates.infrastructure.adapter.out.http;

import com.ronp.devstudio.modules.rates.application.port.out.RatesProvider;
import com.ronp.devstudio.modules.rates.domain.model.RateSource;
import com.ronp.devstudio.modules.rates.domain.model.SourceRates;
import java.io.IOException;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import tools.jackson.databind.JsonNode;

/** open.er-api.com (ExchangeRate-API, acceso abierto sin llave; pide atribución). Base USD, ~160 monedas. */
public class OpenErApiProvider implements RatesProvider {

    public static final String URL = "https://open.er-api.com/v6/latest/USD";

    private final JsonHttp http;

    public OpenErApiProvider(JsonHttp http) {
        this.http = http;
    }

    @Override
    public SourceRates fetch() throws Exception {
        return parse(http.get(URL));
    }

    static SourceRates parse(JsonNode root) throws IOException {
        if (!"success".equals(root.path("result").asString("")) || !"USD".equals(root.path("base_code").asString(""))) {
            throw new IOException("Respuesta inesperada de open.er-api.com");
        }
        Map<String, Double> rates = new HashMap<>();
        for (var entry : root.path("rates").properties()) {
            if (entry.getValue().isNumber()) {
                rates.put(entry.getKey(), entry.getValue().asDouble());
            }
        }
        long published = root.path("time_last_update_unix").asLong(0);
        return new SourceRates(new RateSource("exchangerate-api", "ExchangeRate-API", "https://www.exchangerate-api.com",
                published > 0 ? Instant.ofEpochSecond(published) : null, List.of()), rates);
    }
}
