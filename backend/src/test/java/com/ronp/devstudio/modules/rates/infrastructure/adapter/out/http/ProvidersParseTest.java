package com.ronp.devstudio.modules.rates.infrastructure.adapter.out.http;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;

import java.io.IOException;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

/** Lectura de las respuestas reales (formas abreviadas) de cada fuente. */
class ProvidersParseTest {

    private final JsonMapper mapper = new JsonMapper();

    @Test
    void openErApi() throws IOException {
        var parsed = OpenErApiProvider.parse(mapper.readTree("""
                {"result":"success","base_code":"USD","time_last_update_unix":1767052951,
                 "rates":{"USD":1,"EUR":0.92,"CLP":945.1,"<x>":3,"JPY":"no"}}
                """));
        assertThat(parsed.perUsd()).containsOnlyKeys("USD", "EUR", "CLP");
        assertThat(parsed.source().publishedAt()).isNotNull();
        assertThatThrownBy(() -> OpenErApiProvider.parse(mapper.readTree("{\"result\":\"error\"}")))
                .isInstanceOf(IOException.class);
    }

    @Test
    void mindicador() throws IOException {
        var parsed = MindicadorProvider.parse(mapper.readTree("""
                {"uf":{"codigo":"uf","valor":39000.0,"fecha":"2026-12-29T03:00:00.000Z"},
                 "dolar":{"codigo":"dolar","valor":950.0,"fecha":"2026-12-29T03:00:00.000Z"},
                 "utm":{"codigo":"utm","valor":68000.0,"fecha":"2026-12-01T03:00:00.000Z"}}
                """));
        assertThat(parsed.perUsd().get("CLP")).isEqualTo(950.0);
        assertThat(parsed.perUsd().get("CLF")).isCloseTo(950.0 / 39000.0, within(1e-12));
        assertThat(parsed.perUsd().get("UTM")).isCloseTo(950.0 / 68000.0, within(1e-12));
        assertThatThrownBy(() -> MindicadorProvider.parse(mapper.readTree("{\"dolar\":{\"valor\":-1}}")))
                .isInstanceOf(IOException.class);
    }
}
