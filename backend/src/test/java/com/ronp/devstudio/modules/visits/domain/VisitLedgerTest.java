package com.ronp.devstudio.modules.visits.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.ronp.devstudio.modules.visits.domain.model.Counts;
import com.ronp.devstudio.modules.visits.domain.model.DailyCount;
import com.ronp.devstudio.modules.visits.domain.model.Section;
import com.ronp.devstudio.modules.visits.domain.model.VisitEvent;
import com.ronp.devstudio.modules.visits.domain.model.VisitLedger;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class VisitLedgerTest {

    private static final LocalDate DAY = LocalDate.of(2026, 12, 29);

    @Test
    void cuentaVistasYVisitantesEnTotalPorSeccionYPorDia() {
        VisitLedger ledger = VisitLedger.empty(DAY)
                .record(new VisitEvent(Section.HOME, DAY, true, true), 30)
                .record(new VisitEvent(Section.APPS, DAY, false, true), 30)
                .record(new VisitEvent(Section.APPS, DAY, false, false), 30);

        assertThat(ledger.total()).isEqualTo(new Counts(3, 1));
        assertThat(ledger.sections().get(Section.HOME)).isEqualTo(new Counts(1, 1));
        assertThat(ledger.sections().get(Section.APPS)).isEqualTo(new Counts(2, 1));
        assertThat(ledger.sections().get(Section.CONTACT)).isEqualTo(Counts.ZERO);
        assertThat(ledger.daily().get(DAY)).isEqualTo(new Counts(3, 1));
    }

    @Test
    void unVisitanteNuevoDelDiaTambienEsNuevoEnLaSeccion() {
        VisitEvent event = new VisitEvent(Section.SKILLS, DAY, true, false);
        assertThat(event.newSectionVisitorToday()).isTrue();
    }

    @Test
    void conservaSoloLosUltimosDiasYRellenaConCeros() {
        VisitLedger ledger = VisitLedger.empty(DAY.minusDays(10));
        for (int i = 10; i >= 0; i--) {
            ledger = ledger.record(new VisitEvent(Section.HOME, DAY.minusDays(i), true, true), 3);
        }
        assertThat(ledger.daily().keySet()).containsExactly(DAY.minusDays(2), DAY.minusDays(1), DAY);
        assertThat(ledger.total().views()).isEqualTo(11);

        List<DailyCount> days = ledger.lastDays(DAY.plusDays(1), 4);
        assertThat(days).extracting(DailyCount::day)
                .containsExactly(DAY.minusDays(2), DAY.minusDays(1), DAY, DAY.plusDays(1));
        assertThat(days.get(3).counts()).isEqualTo(Counts.ZERO);
    }

    @Test
    void rechazaContadoresIncoherentes() {
        assertThatThrownBy(() -> new Counts(-1, 0)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new Counts(1, 2)).isInstanceOf(IllegalArgumentException.class);
        assertThat(Section.fromKey("techLab")).contains(Section.TECH_LAB);
        assertThat(Section.fromKey("<script>")).isEmpty();
    }
}
