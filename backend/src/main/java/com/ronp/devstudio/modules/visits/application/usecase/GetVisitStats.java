package com.ronp.devstudio.modules.visits.application.usecase;

import com.ronp.devstudio.modules.visits.application.port.out.VisitCounterStore;
import com.ronp.devstudio.modules.visits.domain.model.Counts;
import com.ronp.devstudio.modules.visits.domain.model.VisitLedger;
import com.ronp.devstudio.modules.visits.domain.model.VisitStats;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Objects;

/** Caso de uso: resumen público de visitas con la serie de los últimos {@code days} días. */
public class GetVisitStats {

    private final VisitCounterStore store;
    private final Clock clock;
    private final int days;

    public GetVisitStats(VisitCounterStore store, Clock clock, int days) {
        if (days < 1 || days > 90) {
            throw new IllegalArgumentException("days debe estar entre 1 y 90");
        }
        this.store = Objects.requireNonNull(store);
        this.clock = Objects.requireNonNull(clock);
        this.days = days;
    }

    public VisitStats execute() {
        VisitLedger ledger = store.ledger();
        LocalDate today = LocalDate.now(clock);
        return new VisitStats(
                ledger.since(),
                ledger.total(),
                ledger.daily().getOrDefault(today, Counts.ZERO),
                ledger.sections(),
                ledger.lastDays(today, days));
    }
}
