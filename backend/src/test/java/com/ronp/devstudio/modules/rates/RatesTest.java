package com.ronp.devstudio.modules.rates;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;

import com.ronp.devstudio.modules.rates.application.port.out.RatesProvider;
import com.ronp.devstudio.modules.rates.application.usecase.GetRates;
import com.ronp.devstudio.modules.rates.domain.model.RateSource;
import com.ronp.devstudio.modules.rates.domain.model.RatesSnapshot;
import com.ronp.devstudio.modules.rates.domain.model.SourceRates;
import java.io.IOException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;

class RatesTest {

    private static SourceRates global() {
        Map<String, Double> rates = new HashMap<>();
        for (String code : List.of("EUR", "GBP", "JPY", "BRL", "ARS", "PEN", "MXN", "COP", "CAD", "AUD", "CNY", "CLP")) {
            rates.put(code, 2.0);
        }
        rates.put("CLP", 900.0);
        rates.put("xx", 1.0); // código inválido: se descarta
        rates.put("BAD", Double.NaN); // valor inválido: se descarta
        return new SourceRates(new RateSource("global", "Global", "https://g", Instant.EPOCH, List.of()), rates);
    }

    private static SourceRates local() {
        return new SourceRates(new RateSource("local", "Local", "https://l", Instant.EPOCH, List.of()),
                Map.of("CLP", 950.0, "CLF", 950.0 / 39000.0, "UTM", 950.0 / 68000.0));
    }

    @Test
    void combinaFuentesYAtribuyeCadaCodigoALaUltimaQueLoAporta() {
        RatesSnapshot s = RatesSnapshot.merge(Instant.EPOCH, List.of(global(), local()));
        assertThat(s.perUsd()).containsEntry("USD", 1.0).containsEntry("CLP", 950.0).doesNotContainKeys("xx", "BAD");
        assertThat(s.perUsd().get("CLF")).isCloseTo(0.02436, within(1e-5));
        assertThat(s.sources().get(0).codes()).contains("EUR").doesNotContain("CLP");
        assertThat(s.sources().get(1).codes()).containsExactlyInAnyOrder("CLP", "CLF", "UTM");
    }

    @Test
    void cacheaUnaHoraYSirveLaCopiaVencidaSiLasFuentesFallan() {
        AtomicReference<Instant> now = new AtomicReference<>(Instant.parse("2026-12-29T12:00:00Z"));
        Clock clock = new Clock() {
            @Override
            public ZoneOffset getZone() {
                return ZoneOffset.UTC;
            }

            @Override
            public Clock withZone(java.time.ZoneId zone) {
                return this;
            }

            @Override
            public Instant instant() {
                return now.get();
            }
        };
        AtomicInteger calls = new AtomicInteger();
        AtomicReference<Boolean> down = new AtomicReference<>(false);
        RatesProvider provider = () -> {
            calls.incrementAndGet();
            if (down.get()) {
                throw new IOException("caída");
            }
            return global();
        };
        GetRates rates = new GetRates(List.of(provider), clock, Duration.ofHours(1), Duration.ofMinutes(5));
        assertThat(rates.execute().stale()).isFalse();
        rates.execute();
        assertThat(calls).hasValue(1);

        down.set(true);
        now.set(now.get().plus(Duration.ofMinutes(61)));
        assertThat(rates.execute().stale()).isTrue();
        rates.execute(); // dentro de los 5 min de espera: no insiste
        assertThat(calls).hasValue(2);

        GetRates empty = new GetRates(List.of(provider), clock, Duration.ofHours(1), Duration.ofMinutes(5));
        assertThatThrownBy(empty::execute).isInstanceOf(GetRates.RatesUnavailableException.class);
    }

    @Test
    void unaFuenteColgadaNoDemoraLaRespuestaNiBorraLasDemas() {
        RatesProvider hung = () -> {
            Thread.sleep(10_000);
            return local();
        };
        GetRates rates = new GetRates(List.of(RatesTest::global, hung), Clock.systemUTC(), Duration.ofHours(1),
                Duration.ofMinutes(5), Duration.ofMillis(300));
        long start = System.nanoTime();
        RatesSnapshot s = rates.execute();
        assertThat(Duration.ofNanos(System.nanoTime() - start)).isLessThan(Duration.ofSeconds(3));
        assertThat(s.perUsd()).containsEntry("CLP", 900.0).doesNotContainKey("UTM");
        assertThat(s.stale()).isTrue(); // falló una fuente: se avisa que puede no estar al día
    }
}
