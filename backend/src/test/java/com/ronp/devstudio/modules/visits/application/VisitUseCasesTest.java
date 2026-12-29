package com.ronp.devstudio.modules.visits.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.ronp.devstudio.modules.visits.application.port.out.VisitCounterStore;
import com.ronp.devstudio.modules.visits.application.usecase.GetVisitStats;
import com.ronp.devstudio.modules.visits.application.usecase.RecordVisit;
import com.ronp.devstudio.modules.visits.domain.model.Counts;
import com.ronp.devstudio.modules.visits.domain.model.Section;
import com.ronp.devstudio.modules.visits.domain.model.VisitEvent;
import com.ronp.devstudio.modules.visits.domain.model.VisitLedger;
import com.ronp.devstudio.modules.visits.domain.model.VisitStats;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import org.junit.jupiter.api.Test;

class VisitUseCasesTest {

    /** 29 dic 2026 a las 23:30 en Santiago (ya es 30 dic en UTC): «hoy» lo define la zona configurada. */
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-30T02:30:00Z"), ZoneId.of("America/Santiago"));

    private static final class MemoryStore implements VisitCounterStore {
        VisitLedger ledger = VisitLedger.empty(LocalDate.of(2026, 12, 1));

        @Override
        public void record(VisitEvent event) {
            ledger = ledger.record(event, 30);
        }

        @Override
        public VisitLedger ledger() {
            return ledger;
        }
    }

    @Test
    void registraConElDiaDeLaZonaConfiguradaYDescartaSeccionesDesconocidas() {
        MemoryStore store = new MemoryStore();
        RecordVisit record = new RecordVisit(store, CLOCK);

        assertThat(record.execute("apps", true, true)).contains(Section.APPS);
        assertThat(record.execute("../../etc", true, true)).isEmpty();

        assertThat(store.ledger.daily()).containsOnlyKeys(LocalDate.of(2026, 12, 29));
        assertThat(store.ledger.total()).isEqualTo(new Counts(1, 1));
    }

    @Test
    void elResumenTraeHoyYLaSerieDeDias() {
        MemoryStore store = new MemoryStore();
        RecordVisit record = new RecordVisit(store, CLOCK);
        record.execute("home", true, true);
        record.execute("services", false, true);

        VisitStats stats = new GetVisitStats(store, CLOCK, 14).execute();
        assertThat(stats.today()).isEqualTo(new Counts(2, 1));
        assertThat(stats.days()).hasSize(14);
        assertThat(stats.days().getLast().day()).isEqualTo(LocalDate.of(2026, 12, 29));
        assertThat(stats.sections().get(Section.SERVICES)).isEqualTo(new Counts(1, 1));
        assertThat(stats.since()).isEqualTo(LocalDate.of(2026, 12, 1));
        assertThatThrownBy(() -> new GetVisitStats(store, CLOCK, 0)).isInstanceOf(IllegalArgumentException.class);
    }
}
