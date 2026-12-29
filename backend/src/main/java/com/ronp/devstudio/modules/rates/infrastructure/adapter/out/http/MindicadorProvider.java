package com.ronp.devstudio.modules.rates.infrastructure.adapter.out.http;

import com.ronp.devstudio.modules.rates.application.port.out.RatesProvider;
import com.ronp.devstudio.modules.rates.domain.model.RateSource;
import com.ronp.devstudio.modules.rates.domain.model.SourceRates;
import java.io.IOException;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Map;
import tools.jackson.databind.JsonNode;

/**
 * mindicador.cl (indicadores del Banco Central de Chile): dólar observado, UF y UTM en pesos.
 * Se expresan por 1 USD: CLP = dólar; CLF (código ISO de la UF) = dólar / UF; UTM = dólar / UTM.
 */
public class MindicadorProvider implements RatesProvider {

    public static final String URL = "https://mindicador.cl/api";

    private final JsonHttp http;

    public MindicadorProvider(JsonHttp http) {
        this.http = http;
    }

    @Override
    public SourceRates fetch() throws Exception {
        return parse(http.get(URL));
    }

    static SourceRates parse(JsonNode root) throws IOException {
        double dolar = value(root, "dolar");
        double uf = value(root, "uf");
        double utm = value(root, "utm");
        Instant published = date(root.path("dolar"));
        return new SourceRates(new RateSource("mindicador", "mindicador.cl (Banco Central de Chile)",
                "https://mindicador.cl", published, List.of()),
                Map.of("CLP", dolar, "CLF", dolar / uf, "UTM", dolar / utm));
    }

    private static double value(JsonNode root, String key) throws IOException {
        JsonNode node = root.path(key).path("valor");
        if (!node.isNumber() || !(node.asDouble() > 0)) {
            throw new IOException("Indicador ausente: " + key);
        }
        return node.asDouble();
    }

    private static Instant date(JsonNode node) {
        try {
            return Instant.parse(node.path("fecha").asString(""));
        } catch (DateTimeParseException e) {
            return null;
        }
    }
}
