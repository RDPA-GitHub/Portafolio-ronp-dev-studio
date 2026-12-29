package com.ronp.devstudio.modules.visits.infrastructure;

import static org.assertj.core.api.Assertions.assertThat;

import com.ronp.devstudio.modules.visits.domain.model.Counts;
import com.ronp.devstudio.modules.visits.domain.model.Section;
import com.ronp.devstudio.modules.visits.domain.model.VisitEvent;
import com.ronp.devstudio.modules.visits.infrastructure.adapter.in.web.VisitGuard;
import com.ronp.devstudio.modules.visits.infrastructure.adapter.out.file.FileVisitCounterStore;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicLong;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class FileVisitCounterStoreTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-29T15:00:00Z"), ZoneOffset.UTC);
    private static final LocalDate DAY = LocalDate.of(2026, 12, 29);

    @TempDir
    Path dir;

    @Test
    void guardaYRecuperaLosContadoresSinDatosPersonales() throws Exception {
        Path file = dir.resolve("datos/visits.properties");
        try (FileVisitCounterStore store = new FileVisitCounterStore(file, Duration.ofHours(1), 30, CLOCK)) {
            store.record(new VisitEvent(Section.HOME, DAY, true, true));
            store.record(new VisitEvent(Section.TECH_LAB, DAY, false, true));
            store.flush();
        }
        String text = Files.readString(file, StandardCharsets.UTF_8);
        assertThat(text).contains("total.views=2", "section.techLab.visitors=1", "day.2026-12-29.views=2");
        assertThat(text).doesNotContain("127.0.0.1", "Mozilla");
        assertThat(Files.list(file.getParent())).hasSize(1); // sin temporales olvidados

        try (FileVisitCounterStore again = new FileVisitCounterStore(file, Duration.ofHours(1), 30, CLOCK)) {
            assertThat(again.ledger().total()).isEqualTo(new Counts(2, 1));
            assertThat(again.ledger().sections().get(Section.TECH_LAB)).isEqualTo(new Counts(1, 1));
            assertThat(again.ledger().daily().get(DAY)).isEqualTo(new Counts(2, 1));
        }
    }

    @Test
    void unArchivoDanadoNoImpideArrancar() throws Exception {
        Path file = dir.resolve("visits.properties");
        Files.writeString(file, "since=ayer\ntotal.views=muchas\n");
        try (FileVisitCounterStore store = new FileVisitCounterStore(file, Duration.ofHours(1), 30, CLOCK)) {
            assertThat(store.ledger().total()).isEqualTo(Counts.ZERO);
            assertThat(store.ledger().since()).isEqualTo(DAY);
        }
        // Sin visitas nuevas no se sobrescribe: el archivo queda para revisarlo.
        assertThat(Files.readString(file)).contains("muchas");
    }

    @Test
    void elGuardiaFiltraBotsYLimitaPorOrigen() {
        assertThat(VisitGuard.looksLikeBot("Mozilla/5.0 (compatible; Googlebot/2.1)")).isTrue();
        assertThat(VisitGuard.looksLikeBot("Mozilla/5.0 HeadlessChrome/140")).isTrue();
        assertThat(VisitGuard.looksLikeBot("")).isTrue();
        assertThat(VisitGuard.looksLikeBot("Mozilla/5.0 (Macintosh) Safari/605.1.15")).isFalse();

        AtomicLong now = new AtomicLong(0);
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
                return Instant.ofEpochMilli(now.get());
            }
        };
        VisitGuard guard = new VisitGuard(clock, 2, 1000);
        assertThat(guard.allow("a")).isTrue();
        assertThat(guard.allow("a")).isTrue();
        assertThat(guard.allow("a")).isFalse();
        assertThat(guard.allow("b")).isTrue();
        now.set(1000);
        assertThat(guard.allow("a")).isTrue();
    }
}
